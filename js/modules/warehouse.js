import { Database } from "../core/db.js";
import { UI } from "../core/ui.js";
import { Utils } from "../core/utils.js";

export const WarehouseModule = {
	name: "warehouse",

	register(Engine) {
		// 1. Добавляем кнопку в главное меню
		Engine.registerMenuButton({
			text: "Склад",
			action: "show_warehouse",
			style: "primary",
			permission: "view_warehouse",
		});

		// 2. Регистрируем обработчики
		Engine.registerHandler("show_warehouse", this.showWarehouse);
		Engine.registerHandler("view_item_details", this.viewItemDetails);

		// 3. Регистрируем состояния (какие кнопки показывать)
		Engine.registerState("view_warehouse", this.stateWarehouse);
		Engine.registerState("view_item_details", this.stateItemDetails);
	},

	// === ОБРАБОТЧИКИ ===
	async showWarehouse() {
		const items = await Database.getAllItems();
		const categories = await Database.getAllCategories();
		const locations = await Database.getAllLocations();
		const catMap = Object.fromEntries(
			categories.map((c) => [c.id, c.name]),
		);
		const locMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));

		if (items.length === 0) {
			UI.addSystemMessage("Склад пуст");
			return;
		}

		const text = items
			.map(
				(i) =>
					`${i.name}: ${i.quantity} [${catMap[i.categoryId] || "-"} / ${locMap[i.locationId] || "-"}]`,
			)
			.join("\n");
		UI.addSystemMessage(`Склад (${items.length} позиций):\n${text}`);

		Engine.currentState = "view_warehouse";
		UI.renderActions();
	},

	async viewItemDetails(params) {
		Engine.context.selectedItemId = params.itemId;
		const item = await Database.getItem(params.itemId);
		if (!item) return;

		const categories = await Database.getAllCategories();
		const locations = await Database.getAllLocations();
		const catMap = Object.fromEntries(
			categories.map((c) => [c.id, c.name]),
		);
		const locMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));

		const logs = await Database.getItemLogs(params.itemId, 10);
		const logText =
			logs.length > 0
				? "\nПоследние действия:\n" +
					logs
						.reverse()
						.map(
							(l) =>
								`[${Utils.formatTime(l.timestamp)}] ${l.message}`,
						)
						.join("\n")
				: "\nИстория пуста";

		UI.addSystemMessage(
			`${item.name}\n` +
				`Количество: ${item.quantity}\n` +
				`Категория: ${catMap[item.categoryId] || "-"}\n` +
				`Локация: ${locMap[item.locationId] || "-"}` +
				logText,
		);

		Engine.currentState = "view_item_details";
		UI.renderActions();
	},

	// === СОСТОЯНИЯ ===
	async stateWarehouse() {
		const items = await Database.getAllItems();
		if (items.length === 0) {
			return [{ text: "Назад", action: "cancel", style: "danger" }];
		}
		const locations = await Database.getAllLocations();
		const locMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));
		const buttons = items.map((item) => ({
			text: `${item.name} (${item.quantity}) — ${locMap[item.locationId] || "-"}`,
			action: "view_item_details",
			params: { itemId: item.id, itemName: item.name },
		}));
		buttons.push({ text: "Назад", action: "cancel", style: "danger" });
		return buttons;
	},

	stateItemDetails() {
		return [
			{
				text: "Назад к складу",
				action: "show_warehouse",
				style: "primary",
			},
			{ text: "В главное меню", action: "cancel", style: "danger" },
		];
	},
};
