import { Engine } from "../core/engine.js";

// Импорты модулей
import { OperationsModule } from "./operations.js";
import { WarehouseModule } from "./warehouse.js";
import { UsersViewModule } from "./users-view.js";
import { MonitorModule } from "./monitor.js";
import { BackupModule } from "./backup.js";

// Список активных модулей. Закомментируй любой — и он отключится.
const ACTIVE_MODULES = [
	MonitorModule, // мониторинг кнопок
	OperationsModule, // взять/положить/передать/переместить/вернуть
	WarehouseModule, // просмотр склада
	UsersViewModule, // просмотр пользователей
	BackupModule, // backup/restore/csv
];

// Регистрация всех модулей
export function initModules() {
	for (const mod of ACTIVE_MODULES) {
		if (typeof mod.register === "function") {
			mod.register(Engine);
		}
		console.log(`[Engine] Модуль зарегистрирован: ${mod.name}`);
	}
}
