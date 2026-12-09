export type Task = { id: string; text: string; completed: boolean }
export type Filter = 'all' | 'active' | 'completed'
export type DeletedTask = { task: Task; index: number }

export const MAX_TASK_LENGTH = 240

export function normalizeText(value: string): string | null {
  const text = value.trim()
  return text.length > 0 && text.length <= MAX_TASK_LENGTH ? text : null
}

export function addTask(tasks: Task[], text: string, id: string): Task[] {
  const normalized = normalizeText(text)
  return normalized ? [...tasks, { id, text: normalized, completed: false }] : tasks
}

export function updateTask(tasks: Task[], id: string, text: string): Task[] {
  const normalized = normalizeText(text)
  if (!normalized) return tasks
  return tasks.map(task => task.id === id ? { ...task, text: normalized } : task)
}

export function toggleTask(tasks: Task[], id: string): Task[] {
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task)
}

export function restoreTask(tasks: Task[], { task, index }: DeletedTask): Task[] {
  if (tasks.some(item => item.id === task.id)) return tasks
  return [...tasks.slice(0, index), task, ...tasks.slice(index)]
}

export function filterTasks(tasks: Task[], filter: Filter): Task[] {
  if (filter === 'all') return tasks
  return tasks.filter(task => task.completed === (filter === 'completed'))
}

export function getProgress(tasks: Task[]) {
  const completed = tasks.filter(task => task.completed).length
  return {
    total: tasks.length,
    completed,
    percent: tasks.length ? Math.round(completed / tasks.length * 100) : 0,
  }
}
