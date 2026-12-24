import { use } from 'react'
import type { ReactNode } from 'react'
import { LayoutMessagesContext } from '../messages'
import styles from './StateLines.module.css'

/** What a part of a page says of its content besides showing it, each told apart from the others. */
export interface StateLinesProps {
  /** What the part is for or what to do in it, in a line: it stays whether or not it is empty. */
  hint?: ReactNode
  /** While its content is being read: an empty part is not known to be empty yet. */
  loading?: boolean
  /** Why its content could not be read, which is not the same as there being none. */
  error?: ReactNode
}

/**
 * The lines of a Panel or a Section that are not its content. An empty result has none of
 * them: it is the heading alone, with its count.
 */
export function StateLines({
  hint,
  loading,
  error,
  framed,
}: StateLinesProps & { /** As a row of a panel, framed like its fields. */ framed?: boolean }) {
  const messages = use(LayoutMessagesContext).panel
  return (
    <>
      {error && (
        <p role="alert" data-kind="error" data-framed={framed || undefined} className={styles.line}>
          {error}
        </p>
      )}
      {loading && !error && (
        <p
          role="status"
          data-kind="loading"
          data-framed={framed || undefined}
          className={styles.line}
        >
          {messages.loading}
        </p>
      )}
      {hint && (
        <p data-kind="hint" data-framed={framed || undefined} className={styles.line}>
          {hint}
        </p>
      )}
    </>
  )
}
