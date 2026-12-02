import { Database } from './db.js';

export const Logger = {
  async log(userId, action, data) {
    const user = await Database.getUser(userId);
    if (!user) return;

    let message = '';
    let logType = 'info';
    let itemId = 0, itemName = '-', quantity = 0, resultQuantity = 0;
    let fromLocationId = null, toLocationId = null;
    let recipientId = null, recipientName = null;
    let debtId = null;

    switch (action) {
      case 'взял':
      case 'положил': {
        const item = await Database.getItem(data.itemId);
        itemId = item.id;
        itemName = item.name;
        quantity = data.quantity;
        resultQuantity = data.resultQuantity;
        logType = action === 'взял' ? 'take' : 'add';
        message = `${user.name} ${action} ${quantity} ${itemName}. Осталось: ${resultQuantity}`;
        break;
      }
      case 'передал': {
        const item = await Database.getItem(data.itemId);
        const recipient = await Database.getUser(data.recipientId);
        itemId = item.id;
        itemName = item.name;
        quantity = data.quantity;
        resultQuantity = data.resultQuantity;
        recipientId = data.recipientId;
        recipientName = recipient.name;
        debtId = data.debtId;
        logType = 'transfer';
        message = `${user.name} передал ${quantity} ${itemName} → ${recipient.name} [долг #${data.debtId}]`;
        break;
      }
      case 'вернул': {
        const debt = await Database.getDebt(data.debtId);
        const item = await Database.getItem(debt.itemId);
        const from = await Database.getUser(debt.fromUserId);
        itemId = item.id;
        itemName = item.name;
        quantity = data.quantity;
        logType = 'return';
        message = `${user.name} вернул ${quantity} ${itemName} → ${from.name} [долг #${data.debtId} закрыт]`;
        break;
      }
      case 'переместил': {
        const item = await Database.getItem(data.itemId);
        const from = await Database.getLocation(data.fromLocationId);
        const to = await Database.getLocation(data.toLocationId);
        itemId = item.id;
        itemName = item.name;
        quantity = data.quantity;
        fromLocationId = data.fromLocationId;
        toLocationId = data.toLocationId;
        logType = 'move';
        message = `${user.name} переместил ${quantity} ${itemName}: ${from.name} → ${to.name}`;
        break;
      }
      case 'создал':
      case 'изменил':
      case 'удалил': {
        logType = 'manage';
        message = `${user.name} ${action} ${data.entityType} "${data.entityName}"`;
        break;
      }
      default:
        message = `${user.name} ${action}`;
    }

    await Database.addLog({
      timestamp: new Date(),
      userId,
      userName: user.name,
      action,
      itemId,
      itemName,
      quantity,
      resultQuantity,
      fromLocationId,
      toLocationId,
      recipientId,
      recipientName,
      debtId,
      logType,
      message
    });

    return message;
  },

  async logSystem(message, logType = 'system') {
    await Database.addLog({
      timestamp: new Date(),
      userId: 0,
      userName: 'Система',
      action: 'система',
      itemId: 0,
      itemName: '-',
      quantity: 0,
      resultQuantity: 0,
      logType,
      message
    });
  }
};
