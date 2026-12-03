import { Database } from "../core/db.js";
import { Logger } from "../core/logger.js";
import { UI } from "../core/ui.js";
import { Utils } from "../core/utils.js";

export const OperationsModule = {
	name: "operations",

	register(Engine) {
		// Кнопки в главное меню
		Engine.registerMenuButton({
			text: "Взять",
			action: "show_items_take",
			style: "primary",
			permission: "take",
		});
		Engine.registerMenuButton({
			text: "Положить",
			action: "show_items_add",
			style: "primary",
			permission: "add",
		});
		Engine.registerMenuButton({
			text: "Передать",
			action: "show_items_transfer",
			style: "primary",
			permission: "transfer",
		});
		Engine.registerMenuButton({
			text: "Переместить",
			action: "show_items_move",
			style: "primary",
			permission: "move",
		});
		Engine.registerMenuButton({
			text: "Вернуть",
			action: "show_return_debts",
			style: "primary",
			permission: "return",
		});

		// Обработчики
		Engine.registerHandler("show_items_take", this.showItemsTake);
		Engine.registerHandler("select_item_for_take", this.selectItemForTake);
		Engine.registerHandler("take_quantity", this.takeQuantity);
		Engine.registerHandler("show_items_add", this.showItemsAdd);
		Engine.registerHandler("select_item_for_add", this.selectItemForAdd);
		Engine.registerHandler("add_quantity", this.addQuantity);
		Engine.registerHandler("add_new_item", this.addNewItem);
		Engine.registerHandler("create_item", this.createItem);
		Engine.registerHandler("show_items_transfer", this.showItemsTransfer);
		Engine.registerHandler(
			"select_item_for_transfer",
			this.selectItemForTransfer,
		);
		Engine.registerHandler("transfer_quantity", this.transferQuantity);
		Engine.registerHandler(
			"select_recipient_for_transfer",
			this.selectRecipientForTransfer,
		);
		Engine.registerHandler("show_items_move", this.showItemsMove);
		Engine.registerHandler("select_item_for_move", this.selectItemForMove);
		Engine.registerHandler("move_quantity", this.moveQuantity);
		Engine.registerHandler(
			"select_location_for_move",
			this.selectLocationForMove,
		);
		Engine.registerHandler("show_return_debts", this.showReturnDebts);
		Engine.registerHandler(
			"select_debt_for_return",
			this.selectDebtForReturn,
		);
		Engine.registerHandler("return_debt_quantity", this.returnDebtQuantity);
		Engine.registerHandler("cancel", this.cancel);
		Engine.registerHandler("close", this.close);

		// Состояния
		Engine.registerState("select_item_take", this.stateSelectItemTake);
		Engine.registerState(
			"select_quantity_take",
			this.stateSelectQuantityTake,
		);
		Engine.registerState("select_item_add", this.stateSelectItemAdd);
		Engine.registerState(
			"select_quantity_add",
			this.stateSelectQuantityAdd,
		);
		Engine.registerState(
			"select_item_transfer",
			this.stateSelectItemTransfer,
		);
		Engine.registerState(
			"select_quantity_transfer",
			this.stateSelectQuantityTransfer,
		);
		Engine.registerState("select_recipient", this.stateSelectRecipient);
		Engine.registerState("select_item_move", this.stateSelectItemMove);
		Engine.registerState(
			"select_quantity_move",
			this.stateSelectQuantityMove,
		);
		Engine.registerState("select_location_to", this.stateSelectLocationTo);
		Engine.registerState(
			"select_debt_to_return",
			this.stateSelectDebtToReturn,
		);
		Engine.registerState(
			"confirm_return_quantity",
			this.stateConfirmReturnQuantity,
		);
	},

	// === ОБРАБОТЧИКИ (сокращённо, полная логика как была) ===
	async showItemsTake() {
		const items = await Database.getAllItems();
		Engine.context.availableItems = items.filter((i) => i.quantity > 0);
		Engine.currentState = "select_item_take";
		UI.renderActions();
	},

	async selectItemForTake(params) {
		Engine.context.selectedItem = params;
		Engine.currentState = "select_quantity_take";
		UI.renderActions();
		UI.addSystemMessage(`${params.itemName}. Сколько взять?`);
	},

	async takeQuantity(params) {
		const item = Engine.context.selectedItem;
		const qty = params.qty;
		const user = await Engine.getCurrentUser();
		try {
			const newQty = await Database.updateItemQuantity(item.itemId, -qty);
			await Logger.log(user.id, "взял", {
				itemId: item.itemId,
				quantity: qty,
				resultQuantity: newQty,
			});
			UI.addSystemMessage(
				`Взял ${qty} ${item.itemName}. Осталось: ${newQty}`,
			);
			Engine.resetState();
			UI.renderActions();
			await UI.renderLogs();
		} catch (e) {
			UI.addSystemMessage(`Ошибка: ${e.message}`, "error");
		}
	},

	// ... остальные обработчики по аналогии ...

	async cancel() {
		Engine.resetState();
		UI.renderActions();
		UI.addSystemMessage("Отменено");
	},

	async close() {
		UI.hideModal();
	},

	// === СОСТОЯНИЯ ===
	stateSelectItemTake() {
		const items = Engine.context.availableItems || [];
		if (items.length === 0) {
			UI.addSystemMessage("Нет предметов в наличии");
			return [
				{
					text: "Добавить предмет",
					action: "add_new_item",
					style: "primary",
				},
				{ text: "Назад", action: "cancel", style: "danger" },
			];
		}
		return items.map((item) => ({
			text: `${item.name} (${item.quantity})`,
			action: "select_item_for_take",
			params: { itemId: item.id, itemName: item.name },
		}));
	},

	stateSelectQuantityTake() {
		return [
			{ text: "1", action: "take_quantity", params: { qty: 1 } },
			{ text: "3", action: "take_quantity", params: { qty: 3 } },
			{ text: "5", action: "take_quantity", params: { qty: 5 } },
			{ text: "10", action: "take_quantity", params: { qty: 10 } },
			{ text: "Отмена", action: "cancel", style: "danger" },
		];
	},

	// ... остальные состояния по аналогии ...
};
