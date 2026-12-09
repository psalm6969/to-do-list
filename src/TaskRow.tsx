import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import { MAX_TASK_LENGTH, normalizeText, type Task } from './tasks'

interface Props {
  task: Task
  onToggle: (id: string) => void
  onEdit: (id: string, text: string) => void
  onDelete: (id: string) => void
}

export function TaskRow({ task, onToggle, onEdit, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(task.text)
  const [invalid, setInvalid] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const editField = useRef<HTMLInputElement>(null)
  const movingFromEdit = useRef(false)

  useLayoutEffect(() => {
    if (editing) {
      editField.current?.focus()
      editField.current?.select()
    } else if (movingFromEdit.current) {
      movingFromEdit.current = false
      editButton.current?.focus()
    }
  }, [editing])

  function finishEditing() {
    movingFromEdit.current = true
    setEditing(false)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const text = normalizeText(draft)
    if (!text) {
      setInvalid(true)
      editField.current?.focus()
      return
    }
    onEdit(task.id, text)
    finishEditing()
  }

  return (
    <li className="task-row">
      <label className="task-toggle">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          aria-label={task.text}
        />
        <span aria-hidden="true" className="check-box"><Check size={14} strokeWidth={2.6} /></span>
      </label>
      {editing ? (
        <form className="edit-form" onSubmit={save} onKeyDown={event => {
          if (event.key === 'Escape') finishEditing()
        }}>
          <input
            ref={editField}
            className="edit-field"
            aria-label="Текст задачи"
            aria-invalid={invalid}
            aria-describedby={invalid ? `edit-error-${task.id}` : undefined}
            value={draft}
            maxLength={MAX_TASK_LENGTH}
            onChange={event => { setDraft(event.target.value); setInvalid(false) }}
          />
          <button type="submit" className="icon-button save-edit" aria-label="Сохранить изменения"><Check size={19} /></button>
          <button type="button" className="icon-button" aria-label="Отменить редактирование" onClick={finishEditing}><X size={19} /></button>
          {invalid && <p className="edit-error" id={`edit-error-${task.id}`}>Введите текст задачи.</p>}
        </form>
      ) : (
        <>
          <span className="task-text" data-completed={task.completed}>{task.text}</span>
          <button
            type="button"
            className="icon-button"
            aria-label={`Редактировать: ${task.text}`}
            ref={editButton}
            onClick={() => { setDraft(task.text); setInvalid(false); setEditing(true) }}
          ><Pencil size={17} /></button>
          <button type="button" className="icon-button delete-button" aria-label={`Удалить: ${task.text}`} onClick={() => onDelete(task.id)}>
            <Trash2 size={17} />
          </button>
        </>
      )}
    </li>
  )
}
