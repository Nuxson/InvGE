import { Database } from '../js/db.js';

export const SeedData = {
  async init() {
    if (await Database.db.users.count() === 0) {
      await Database.db.users.bulkAdd([
        { id: 'admin-001', name: 'Админ', role: 'admin', updatedAt: new Date() },
        { id: 'keeper-001', name: 'Кладовщик', role: 'keeper', updatedAt: new Date() },
        { id: 'user-001', name: 'Иванов', role: 'user', updatedAt: new Date() },
        { id: 'user-002', name: 'Петров', role: 'user', updatedAt: new Date() }
      ]);
    }

    if (await Database.db.categories.count() === 0) {
      await Database.db.categories.bulkAdd([
        { id: 'cat-001', name: 'Канцелярия', updatedAt: new Date() },
        { id: 'cat-002', name: 'Оборудование', updatedAt: new Date() },
        { id: 'cat-003', name: 'Материалы', updatedAt: new Date() },
        { id: 'cat-004', name: 'Инструменты', updatedAt: new Date() }
      ]);
    }

    if (await Database.db.locations.count() === 0) {
      await Database.db.locations.bulkAdd([
        { id: 'loc-001', name: 'Склад', updatedAt: new Date() },
        { id: 'loc-002', name: 'Кабинет 12', updatedAt: new Date() },
        { id: 'loc-003', name: 'Кабинет 5', updatedAt: new Date() },
        { id: 'loc-004', name: 'Мастерская', updatedAt: new Date() }
      ]);
    }

    if (await Database.db.items.count() === 0) {
      await Database.db.items.bulkAdd([
        { id: 'item-001', name: 'Тетрадь', quantity: 100, categoryId: 'cat-001', locationId: 'loc-001', updatedAt: new Date() },
        { id: 'item-002', name: 'Ручка', quantity: 200, categoryId: 'cat-001', locationId: 'loc-001', updatedAt: new Date() },
        { id: 'item-003', name: 'Микроскоп', quantity: 8, categoryId: 'cat-002', locationId: 'loc-002', updatedAt: new Date() },
        { id: 'item-004', name: 'Макет коровы', quantity: 10, categoryId: 'cat-002', locationId: 'loc-002', updatedAt: new Date() },
        { id: 'item-005', name: 'Акварель', quantity: 15, categoryId: 'cat-003', locationId: 'loc-001', updatedAt: new Date() },
        { id: 'item-006', name: 'Молоток', quantity: 5, categoryId: 'cat-004', locationId: 'loc-004', updatedAt: new Date() }
      ]);
    }
  }
};
