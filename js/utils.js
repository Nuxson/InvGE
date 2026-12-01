const Utils = {
  formatTime(date) {
    return new Date(date).toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  },
  
  formatDate(date) {
    return new Date(date).toLocaleDateString('ru-RU');
  },
  
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },
  
  parseNumber(text) {
    const num = parseInt(text);
    return isNaN(num) ? 0 : num;
  },
  
  normalizeText(text) {
    return text.toLowerCase().trim();
  },
  
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
};