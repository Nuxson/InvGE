import { Database } from '../db.js';
import { Logger } from '../logger.js';
import { UI } from '../ui.js';
import { Utils } from '../utils.js';
import { Core } from './core.js';

export const Operations = {
  async show_items_take() {
    const items = await Database.getAllItems();
    Core.context.availableItems = items.filter(i => i.quantity > 0);
    Core.currentState = 'select_item_take';  // ← Core, не Actions
    UI.renderActions();
  },

  async select_item_for_take(params) {
    Core.context.selectedItem = params;
    Core.currentState = 'select_quantity_take';
    UI.renderActions();
    UI.addSystemMessage(`${params.itemName}. Сколько взять?`);
  },

  async take_quantity(params) {
    const item = Core.context.selectedItem;
    const qty = params.qty;
    const user = await Core.getCurrentUser();
    try {
      const newQty = await Database.updateItemQuantity(item.itemId, -qty);
      await Logger.log(user.id, 'взял', { itemId: item.itemId, quantity: qty, resultQuantity: newQty });
      UI.addSystemMessage(`Взял ${qty} ${item.itemName}. Осталось: ${newQty}`);
      Core.resetState();
      UI.renderActions();
      await UI.renderLogs();
    } catch (e) {
      UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
    }
  },

  async show_items_add() {
    const items = await Database.getAllItems();
    Core.context.availableItems = items;
    Core.currentState = 'select_item_add';
    UI.renderActions();
  },

  async select_item_for_add(params) {
    Core.context.selectedItem = params;
    Core.currentState = 'select_quantity_add';
    UI.renderActions();
    UI.addSystemMessage(`${params.itemName}. Сколько положить?`);
  },

  async add_quantity(params) {
    const item = Core.context.selectedItem;
    const qty = params.qty;
    const user = await Core.getCurrentUser();
    const newQty = await Database.updateItemQuantity(item.itemId, qty);
    await Logger.log(user.id, 'положил', { itemId: item.itemId, quantity: qty, resultQuantity: newQty });
    UI.addSystemMessage(`Положил ${qty} ${item.itemName}. Стало: ${newQty}`);
    Core.resetState();
    UI.renderActions();
    await UI.renderLogs();
  },

  async add_new_item() {
    UI.showModal({
      title: 'Новый предмет',
      body: `
        <label>Название</label>
        <input type="text" id="new-item-name" placeholder="Название предмета">
        <label>Количество</label>
        <input type="number" id="new-item-qty" value="0" min="0">
        <label>Категория</label>
        <select id="new-item-category"></select>
        <label>Локация</label>
        <select id="new-item-location"></select>
      `,
      onOpen: async () => {
        const categories = await Database.getAllCategories();
        const locations = await Database.getAllLocations();
        document.getElementById('new-item-category').innerHTML =
          categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        document.getElementById('new-item-location').innerHTML =
          locations.map(l => `<option value="${l.id}">${l.name}</option>`).join('');
      },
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
    const user = await Core.getCurrentUser();
    await Logger.log(user.id, 'создал', { entityType: 'предмет', entityName: name });
    UI.hideModal();
    UI.addSystemMessage(`Создан предмет: ${name}. Выберите предмет для добавления количества.`);
    const items = await Database.getAllItems();
    Core.context.availableItems = items;
    Core.currentState = 'select_item_add';
    UI.renderActions();
  },

  async show_items_transfer() {
    const items = await Database.getAllItems();
    Core.context.availableItems = items.filter(i => i.quantity > 0);
    Core.currentState = 'select_item_transfer';
    UI.renderActions();
  },

  async select_item_for_transfer(params) {
    Core.context.selectedItem = params;
    Core.currentState = 'select_quantity_transfer';
    UI.renderActions();
    UI.addSystemMessage(`${params.itemName}. Сколько передать?`);
  },

  async transfer_quantity(params) {
    Core.context.transferQty = params.qty;
    Core.currentState = 'select_recipient';
    UI.renderActions();
    UI.addSystemMessage('Кому передать? (создастся долг на возврат)');
  },

  async select_recipient_for_transfer(params) {
    const item = Core.context.selectedItem;
    const qty = Core.context.transferQty;
    const user = await Core.getCurrentUser();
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
      Core.resetState();
      UI.renderActions();
      await UI.renderLogs();
    } catch (e) {
      UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
    }
  },

  async show_items_move() {
    const items = await Database.getAllItems();
    Core.context.availableItems = items.filter(i => i.quantity > 0);
    Core.currentState = 'select_item_move';
    UI.renderActions();
  },

  async select_item_for_move(params) {
    Core.context.selectedItem = params;
    Core.currentState = 'select_quantity_move';
    UI.renderActions();
    UI.addSystemMessage(`${params.itemName}. Сколько переместить?`);
  },

  async move_quantity(params) {
    const item = await Database.getItem(Core.context.selectedItem.itemId);
    const qty = params.qty === 'all' ? item.quantity : params.qty;
    Core.context.moveQty = qty;
    Core.currentState = 'select_location_to';
    UI.renderActions();
    UI.addSystemMessage('Куда переместить?');
  },

  async select_location_for_move(params) {
    const item = Core.context.selectedItem;
    const qty = Core.context.moveQty;
    const user = await Core.getCurrentUser();
    const currentItem = await Database.getItem(item.itemId);
    try {
      await Database.updateItem(item.itemId, { locationId: params.locationId });
      await Logger.log(user.id, 'переместил', {
        itemId: item.itemId, quantity: qty,
        fromLocationId: currentItem.locationId, toLocationId: params.locationId
      });
      UI.addSystemMessage(`Переместил ${qty} ${item.itemName} → ${params.locationName}`);
      Core.resetState();
      UI.renderActions();
      await UI.renderLogs();
    } catch (e) {
      UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
    }
  },

  async show_return_debts() {
    Core.currentState = 'select_debt_to_return';
    UI.renderActions();
  },

  async select_debt_for_return(params) {
    Core.context.selectedDebt = params;
    Core.currentState = 'confirm_return_quantity';
    UI.renderActions();
    UI.addSystemMessage(`${params.itemName} от ${params.fromName}. Сколько вернуть? (макс: ${params.quantity})`);
  },

  async return_debt_quantity(params) {
    const debt = Core.context.selectedDebt;
    const qty = params.qty;
    const user = await Core.getCurrentUser();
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
      Core.resetState();
      UI.renderActions();
      await UI.renderLogs();
    } catch (e) {
      UI.addSystemMessage(`Ошибка: ${e.message}`, 'error');
    }
  },

  async cancel() {
    Core.resetState();
    UI.renderActions();
    UI.addSystemMessage('Отменено');
  },

  async close() {
    UI.hideModal();
  }
};
