import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import roomManager from "./roomManager.js";
import characterSchema from "./characterSchema.js";

// Çevre değişkenlerini yükle
dotenv.config();

// Express'i başlat
const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Gemini'yi başlat
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Rotalar
app.get("/", (req, res) => {
  res.sendFile(path.join(process.cwd(), "public", "index.html"));
});

// Socket.io connection
io.on("connection", (socket) => {
  console.log("Bir kullanıcı bağlandı:", socket.id);
  let currentRoomId = null;

  // Oda oluştur
  socket.on("createRoom", ({ roomName, password, maxPlayers }) => {
    const room = roomManager.createRoom(roomName, password, maxPlayers, socket.id);
    currentRoomId = room.id;
    socket.join(room.id);
    socket.emit("roomCreated", { room });
    console.log(`Oda oluşturuldu: ${room.id}`);
  });

  // Odaya katıl
  socket.on("joinRoom", ({ roomId, password }, callback) => {
    const result = roomManager.joinRoom(roomId, password, socket.id);
    if (result.success) {
      currentRoomId = roomId;
      socket.join(roomId);
      const room = roomManager.getRoom(roomId);
      
      // Odaya yeni katılan kullanıcıya mevcut oyuncu bilgilerini gönder
      const players = room.players.map(p => ({
        socketId: p.socketId,
        isHost: p.isHost,
        isDungeonMaster: p.isDungeonMaster,
        character: roomManager.getCharacterSheet(p.socketId)
      }));
      
      // Odaya yeni katılan kullanıcıya gönder
      socket.emit("roomJoined", { 
        room: { ...room, password: undefined }, // Şifreyi gönderme
        players
      });
      
      // Diğer kullanıcılara yeni oyuncuyu haber ver
      socket.to(roomId).emit("playerJoined", {
        socketId: socket.id,
        isHost: false,
        isDungeonMaster: false,
        character: roomManager.getCharacterSheet(socket.id)
      });
      
      console.log(`${socket.id} kullanıcısı ${roomId} odasına katıldı`);
    }
    callback(result);
  });

  // Davet kodu ile odaya katıl
  socket.on("joinWithInviteCode", ({ inviteCode }, callback) => {
    const result = roomManager.joinWithInviteCode(inviteCode, socket.id);
    if (result.success) {
      currentRoomId = result.room.id;
      socket.join(result.room.id);
      
      // Odaya yeni katılan kullanıcıya mevcut oyuncu bilgilerini gönder
      const players = result.room.players.map(p => ({
        socketId: p.socketId,
        isHost: p.isHost,
        isDungeonMaster: p.isDungeonMaster,
        character: roomManager.getCharacterSheet(p.socketId)
      }));
      
      socket.emit("roomJoined", { 
        room: { ...result.room, password: undefined }, // Şifreyi gönderme
        players
      });
      
      // Diğer kullanıcılara yeni oyuncuyu haber ver
      socket.to(result.room.id).emit("playerJoined", {
        socketId: socket.id,
        isHost: false,
        isDungeonMaster: false,
        character: roomManager.getCharacterSheet(socket.id)
      });
      
      console.log(`${socket.id} kullanıcısı ${result.room.id} odasına davet kodu ile katıldı`);
    }
    callback(result);
  });

  // Karakter sayfasını güncelle
  socket.on("updateCharacterSheet", (characterData, callback) => {
    if (!currentRoomId) {
      return callback({ success: false, error: "Önce bir odaya katılmalısınız." });
    }
    
    roomManager.saveCharacterSheet(socket.id, characterData);
    
    // Diğer oyunculara karakter güncellemesini bildir
    socket.to(currentRoomId).emit("characterUpdated", {
      socketId: socket.id,
      character: characterData
    });
    
    callback({ success: true });
  });

  // Zar atma işlemi
  socket.on("rollDice", async (data) => {
    const { sides } = data;
    const result = Math.floor(Math.random() * sides) + 1;
    
    if (currentRoomId) {
      // Oda içindeki herkese zar sonucunu gönder
      io.to(currentRoomId).emit("diceResult", { 
        result, 
        sides,
        roller: socket.id,
        timestamp: new Date()
      });
    } else {
      // Eğer oda yoksa sadece kullanıcıya gönder
      socket.emit("diceResult", { 
        result, 
        sides,
        roller: socket.id,
        timestamp: new Date()
      });
    }
  });

  // AI ile sohbet
  socket.on("aiPrompt", async (data, callback) => {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-pro" });
      const result = await model.generateContent(data.prompt);
      const response = await result.response;
      const text = response.text();
      
      if (currentRoomId) {
        // Oda içindeki herkese AI yanıtını gönder
        io.to(currentRoomId).emit("aiResponse", { 
          response: text, 
          from: socket.id,
          timestamp: new Date()
        });
      } else {
        // Eğer oda yoksa sadece kullanıcıya gönder
        socket.emit("aiResponse", { 
          response: text,
          from: socket.id,
          timestamp: new Date()
        });
      }
      
      callback({ success: true });
    } catch (error) {
      console.error("AI Hatası:", error);
      socket.emit("aiError", { error: error.message });
      callback({ success: false, error: error.message });
    }
  });

  // Oda listesini getir
  socket.on("getRoomList", (callback) => {
    const rooms = roomManager.listRooms();
    callback(rooms);
  });

  // Bağlantı kesildiğinde
  socket.on("disconnect", () => {
    console.log(`Kullanıcı ayrıldı: ${socket.id}`);
    
    if (currentRoomId) {
      // Oyuncuyu odadan çıkar
      roomManager.leaveRoom(currentRoomId, socket.id);
      
      // Diğer oyunculara bildir
      socket.to(currentRoomId).emit("playerLeft", {
        socketId: socket.id
      });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Sunucu ${PORT} portunda çalışıyor`);
});
