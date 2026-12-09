import { describe, expect, it } from 'vitest'
import { readTasks, readTheme, TASKS_KEY, THEME_KEY, writeStorage } from './storage'

const task = { id: 'one', text: 'Пройти тест', completed: true }
const unavailable = {
  getItem() { throw new Error('blocked') },
  setItem() { throw new Error('blocked') },
}

describe('Локальное хранилище', () => {
  it('восстанавливает текст и статус задачи, а также тему', () => {
    const data = new Map<string, string>()
    const storage = { setItem: (key: string, value: string) => { data.set(key, value) }, getItem: (key: string) => data.get(key) ?? null }
    expect(writeStorage(storage, TASKS_KEY, JSON.stringify([task]))).toBe(true)
    expect(writeStorage(storage, THEME_KEY, 'dark')).toBe(true)
    expect(readTasks(storage)).toEqual({ tasks: [task], recovered: false })
    expect(readTheme(storage, 'light')).toBe('dark')
  })

  it('отличает первый запуск от повреждённого JSON или неверной структуры', () => {
    expect(readTasks({ getItem: () => null })).toEqual({ tasks: [], recovered: false })
    for (const value of ['{', '{}', 'null']) {
      expect(readTasks({ getItem: () => value })).toEqual({ tasks: [], recovered: true })
    }
  })

  it('оставляет корректные записи, пропуская невалидные записи и дубликаты', () => {
    const getItem = () => JSON.stringify([task, task, null, { ...task, id: 'two', completed: 'yes' }])
    expect(readTasks({ getItem })).toEqual({ tasks: [task], recovered: true })
  })

  it('возвращает явную ошибку записи и системную тему при запрете хранилища', () => {
    expect(writeStorage(unavailable, TASKS_KEY, '[]')).toBe(false)
    expect(readTasks(unavailable)).toEqual({ tasks: [], recovered: true })
    expect(readTheme(unavailable, 'dark')).toBe('dark')
  })
})
