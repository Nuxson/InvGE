import { Database } from './db.js';
import { SeedData } from '../data/seed.js';
import { Actions } from './actions/index.js';
import { UI } from './ui.js';
import { Backup } from './backup.js';

export const App = {
  async init() {
    Database.init();
    await SeedData.init();
    UI.init();

    // ГАРАНТИРОВАННО выбираем пользователя
    const users = await Database.getAllUsers();
    if (users.length > 0) {
      await this.selectUser(users[0].id);
    } else {
      // Если пользователей нет — создаём дефолтного
      const id = await Database.addUser('Администратор', 'admin');
      await this.selectUser(id);
    }

    await Backup.checkDailyBackup();
    await UI.renderLogs();
    await UI.renderActions();

    this.bindEvents();
  },

  async selectUser(userId) {
    Actions.setCurrentUser(userId);
    const user = await Actions.getCurrentUser();
    if (!user) {
      UI.setUserInfo('Неизвестный пользователь');
      return;
    }
    const roleNames = { admin: 'админ', keeper: 'кладовщик', user: 'пользователь' };
    UI.setUserInfo(`${user.name} [${roleNames[user.role] || user.role}]`);
  },

  async showUserSwitcher() {
    const users = await Database.getAllUsers();
    UI.showModal({
      title: 'Выбор пользователя',
      body: users.map(u => {
        const roleNames = { admin: 'админ', keeper: 'кладовщик', user: 'пользователь' };
        const isCurrent = u.id === Actions.currentUserId;
        return `
          <div class="list-item" style="cursor: pointer; ${isCurrent ? 'background: #1a2a3a;' : ''}"
               onclick="window.App.switchToUser('${u.id}')">
            <span>${u.name} [${roleNames[u.role] || u.role}] ${isCurrent ? '— текущий' : ''}</span>
          </div>
        `;
      }).join(''),
      actions: [{ text: 'Закрыть', action: 'close' }]
    });
  },

  async switchToUser(userId) {
    await this.selectUser(userId);
    UI.hideModal();
    Actions.resetState();
    await UI.renderActions();
    const user = await Actions.getCurrentUser();
    UI.addSystemMessage(`Переключен на: ${user.name}`);
  },

  bindEvents() {
    UI.elements.btnBackup.onclick = () => Backup.create();

    UI.elements.btnRestore.onclick = () => UI.elements.fileInput.click();
    UI.elements.fileInput.onchange = async (e) => {
      if (e.target.files[0]) {
        Backup.promptRestore(e.target.files[0]);
      }
    };

    UI.elements.btnExportCsv.onclick = () => Backup.exportToCSV();
    UI.elements.btnSwitchUser.onclick = () => this.showUserSwitcher();
  }
};

window.App = App;

document.addEventListener('DOMContentLoaded', () => App.init());
