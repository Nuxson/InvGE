export const Monitor = {
  logs: [],
  maxLogs: 500,
  enabled: true,

  init() {
    console.log('[Monitor] Система мониторинга инициализирована');
  },

  log(type, message, data = {}) {
    if (!this.enabled) return;

    const entry = {
      timestamp: new Date(),
      type,
      message,
      data,
      stack: new Error().stack
    };

    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    console.log(`[Monitor:${type}] ${message}`, data);
  },

  // Проверка кнопки перед рендером
  validateButton(button, context = '') {
    if (!button) {
      this.log('ERROR', `Кнопка не определена ${context}`);
      return false;
    }

    if (!button.text || !button.action) {
      this.log('ERROR', `Кнопка без text или action ${context}`, button);
      return false;
    }

    return true;
  },

  // Проверка рендера кнопок в DOM
  validateRenderedButtons(buttons, container) {
    if (!container) {
      this.log('ERROR', 'Контейнер кнопок не найден');
      return;
    }

    const renderedCount = container.querySelectorAll('.action-btn').length;
    const expectedCount = buttons.length;

    if (renderedCount !== expectedCount) {
      this.log('ERROR', `Несоответствие количества кнопок: ожидалось ${expectedCount}, отрендерено ${renderedCount}`);
    } else {
      this.log('INFO', `Отрендерено ${renderedCount} кнопок`);
    }

    // Проверка видимости каждой кнопки
    buttons.forEach((btn, index) => {
      const element = container.querySelectorAll('.action-btn')[index];
      if (!element) {
        this.log('ERROR', `Кнопка ${index} (${btn.text}) не найдена в DOM`);
        return;
      }

      const rect = element.getBoundingClientRect();
      const isVisible = rect.width > 0 && rect.height > 0;
      const isDisabled = element.disabled;

      this.log('BUTTON', `Кнопка "${btn.text}": видима=${isVisible}, disabled=${isDisabled}, размер=${rect.width}x${rect.height}`);
    });
  },

  // Логирование клика по кнопке
  logButtonClick(buttonText, action, params = {}) {
    this.log('CLICK', `Клик по кнопке "${buttonText}"`, { action, params });
  },

  // Логирование выполнения действия
  logActionExecution(action, params = {}, success = true, error = null) {
    const status = success ? 'SUCCESS' : 'ERROR';
    const message = error ? `${action} failed: ${error.message}` : `${action} completed`;
    this.log(status, message, { action, params, error });
  },

  // Проверка состояния приложения
  validateAppState(currentState, context) {
    this.log('STATE', `Состояние: ${currentState}`, { context });
  },

  // Получение всех логов
  getLogs() {
    return [...this.logs];
  },

  // Получение логов по типу
  getLogsByType(type) {
    return this.logs.filter(l => l.type === type);
  },

  // Очистка логов
  clearLogs() {
    this.logs = [];
    this.log('INFO', 'Логи мониторинга очищены');
  },

  // Экспорт логов
  exportLogs() {
    const data = {
      timestamp: new Date().toISOString(),
      logs: this.logs.map(l => ({
        ...l,
        timestamp: l.timestamp.toISOString(),
        stack: l.stack ? l.stack.split('\n').slice(0, 3).join('\n') : null
      }))
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monitor-logs-${new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.log('INFO', 'Логи мониторинга экспортированы');
  }
};
