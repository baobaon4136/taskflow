import { EventEmitter } from 'events';

// Event bus trong bộ nhớ của tiến trình Node.js (đủ cho 1 máy chủ; nhiều máy chủ cần Redis pub/sub)
const g = globalThis as unknown as { _bus?: EventEmitter };
function bus(): EventEmitter {
  if (!g._bus) { g._bus = new EventEmitter(); g._bus.setMaxListeners(0); }
  return g._bus;
}

export interface ProjectEvent { type: string; by: number }

export function publish(projectId: number, by: number, type = 'task') {
  bus().emit(`project:${projectId}`, { type, by } satisfies ProjectEvent);
}

export function subscribe(projectId: number, fn: (e: ProjectEvent) => void) {
  const key = `project:${projectId}`;
  bus().on(key, fn);
  return () => { bus().off(key, fn); };
}
