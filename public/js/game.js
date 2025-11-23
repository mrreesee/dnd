// Socket bağlantısı
const socket = io();

// URL'den oda ID'sini al
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('room');

if (!roomId) {
  window.location.href = '/room.html';
}

// DOM elementleri
const roomNameElement = document.getElementById('roomName');
const playerListElement = document.getElementById('playerList');
const characterSheetElement = document.getElementById('characterSheet');
const editCharacterBtn = document.getElementById('editCharacterBtn');
const inviteBtn = document.getElementById('inviteBtn');
const leaveRoomBtn = document.getElementById('leaveRoomBtn');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendMessageBtn = document.getElementById('sendMessageBtn');
const diceButtons = document.querySelectorAll('.dice-btn');
const diceResult = document.getElementById('diceResult');
const diceValue = diceResult.querySelector('.dice-value');
const diceType = diceResult.querySelector('.dice-type');

// Modal elementleri
const characterModal = document.getElementById('characterModal');
const inviteModal = document.getElementById('inviteModal');
const inviteCodeDisplay = document.getElementById('inviteCodeDisplay');
const copyInviteBtn = document.getElementById('copyInviteBtn');

// Oda bilgileri
let roomInfo = null;
let currentPlayer = null;
let characterData = null;

// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', () => {
  // Odaya katıl
  socket.emit('joinRoom', { roomId }, (response) => {
    if (!response.success) {
      alert(response.error || 'Odaya katılırken bir hata oluştu.');
      window.location.href = '/room.html';
      return;
    }
    
    roomInfo = response.room;
    currentPlayer = response.player;
    
    // Oda bilgilerini güncelle
    updateRoomInfo();
    
    // Karakter sayfasını yükle
    loadCharacterSheet();
  });
  
  // Event listener'ları bağla
  setupEventListeners();
});

// Event listener'ları ayarla
function setupEventListeners() {
  // Karakter düzenle butonu
  editCharacterBtn?.addEventListener('click', openCharacterEditor);
  
  // Davet butonu
  inviteBtn?.addEventListener('click', () => {
    inviteCodeDisplay.value = roomInfo?.inviteCode || '';
    inviteModal.style.display = 'flex';
  });
  
  // Odadan ayrıl butonu
  leaveRoomBtn?.addEventListener('click', () => {
    if (confirm('Bu odadan ayrılmak istediğinize emin misiniz?')) {
      socket.emit('leaveRoom');
      window.location.href = '/room.html';
    }
  });
  
  // Davet kodu kopyala butonu
  copyInviteBtn?.addEventListener('click', () => {
    inviteCodeDisplay.select();
    document.execCommand('copy');
    
    const originalText = copyInviteBtn.innerHTML;
    copyInviteBtn.innerHTML = '<i class="fas fa-check"></i> Kopyalandı!';
    
    setTimeout(() => {
      copyInviteBtn.innerHTML = originalText;
    }, 2000);
  });
  
  // Zar atma butonları
  diceButtons.forEach(button => {
    button.addEventListener('click', () => {
      const sides = parseInt(button.getAttribute('data-sides'));
      rollDice(sides);
    });
  });
  
  // Mesaj gönderme
  sendMessageBtn?.addEventListener('click', sendMessage);
  chatInput?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  });
  
  // Modal kapatma butonları
  document.querySelectorAll('.modal .close').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
      });
    });
  });
  
  // Pencere kapatıldığında
  window.addEventListener('beforeunload', () => {
    if (socket.connected) {
      socket.emit('leaveRoom');
    }
  });
}

// Oda bilgilerini güncelle
function updateRoomInfo() {
  if (!roomInfo) return;
  
  // Oda adını güncelle
  roomNameElement.textContent = roomInfo.name;
  
  // Oyuncu listesini güncelle
  updatePlayerList(roomInfo.players);
}

// Oyuncu listesini güncelle
function updatePlayerList(players) {
  playerListElement.innerHTML = '';
  
  players.forEach(player => {
    const playerElement = document.createElement('div');
    playerElement.className = 'player-badge';
    playerElement.innerHTML = `
      <span class="status"></span>
      ${player.name || 'Oyuncu'}
      ${player.isDungeonMaster ? '<span class="dm-badge">DM</span>' : ''}
    `;
    
    playerListElement.appendChild(playerElement);
  });
}

// Karakter sayfasını yükle
function loadCharacterSheet() {
  // Sunucudan karakter verilerini al
  socket.emit('getCharacterSheet', (character) => {
    if (character) {
      characterData = character;
      renderCharacterSheet(character);
    } else {
      // Karakter sayfası yoksa varsayılan bir karakter oluştur
      characterData = {
        name: 'Yeni Karakter',
        class: 'Savaşçı',
        level: 1,
        race: 'İnsan',
        background: 'Asker',
        alignment: 'Nötr İyi',
        experience: 0,
        abilities: {
          strength: 10,
          dexterity: 10,
          constitution: 10,
          intelligence: 10,
          wisdom: 10,
          charisma: 10
        },
        hitPoints: {
          current: 10,
          max: 10,
          temp: 0
        },
        skills: [],
        inventory: []
      };
      
      renderCharacterSheet(characterData);
    }
  });
}

// Karakter sayfasını render et
function renderCharacterSheet(character) {
  if (!character || !characterSheetElement) return;
  
  characterSheetElement.innerHTML = `
    <div class="character-sheet">
      <div class="character-header">
        <div class="character-avatar">
          ${character.image ? 
            `<img src="${character.image}" alt="${character.name}">` : 
            '<i class="fas fa-user"></i>'
          }
        </div>
        <div class="character-info">
          <h4>${character.name || 'İsimsiz Karakter'}</h4>
          <div>${character.race || 'Irk'} • Seviye ${character.level || 1} ${character.class || 'Sınıf'}</div>
        </div>
      </div>
      
      <div class="character-details">
        <div class="character-detail">
          <span>Can Puanı</span>
          <span>${character.hitPoints?.current || 0} / ${character.hitPoints?.max || 0}</span>
        </div>
        <div class="character-detail">
          <span>Deneyim</span>
          <span>${character.experience || 0} XP</span>
        </div>
        <div class="character-detail">
          <span>Irk</span>
          <span>${character.race || '-'}</span>
        </div>
        <div class="character-detail">
          <span>Geçmiş</span>
          <span>${character.background || '-'}</span>
        </div>
      </div>
    </div>
    <button id="editCharacterBtn" class="btn btn-primary">
      <i class="fas fa-user-edit"></i> Karakteri Düzenle
    </button>`;
  
  // Düzenle butonuna event listener ekle
  document.getElementById('editCharacterBtn')?.addEventListener('click', openCharacterEditor);
}

// Karakter düzenleyiciyi aç
function openCharacterEditor() {
  // Karakter düzenleme formunu oluştur
  const formHtml = `
    <form id="characterForm">
      <div class="form-group">
        <label for="charName">Karakter Adı</label>
        <input type="text" id="charName" value="${characterData.name || ''}" required>
      </div>
      
      <div class="form-row">
        <div class="form-group">
          <label for="charClass">Sınıf</label>
          <input type="text" id="charClass" value="${characterData.class || ''}" required>
        </div>
        <div class="form-group">
          <label for="charLevel">Seviye</label>
          <input type="number" id="charLevel" min="1" max="20" value="${characterData.level || 1}" required>
        </div>
      </div>
      
      <div class="form-group">
        <label for="charRace">Irk</label>
        <input type="text" id="charRace" value="${characterData.race || ''}" required>
      </div>
      
      <div class="form-group">
        <label for="charBackground">Geçmiş</label>
        <input type="text" id="charBackground" value="${characterData.background || ''}">
      </div>
      
      <h4>Yetenek Puanları</h4>
      <div class="ability-scores">
        ${Object.entries(characterData.abilities || {}).map(([ability, value]) => `
          <div class="form-group">
            <label for="ability-${ability}">${ability.charAt(0).toUpperCase() + ability.slice(1)}</label>
            <input type="number" id="ability-${ability}" value="${value}" min="1" max="30">
          </div>
        `).join('')}
      </div>
      
      <div class="form-actions">
        <button type="button" id="cancelEdit" class="btn btn-secondary">İptal</button>
        <button type="submit" class="btn btn-primary">Kaydet</button>
      </div>
    </form>`;
  
  document.getElementById('characterForm').innerHTML = formHtml;
  
  // Form submit işlemi
  document.getElementById('characterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    saveCharacter();
  });
  
  // İptal butonu
  document.getElementById('cancelEdit')?.addEventListener('click', () => {
    characterModal.style.display = 'none';
  });
  
  // Modalı göster
  characterModal.style.display = 'flex';
}

// Karakteri kaydet
function saveCharacter() {
  const updatedCharacter = {
    ...characterData,
    name: document.getElementById('charName').value,
    class: document.getElementById('charClass').value,
    level: parseInt(document.getElementById('charLevel').value),
    race: document.getElementById('charRace').value,
    background: document.getElementById('charBackground').value,
    abilities: {
      strength: parseInt(document.getElementById('ability-strength').value) || 10,
      dexterity: parseInt(document.getElementById('ability-dexterity').value) || 10,
      constitution: parseInt(document.getElementById('ability-constitution').value) || 10,
      intelligence: parseInt(document.getElementById('ability-intelligence').value) || 10,
      wisdom: parseInt(document.getElementById('ability-wisdom').value) || 10,
      charisma: parseInt(document.getElementById('ability-charisma').value) || 10
    }
  };
  
  // Sunucuya kaydet
  socket.emit('updateCharacterSheet', updatedCharacter, (success) => {
    if (success) {
      characterData = updatedCharacter;
      renderCharacterSheet(characterData);
      characterModal.style.display = 'none';
      
      // Başarı mesajı göster
      addSystemMessage('Karakter bilgileriniz güncellendi.');
    } else {
      alert('Karakter kaydedilirken bir hata oluştu.');
    }
  });
}

// Zar at
function rollDice(sides) {
  const result = Math.floor(Math.random() * sides) + 1;
  
  // Sonucu göster
  diceValue.textContent = result;
  diceType.textContent = `D${sides} zarı atıldı`;
  
  // Animasyon efekti
  diceResult.classList.remove('rolled');
  void diceResult.offsetWidth; // Trigger reflow
  diceResult.classList.add('rolled');
  
  // Sunucuya bildir
  socket.emit('rollDice', { sides, result });
  
  // Sohbete ekle
  addChatMessage({
    type: 'dice',
    player: currentPlayer,
    content: {
      sides,
      result
    },
    timestamp: new Date()
  });
}

// Mesaj gönder
function sendMessage() {
  const message = chatInput.value.trim();
  if (!message) return;
  
  // Sunucuya gönder
  socket.emit('chatMessage', {
    type: 'message',
    content: message,
    timestamp: new Date()
  });
  
  // Input'u temizle
  chatInput.value = '';
}

// Sohbet mesajı ekle
function addChatMessage(message) {
  const messageElement = document.createElement('div');
  messageElement.className = `message ${message.type === 'dice' ? 'dice-roll' : ''}`;
  
  if (message.type === 'dice') {
    messageElement.innerHTML = `
      <span class="sender">${message.player?.name || 'Bilinmeyen'}</span>
      <span>zar attı: <strong>${message.content.result}</strong> (d${message.content.sides})</span>
      <span class="time">${formatTime(message.timestamp)}</span>
    `;
  } else {
    messageElement.innerHTML = `
      <span class="sender">${message.player?.name || 'Bilinmeyen'}:</span>
      <span>${message.content}</span>
      <span class="time">${formatTime(message.timestamp)}</span>
    `;
  }
  
  chatMessages.appendChild(messageElement);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Sistem mesajı ekle
function addSystemMessage(message) {
  const messageElement = document.createElement('div');
  messageElement.className = 'system-message';
  messageElement.textContent = message;
  chatMessages.appendChild(messageElement);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Zamanı biçimlendir (HH:MM)
function formatTime(date) {
  if (!(date instanceof Date)) {
    date = new Date(date);
  }
  
  return date.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Socket event listener'ları
socket.on('playerJoined', (data) => {
  roomInfo.players = data.players;
  updatePlayerList(roomInfo.players);
  addSystemMessage(`${data.player.name} oyuna katıldı.`);
});

socket.on('playerLeft', (data) => {
  roomInfo.players = data.players;
  updatePlayerList(roomInfo.players);
  addSystemMessage(`${data.playerName} odadan ayrıldı.`);
});

socket.on('roomUpdated', (updatedRoom) => {
  roomInfo = updatedRoom;
  updateRoomInfo();
});

socket.on('chatMessage', (message) => {
  addChatMessage(message);
});

socket.on('diceRolled', (data) => {
  // Eğer kendi zar atışınsa zaten gösterildi
  if (data.player.socketId === socket.id) return;
  
  addChatMessage({
    type: 'dice',
    player: data.player,
    content: {
      sides: data.sides,
      result: data.result
    },
    timestamp: new Date()
  });
});

socket.on('error', (error) => {
  console.error('Hata:', error);
  alert(error.message || 'Bir hata oluştu.');
});

socket.on('disconnect', () => {
  addSystemMessage('Sunucuyla bağlantı kesildi. Yeniden bağlanılıyor...');
});

socket.on('reconnect', () => {
  addSystemMessage('Sunucuya yeniden bağlanıldı.');
  // Odaya tekrar katıl
  socket.emit('rejoinRoom', { roomId }, (response) => {
    if (response.success) {
      roomInfo = response.room;
      currentPlayer = response.player;
      updateRoomInfo();
    }
  });
});
