import { Database } from "./db.js";
import { UI } from "./ui.js";
import { Monitor } from "../modules/monitor.js";

export const Engine = {
	currentState: "main",
	context: {},
	currentUserId: null,

	// Сюда модули регистрируют свои обработчики и состояния
	_handlers: {},
	_states: {},
	_menuButtons: [], // кнопки, которые модули добавляют в главное меню

	setCurrentUser(userId) {
		this.currentUserId = userId;
	},

	async getCurrentUser() {
		if (!this.currentUserId) {
			const users = await Database.getAllUsers();
			if (users.length > 0) this.currentUserId = users[0].id;
			else return null;
		}
		return await Database.getUser(this.currentUserId);
	},

	async canPerform(action) {
		const user = await this.getCurrentUser();
		if (!user) return false;
		const permissions = {
			admin: [
				"take",
				"add",
				"transfer",
				"move",
				"return",
				"manage_items",
				"manage_categories",
				"manage_locations",
				"manage_users",
				"view_all",
				"view_warehouse",
				"view_users",
			],
			keeper: [
				"take",
				"add",
				"transfer",
				"move",
				"return",
				"view_all",
				"view_warehouse",
				"view_users",
			],
			user: [
				"take",
				"return",
				"view_own",
				"view_warehouse",
				"view_users",
			],
		};
		return permissions[user.role]?.includes(action) || false;
	},

	resetState() {
		this.currentState = "main";
		this.context = {};
	},

	// === РЕГИСТРАЦИЯ МОДУЛЕЙ ===
	registerHandler(name, fn) {
		this._handlers[name] = fn;
	},

	registerState(name, fn) {
		this._states[name] = fn;
	},

	registerMenuButton(config) {
		// config = { text, action, style, permission? }
		this._menuButtons.push(config);
	},

	clearMenuButtons() {
		this._menuButtons = [];
	},

	// === ВЫПОЛНЕНИЕ ===
	async execute(action, params = {}) {
		Monitor?.log("EXECUTE", `Выполнение: ${action}`, params);
		try {
			const handler = this._handlers[action];
			if (typeof handler === "function") {
				await handler.call(this, params);
				Monitor?.logActionExecution(action, params, true);
			} else {
				Monitor?.logActionExecution(
					action,
					params,
					false,
					new Error("Не найдено"),
				);
				console.error("Неизвестное действие:", action);
			}
		} catch (error) {
			Monitor?.logActionExecution(action, params, false, error);
			UI.addSystemMessage(`Ошибка: ${error.message}`, "error");
		}
	},

	async getActions() {
		if (this.currentState === "main") {
			// Главное меню: собираем кнопки от всех модулей
			const buttons = [];
			for (const btn of this._menuButtons) {
				if (btn.permission) {
					if (await this.canPerform(btn.permission)) {
						buttons.push({
							text: btn.text,
							action: btn.action,
							style: btn.style,
						});
					}
				} else {
					buttons.push({
						text: btn.text,
						action: btn.action,
						style: btn.style,
					});
				}
			}
			return buttons;
		}

		// Другие состояния: берём из зарегистрированных states
		const stateFn = this._states[this.currentState];
		if (!stateFn) return [];
		const result = stateFn.call(this);
		return result instanceof Promise ? await result : result;
	},
};

// Глобальный доступ для onclick в модалках
window.Engine = Engine;
window.Actions = Engine; // обратная совместимость
