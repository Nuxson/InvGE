import { Database } from '../js/db.js';

export const SeedData = {
  async init() {
    // Только Администратор — он сам создаст остальных
    if (await Database.db.users.count() === 0) {
      await Database.db.users.bulkAdd([
        { id: 'admin-001', name: 'Администратор', role: 'admin', updatedAt: new Date() }
      ]);
    }

    // Категории, локации, предметы — ПУСТЫЕ. Администратор настроит сам.
  }
};
