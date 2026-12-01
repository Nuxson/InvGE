const Backup = {
  async create() {
    try {
      const data = await Database.exportAll();
      const exportData = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        ...data
      };
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      const date = new Date().toISOString().slice(0, 10);
      a.download = `backup-${date}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
      UI.setUserInfo && UI.addSystemMessage('Backup создан');
      return true;
    } catch (error) {
      console.error('Backup error:', error);
      UI.addSystemMessage('Ошибка backup', 'error');
      return false;
    }
  },
  
  async restore(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (!data.items && !data.users) {
        throw new Error('Неверный формат');
      }
      
      await Database.importAll(data);
      UI.addSystemMessage('Данные восстановлены');
      await UI.renderLogs();
      await UI.renderActions();
      return true;
    } catch (error) {
      console.error('Restore error:', error);
      UI.addSystemMessage('Ошибка восстановления', 'error');
      return false;
    }
  },
  
  async checkDailyBackup() {
    const lastBackup = localStorage.getItem('lastBackupDate');
    const today = new Date().toDateString();
    
    if (lastBackup !== today) {
      await this.create();
      localStorage.setItem('lastBackupDate', today);
      UI.addSystemMessage('Автоматический backup создан');
    }
  }
};