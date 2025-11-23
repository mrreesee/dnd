// DOM elementlerini seç
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendButton = document.getElementById('sendMessage');
const diceResult = document.getElementById('diceResult');

// Zar butonlarını seç
const rollButtons = {
  d4: document.getElementById('rollD4'),
  d6: document.getElementById('rollD6'),
  d8: document.getElementById('rollD8'),
  d10: document.getElementById('rollD10'),
  d12: document.getElementById('rollD12'),
  d20: document.getElementById('rollD20')
};

// Socket.io bağlantısı
const socket = io();

// Zar atma fonksiyonu
function rollDice(sides) {
  // Animasyon ekle
  diceResult.classList.add('rolling');
  
  // Sunucuya zar atma isteği gönder
  socket.emit('rollDice', { sides });
  
  // Animasyonu kaldır
  setTimeout(() => {
    diceResult.classList.remove('rolling');
  }, 500);
}

// Mesaj gönderme fonksiyonu
function sendMessage() {
  const message = chatInput.value.trim();
  if (message) {
    // Kullanıcı mesajını ekrana ekle
    addMessage('Siz', message, 'user-message');
    
    // Sunucuya mesajı gönder
    socket.emit('aiPrompt', { prompt: message });
    
    // Input alanını temizle
    chatInput.value = '';
  }
}

// Mesaj ekleme fonksiyonu
function addMessage(sender, message, className = '') {
  const messageDiv = document.createElement('div');
  messageDiv.classList.add('message');
  if (className) messageDiv.classList.add(className);
  
  // Eğer mesaj çok uzunsa parçalara böl
  const maxLength = 50;
  if (message.length > maxLength) {
    const parts = [];
    for (let i = 0; i < message.length; i += maxLength) {
      parts.push(message.substring(i, i + maxLength));
    }
    messageDiv.innerHTML = `<strong>${sender}:</strong> ${parts.join('<br>')}`;
  } else {
    messageDiv.innerHTML = `<strong>${sender}:</strong> ${message}`;
  }
  
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Event listener'ları ekle
sendButton.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') sendMessage();
});

// Zar butonlarına event listener ekle
Object.entries(rollButtons).forEach(([diceType, button]) => {
  if (button) {
    button.addEventListener('click', () => {
      const sides = parseInt(diceType.substring(1));
      rollDice(sides);
    });
  }
});

// Socket.io event listener'ları
socket.on('diceResult', (data) => {
  const { result, sides } = data;
  const resultText = `🎲 d${sides} zarı attınız: ${result} ${result === 20 && sides === 20 ? '🎯 Kritik!' : ''}${result === 1 && sides === 20 ? ' 💥 Kritik Başarısızlık!' : ''}`;
  diceResult.textContent = resultText;
  
  // Sohbet kısmına da ekleyelim
  addMessage('Sistem', resultText, 'ai-message');
});

socket.on('aiResponse', (data) => {
  addMessage('Dungeon Master', data.response, 'ai-message');
});

socket.on('aiError', (error) => {
  console.error('AI Hatası:', error);
  addMessage('Sistem', 'AI ile iletişim kurulurken bir hata oluştu. Lütfen tekrar deneyin.', 'ai-message');
});

// Sayfa yüklendiğinde hoşgeldin mesajı
document.addEventListener('DOMContentLoaded', () => {
  addMessage('Sistem', 'Dungeon Master ile sohbete başlayabilirsiniz. Sorular sorabilir veya zar atabilirsiniz.', 'ai-message');
});
