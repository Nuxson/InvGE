import { Database } from '../db.js';
import { UI } from '../ui.js';
import { Core } from './core.js';

export const States = {
  main: async function() {
    const buttons = [];
    if (await Core.canPerform('view_warehouse')) buttons.push({ text: 'Склад', action: 'show_warehouse', style: 'primary' });
    if (await Core.canPerform('view_users')) buttons.push({ text: 'Пользователи', action: 'show_user_list', style: 'primary' });
    if (await Core.canPerform('take')) buttons.push({ text: 'Взять', action: 'show_items_take', style: 'primary' });
    if (await Core.canPerform('add')) buttons.push({ text: 'Положить', action: 'show_items_add', style: 'primary' });
    if (await Core.canPerform('transfer')) buttons.push({ text: 'Передать', action: 'show_items_transfer', style: 'primary' });
    if (await Core.canPerform('move')) buttons.push({ text: 'Переместить', action: 'show_items_move', style: 'primary' });
    if (await Core.canPerform('return')) buttons.push({ text: 'Вернуть', action: 'show_return_debts', style: 'primary' });
    buttons.push({ text: 'Остатки', action: 'show_stock' });
    buttons.push({ text: 'Долги', action: 'show_all_debts' });
    buttons.push({ text: 'Мои долги', action: 'show_my_debts' });
    buttons.push({ text: 'История', action: 'show_history' });
    if (await Core.canPerform('manage_items')) buttons.push({ text: 'Предметы', action: 'manage_items', style: 'admin' });
    if (await Core.canPerform('manage_categories')) buttons.push({ text: 'Категории', action: 'manage_categories', style: 'admin' });
    if (await Core.canPerform('manage_locations')) buttons.push({ text: 'Локации', action: 'manage_locations', style: 'admin' });
    if (await Core.canPerform('manage_users')) buttons.push({ text: 'Управление', action: 'manage_users', style: 'admin' });
    return buttons;
  },

  select_item_take: async function() {
    const items = Core.context.availableItems || [];
    if (items.length === 0) {
      UI.addSystemMessage('Нет предметов в наличии. Сначала добавьте предметы.');
      return [
        { text: 'Добавить предмет', action: 'add_new_item', style: 'primary' },
        { text: 'Назад', action: 'cancel', style: 'danger' }
      ];
    }
    return items.map(item => ({
      text: `${item.name} (${item.quantity})`,
      action: 'select_item_for_take',
      params: { itemId: item.id, itemName: item.name }
    }));
  },

  select_quantity_take: () => [
    { text: '1', action: 'take_quantity', params: { qty: 1 } },
    { text: '3', action: 'take_quantity', params: { qty: 3 } },
    { text: '5', action: 'take_quantity', params: { qty: 5 } },
    { text: '10', action: 'take_quantity', params: { qty: 10 } },
    { text: 'Отмена', action: 'cancel', style: 'danger' }
  ],

  select_item_add: async function() {
    const buttons = (Core.context.availableItems || []).map(item => ({
      text: item.name,
      action: 'select_item_for_add',
      params: { itemId: item.id, itemName: item.name }
    }));
    buttons.push({ text: 'Новый предмет', action: 'add_new_item', style: 'primary' });
    return buttons;
  },

  select_quantity_add: () => [
    { text: '1', action: 'add_quantity', params: { qty: 1 } },
    { text: '5', action: 'add_quantity', params: { qty: 5 } },
    { text: '10', action: 'add_quantity', params: { qty: 10 } },
    { text: '50', action: 'add_quantity', params: { qty: 50 } },
    { text: 'Отмена', action: 'cancel', style: 'danger' }
  ],

  select_item_transfer: async function() {
    const items = Core.context.availableItems || [];
    if (items.length === 0) {
      UI.addSystemMessage('Нет предметов для передачи. Сначала добавьте предметы.');
      return [
        { text: 'Добавить предмет', action: 'add_new_item', style: 'primary' },
        { text: 'Назад', action: 'cancel', style: 'danger' }
      ];
    }
    return items.map(item => ({
      text: `${item.name} (${item.quantity})`,
      action: 'select_item_for_transfer',
      params: { itemId: item.id, itemName: item.name }
    }));
  },

  select_quantity_transfer: () => [
    { text: '1', action: 'transfer_quantity', params: { qty: 1 } },
    { text: '3', action: 'transfer_quantity', params: { qty: 3 } },
    { text: '5', action: 'transfer_quantity', params: { qty: 5 } },
    { text: 'Отмена', action: 'cancel', style: 'danger' }
  ],

  select_recipient: async function() {
    const users = await Database.getAllUsers();
    const currentUser = await Core.getCurrentUser();
    const available = users.filter(u => u.id !== currentUser.id);
    if (available.length === 0) {
      UI.addSystemMessage('Нет других пользователей. Сначала создайте пользователей.');
      Core.resetState();
      return [{ text: 'Назад', action: 'cancel', style: 'danger' }];
    }
    return available.map(u => ({
      text: u.name,
      action: 'select_recipient_for_transfer',
      params: { userId: u.id, userName: u.name }
    }));
  },

  select_item_move: async function() {
    const items = Core.context.availableItems || [];
    if (items.length === 0) {
      UI.addSystemMessage('Нет предметов для перемещения. Сначала добавьте предметы.');
      return [
        { text: 'Добавить предмет', action: 'add_new_item', style: 'primary' },
        { text: 'Назад', action: 'cancel', style: 'danger' }
      ];
    }
    return items.map(item => ({
      text: `${item.name} (${item.quantity})`,
      action: 'select_item_for_move',
      params: { itemId: item.id, itemName: item.name }
    }));
  },

  select_quantity_move: () => [
    { text: '1', action: 'move_quantity', params: { qty: 1 } },
    { text: '5', action: 'move_quantity', params: { qty: 5 } },
    { text: '10', action: 'move_quantity', params: { qty: 10 } },
    { text: 'Все', action: 'move_quantity', params: { qty: 'all' } },
    { text: 'Отмена', action: 'cancel', style: 'danger' }
  ],

  select_location_to: async function() {
    const locations = await Database.getAllLocations();
    const item = await Database.getItem(Core.context.selectedItem.itemId);
    const available = locations.filter(l => l.id !== item.locationId);
    if (available.length === 0) {
      UI.addSystemMessage('Нет других локаций. Сначала создайте локации.');
      Core.resetState();
      return [{ text: 'Назад', action: 'cancel', style: 'danger' }];
    }
    return available.map(l => ({
      text: l.name,
      action: 'select_location_for_move',
      params: { locationId: l.id, locationName: l.name }
    }));
  },

  select_debt_to_return: async function() {
    const user = await Core.getCurrentUser();
    const debts = await Database.getActiveDebtsByUser(user.id);
    if (debts.length === 0) {
      UI.addSystemMessage('У тебя нет активных долгов');
      Core.resetState();
      return [{ text: 'Назад', action: 'cancel', style: 'danger' }];
    }
    const buttons = [];
    for (const d of debts) {
      const from = await Database.getUser(d.fromUserId);
      const item = await Database.getItem(d.itemId);
      buttons.push({
        text: `${item.name} (${d.quantity}) от ${from.name}`,
        action: 'select_debt_for_return',
        params: { debtId: d.id, quantity: d.quantity, itemName: item.name, fromName: from.name }
      });
    }
    buttons.push({ text: 'Отмена', action: 'cancel', style: 'danger' });
    return buttons;
  },

  confirm_return_quantity: function() {
    const debt = Core.context.selectedDebt;
    const buttons = [];
    for (let i = 1; i <= debt.quantity; i++) {
      buttons.push({ text: String(i), action: 'return_debt_quantity', params: { qty: i } });
    }
    buttons.push({ text: 'Отмена', action: 'cancel', style: 'danger' });
    return buttons;
  },

  // ===================== ПРОСМОТР СКЛАДА =====================
  view_warehouse: async function() {
    const items = await Database.getAllItems();
    if (items.length === 0) {
      UI.addSystemMessage('Склад пуст');
      return [{ text: 'Назад', action: 'cancel', style: 'danger' }];
    }
    const categories = await Database.getAllCategories();
    const locations = await Database.getAllLocations();
    const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
    const locMap = Object.fromEntries(locations.map(l => [l.id, l.name]));
    const buttons = items.map(item => ({
      text: `${item.name} (${item.quantity}) — ${locMap[item.locationId] || '-'}`,
      action: 'view_item_details',
      params: { itemId: item.id, itemName: item.name, quantity: item.quantity }
    }));
    buttons.push({ text: 'Назад', action: 'cancel', style: 'danger' });
    return buttons;
  },

  // ===================== ПРОСМОТР ПОЛЬЗОВАТЕЛЕЙ =====================
  view_user_list: async function() {
    const users = await Database.getAllUsers();
    const buttons = users.map(u => ({
      text: u.name,
      action: 'view_user_inventory',
      params: { userId: u.id, userName: u.name }
    }));
    buttons.push({ text: 'Назад', action: 'cancel', style: 'danger' });
    return buttons;
  },

  view_user_inventory: async function() {
    const userId = Core.context.selectedUserId;
    const userName = Core.context.selectedUserName;
    const debts = await Database.getActiveDebtsByUser(userId);
    if (debts.length === 0) {
      UI.addSystemMessage(`${userName}: на руках ничего нет`);
      return [{ text: 'Назад', action: 'show_user_list', style: 'danger' }];
    }
    const buttons = [];
    for (const d of debts) {
      const item = await Database.getItem(d.itemId);
      const from = await Database.getUser(d.fromUserId);
      buttons.push({
        text: `${item.name} (${d.quantity}) — от ${from.name}`,
        action: 'view_debt_details',
        params: { debtId: d.id }
      });
    }
    buttons.push({ text: 'Назад', action: 'show_user_list', style: 'danger' });
    return buttons;
  },

  view_item_details: async function() {
    const itemId = Core.context.selectedItemId;
    const item = await Database.getItem(itemId);
    if (!item) return [{ text: 'Назад', action: 'show_warehouse', style: 'danger' }];
    const categories = await Database.getAllCategories();
    const locations = await Database.getAllLocations();
    const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
    const locMap = Object.fromEntries(locations.map(l => [l.id, l.name]));
    return [
      { text: 'Назад', action: 'show_warehouse', style: 'danger' }
    ];
  },

  view_debt_details: async function() {
    return [
      { text: 'Назад', action: 'show_user_inventory_back', style: 'danger' }
    ];
  }
};
