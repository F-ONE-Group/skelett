import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { Button } from '../button'
import { CircleAlertIcon, CircleCheckIcon, TrashIcon, UploadIcon } from '../Icons'
import { Spinner } from '../spinner'
import styles from './FileField.module.css'

/** Where the app's check of a file stands. */
export type FileState = 'checking' | 'accepted' | 'doubtful' | 'forced'

export interface FileFieldFile {
  /** Stable, such as the upload's id. */
  id: string
  name: string
  /**
   * checking: under way. accepted: the right file. doubtful: the app doubts it, and says why in
   * message. forced: used anyway by the person, who checks what was read from it later.
   */
  state: FileState
  /** What the app made of it, such as the kind of paper and its number. */
  detail?: ReactNode
  /** Why it is doubtful, in words the person acts on. */
  message?: ReactNode
  /** What else can be done with it, such as moving it where it belongs: Buttons. */
  actions?: ReactNode
}

export interface FileFieldProps {
  /** Names the field, such as "Customs out of the EU". */
  label: string
  /** What is expected, one of them: shown with "or" between them. */
  expects: readonly string[]
  /** What makes a file the right one, in a line. */
  hint?: ReactNode
  files: readonly FileFieldFile[]
  /** A file was chosen or dropped; the app adds it as checking, then answers. */
  onAdd: (file: File) => void
  onRemove: (id: string) => void
  /** Takes a doubtful file as it is. Without it, a doubtful file can only be replaced. */
  onUseAnyway?: (id: string) => void
  /** @default 'application/pdf,image/*' */
  accept?: string
  disabled?: boolean
}

// English until the i18n setup lands; kept together so they move as one.
const messages = {
  oneOf: 'One of these',
  expected: 'Expected',
  or: 'or',
  upload: 'Upload a file',
  another: 'Add another',
  drop: 'PDF or photo, chosen or dropped here. It is checked as soon as it is in.',
  checking: 'Checking…',
  useAnyway: 'Use it anyway',
  forced: 'Used anyway: check what was read from it.',
  remove: (name: string) => `Remove ${name}`,
}

/**
 * Asks for a file by what it should be, takes it by a tap or a drop, and shows what the app's
 * check made of each: a tick, or why it doubts it and what can be done about it, which may be
 * to use it anyway, knowing there is something to correct later. The app does the checking;
 * the field shows where it stands.
 */
export function FileField({
  label,
  expects,
  hint,
  files,
  onAdd,
  onRemove,
  onUseAnyway,
  accept = 'application/pdf,image/*',
  disabled,
}: FileFieldProps) {
  const id = useId()
  const [over, setOver] = useState(false)
  return (
    <div
      data-slot="file-field"
      role="group"
      aria-labelledby={`${id}-label`}
      className={styles.root}
    >
      <div className={styles.expects}>
        <span id={`${id}-label`} className={styles.caption}>
          {label} · {expects.length > 1 ? messages.oneOf : messages.expected}
        </span>
        <span className={styles.options}>
          {expects.map((option, index) => (
            <span key={option} className={styles.optionWrap}>
              {index > 0 && <span className={styles.or}>{messages.or}</span>}
              <span className={styles.option}>{option}</span>
            </span>
          ))}
        </span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
      {files.length > 0 && (
        <ul className={styles.files} aria-live="polite">
          {files.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              onRemove={() => onRemove(file.id)}
              onUseAnyway={onUseAnyway && (() => onUseAnyway(file.id))}
            />
          ))}
        </ul>
      )}
      <label
        className={cx(styles.drop, over && styles.over)}
        data-disabled={disabled || undefined}
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          const file = event.dataTransfer.files[0]
          if (file && !disabled) onAdd(file)
        }}
      >
        <UploadIcon className={styles.dropIcon} />
        <span className={styles.dropTitle}>
          {files.length > 0 ? messages.another : messages.upload}
        </span>
        <span className={styles.hint}>{messages.drop}</span>
        <input
          type="file"
          accept={accept}
          disabled={disabled}
          className={styles.input}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onAdd(file)
            event.target.value = ''
          }}
        />
      </label>
    </div>
  )
}

function FileRow({
  file,
  onRemove,
  onUseAnyway,
}: {
  file: FileFieldFile
  onRemove: () => void
  onUseAnyway?: () => void
}) {
  const doubtful = file.state === 'doubtful'
  const mark =
    file.state === 'checking' ? (
      <Spinner />
    ) : file.state === 'accepted' ? (
      <CircleCheckIcon />
    ) : (
      <CircleAlertIcon />
    )
  return (
    <li className={styles.file} data-state={file.state}>
      <span className={styles.mark}>{mark}</span>
      <div className={styles.fileText}>
        <span className={styles.name}>{file.name}</span>
        {file.state === 'checking' && <span className={styles.line}>{messages.checking}</span>}
        {file.detail && file.state !== 'checking' && (
          <span className={styles.line}>{file.detail}</span>
        )}
        {doubtful && file.message && <span className={styles.line}>{file.message}</span>}
        {file.state === 'forced' && <span className={styles.line}>{messages.forced}</span>}
        {(file.actions || (doubtful && onUseAnyway)) && (
          <div className={styles.actions}>
            {file.actions}
            {doubtful && onUseAnyway && (
              <Button size="sm" variant="outline" intent="neutral" onClick={onUseAnyway}>
                {messages.useAnyway}
              </Button>
            )}
          </div>
        )}
      </div>
      {file.state !== 'checking' && (
        <Button
          size="sm"
          variant="ghost"
          intent="neutral"
          iconOnly
          aria-label={messages.remove(file.name)}
          onClick={onRemove}
        >
          <TrashIcon data-icon="only" />
        </Button>
      )}
    </li>
  )
}
