import { Database } from './db.js';
import { Utils } from './utils.js';
import { UI } from './ui.js';

export const Backup = {
  async create() {
    try {
      const data = await Database.exportAll();
      const exportData = {
        version: '3.0',
        timestamp: new Date().toISOString(),
        ...data
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      const date = new Date().toISOString().slice(0, 10);
      a.download = `invge-backup-${date}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      UI.addSystemMessage('Резервная копия (JSON) создана');
      return true;
    } catch (error) {
      console.error('Backup error:', error);
      UI.addSystemMessage('Ошибка создания бэкапа', 'error');
      return false;
    }
  },

  promptRestore(file) {
    UI.showModal({
      title: 'Восстановление данных',
      body: `<p>Выбран файл: <strong>${Utils.escapeHtml(file.name)}</strong></p>
        <p>Как обработать данные?</p>
        <ul style="margin: 10px 0; padding-left: 20px; color: #aaa; font-size: 12px; line-height: 1.5;">
          <li><strong>Слияние (Merge):</strong> добавит новые записи и обновит измененные (по дате), не удаляя текущие данные. <em>(Рекомендуется для синхронизации ПК и телефона)</em></li>
          <li><strong>Полная замена:</strong> удалит всё на этом устройстве и запишет данные из файла.</li>
        </ul>`,
      actions: [
        { text: 'Отмена', action: 'close', style: 'danger' },
        { text: 'Слияние (Merge)', action: 'do_merge', style: 'primary', params: { file } },
        { text: 'Полная замена', action: 'do_overwrite', params: { file } }
      ]
    });
  },

  async doMerge(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.version || !data.items) throw new Error('Неверный формат файла');

      await Database.mergeData(data);
      UI.hideModal();
      UI.addSystemMessage('Данные успешно объединены (Merge)');
      await UI.renderLogs();
      await UI.renderActions();
    } catch (error) {
      console.error('Merge error:', error);
      UI.addSystemMessage('Ошибка слияния: неверный формат', 'error');
      UI.hideModal();
    }
  },

  async doOverwrite(file) {
    if (!confirm('ВНИМАНИЕ: Это удалит ВСЕ текущие данные на этом устройстве и заменит их данными из файла. Продолжить?')) {
      return;
    }
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!data.version || !data.items) throw new Error('Неверный формат');

      await Database.importAll(data);
      UI.hideModal();
      UI.addSystemMessage('Данные полностью заменены');
      await UI.renderLogs();
      await UI.renderActions();
    } catch (error) {
      console.error('Overwrite error:', error);
      UI.addSystemMessage('Ошибка замены данных', 'error');
      UI.hideModal();
    }
  },

  async exportToCSV() {
    try {
      const items = await Database.getAllItems();
      const categories = await Database.getAllCategories();
      const locations = await Database.getAllLocations();

      const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
      const locMap = Object.fromEntries(locations.map(l => [l.id, l.name]));

      let csvContent = '\uFEFF"Название";"Количество";"Категория";"Локация";"Последнее обновление"\n';

      items.forEach(item => {
        const name = `"${String(item.name || '').replace(/"/g, '""')}"`;
        const qty = item.quantity || 0;
        const cat = `"${String(catMap[item.categoryId] || 'Не указано').replace(/"/g, '""')}"`;
        const loc = `"${String(locMap[item.locationId] || 'Не указано').replace(/"/g, '""')}"`;
        const date = `"${Utils.formatDateTime(item.updatedAt)}"`;
        csvContent += `${name};${qty};${cat};${loc};${date}\n`;
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      a.download = `invge-ostatki-${dateStr}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      UI.addSystemMessage('Отчет CSV создан (совместим с Excel)');
    } catch (error) {
      console.error('CSV export error:', error);
      UI.addSystemMessage('Ошибка экспорта отчета', 'error');
    }
  },

  async checkDailyBackup() {
    const lastBackup = localStorage.getItem('invge_last_backup');
    const today = new Date().toDateString();
    if (lastBackup !== today) {
      await this.create();
      localStorage.setItem('invge_last_backup', today);
      UI.addSystemMessage('Автоматический ежедневный бэкап создан');
    }
  }
};
