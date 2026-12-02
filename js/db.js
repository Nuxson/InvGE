import Dexie from 'dexie';
import { Utils } from './utils.js';

export const Database = {
  db: null,

  init() {
    this.db = new Dexie('InvGEDB');
    this.db.version(3).stores({
      categories: '&id, name',
      locations: '&id, name',
      users: '&id, name, role',
      items: '&id, name, categoryId, locationId, updatedAt',
      logs: '&id, timestamp, userId, itemId',
      debts: '&id, timestamp, fromUserId, toUserId, itemId, status, updatedAt'
    });
  },

  async getAllCategories() { return await this.db.categories.toArray(); },
  async getCategory(id) { return await this.db.categories.get(id); },
  async addCategory(name) {
    return await this.db.categories.add({ id: Utils.generateId(), name, updatedAt: new Date() });
  },
  async updateCategory(id, name) {
    return await this.db.categories.update(id, { name, updatedAt: new Date() });
  },
  async deleteCategory(id) { return await this.db.categories.delete(id); },

  async getAllLocations() { return await this.db.locations.toArray(); },
  async getLocation(id) { return await this.db.locations.get(id); },
  async addLocation(name) {
    return await this.db.locations.add({ id: Utils.generateId(), name, updatedAt: new Date() });
  },
  async updateLocation(id, name) {
    return await this.db.locations.update(id, { name, updatedAt: new Date() });
  },
  async deleteLocation(id) { return await this.db.locations.delete(id); },

  async getAllUsers() { return await this.db.users.toArray(); },
  async getUser(id) { return await this.db.users.get(id); },
  async addUser(name, role) {
    return await this.db.users.add({ id: Utils.generateId(), name, role, updatedAt: new Date() });
  },
  async updateUser(id, data) {
    return await this.db.users.update(id, { ...data, updatedAt: new Date() });
  },
  async deleteUser(id) { return await this.db.users.delete(id); },

  async getAllItems() { return await this.db.items.toArray(); },
  async getItem(id) { return await this.db.items.get(id); },
  async findItemByName(name) {
    const normalized = Utils.normalizeText(name);
    return await this.db.items.filter(i => Utils.normalizeText(i.name).includes(normalized)).first();
  },
  async getItemsByCategory(categoryId) { return await this.db.items.where('categoryId').equals(categoryId).toArray(); },
  async getItemsByLocation(locationId) { return await this.db.items.where('locationId').equals(locationId).toArray(); },
  async addItem(data) {
    return await this.db.items.add({ id: Utils.generateId(), ...data, updatedAt: new Date() });
  },
  async updateItem(id, data) {
    return await this.db.items.update(id, { ...data, updatedAt: new Date() });
  },
  async updateItemQuantity(id, delta) {
    const item = await this.getItem(id);
    if (!item) throw new Error('Предмет не найден');
    const newQty = item.quantity + delta;
    if (newQty < 0) throw new Error('Недостаточно');
    await this.updateItem(id, { quantity: newQty });
    return newQty;
  },
  async deleteItem(id) { return await this.db.items.delete(id); },

  async addLog(logData) {
    return await this.db.logs.add({ id: Utils.generateId(), ...logData });
  },
  async getRecentLogs(limit = 100) {
    return await this.db.logs.orderBy('timestamp').reverse().limit(limit).toArray();
  },
  async getItemLogs(itemId, limit = 50) {
    return await this.db.logs.where('itemId').equals(itemId).reverse().limit(limit).toArray();
  },

  async addDebt(data) {
    return await this.db.debts.add({ id: Utils.generateId(), ...data, updatedAt: new Date() });
  },
  async getDebt(id) { return await this.db.debts.get(id); },
  async getActiveDebts() {
    return await this.db.debts.where('status').equals('active').reverse().sortBy('timestamp');
  },
  async getDebtsByUser(userId) {
    return await this.db.debts.where('toUserId').equals(userId).reverse().sortBy('timestamp');
  },
  async getActiveDebtsByUser(userId) {
    const all = await this.db.debts.where('toUserId').equals(userId).toArray();
    return all.filter(d => d.status === 'active');
  },
  async returnDebt(id, returnedQuantity) {
    const debt = await this.getDebt(id);
    if (!debt) throw new Error('Долг не найден');
    await this.db.debts.update(id, {
      status: 'returned',
      returnedAt: new Date(),
      returnedQuantity
    });
  },

  async mergeData(remoteData) {
    if (remoteData.logs?.length) await this.db.logs.bulkPut(remoteData.logs);
    if (remoteData.categories?.length) await this.db.categories.bulkPut(remoteData.categories);
    if (remoteData.locations?.length) await this.db.locations.bulkPut(remoteData.locations);
    if (remoteData.users?.length) await this.db.users.bulkPut(remoteData.users);

    if (remoteData.items?.length) {
      for (const remoteItem of remoteData.items) {
        const localItem = await this.db.items.get(remoteItem.id);
        if (!localItem) {
          await this.db.items.add(remoteItem);
        } else {
          const remoteTime = new Date(remoteItem.updatedAt || 0).getTime();
          const localTime = new Date(localItem.updatedAt || 0).getTime();
          if (remoteTime > localTime) {
            await this.db.items.put(remoteItem);
          }
        }
      }
    }

    if (remoteData.debts?.length) await this.db.debts.bulkPut(remoteData.debts);
  },

  async exportAll() {
    return {
      categories: await this.db.categories.toArray(),
      locations: await this.db.locations.toArray(),
      users: await this.db.users.toArray(),
      items: await this.db.items.toArray(),
      logs: await this.db.logs.toArray(),
      debts: await this.db.debts.toArray()
    };
  },

  async importAll(data) {
    await this.db.categories.clear();
    await this.db.locations.clear();
    await this.db.users.clear();
    await this.db.items.clear();
    await this.db.logs.clear();
    await this.db.debts.clear();

    if (data.categories?.length) await this.db.categories.bulkAdd(data.categories);
    if (data.locations?.length) await this.db.locations.bulkAdd(data.locations);
    if (data.users?.length) await this.db.users.bulkAdd(data.users);
    if (data.items?.length) await this.db.items.bulkAdd(data.items);
    if (data.logs?.length) await this.db.logs.bulkAdd(data.logs);
    if (data.debts?.length) await this.db.debts.bulkAdd(data.debts);
  }
};
