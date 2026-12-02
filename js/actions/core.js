import { Database } from '../db.js';
import { Monitor } from '../monitor.js';

export const Core = {
  currentState: 'main',
  context: {},
  currentUserId: null,

  setCurrentUser(userId) { this.currentUserId = userId; },

  async getCurrentUser() {
    if (!this.currentUserId) {
      const users = await Database.getAllUsers();
      if (users.length > 0) {
        this.currentUserId = users[0].id;
      } else {
        return null;
      }
    }
    return await Database.getUser(this.currentUserId);
  },

  async canPerform(action) {
    const user = await this.getCurrentUser();
    if (!user) return false;
    const permissions = {
      admin: ['take', 'add', 'transfer', 'move', 'return', 'manage_items', 'manage_categories', 'manage_locations', 'manage_users', 'view_all', 'view_warehouse', 'view_users'],
      keeper: ['take', 'add', 'transfer', 'move', 'return', 'view_all', 'view_warehouse', 'view_users'],
      user: ['take', 'return', 'view_own', 'view_warehouse', 'view_users']
    };
    return permissions[user.role]?.includes(action) || false;
  },

  resetState() {
    this.currentState = 'main';
    this.context = {};
  },

  async execute(action, params = {}) {
    Monitor.log('EXECUTE', `Выполнение действия: ${action}`, params);
    try {
      const handler = this._handlers[action] || this[action];
      if (typeof handler === 'function') {
        await handler.call(this, params);
        Monitor.logActionExecution(action, params, true);
      } else {
        Monitor.logActionExecution(action, params, false, new Error('Действие не найдено'));
        console.error('Неизвестное действие:', action);
      }
    } catch (error) {
      Monitor.logActionExecution(action, params, false, error);
      const { UI } = await import('../ui.js');
      UI.addSystemMessage(`Ошибка: ${error.message}`, 'error');
    }
  },

  async getActions() {
    const stateFunc = this._states[this.currentState];
    if (!stateFunc) return [];
    const result = stateFunc.call(this);
    return result instanceof Promise ? await result : result;
  },

  _states: {},
  _handlers: {}
};
