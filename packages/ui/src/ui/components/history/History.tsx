import { use } from 'react'
import { formatDateTime } from '../../format/format'
import { useLocale } from '../../format/locale'
import { cx } from '../../utils/classNames'
import { ComponentMessagesContext } from '../messages'
import styles from './History.module.css'
import { actionOf, historyLines, readable } from './historyLines'
import type { HistoryEntry } from './historyLines'

export interface HistoryProps {
  /** The entries, the newest first, as the backend's trail gives a record's history. */
  entries: readonly HistoryEntry[]
  /**
   * What the app calls an event, by its name: { 'order.released': 'Released to the carrier' }.
   * Without one, made, changed and deleted are said in the messages' words, and any other by
   * its action: "order.released" is "Released".
   */
  events?: Record<string, string>
  /**
   * What the app calls a field, by its name in the backend's model, as its form labels it:
   * { due_on: 'Due' }, or by kind and name where two kinds differ, { 'order.price': 'Price' }.
   * Without one the name is read as words: "Due on".
   */
  fields?: Record<string, string>
  /**
   * Says a field's value as the page shows it, such as a date in the reader's format or a
   * customer by name. Return undefined for a value to stand as it is stored; a yes or a no
   * then stands in the messages' words.
   */
  formatValue?: (field: string, value: unknown) => string | undefined
  className?: string
}

/**
 * What happened to a record, the newest first: what was done, by whom and when, and each
 * field's change from what to what. In a Panel or a Section of the record's page, with the
 * entries of the record's history as the backend's audit trail has them. A part of the record,
 * such as an order's line, says which one it is.
 */
export function History({ entries, events = {}, fields, formatValue, className }: HistoryProps) {
  const messages = use(ComponentMessagesContext).history
  const locale = useLocale()
  if (entries.length === 0) return <p className={cx(styles.empty, className)}>{messages.empty}</p>
  const standard: Record<string, string> = {
    created: messages.created,
    updated: messages.updated,
    deleted: messages.deleted,
  }
  return (
    <ol data-slot="history" className={cx(styles.root, className)}>
      {entries.map((entry) => {
        const action = actionOf(entry.event)
        const what = events[entry.event] ?? standard[action] ?? readable(action)
        const lines = historyLines(entry, fields, formatValue, messages)
        return (
          <li key={entry.id} className={styles.entry}>
            <div className={styles.head}>
              <span className={styles.what}>
                {entry.recordLabel ? `${what}: ${entry.recordLabel}` : what}
              </span>
              <span className={styles.who}>
                {entry.actorKind === 'system' ? messages.system : (entry.actorLabel ?? '')}
                {' · '}
                <time dateTime={entry.occurredAt}>{formatDateTime(entry.occurredAt, locale)}</time>
              </span>
            </div>
            {lines.length > 0 && (
              <dl className={styles.changes}>
                {lines.map((line) => (
                  <div key={line.field} className={styles.change}>
                    <dt className={styles.field}>{line.label}</dt>
                    <dd className={styles.values}>
                      {line.redacted ? (
                        messages.changed
                      ) : (
                        <>
                          {line.old !== undefined && <s className={styles.old}>{line.old}</s>}
                          {line.old !== undefined && line.new !== undefined && ' → '}
                          {line.new}
                        </>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        )
      })}
    </ol>
  )
}
