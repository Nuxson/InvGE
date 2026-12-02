import { Database } from './db.js';
import { Logger } from './logger.js';
import { UI } from './ui.js';
import { Utils } from './utils.js';
import { Monitor } from './monitor.js';

export const Actions = {
  currentState: 'main',
  context: {},
  currentUserId: null,

  setCurrentUser(userId) { this.currentUserId = userId; },
  async getCurrentUser() { return await Database.getUser(this.currentUserId); },

  async canPerform(action) {
    const user = await this.getCurrentUser();
    if (!user) return false;
    const permissions = {
      admin: ['take', 'add', 'transfer', 'move', 'return', 'manage_items', 'manage_categories', 'manage_locations', 'manage_users', 'view_all'],
      keeper: ['take', 'add', 'transfer', 'move', 'return', 'view_all'],
      user: ['take', 'return', 'view_own']
    };
    return permissions[user.role]?.includes(action) || false;
  },

  resetState() {
    this.currentState = 'main';
    this.context = {};
  },

  // ===================== СОСТОЯНИЯ =====================
  states: {
    main: async () => {
      const buttons = [];
      if (await Actions.canPerform('take')) buttons.push({ text: 'Взять', action: 'show_items_take', style: 'primary' });
      if (await Actions.canPerform('add')) buttons.push({ text: 'Положить', action: 'show_items_add', style: 'primary' });
      if (await Actions.canPerform('transfer')) buttons.push({ text: 'Передать', action: 'show_items_transfer', style: 'primary' });
      if (await Actions.canPerform('move')) buttons.push({ text: 'Переместить', action: 'show_items_move', style: 'primary' });
      if (await Actions.canPerform('return')) buttons.push({ text: 'Вернуть', action: 'show_return_debts', style: 'primary' });
      buttons.push({ text: 'Остатки', action: 'show_stock' });
      buttons.push({ text: 'Долги', action: 'show_all_debts' });
      buttons.push({ text: 'Мои долги', action: 'show_my_debts' });
      buttons.push({ text: 'История', action: 'show_history' });
      if (await Actions.canPerform('manage_items')) buttons.push({ text: 'Предметы', action: 'manage_items', style: 'admin' });
      if (await Actions.canPerform('manage_categories')) buttons.push({ text: 'Категории', action: 'manage_categories', style: 'admin' });
      if (await Actions.canPerform('manage_locations')) buttons.push({ text: 'Локации', action: 'manage_locations', style: 'admin' });
      if (await Actions.canPerform('manage_users')) buttons.push({ text: 'Пользователи', action: 'manage_users', style: 'admin' });
      return buttons;
    },

    select_item_take: async () => {
      const items = Actions.context.availableItems || [];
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

    select_item_add: async () => {
      const buttons = (Actions.context.availableItems || []).map(item => ({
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

    select_item_transfer: async () => {
      const items = Actions.context.availableItems || [];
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

    select_recipient: async () => {
      const users = await Database.getAllUsers();
      const currentUser = await Actions.getCurrentUser();
      const available = users.filter(u => u.id !== currentUser.id);
      if (available.length === 0) {
        UI.addSystemMessage('Нет других пользователей. Сначала создайте пользователей.');
        Actions.resetState();
        return [{ text: 'Назад', action: 'cancel', style: 'danger' }];
      }
      return available.map(u => ({
        text: u.name,
        action: 'select_recipient_for_transfer',
        params: { userId: u.id, userName: u.name }
      }));
    },

    select_item_move: async () => {
      const items = Actions.context.availableItems || [];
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

    select_location_to: async () => {
      const locations = await Database.getAllLocations();
      const item = await Database.getItem(Actions.context.selectedItem.itemId);
      const available = locations.filter(l => l.id !== item.locationId);
      if (available.length === 0) {
        UI.addSystemMessage('Нет других локаций. Сначала создайте локации.');
        Actions.resetState();
        return [{ text: 'Назад', action: 'cancel', style: 'danger' }];
      }
      return available.map(l => ({
        text: l.name,
        action: 'select_location_for_move',
        params: { locationId: l.id, locationName: l.name }
      }));
    },

    select_debt_to_return: async () => {
      const user = await Actions.getCurrentUser();
      const debts = await Database.getActiveDebtsByUser(user.id);
      if (debts.length === 0) {
        UI.addSystemMessage('У тебя нет активных долгов');
        Actions.resetState();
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

    confirm_return_quantity: () => {
      const debt = Actions.context.selectedDebt;
      const buttons = [];
      for (let i = 1; i <= debt.quantity; i++) {
        buttons.push({ text: String(i), action: 'return_debt_quantity', params: { qty: i } });
      }
      buttons.push({ text: 'Отмена', action: 'cancel', style: 'danger' });
      return buttons;
    }
  },

  // ===================== ОБРАБОТЧИКИ (внутри handlers) =====================
  handlers: {
    async show_items_take() {
      const items = await Database.getAllItems();
      Actions.context.availableItems = items.filter(i => i.quantity > 0);
      Actions.currentState = 'select_item_take';
      UI.renderActions();
    },

    async select_item_for_take(params) {
      Actions.context.selectedItem = params;
      Actions.currentState = 'select_quantity_take';
      UI.renderActions();
      UI.addSystemMessage(`${params.itemName}. Сколько взять?`);
    },

    async take_quantity(params) {
      const item = Actions.context.selectedItem;
      const qty = params.qty;
      const user = await Actions.getCurrentUser();
      try {
        const newQty = await Database.updateItemQuantity(item.itemId, -qty);
        await Logger.log(user.id, 'взял', { itemId: item.itemId, quantity: qty, resultQuantity: newQty });
        UI.addSystemMessage(`Взял ${qty} ${item.itemName}. Осталось: ${newQty}`);
        Actions.resetState();
        UI.renderActions();
        await UI.renderLogs();
      } catch (e) {
        UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
      }
    },

    async show_items_add() {
      const items = await Database.getAllItems();
      Actions.context.availableItems = items;
      Actions.currentState = 'select_item_add';
      UI.renderActions();
    },

    async select_item_for_add(params) {
      Actions.context.selectedItem = params;
      Actions.currentState = 'select_quantity_add';
      UI.renderActions();
      UI.addSystemMessage(`${params.itemName}. Сколько положить?`);
    },

    async add_quantity(params) {
      const item = Actions.context.selectedItem;
      const qty = params.qty;
      const user = await Actions.getCurrentUser();
      const newQty = await Database.updateItemQuantity(item.itemId, qty);
      await Logger.log(user.id, 'положил', { itemId: item.itemId, quantity: qty, resultQuantity: newQty });
      UI.addSystemMessage(`Положил ${qty} ${item.itemName}. Стало: ${newQty}`);
      Actions.resetState();
      UI.renderActions();
      await UI.renderLogs();
    },

    async add_new_item() {
      const categories = await Database.getAllCategories();
      const locations = await Database.getAllLocations();
      if (categories.length === 0 || locations.length === 0) {
        UI.addSystemMessage('Сначала создайте категории и локации', 'error');
        return;
      }
      UI.showModal({
        title: 'Новый предмет',
        body: `
          <label>Название</label>
          <input type="text" id="new-item-name" placeholder="Название предмета">
          <label>Количество</label>
          <input type="number" id="new-item-qty" value="0" min="0">
          <label>Категория</label>
          <select id="new-item-category">
            ${categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
          </select>
          <label>Локация</label>
          <select id="new-item-location">
            ${locations.map(l => `<option value="${l.id}">${l.name}</option>`).join('')}
          </select>
        `,
        actions: [
          { text: 'Отмена', action: 'close', style: 'danger' },
          { text: 'Создать', action: 'create_item', style: 'primary' }
        ]
      });
    },

    async create_item() {
      const name = document.getElementById('new-item-name').value.trim();
      const qty = Utils.parseNumber(document.getElementById('new-item-qty').value);
      const categoryId = Utils.parseNumber(document.getElementById('new-item-category').value);
      const locationId = Utils.parseNumber(document.getElementById('new-item-location').value);
      if (!name) { UI.addSystemMessage('Ошибка: укажите название', 'error'); return; }
      const id = await Database.addItem({ name, quantity: qty, categoryId, locationId });
      const user = await Actions.getCurrentUser();
      await Logger.log(user.id, 'создал', { entityType: 'предмет', entityName: name });
      UI.hideModal();
      UI.addSystemMessage(`Создан предмет: ${name}`);
      Actions.context.selectedItem = { itemId: id, itemName: name };
      Actions.currentState = 'select_quantity_add';
      UI.renderActions();
    },

    async show_items_transfer() {
      const items = await Database.getAllItems();
      Actions.context.availableItems = items.filter(i => i.quantity > 0);
      Actions.currentState = 'select_item_transfer';
      UI.renderActions();
    },

    async select_item_for_transfer(params) {
      Actions.context.selectedItem = params;
      Actions.currentState = 'select_quantity_transfer';
      UI.renderActions();
      UI.addSystemMessage(`${params.itemName}. Сколько передать?`);
    },

    async transfer_quantity(params) {
      Actions.context.transferQty = params.qty;
      Actions.currentState = 'select_recipient';
      UI.renderActions();
      UI.addSystemMessage('Кому передать? (создастся долг на возврат)');
    },

    async select_recipient_for_transfer(params) {
      const item = Actions.context.selectedItem;
      const qty = Actions.context.transferQty;
      const user = await Actions.getCurrentUser();
      try {
        const newQty = await Database.updateItemQuantity(item.itemId, -qty);
        const debtId = await Database.addDebt({
          timestamp: new Date(),
          fromUserId: user.id,
          toUserId: params.userId,
          itemId: item.itemId,
          quantity: qty,
          status: 'active',
          returnedAt: null,
          returnedQuantity: 0
        });
        await Logger.log(user.id, 'передал', {
          itemId: item.itemId, quantity: qty, resultQuantity: newQty,
          recipientId: params.userId, debtId
        });
        UI.addSystemMessage(`Передал ${qty} ${item.itemName} → ${params.userName}. Создан долг #${debtId}`);
        Actions.resetState();
        UI.renderActions();
        await UI.renderLogs();
      } catch (e) {
        UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
      }
    },

    async show_items_move() {
      const items = await Database.getAllItems();
      Actions.context.availableItems = items.filter(i => i.quantity > 0);
      Actions.currentState = 'select_item_move';
      UI.renderActions();
    },

    async select_item_for_move(params) {
      Actions.context.selectedItem = params;
      Actions.currentState = 'select_quantity_move';
      UI.renderActions();
      UI.addSystemMessage(`${params.itemName}. Сколько переместить?`);
    },

    async move_quantity(params) {
      const item = await Database.getItem(Actions.context.selectedItem.itemId);
      const qty = params.qty === 'all' ? item.quantity : params.qty;
      Actions.context.moveQty = qty;
      Actions.currentState = 'select_location_to';
      UI.renderActions();
      UI.addSystemMessage('Куда переместить?');
    },

    async select_location_for_move(params) {
      const item = Actions.context.selectedItem;
      const qty = Actions.context.moveQty;
      const user = await Actions.getCurrentUser();
      const currentItem = await Database.getItem(item.itemId);
      try {
        await Database.updateItem(item.itemId, { locationId: params.locationId });
        await Logger.log(user.id, 'переместил', {
          itemId: item.itemId, quantity: qty,
          fromLocationId: currentItem.locationId, toLocationId: params.locationId
        });
        UI.addSystemMessage(`Переместил ${qty} ${item.itemName} → ${params.locationName}`);
        Actions.resetState();
        UI.renderActions();
        await UI.renderLogs();
      } catch (e) {
        UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
      }
    },

    async show_return_debts() {
      Actions.currentState = 'select_debt_to_return';
      UI.renderActions();
    },

    async select_debt_for_return(params) {
      Actions.context.selectedDebt = params;
      Actions.currentState = 'confirm_return_quantity';
      UI.renderActions();
      UI.addSystemMessage(`${params.itemName} от ${params.fromName}. Сколько вернуть? (макс: ${params.quantity})`);
    },

    async return_debt_quantity(params) {
      const debt = Actions.context.selectedDebt;
      const qty = params.qty;
      const user = await Actions.getCurrentUser();
      try {
        const originalDebt = await Database.getDebt(debt.debtId);
        const newQty = await Database.updateItemQuantity(originalDebt.itemId, qty);
        const newReturned = (originalDebt.returnedQuantity || 0) + qty;
        const newStatus = newReturned >= originalDebt.quantity ? 'returned' : 'active';
        await Database.db.debts.update(debt.debtId, {
          returnedQuantity: newReturned,
          returnedAt: newStatus === 'returned' ? new Date() : null,
          status: newStatus
        });
        await Logger.log(user.id, 'вернул', { debtId: debt.debtId, quantity: qty });
        const statusText = newStatus === 'returned' ? 'долг закрыт' : `осталось вернуть ${originalDebt.quantity - newReturned}`;
        UI.addSystemMessage(`Вернул ${qty} ${debt.itemName}. ${statusText}`);
        Actions.resetState();
        UI.renderActions();
        await UI.renderLogs();
      } catch (e) {
        UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
      }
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
      const user = await Actions.getCurrentUser();
      const debts = await Database.getActiveDebtsByUser(user.id);
      if (debts.length === 0) { UI.addSystemMessage('У тебя нет активных долгов'); return; }
      const lines = [];
      for (const d of debts) {
        const from = await Database.getUser(d.fromUserId);
        const item = await Database.getItem(d.itemId);
        lines.push(`#${d.id} ${item.name} (${d.quantity}) — должен ${from.name}`);
      }
      UI.addSystemMessage('Твои долги:\n' + lines.join('\n'));
    },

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

    async cancel() {
      Actions.resetState();
      UI.renderActions();
      UI.addSystemMessage('Отменено');
    },

    async close() {
      UI.hideModal();
    }
  },

  // ===================== МЕТОДЫ ВЕРХНЕГО УРОВНЯ (вызываются как Actions.xxx()) =====================

  async manage_items() {
    const items = await Database.getAllItems();
    const categories = await Database.getAllCategories();
    const locations = await Database.getAllLocations();
    const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
    const locMap = Object.fromEntries(locations.map(l => [l.id, l.name]));
    UI.showModal({
      title: 'Предметы',
      body: `
        <button class="btn" id="btn-add-new-item" style="margin-bottom: 12px; width: 100%;">Новый предмет</button>
        ${items.length === 0
          ? '<div class="empty">Нет предметов</div>'
          : items.map(i => `
              <div class="list-item">
                <span>${Utils.escapeHtml(i.name)} (${i.quantity}) — ${catMap[i.categoryId] || '-'} / ${locMap[i.locationId] || '-'}</span>
                <div class="item-actions">
                  <button class="mini-btn" data-action="edit-item" data-id="${i.id}">изм</button>
                  <button class="mini-btn danger" data-action="delete-item" data-id="${i.id}">удл</button>
                </div>
              </div>
            `).join('')}
      `,
      actions: [{ text: 'Закрыть', action: 'close' }],
      onOpen: () => {
        document.getElementById('btn-add-new-item').onclick = () => {
          UI.hideModal();
          Actions.handlers.add_new_item();
        };
        document.querySelectorAll('[data-action="edit-item"]').forEach(btn => {
          btn.onclick = () => Actions.editItem(btn.dataset.id);
        });
        document.querySelectorAll('[data-action="delete-item"]').forEach(btn => {
          btn.onclick = () => Actions.deleteItem(btn.dataset.id);
        });
      }
    });
  },

  async editItem(id) {
    const item = await Database.getItem(id);
    const categories = await Database.getAllCategories();
    const locations = await Database.getAllLocations();
    UI.showModal({
      title: 'Редактировать предмет',
      body: `
        <label>Название</label>
        <input type="text" id="edit-item-name" value="${Utils.escapeHtml(item.name)}">
        <label>Количество</label>
        <input type="number" id="edit-item-qty" value="${item.quantity}" min="0">
        <label>Категория</label>
        <select id="edit-item-category">
          ${categories.map(c => `<option value="${c.id}" ${c.id === item.categoryId ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
        <label>Локация</label>
        <select id="edit-item-location">
          ${locations.map(l => `<option value="${l.id}" ${l.id === item.locationId ? 'selected' : ''}>${l.name}</option>`).join('')}
        </select>
      `,
      actions: [
        { text: 'Отмена', action: 'close', style: 'danger' },
        { text: 'Сохранить', action: 'save_item', style: 'primary', params: { id } }
      ]
    });
  },

  async save_item(params) {
    const name = document.getElementById('edit-item-name').value.trim();
    const quantity = Utils.parseNumber(document.getElementById('edit-item-qty').value);
    const categoryId = Utils.parseNumber(document.getElementById('edit-item-category').value);
    const locationId = Utils.parseNumber(document.getElementById('edit-item-location').value);
    if (!name) { UI.addSystemMessage('Ошибка: укажите название', 'error'); return; }
    await Database.updateItem(params.id, { name, quantity, categoryId, locationId });
    const user = await Actions.getCurrentUser();
    await Logger.log(user.id, 'изменил', { entityType: 'предмет', entityName: name });
    UI.hideModal();
    UI.addSystemMessage(`Изменен предмет: ${name}`);
    await UI.renderLogs();
    Actions.manage_items();
  },

  async deleteItem(id) {
    const item = await Database.getItem(id);
    if (!confirm(`Удалить предмет "${item.name}"?`)) return;
    await Database.deleteItem(id);
    const user = await Actions.getCurrentUser();
    await Logger.log(user.id, 'удалил', { entityType: 'предмет', entityName: item.name });
    UI.hideModal();
    UI.addSystemMessage(`Удален предмет: ${item.name}`);
    await UI.renderLogs();
    Actions.manage_items();
  },

  async manage_categories() {
    const categories = await Database.getAllCategories();
    UI.showModal({
      title: 'Категории',
      body: `
        <div style="margin-bottom: 12px;">
          <input type="text" id="new-category-name" placeholder="Новая категория">
          <button class="btn" id="btn-add-category" style="margin-top: 4px;">Добавить</button>
        </div>
        ${categories.length === 0
          ? '<div class="empty">Нет категорий</div>'
          : categories.map(c => `
              <div class="list-item">
                <span>${Utils.escapeHtml(c.name)}</span>
                <div class="item-actions">
                  <button class="mini-btn danger" data-action="delete-category" data-id="${c.id}">удл</button>
                </div>
              </div>
            `).join('')}
      `,
      actions: [{ text: 'Закрыть', action: 'close' }],
      onOpen: () => {
        document.getElementById('btn-add-category').onclick = () => Actions.addCategory();
        document.querySelectorAll('[data-action="delete-category"]').forEach(btn => {
          btn.onclick = () => Actions.deleteCategory(btn.dataset.id);
        });
      }
    });
  },

  async addCategory() {
    const name = document.getElementById('new-category-name').value.trim();
    if (!name) return;
    await Database.addCategory(name);
    const user = await Actions.getCurrentUser();
    await Logger.log(user.id, 'создал', { entityType: 'категорию', entityName: name });
    UI.addSystemMessage(`Создана категория: ${name}`);
    await UI.renderLogs();
    Actions.manage_categories();
  },

  async deleteCategory(id) {
    const cat = await Database.getCategory(id);
    const items = await Database.getItemsByCategory(id);
    if (items.length > 0) {
      UI.addSystemMessage(`Ошибка: в категории "${cat.name}" есть предметы`, 'error');
      return;
    }
    if (!confirm(`Удалить категорию "${cat.name}"?`)) return;
    await Database.deleteCategory(id);
    const user = await Actions.getCurrentUser();
    await Logger.log(user.id, 'удалил', { entityType: 'категорию', entityName: cat.name });
    UI.addSystemMessage(`Удалена категория: ${cat.name}`);
    await UI.renderLogs();
    Actions.manage_categories();
  },

  async manage_locations() {
    const locations = await Database.getAllLocations();
    UI.showModal({
      title: 'Локации',
      body: `
        <div style="margin-bottom: 12px;">
          <input type="text" id="new-location-name" placeholder="Новая локация">
          <button class="btn" id="btn-add-location" style="margin-top: 4px;">Добавить</button>
        </div>
        ${locations.length === 0
          ? '<div class="empty">Нет локаций</div>'
          : locations.map(l => `
              <div class="list-item">
                <span>${Utils.escapeHtml(l.name)}</span>
                <div class="item-actions">
                  <button class="mini-btn danger" data-action="delete-location" data-id="${l.id}">удл</button>
                </div>
              </div>
            `).join('')}
      `,
      actions: [{ text: 'Закрыть', action: 'close' }],
      onOpen: () => {
        document.getElementById('btn-add-location').onclick = () => Actions.addLocation();
        document.querySelectorAll('[data-action="delete-location"]').forEach(btn => {
          btn.onclick = () => Actions.deleteLocation(btn.dataset.id);
        });
      }
    });
  },

  async addLocation() {
    const name = document.getElementById('new-location-name').value.trim();
    if (!name) return;
    await Database.addLocation(name);
    const user = await Actions.getCurrentUser();
    await Logger.log(user.id, 'создал', { entityType: 'локацию', entityName: name });
    UI.addSystemMessage(`Создана локация: ${name}`);
    await UI.renderLogs();
    Actions.manage_locations();
  },

  async deleteLocation(id) {
    const loc = await Database.getLocation(id);
    const items = await Database.getItemsByLocation(id);
    if (items.length > 0) {
      UI.addSystemMessage(`Ошибка: в локации "${loc.name}" есть предметы`, 'error');
      return;
    }
    if (!confirm(`Удалить локацию "${loc.name}"?`)) return;
    await Database.deleteLocation(id);
    const user = await Actions.getCurrentUser();
    await Logger.log(user.id, 'удалил', { entityType: 'локацию', entityName: loc.name });
    UI.addSystemMessage(`Удалена локация: ${loc.name}`);
    await UI.renderLogs();
    Actions.manage_locations();
  },

  async manage_users() {
    const users = await Database.getAllUsers();
    const roleNames = { admin: 'админ', keeper: 'кладовщик', user: 'пользователь' };
    UI.showModal({
      title: 'Пользователи',
      body: `
        <div style="margin-bottom: 12px;">
          <input type="text" id="new-user-name" placeholder="Имя">
          <select id="new-user-role" style="margin-top: 4px;">
            <option value="user">пользователь</option>
            <option value="keeper">кладовщик</option>
            <option value="admin">админ</option>
          </select>
          <button class="btn" id="btn-add-user" style="margin-top: 4px;">Добавить</button>
        </div>
        ${users.map(u => `
          <div class="list-item">
            <span>${Utils.escapeHtml(u.name)} [${roleNames[u.role]}] ${u.id === Actions.currentUserId ? '(вы)' : ''}</span>
            <div class="item-actions">
              ${u.id !== Actions.currentUserId ? `<button class="mini-btn danger" data-action="delete-user" data-id="${u.id}">удл</button>` : ''}
            </div>
          </div>
        `).join('')}
      `,
      actions: [{ text: 'Закрыть', action: 'close' }],
      onOpen: () => {
        document.getElementById('btn-add-user').onclick = () => Actions.addUser();
        document.querySelectorAll('[data-action="delete-user"]').forEach(btn => {
          btn.onclick = () => Actions.deleteUser(btn.dataset.id);
        });
      }
    });
  },

  async addUser() {
    const name = document.getElementById('new-user-name').value.trim();
    const role = document.getElementById('new-user-role').value;
    if (!name) return;
    await Database.addUser(name, role);
    const currentUser = await Actions.getCurrentUser();
    await Logger.log(currentUser.id, 'создал', { entityType: 'пользователя', entityName: name });
    UI.addSystemMessage(`Создан пользователь: ${name}`);
    await UI.renderLogs();
    Actions.manage_users();
  },

  async deleteUser(id) {
    const user = await Database.getUser(id);
    if (id === Actions.currentUserId) {
      UI.addSystemMessage('Ошибка: нельзя удалить текущего пользователя', 'error');
      return;
    }
    if (!confirm(`Удалить пользователя "${user.name}"?`)) return;
    await Database.deleteUser(id);
    const currentUser = await Actions.getCurrentUser();
    await Logger.log(currentUser.id, 'удалил', { entityType: 'пользователя', entityName: user.name });
    UI.addSystemMessage(`Удален пользователь: ${user.name}`);
    await UI.renderLogs();
    Actions.manage_users();
  },

  // ===================== СЛУЖЕБНЫЕ МЕТОДЫ =====================

  async execute(action, params = {}) {
    Monitor.log('EXECUTE', `Выполнение действия: ${action}`, params);
    try {
      if (this.handlers[action]) {
        await this.handlers[action](params);
        Monitor.logActionExecution(action, params, true);
      } else if (typeof this[action] === 'function') {
        await this[action](params);
        Monitor.logActionExecution(action, params, true);
      } else {
        Monitor.logActionExecution(action, params, false, new Error('Действие не найдено'));
        console.error('Неизвестное действие:', action);
      }
    } catch (error) {
      Monitor.logActionExecution(action, params, false, error);
      UI.addSystemMessage(`Ошибка: ${error.message}`, 'error');
    }
  },

  async getActions() {
    const stateFunc = this.states[this.currentState];
    if (!stateFunc) return [];
    const result = stateFunc();
    return result instanceof Promise ? await result : result;
  }
};
