import { nanoid } from 'nanoid';

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
});

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

export const Utils = {
  formatTime: (date) => timeFormatter.format(new Date(date)),
  formatDate: (date) => dateFormatter.format(new Date(date)),
  formatDateTime: (date) => dateTimeFormatter.format(new Date(date)),

  escapeHtml: (text) => {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
  },

  parseNumber: (text) => {
    const num = parseInt(text, 10);
    return isNaN(num) ? 0 : num;
  },

  normalizeText: (text) => String(text).toLowerCase().trim(),

  generateId: () => nanoid()
};
