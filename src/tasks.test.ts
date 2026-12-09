import { describe, expect, it } from 'vitest'
import { addTask, filterTasks, getProgress, MAX_TASK_LENGTH, normalizeText, restoreTask, toggleTask, updateTask, type Task } from './tasks'

const original: Task = { id: 'first', text: 'Проверить почту', completed: false }

describe('Список задач', () => {
  it('добавляет несколько задач по порядку и удаляет краевые пробелы', () => {
    const tasks = addTask(addTask([], '  Проверить почту  ', 'first'), 'Позвонить', 'second')
    expect(tasks).toEqual([original, { id: 'second', text: 'Позвонить', completed: false }])
  })

  it('отклоняет пустую строку и текст сверх лимита', () => {
    const tasks = [original]
    expect(addTask(tasks, ' \n\t ', 'other')).toBe(tasks)
    expect(normalizeText('я'.repeat(MAX_TASK_LENGTH))).toHaveLength(MAX_TASK_LENGTH)
    expect(normalizeText('я'.repeat(MAX_TASK_LENGTH + 1))).toBeNull()
  })

  it('редактирует текст, сохраняя состояние и идентификатор', () => {
    const tasks = [{ ...original, completed: true }]
    expect(updateTask(tasks, original.id, ' Новая задача ')).toEqual([{ ...tasks[0], text: 'Новая задача' }])
    expect(updateTask(tasks, original.id, '  ')).toBe(tasks)
  })

  it('переключает состояние в обе стороны', () => {
    const completed = toggleTask([original], original.id)
    expect(completed[0]?.completed).toBe(true)
    expect(toggleTask(completed, original.id)).toEqual([original])
  })

  it('восстанавливает удалённую задачу на её место без дубликатов', () => {
    const other = { ...original, id: 'other' }
    const result = restoreTask([other], { task: original, index: 0 })
    expect(result).toEqual([original, other])
    expect(restoreTask(result, { task: original, index: 0 })).toBe(result)
  })

  it('фильтрует задачи и рассчитывает реальный прогресс', () => {
    const completed = { ...original, id: 'other', completed: true }
    const tasks = [original, completed]
    expect(filterTasks(tasks, 'all')).toEqual(tasks)
    expect(filterTasks(tasks, 'active')).toEqual([original])
    expect(filterTasks(tasks, 'completed')).toEqual([completed])
    expect(getProgress(tasks)).toEqual({ completed: 1, total: 2, percent: 50 })
    expect(getProgress([]).percent).toBe(0)
  })
})
