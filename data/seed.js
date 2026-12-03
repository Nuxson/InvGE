import { Database } from '../js/db.js';

export const SeedData = {
  async init() {
    if (await Database.db.users.count() === 0) {
      await Database.db.users.bulkAdd([
        { id: 'admin-001', name: 'Администратор', role: 'admin', updatedAt: new Date() },
        { id: 'keeper-001', name: 'Инженер склада', role: 'keeper', updatedAt: new Date() },
        { id: 'user-001', name: 'Иванов', role: 'user', updatedAt: new Date() },
        { id: 'user-002', name: 'Петров', role: 'user', updatedAt: new Date() }
      ]);
    }

    if (await Database.db.categories.count() === 0) {
      await Database.db.categories.bulkAdd([
        { id: 'cat-servers', name: 'Серверы', updatedAt: new Date() },
        { id: 'cat-network', name: 'Сетевое', updatedAt: new Date() },
        { id: 'cat-periphery', name: 'Периферия', updatedAt: new Date() },
        { id: 'cat-licenses', name: 'Лицензии', updatedAt: new Date() },
        { id: 'cat-tools', name: 'Инструменты', updatedAt: new Date() }
      ]);
    }

    if (await Database.db.locations.count() === 0) {
      await Database.db.locations.bulkAdd([
        { id: 'loc-serverroom', name: 'Серверная', updatedAt: new Date() },
        { id: 'loc-office', name: 'Офис', updatedAt: new Date() },
        { id: 'loc-warehouse', name: 'Склад', updatedAt: new Date() },
        { id: 'loc-rack-a1', name: 'Стойка A1', updatedAt: new Date() }
      ]);
    }

    if (await Database.db.items.count() === 0) {
      await Database.db.items.bulkAdd([
        { id: 'item-001', name: 'Dell PowerEdge R740', quantity: 2, categoryId: 'cat-servers', locationId: 'loc-serverroom', updatedAt: new Date() },
        { id: 'item-002', name: 'Cisco Catalyst 2960', quantity: 4, categoryId: 'cat-network', locationId: 'loc-rack-a1', updatedAt: new Date() },
        { id: 'item-003', name: 'ThinkPad T14', quantity: 8, categoryId: 'cat-periphery', locationId: 'loc-warehouse', updatedAt: new Date() },
        { id: 'item-004', name: 'Logitech MX Master 3', quantity: 12, categoryId: 'cat-periphery', locationId: 'loc-warehouse', updatedAt: new Date() },
        { id: 'item-005', name: 'Отвёртка iFixit', quantity: 3, categoryId: 'cat-tools', locationId: 'loc-office', updatedAt: new Date() }
      ]);
    }
  }
};
