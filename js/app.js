const App = {
  async init() {
    Database.init();
    await SeedData.init();
    UI.init();
    
    // Выбор пользователя по умолчанию
    const users = await Database.getAllUsers();
    if (users.length > 0) {
      await this.selectUser(users[0].id);
    }
    
    // Автоматический backup
    await Backup.checkDailyBackup();
    
    await UI.renderLogs();
    await UI.renderActions();
    
    this.bindEvents();
    
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(err => {
        console.log('SW:', err.message);
      });
    }
  },
  
  async selectUser(userId) {
    Actions.setCurrentUser(userId);
    const user = await Actions.getCurrentUser();
    const roleNames = { admin: 'админ', keeper: 'кладовщик', user: 'пользователь' };
    UI.setUserInfo(`${user.name} [${roleNames[user.role]}]`);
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
               onclick="App.switchToUser(${u.id})">
            <span>${Utils.escapeHtml(u.name)} [${roleNames[u.role]}] ${isCurrent ? '— текущий' : ''}</span>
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
        await Backup.restore(e.target.files[0]);
      }
    };
    
    UI.elements.btnSwitchUser.onclick = () => this.showUserSwitcher();
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());