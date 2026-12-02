import { Database } from './db.js';
import { Actions } from './actions.js';
import { Utils } from './utils.js';

export const UI = {
  elements: {},

  init() {
    this.elements = {
      logFeed: document.getElementById('log-feed'),
      actionPanel: document.getElementById('action-panel'),
      btnBackup: document.getElementById('btn-backup'),
      btnRestore: document.getElementById('btn-restore'),
      btnExportCsv: document.getElementById('btn-export-csv'),
      fileInput: document.getElementById('file-input'),
      userInfo: document.getElementById('user-info'),
      btnSwitchUser: document.getElementById('btn-switch-user'),
      modal: document.getElementById('modal'),
      modalTitle: document.getElementById('modal-title'),
      modalBody: document.getElementById('modal-body'),
      modalActions: document.getElementById('modal-actions')
    };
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

    if (actions.length === 0) return;

    for (const act of actions) {
      const button = document.createElement('button');
      button.className = `action-btn ${act.style || ''}`;
      button.textContent = act.text;
      button.onclick = () => Actions.execute(act.action, act.params || {});
      this.elements.actionPanel.appendChild(button);
    }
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
        if (act.action === 'close') {
          this.hideModal();
        } else {
          Actions.execute(act.action, act.params || {});
        }
      };
      this.elements.modalActions.appendChild(btn);
    });

    this.elements.modal.classList.remove('hidden');

    if (config.onOpen) config.onOpen();
  },

  hideModal() {
    this.elements.modal.classList.add('hidden');
  }
};
