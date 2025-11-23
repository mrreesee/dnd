// Socket bağlantısı
const socket = io('http://localhost:3000', {
  transports: ['websocket'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000
});
// DOM elementleri
const roomNameInput = document.getElementById('roomName');
const roomPasswordInput = document.getElementById('roomPassword');
const maxPlayersSelect = document.getElementById('maxPlayers');
const createRoomBtn = document.getElementById('createRoomBtn');
const roomList = document.getElementById('roomList');
const roomSearch = document.getElementById('roomSearch');
const refreshRoomsBtn = document.getElementById('refreshRooms');
const inviteModal = document.getElementById('inviteModal');
const passwordModal = document.getElementById('passwordModal');
const inviteCodeInput = document.getElementById('inviteCode');
const joinWithCodeBtn = document.getElementById('joinWithCodeBtn');
const roomPasswordModalInput = document.getElementById('roomPasswordInput');
const joinRoomBtn = document.getElementById('joinRoomBtn');

let selectedRoomId = null;

// Modal işlemleri
const modals = document.querySelectorAll('.modal');
const closeButtons = document.querySelectorAll('.close');

closeButtons.forEach(button => {
  button.addEventListener('click', () => {
    modals.forEach(modal => {
      modal.style.display = 'none';
    });
  });
});

window.addEventListener('click', (e) => {
  modals.forEach(modal => {
    if (e.target === modal) {
      modal.style.display = 'none';
    }
  });
});

// Oda oluşturma
createRoomBtn.addEventListener('click', () => {
  const roomName = roomNameInput.value.trim();
  const password = roomPasswordInput.value;
  const maxPlayers = parseInt(maxPlayersSelect.value);
  
  if (!roomName) {
    alert('Lütfen bir oda adı girin.');
    return;
  }
  
  socket.emit('createRoom', {
    roomName,
    password,
    maxPlayers
  });
});

// Odaya katılma (şifreli)
function joinRoom(roomId, password = '') {
  socket.emit('joinRoom', { roomId, password }, (response) => {
    if (response.success) {
      // Başarılı bir şekilde odaya katıldı, oyun sayfasına yönlendir
      window.location.href = `/game.html?room=${roomId}`;
    } else {
      alert(response.error || 'Odaya katılırken bir hata oluştu.');
    }
  });
}

// Davet kodu ile katılma
document.getElementById('joinWithCodeBtn').addEventListener('click', () => {
  const inviteCode = inviteCodeInput.value.trim().toUpperCase();
  
  if (!inviteCode) {
    alert('Lütfen bir davet kodu girin.');
    return;
  }
  
  socket.emit('joinWithInviteCode', { inviteCode }, (response) => {
    if (response.success) {
      window.location.href = `/game.html?room=${response.room.id}`;
    } else {
      alert(response.error || 'Geçersiz davet kodu.');
    }
  });
});

// Oda listesini güncelle
function updateRoomList(rooms) {
  if (rooms.length === 0) {
    roomList.innerHTML = '<div class="empty-state">Aktif oda bulunamadı. İlk odayı siz oluşturun!</div>';
    return;
  }
  
  roomList.innerHTML = '';
  
  rooms.forEach(room => {
    const roomElement = document.createElement('div');
    roomElement.className = 'room-card';
    roomElement.innerHTML = `
      <div class="room-header">
        <div class="room-name">${room.name}</div>
        ${room.hasPassword ? '<span class="room-lock">🔒</span>' : ''}
      </div>
      <div class="room-details">
        <div class="room-players">
          <span class="player-count">${room.playerCount}/${room.maxPlayers}</span> Oyuncu
        </div>
        <div class="room-created">
          ${new Date(room.createdAt).toLocaleString()}
        </div>
      </div>
      <div class="room-actions">
        <button class="btn btn-primary join-room-btn" data-room-id="${room.id}" data-has-password="${room.hasPassword}">
          Katıl
        </button>
        <button class="btn btn-secondary copy-invite-btn" data-invite-code="${room.inviteCode}">
          Davet Kodu
        </button>
      </div>
    `;
    
    roomList.appendChild(roomElement);
  });
  
  // Katıl butonlarına event listener ekle
  document.querySelectorAll('.join-room-btn').forEach(button => {
    button.addEventListener('click', (e) => {
      const roomId = e.target.getAttribute('data-room-id');
      const hasPassword = e.target.getAttribute('data-has-password') === 'true';
      
      selectedRoomId = roomId;
      
      if (hasPassword) {
        // Şifre istenecek
        roomPasswordModalInput.value = '';
        passwordModal.style.display = 'flex';
      } else {
        // Direkt katıl
        joinRoom(roomId);
      }
    });
  });
  
  // Davet kodu kopyalama butonları
  document.querySelectorAll('.copy-invite-btn').forEach(button => {
    button.addEventListener('click', (e) => {
      const inviteCode = e.target.getAttribute('data-invite-code');
      navigator.clipboard.writeText(inviteCode).then(() => {
        const originalText = e.target.textContent;
        e.target.textContent = 'Kopyalandı!';
        e.target.classList.add('btn-success');
        
        setTimeout(() => {
          e.target.textContent = originalText;
          e.target.classList.remove('btn-success');
        }, 2000);
      }).catch(err => {
        console.error('Kopyalama başarısız:', err);
        alert('Davet kodu kopyalanırken bir hata oluştu.');
      });
    });
  });
}

// Şifre ile odaya katılma butonu
joinRoomBtn.addEventListener('click', () => {
  if (!selectedRoomId) return;
  
  const password = roomPasswordModalInput.value;
  joinRoom(selectedRoomId, password);
});

// Oda ara
roomSearch.addEventListener('input', (e) => {
  const searchTerm = e.target.value.toLowerCase();
  const roomCards = document.querySelectorAll('.room-card');
  
  roomCards.forEach(card => {
    const roomName = card.querySelector('.room-name').textContent.toLowerCase();
    if (roomName.includes(searchTerm)) {
      card.style.display = 'flex';
    } else {
      card.style.display = 'none';
    }
  });
});

// Oda listesini yenile
refreshRoomsBtn.addEventListener('click', () => {
  socket.emit('getRoomList', (rooms) => {
    updateRoomList(rooms);
  });
});

// Davet kodu modalını aç
function openInviteModal() {
  inviteCodeInput.value = '';
  inviteModal.style.display = 'flex';
}

// Socket event listener'ları
socket.on('connect', () => {
  console.log('Sunucuya bağlandı:', socket.id);
  
  // Oda listesini al
  socket.emit('getRoomList', (rooms) => {
    updateRoomList(rooms);
  });
});

socket.on('roomCreated', (data) => {
  // Oda oluşturuldu, oyun sayfasına yönlendir
  window.location.href = `/game.html?room=${data.room.id}`;
});

socket.on('roomListUpdated', (rooms) => {
  updateRoomList(rooms);
});

// Hata mesajları
socket.on('createRoomResponse', (response) => {
  if (response.success) {
    console.log('Oda oluşturuldu:', response.room);
    window.location.href = `/game.html?room=${response.room.id}`;
  } else {
    console.error('Oda oluşturulamadı:', response.error);
    alert('Oda oluşturulamadı: ' + (response.error || 'Bilinmeyen hata'));
  }
});

// Sayfa yüklendiğinde odaları yükle
document.addEventListener('DOMContentLoaded', () => {
  // Davet kodu ile katıl butonu
  const inviteCodeBtn = document.createElement('button');
  inviteCodeBtn.className = 'btn btn-secondary';
  inviteCodeBtn.textContent = 'Davet Kodu ile Katıl';
  inviteCodeBtn.onclick = openInviteModal;
  
  document.querySelector('.room-filters').prepend(inviteCodeBtn);
});
