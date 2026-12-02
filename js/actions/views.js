import { Database } from '../db.js';
import { UI } from '../ui.js';
import { Utils } from '../utils.js';
import { Core } from './core.js';

export const Views = {
  // ===================== ПРОСМОТР СКЛАДА =====================
  async show_warehouse() {
    Core.currentState = 'view_warehouse';
    UI.renderActions();
    const items = await Database.getAllItems();
    const categories = await Database.getAllCategories();
    const locations = await Database.getAllLocations();
    const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
    const locMap = Object.fromEntries(locations.map(l => [l.id, l.name]));

    if (items.length === 0) {
      UI.addSystemMessage('Склад пуст');
      return;
    }

    const text = items.map(i =>
      `${i.name}: ${i.quantity} [${catMap[i.categoryId] || '-'} / ${locMap[i.locationId] || '-'}]`
    ).join('\n');
    UI.addSystemMessage(`Склад (${items.length} позиций):\n${text}`);
  },

  async view_item_details(params) {
    Core.context.selectedItemId = params.itemId;
    const item = await Database.getItem(params.itemId);
    if (!item) {
      UI.addSystemMessage('Предмет не найден', 'error');
      Core.currentState = 'view_warehouse';
      UI.renderActions();
      return;
    }
    const categories = await Database.getAllCategories();
    const locations = await Database.getAllLocations();
    const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
    const locMap = Object.fromEntries(locations.map(l => [l.id, l.name]));

    const logs = await Database.getItemLogs(params.itemId, 10);
    const logText = logs.length > 0
      ? '\nПоследние действия:\n' + logs.reverse().map(l =>
          `[${Utils.formatTime(l.timestamp)}] ${l.message}`
        ).join('\n')
      : '\nИстория пуста';

    UI.addSystemMessage(
      `${item.name}\n` +
      `Количество: ${item.quantity}\n` +
      `Категория: ${catMap[item.categoryId] || '-'}\n` +
      `Локация: ${locMap[item.locationId] || '-'}` +
      logText
    );

    Core.currentState = 'view_item_details';
    UI.renderActions();
  },

  // ===================== ПРОСМОТР ПОЛЬЗОВАТЕЛЕЙ =====================
  async show_user_list() {
    Core.currentState = 'view_user_list';
    UI.renderActions();
    const users = await Database.getAllUsers();
    UI.addSystemMessage(`Пользователи (${users.length}):\n${users.map(u => u.name).join('\n')}`);
  },

  async view_user_inventory(params) {
    Core.context.selectedUserId = params.userId;
    Core.context.selectedUserName = params.userName;
    Core.currentState = 'view_user_inventory';
    UI.renderActions();

    const debts = await Database.getActiveDebtsByUser(params.userId);
    if (debts.length === 0) {
      UI.addSystemMessage(`${params.userName}: на руках ничего нет`);
      return;
    }

    const lines = [];
    for (const d of debts) {
      const item = await Database.getItem(d.itemId);
      const from = await Database.getUser(d.fromUserId);
      lines.push(`${item.name} (${d.quantity}) — от ${from.name}`);
    }
    UI.addSystemMessage(`${params.userName} держит на руках:\n${lines.join('\n')}`);
  },

  async view_debt_details(params) {
    const debt = await Database.getDebt(params.debtId);
    if (!debt) {
      UI.addSystemMessage('Долг не найден', 'error');
      return;
    }
    const from = await Database.getUser(debt.fromUserId);
    const to = await Database.getUser(debt.toUserId);
    const item = await Database.getItem(debt.itemId);

    UI.addSystemMessage(
      `Долг #${debt.id}\n` +
      `Предмет: ${item.name}\n` +
      `Количество: ${debt.quantity}\n` +
      `От: ${from.name}\n` +
      `Кому: ${to.name}\n` +
      `Дата: ${Utils.formatDateTime(debt.timestamp)}\n` +
      `Статус: ${debt.status === 'active' ? 'Активен' : 'Возвращён'}`
    );

    Core.currentState = 'view_debt_details';
    UI.renderActions();
  },

  async show_user_inventory_back() {
    Core.currentState = 'view_user_inventory';
    UI.renderActions();
  },

  // ===================== ПРОЧИЕ ПРОСМОТРЫ =====================
  async show_stock() {
    const items = await Database.getAllItems();
    const categories = await Database.getAllCategories();
    const locations = await Database.getAllLocations();
    if (items.length === 0) { UI.addSystemMessage('Список пуст'); return; }
    const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
    const locMap = Object.fromEntries(locations.map(l => [l.id, l.name]));
    const text = items.map(i =>
      `${i.name}: ${i.quantity} [${catMap[i.categoryId] || '-'} / ${locMap[i.locationId] || '-'}]`
    ).join('\n');
    UI.addSystemMessage(text);
  },

  async show_history() {
    const logs = await Database.getRecentLogs(20);
    if (logs.length === 0) { UI.addSystemMessage('История пуста'); return; }
    const text = logs.reverse().map(l => `[${Utils.formatTime(l.timestamp)}] ${l.message}`).join('\n');
    UI.addSystemMessage(text);
  },

  async show_all_debts() {
    const debts = await Database.getActiveDebts();
    if (debts.length === 0) { UI.addSystemMessage('Активных долгов нет'); return; }
    const lines = [];
    for (const d of debts) {
      const from = await Database.getUser(d.fromUserId);
      const to = await Database.getUser(d.toUserId);
      const item = await Database.getItem(d.itemId);
      lines.push(`#${d.id} ${item.name} (${d.quantity}) — ${to.name} должен ${from.name}`);
    }
    UI.addSystemMessage('Активные долги:\n' + lines.join('\n'));
  },

  async show_my_debts() {
    const user = await Core.getCurrentUser();
    const debts = await Database.getActiveDebtsByUser(user.id);
    if (debts.length === 0) { UI.addSystemMessage('У тебя нет активных долгов'); return; }
    const lines = [];
    for (const d of debts) {
      const from = await Database.getUser(d.fromUserId);
      const item = await Database.getItem(d.itemId);
      lines.push(`#${d.id} ${item.name} (${d.quantity}) — должен ${from.name}`);
    }
    UI.addSystemMessage('Твои долги:\n' + lines.join('\n'));
  }
};
