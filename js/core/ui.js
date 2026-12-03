import { Database } from './db.js';
import { Actions } from './actions/index.js';
import { Utils } from './utils.js';
import { Monitor } from './monitor.js';

export const UI = {
  elements: {},

  init() {
    this.elements = {
      logFeed: document.getElementById('log-feed'),
      actionPanel: document.getElementById('action-panel'),
      btnBackup: document.getElementById('btn-backup'),
      btnRestore: document.getElementById('btn-restore'),
      btnExportCsv: document.getElementById('btn-export-csv'),
      btnMonitor: document.getElementById('btn-monitor'),
      fileInput: document.getElementById('file-input'),
      userInfo: document.getElementById('user-info'),
      btnSwitchUser: document.getElementById('btn-switch-user'),
      modal: document.getElementById('modal'),
      modalTitle: document.getElementById('modal-title'),
      modalBody: document.getElementById('modal-body'),
      modalActions: document.getElementById('modal-actions')
    };

    Monitor.init();
  },

  async renderLogs() {
    const logs = await Database.getRecentLogs(200);
    this.elements.logFeed.innerHTML = '';

    if (logs.length === 0) {
      this.elements.logFeed.innerHTML = '<div class="empty">Нет записей</div>';
      return;
    }

    logs.reverse().forEach(log => {
      const div = document.createElement('div');
      div.className = 'log-entry';
      if (log.logType) div.setAttribute('data-type', log.logType);
      div.innerHTML = `<span class="time">[${Utils.formatTime(log.timestamp)}]</span> ${Utils.escapeHtml(log.message)}`;
      this.elements.logFeed.appendChild(div);
    });

    this.elements.logFeed.scrollTop = this.elements.logFeed.scrollHeight;
  },

  async renderActions() {
    const actions = await Actions.getActions();
    this.elements.actionPanel.innerHTML = '';

    if (actions.length === 0) {
      Monitor.log('WARNING', 'Нет кнопок для отображения');
      return;
    }

    // Валидация кнопок перед рендером
    actions.forEach(btn => {
      if (!Monitor.validateButton(btn, 'renderActions')) {
        console.warn('Невалидная кнопка пропущена:', btn);
        return;
      }
    });

    for (const act of actions) {
      const button = document.createElement('button');
      button.className = `action-btn ${act.style || ''}`;
      button.textContent = act.text;

      // Обёртка клика с мониторингом
      button.onclick = () => {
        Monitor.logButtonClick(act.text, act.action, act.params);
        Actions.execute(act.action, act.params || {});
      };

      this.elements.actionPanel.appendChild(button);
    }

    // Валидация после рендера
    Monitor.validateRenderedButtons(actions, this.elements.actionPanel);
  },

  addSystemMessage(text, type = 'system') {
    const div = document.createElement('div');
    div.className = `log-entry ${type}`;
    div.innerHTML = `<span class="time">[${Utils.formatTime(new Date())}]</span> ${Utils.escapeHtml(text).replace(/\n/g, '<br>')}`;
    this.elements.logFeed.appendChild(div);
    this.elements.logFeed.scrollTop = this.elements.logFeed.scrollHeight;
  },

  setUserInfo(text) {
    this.elements.userInfo.textContent = text;
  },

  showModal(config) {
    this.elements.modalTitle.textContent = config.title;
    this.elements.modalBody.innerHTML = config.body;
    this.elements.modalActions.innerHTML = '';

    (config.actions || []).forEach(act => {
      const btn = document.createElement('button');
      btn.className = `btn ${act.style || ''}`;
      btn.textContent = act.text;
      btn.onclick = () => {
        Monitor.logButtonClick(act.text, act.action, act.params);
        if (act.action === 'close') {
          this.hideModal();
        } else {
          Actions.execute(act.action, act.params || {});
        }
      };
      this.elements.modalActions.appendChild(btn);
    });

    this.elements.modal.classList.remove('hidden');
    Monitor.log('MODAL', `Открыта модалка: ${config.title}`);

    if (config.onOpen) config.onOpen();
  },

  hideModal() {
    this.elements.modal.classList.add('hidden');
    Monitor.log('MODAL', 'Модалка закрыта');
  },

  // Показать логи мониторинга
  showMonitorLogs() {
    const logs = Monitor.getLogs();
    const reversed = [...logs].reverse();

    const html = reversed.map(log => {
      const time = Utils.formatTime(log.timestamp);
      const typeClass = log.type === 'ERROR' ? 'error' : log.type === 'WARNING' ? 'system' : '';
      return `
        <div class="list-item ${typeClass}" style="flex-direction: column; align-items: flex-start;">
          <div style="font-size: 11px; color: #666; margin-bottom: 4px;">[${time}] ${log.type}</div>
          <div style="font-size: 12px;">${Utils.escapeHtml(log.message)}</div>
          ${log.data && Object.keys(log.data).length > 0 ?
            `<div style="font-size: 10px; color: #555; margin-top: 4px; word-break: break-all;">${Utils.escapeHtml(JSON.stringify(log.data))}</div>`
            : ''}
        </div>
      `;
    }).join('');

    this.showModal({
      title: 'Логи мониторинга',
      body: html || '<div class="empty">Нет логов</div>',
      actions: [
        { text: 'Очистить', action: 'clear_monitor_logs', style: 'danger' },
        { text: 'Экспорт', action: 'export_monitor_logs' },
        { text: 'Закрыть', action: 'close' }
      ]
    });
  },

  clearMonitorLogs() {
    Monitor.clearLogs();
    this.hideModal();
    this.addSystemMessage('Логи мониторинга очищены');
  },

  exportMonitorLogs() {
    Monitor.exportLogs();
    this.addSystemMessage('Логи мониторинга экспортированы');
  }
};
