import { v4 as uuidv4 } from 'uuid';

class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> {name, password, maxPlayers, players, inviteCode}
    this.inviteCodes = new Map(); // inviteCode -> roomId
    this.characterSheets = new Map(); // socketId -> characterData
  }

  // Yeni oda oluştur
  createRoom(roomName, password = '', maxPlayers = 6, hostSocketId) {
    const roomId = uuidv4();
    const inviteCode = this.generateInviteCode();
    
    const newRoom = {
      id: roomId,
      name: roomName,
      password,
      maxPlayers,
      players: [{
        socketId: hostSocketId,
        isHost: true,
        isDungeonMaster: false
      }],
      inviteCode,
      createdAt: new Date()
    };

    this.rooms.set(roomId, newRoom);
    this.inviteCodes.set(inviteCode, roomId);
    
    return newRoom;
  }

  // Odaya katıl
  joinRoom(roomId, password, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return { success: false, error: 'Oda bulunamadı.' };
    
    if (room.password && room.password !== password) {
      return { success: false, error: 'Hatalı şifre.' };
    }

    if (room.players.length >= room.maxPlayers) {
      return { success: false, error: 'Oda dolu.' };
    }

    // Oyuncuyu odaya ekle
    room.players.push({
      socketId,
      isHost: false,
      isDungeonMaster: false
    });

    return { success: true, room };
  }

  // Davet kodu ile odaya katıl
  joinWithInviteCode(inviteCode, socketId) {
    const roomId = this.inviteCodes.get(inviteCode);
    if (!roomId) return { success: false, error: 'Geçersiz davet kodu.' };
    
    return this.joinRoom(roomId, '', socketId);
  }

  // Odadan ayrıl
  leaveRoom(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const playerIndex = room.players.findIndex(p => p.socketId === socketId);
    if (playerIndex === -1) return false;

    const wasHost = room.players[playerIndex].isHost;
    room.players.splice(playerIndex, 1);

    // Eğer odada kimse kalmadıysa odayı sil
    if (room.players.length === 0) {
      this.deleteRoom(roomId);
      return true;
    }

    // Eğer host ayrıldıysa yeni host seç
    if (wasHost && room.players.length > 0) {
      room.players[0].isHost = true;
    }

    return true;
  }

  // Odayı sil
  deleteRoom(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    // Davet kodunu temizle
    this.inviteCodes.delete(room.inviteCode);
    
    // Karakter sayfalarını temizle
    room.players.forEach(player => {
      this.characterSheets.delete(player.socketId);
    });

    return this.rooms.delete(roomId);
  }

  // Karakter sayfasını kaydet
  saveCharacterSheet(socketId, characterData) {
    this.characterSheets.set(socketId, characterData);
    return true;
  }

  // Karakter sayfasını getir
  getCharacterSheet(socketId) {
    return this.characterSheets.get(socketId) || null;
  }

  // Odaya ait tüm karakter sayfalarını getir
  getRoomCharacterSheets(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return [];
    
    return room.players
      .map(player => ({
        ...this.characterSheets.get(player.socketId),
        socketId: player.socketId,
        isDungeonMaster: player.isDungeonMaster
      }))
      .filter(sheet => sheet); // Sadece karakter sayfası olanları filtrele
  }

  // Benzersiz davet kodu oluştur
  generateInviteCode() {
    let code;
    do {
      code = Math.random().toString(36).substr(2, 8).toUpperCase();
    } while (this.inviteCodes.has(code));
    
    return code;
  }

  // Odayı ID ile bul
  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  // Tüm aktif odaları listele (şifreler hariç)
  listRooms() {
    return Array.from(this.rooms.values()).map(room => ({
      id: room.id,
      name: room.name,
      playerCount: room.players.length,
      maxPlayers: room.maxPlayers,
      hasPassword: !!room.password,
      createdAt: room.createdAt
    }));
  }
}

export default new RoomManager();
