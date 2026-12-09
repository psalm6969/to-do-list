import { normalizeText, type Task } from './tasks'

export type Theme = 'light' | 'dark'
export const TASKS_KEY = 'daylist.tasks.v1'
export const THEME_KEY = 'daylist.theme.v1'

export function readTasks(storage: Pick<Storage, 'getItem'>) {
  try {
    const raw = storage.getItem(TASKS_KEY)
    if (raw === null) return { tasks: [], recovered: false }
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return { tasks: [], recovered: true }

    const tasks: Task[] = []
    const ids = new Set<string>()
    for (const entry of value as unknown[]) {
      if (typeof entry !== 'object' || entry === null) continue
      const { id, text, completed } = entry as Partial<Task>
      if (typeof id !== 'string' || !id.trim() || ids.has(id) ||
          typeof text !== 'string' || typeof completed !== 'boolean') continue
      const normalized = normalizeText(text)
      if (!normalized) continue
      ids.add(id)
      tasks.push({ id, text: normalized, completed })
    }
    return { tasks, recovered: tasks.length !== value.length }
  } catch {
    return { tasks: [], recovered: true }
  }
}

export function readTheme(storage: Pick<Storage, 'getItem'>, systemTheme: Theme): Theme {
  try {
    const savedTheme = storage.getItem(THEME_KEY)
    return savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : systemTheme
  } catch {
    return systemTheme
  }
}

export function writeStorage(storage: Pick<Storage, 'setItem'>, key: string, value: string): boolean {
  try {
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

// Accessing the LocalStorage property can itself throw in restricted browser contexts.
export const browserStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
}
