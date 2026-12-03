import { Database } from "../core/db.js";
import { SeedData } from "../data/seed.js";
import { UI } from "../core/ui.js";
import { Engine } from "../core/engine.js";
import { initModules } from "../modules/index.js";

const App = {
	async init() {
		Database.init();
		await SeedData.init();
		UI.init();

		// Регистрируем все модули
		initModules();

		// Выбираем пользователя
		const users = await Database.getAllUsers();
		if (users.length > 0) {
			await this.selectUser(users[0].id);
		}

		await UI.renderLogs();
		await UI.renderActions();
		this.bindEvents();
	},

	async selectUser(userId) {
		Engine.setCurrentUser(userId);
		const user = await Engine.getCurrentUser();
		const roleNames = {
			admin: "админ",
			keeper: "кладовщик",
			user: "пользователь",
		};
		UI.setUserInfo(`${user.name} [${roleNames[user.role]}]`);
	},

	bindEvents() {
		// ... обработчики кнопок шапки ...
	},
};

window.App = App;
document.addEventListener("DOMContentLoaded", () => App.init());
