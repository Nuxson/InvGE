import { Core } from './core.js';
import { States } from './states.js';
import { Operations } from './operations.js';
import { Manage } from './manage.js';
import { Views } from './views.js';

Core._states = States;
Core._handlers = {
  ...Operations,
  ...Manage,
  ...Views
};

export const Actions = Core;

window.Actions = Actions;
