import { Database } from '../db.js';
import { Logger } from '../logger.js';
import { UI } from '../ui.js';
import { Utils } from '../utils.js';
import { Core } from './core.js';

export const Manage = {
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
          Manage.add_new_item();
        };
        document.querySelectorAll('[data-action="edit-item"]').forEach(btn => {
          btn.onclick = () => Manage.editItem(btn.dataset.id);
        });
        document.querySelectorAll('[data-action="delete-item"]').forEach(btn => {
          btn.onclick = () => Manage.deleteItem(btn.dataset.id);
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
    const user = await Core.getCurrentUser();
    await Logger.log(user.id, 'изменил', { entityType: 'предмет', entityName: name });
    UI.hideModal();
    UI.addSystemMessage(`Изменен предмет: ${name}`);
    await UI.renderLogs();
    Manage.manage_items();
  },

  async deleteItem(id) {
    const item = await Database.getItem(id);
    if (!confirm(`Удалить предмет "${item.name}"?`)) return;
    await Database.deleteItem(id);
    const user = await Core.getCurrentUser();
    await Logger.log(user.id, 'удалил', { entityType: 'предмет', entityName: item.name });
    UI.hideModal();
    UI.addSystemMessage(`Удален предмет: ${item.name}`);
    await UI.renderLogs();
    Manage.manage_items();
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
        document.getElementById('btn-add-category').onclick = () => Manage.addCategory();
        document.querySelectorAll('[data-action="delete-category"]').forEach(btn => {
          btn.onclick = () => Manage.deleteCategory(btn.dataset.id);
        });
      }
    });
  },

  async addCategory() {
    const name = document.getElementById('new-category-name').value.trim();
    if (!name) return;
    await Database.addCategory(name);
    const user = await Core.getCurrentUser();
    await Logger.log(user.id, 'создал', { entityType: 'категорию', entityName: name });
    UI.addSystemMessage(`Создана категория: ${name}`);
    await UI.renderLogs();
    Manage.manage_categories();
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
    const user = await Core.getCurrentUser();
    await Logger.log(user.id, 'удалил', { entityType: 'категорию', entityName: cat.name });
    UI.addSystemMessage(`Удалена категория: ${cat.name}`);
    await UI.renderLogs();
    Manage.manage_categories();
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
        document.getElementById('btn-add-location').onclick = () => Manage.addLocation();
        document.querySelectorAll('[data-action="delete-location"]').forEach(btn => {
          btn.onclick = () => Manage.deleteLocation(btn.dataset.id);
        });
      }
    });
  },

  async addLocation() {
    const name = document.getElementById('new-location-name').value.trim();
    if (!name) return;
    await Database.addLocation(name);
    const user = await Core.getCurrentUser();
    await Logger.log(user.id, 'создал', { entityType: 'локацию', entityName: name });
    UI.addSystemMessage(`Создана локация: ${name}`);
    await UI.renderLogs();
    Manage.manage_locations();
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
    const user = await Core.getCurrentUser();
    await Logger.log(user.id, 'удалил', { entityType: 'локацию', entityName: loc.name });
    UI.addSystemMessage(`Удалена локация: ${loc.name}`);
    await UI.renderLogs();
    Manage.manage_locations();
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
            <span>${Utils.escapeHtml(u.name)} [${roleNames[u.role]}]</span>
            <div class="item-actions">
              <button class="mini-btn danger" data-action="delete-user" data-id="${u.id}">удл</button>
            </div>
          </div>
        `).join('')}
      `,
      actions: [{ text: 'Закрыть', action: 'close' }],
      onOpen: () => {
        document.getElementById('btn-add-user').onclick = () => Manage.addUser();
        document.querySelectorAll('[data-action="delete-user"]').forEach(btn => {
          btn.onclick = () => Manage.deleteUser(btn.dataset.id);
        });
      }
    });
  },

  async addUser() {
    const name = document.getElementById('new-user-name').value.trim();
    const role = document.getElementById('new-user-role').value;
    if (!name) return;
    await Database.addUser(name, role);
    const currentUser = await Core.getCurrentUser();
    await Logger.log(currentUser.id, 'создал', { entityType: 'пользователя', entityName: name });
    UI.addSystemMessage(`Создан пользователь: ${name}`);
    await UI.renderLogs();
    Manage.manage_users();
  },

  async deleteUser(id) {
    const user = await Database.getUser(id);
    if (id === Core.currentUserId) {
      UI.addSystemMessage('Ошибка: нельзя удалить текущего пользователя', 'error');
      return;
    }
    if (!confirm(`Удалить пользователя "${user.name}"?`)) return;
    await Database.deleteUser(id);
    const currentUser = await Core.getCurrentUser();
    await Logger.log(currentUser.id, 'удалил', { entityType: 'пользователя', entityName: user.name });
    UI.addSystemMessage(`Удален пользователь: ${user.name}`);
    await UI.renderLogs();
    Manage.manage_users();
  }
};
