const SeedData = {
  async init() {
    if (await Database.db.users.count() === 0) {
      await Database.db.users.bulkAdd([
        { name: 'Админ', role: 'admin' },
        { name: 'Кладовщик', role: 'keeper' },
        { name: 'Иванов', role: 'user' },
        { name: 'Петров', role: 'user' }
      ]);
    }
    
    if (await Database.db.categories.count() === 0) {
      await Database.db.categories.bulkAdd([
        { name: 'Канцелярия' },
        { name: 'Оборудование' },
        { name: 'Материалы' },
        { name: 'Инструменты' }
      ]);
    }
    
    if (await Database.db.locations.count() === 0) {
      await Database.db.locations.bulkAdd([
        { name: 'Склад' },
        { name: 'Кабинет 12' },
        { name: 'Кабинет 5' },
        { name: 'Мастерская' }
      ]);
    }
    
    if (await Database.db.items.count() === 0) {
      await Database.db.items.bulkAdd([
        { name: 'Тетрадь', quantity: 100, categoryId: 1, locationId: 1 },
        { name: 'Ручка', quantity: 200, categoryId: 1, locationId: 1 },
        { name: 'Микроскоп', quantity: 8, categoryId: 2, locationId: 2 },
        { name: 'Макет коровы', quantity: 10, categoryId: 2, locationId: 2 },
        { name: 'Акварель', quantity: 15, categoryId: 3, locationId: 1 },
        { name: 'Молоток', quantity: 5, categoryId: 4, locationId: 4 }
      ]);
    }
  }
};