import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, Check, Circle, ClipboardList, ListChecks, Moon, Plus, Sun, Undo2, X } from 'lucide-react'
import { TaskRow } from './TaskRow'
import { addTask, filterTasks, getProgress, MAX_TASK_LENGTH, restoreTask, toggleTask, updateTask, type DeletedTask, type Filter, type Task } from './tasks'
import { browserStorage, readTasks, TASKS_KEY, THEME_KEY, writeStorage, type Theme } from './storage'

const filters = [
  { value: 'all', label: 'Все' },
  { value: 'active', label: 'Активные' },
  { value: 'completed', label: 'Выполненные' },
] as const

function readFilter(): Filter {
  const value = new URLSearchParams(location.search).get('filter')
  return value === 'active' || value === 'completed' ? value : 'all'
}

function filterUrl(filter: Filter) {
  const url = new URL(location.href)
  if (filter === 'all') url.searchParams.delete('filter')
  else url.searchParams.set('filter', filter)
  return url
}

const emptyCopy = {
  all: ['Здесь будут ваши задачи', 'Добавьте первое дело, чтобы начать.'],
  active: ['Активных задач нет', 'Добавьте задачу или откройте весь список.'],
  completed: ['Выполненных задач пока нет', 'Отметьте готовое дело в списке.'],
} satisfies Record<Filter, [string, string]>

export function App({ initialTheme }: { initialTheme: Theme }) {
  const [initial] = useState(() => readTasks(browserStorage))
  const [tasks, setTasks] = useState(initial.tasks)
  const [recovered, setRecovered] = useState(initial.recovered)
  const [theme, setTheme] = useState(initialTheme)
  const [filter, setFilter] = useState(readFilter)
  const [draft, setDraft] = useState('')
  const [deleted, setDeleted] = useState<DeletedTask | null>(null)
  const [taskSaveFailed, setTaskSaveFailed] = useState(false)
  const [themeSaveFailed, setThemeSaveFailed] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const composer = useRef<HTMLInputElement>(null)
  const undoButton = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    if (deleted) undoButton.current?.focus()
  }, [deleted])

  useEffect(() => {
    const onPopState = () => setFilter(readFilter())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (taskSaveFailed || (event.key !== TASKS_KEY && event.key !== null)) return
      const latest = readTasks(browserStorage)
      setTasks(latest.tasks)
      setRecovered(latest.recovered)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [taskSaveFailed])

  const visibleTasks = filterTasks(tasks, filter)
  const progress = getProgress(tasks)
  const date = new Date()
  const dateLabel = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long',
  }).format(date)
  const hasDraft = draft.trim().length > 0

  function selectFilter(nextFilter: Filter) {
    if (nextFilter === filter) return
    history.pushState(null, '', filterUrl(nextFilter))
    setFilter(nextFilter)
  }

  function saveTasks(nextTasks: Task[]) {
    setTasks(nextTasks)
    const saved = writeStorage(browserStorage, TASKS_KEY, JSON.stringify(nextTasks))
    setTaskSaveFailed(!saved)
    if (saved) setRecovered(false)
  }

  function latestTasks() {
    if (taskSaveFailed) return tasks
    const latest = readTasks(browserStorage)
    return latest.recovered ? tasks : latest.tasks
  }

  function submitTask(event: FormEvent) {
    event.preventDefault()
    if (!hasDraft) return
    const current = latestTasks()
    const nextTasks = addTask(current, draft, crypto.randomUUID())
    if (nextTasks === current) return
    saveTasks(nextTasks)
    setDraft('')
    if (filter === 'completed') selectFilter('all')
    setAnnouncement(`Добавлена задача: ${nextTasks.at(-1)?.text}`)
    composer.current?.focus()
  }

  function changeTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = nextTheme
    setTheme(nextTheme)
    setThemeSaveFailed(!writeStorage(browserStorage, THEME_KEY, nextTheme))
  }

  function changeStatus(id: string) {
    const nextTasks = toggleTask(latestTasks(), id)
    saveTasks(nextTasks)
    const changed = nextTasks.find(task => task.id === id)
    setAnnouncement(changed?.completed ? 'Задача выполнена.' : 'Задача снова активна.')
    if (filter !== 'all') composer.current?.focus()
  }

  function deleteTask(id: string) {
    const current = latestTasks()
    const index = current.findIndex(task => task.id === id)
    const task = current[index]
    if (!task) return
    setDeleted({ task, index })
    saveTasks(current.filter(item => item.id !== id))
    setAnnouncement(`Удалена задача: ${task.text}. Удаление можно отменить.`)
  }

  function undoDelete() {
    if (!deleted) return
    saveTasks(restoreTask(latestTasks(), deleted))
    if (!filterTasks([deleted.task], filter).length) selectFilter('all')
    setDeleted(null)
    setAnnouncement(`Восстановлена задача: ${deleted.task.text}`)
    composer.current?.focus()
  }

  const [emptyTitle, emptyText] = emptyCopy[tasks.length ? filter : 'all']

  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner flex items-center justify-between">
          <div className="brand flex items-center"><span className="brand-mark"><ListChecks size={21} strokeWidth={2.25} /></span>Список задач</div>
          <button className="theme-button icon-button" type="button" onClick={changeTheme}
            aria-label={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}>
            {theme === 'light' ? <Moon size={20} /> : <Sun size={21} />}
          </button>
        </div>
      </header>
      <main className="shell workspace">
        <section className="overview" aria-labelledby="page-title">
          <div>
            <p className="date">{dateLabel}</p>
            <h1 id="page-title">Мои задачи</h1>
          </div>
          <div className="progress">
            <div className="progress-label flex items-center justify-between">
              <label htmlFor="task-progress">Выполнено</label>
              <span className="progress-count">{progress.completed}<span> / {progress.total}</span></span>
            </div>
            <progress id="task-progress" value={progress.completed} max={progress.total || 1}
              aria-valuetext={`${progress.completed} из ${progress.total}, ${progress.percent}%`} />
          </div>
        </section>
        <form className="composer" onSubmit={submitTask}>
          <Plus className="composer-icon" aria-hidden="true" size={21} />
          <input ref={composer} className="composer-input" aria-label="Новая задача" maxLength={MAX_TASK_LENGTH}
            placeholder="Что нужно сделать?" value={draft} onChange={event => setDraft(event.target.value)} />
          <button className="primary" type="submit" disabled={!hasDraft}>Добавить</button>
        </form>
        {(recovered || taskSaveFailed || themeSaveFailed) && (
          <div className="notice" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <div>
              {recovered && <p>Часть данных не удалось прочитать. Доступные задачи восстановлены.</p>}
              {taskSaveFailed && <p>Браузер не сохранил задачи. Изменения могут пропасть после обновления.</p>}
              {themeSaveFailed && <p>Браузер не сохранил выбранную тему.</p>}
            </div>
          </div>
        )}
        <section className="list-panel" aria-label="Список задач">
          <nav className="filter-bar" aria-label="Фильтр задач">
            {filters.map(({ value, label }) => (
              <a key={value} href={filterUrl(value).href} aria-current={filter === value ? 'page' : undefined}
                onClick={event => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                  event.preventDefault()
                  selectFilter(value)
                }}>{label}</a>
            ))}
          </nav>
          {visibleTasks.length > 0 ? (
            <ul className="task-list">
              {visibleTasks.map(task => <TaskRow key={task.id} task={task} onToggle={changeStatus}
                onDelete={deleteTask} onEdit={(id, text) => {
                  saveTasks(updateTask(latestTasks(), id, text))
                  setAnnouncement('Текст задачи обновлён.')
                }} />)}
            </ul>
          ) : (
            <div className="empty">
              <span className="empty-mark">
                {tasks.length === 0 ? <ClipboardList size={28} /> :
                  filter === 'completed' ? <Check size={26} /> : <Circle size={24} />}
              </span>
              <h2>{emptyTitle}</h2>
              <p>{emptyText}</p>
            </div>
          )}
        </section>
      </main>
      <div className="sr-only" role="status">{announcement}</div>
      {deleted && (
        <div className="undo">
          <span>Задача удалена</span>
          <button className="undo-action" onClick={undoDelete} ref={undoButton}><Undo2 size={16} /> Отменить</button>
          <button className="icon-button" aria-label="Закрыть уведомление" onClick={() => {
            setDeleted(null)
            composer.current?.focus()
          }}><X size={18} /></button>
        </div>
      )}
    </>
  )
}
