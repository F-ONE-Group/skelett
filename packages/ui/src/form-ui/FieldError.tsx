import { useSelector } from '@tanstack/react-form'
import { useFieldContext } from '../form/contexts'
import { firstMessage } from '../form/messages'
import { hasIssue } from '../form/save/issues'
import styles from './FieldError.module.css'

/**
 * The surrounding field's error as text, for fields without an InlineField to show it, such as
 * a list of consignments that must not be empty. Shows once the field was touched or a submit
 * was attempted, like InlineField's errors; an issue shows at once.
 */
export function FieldError() {
  const field = useFieldContext<unknown>()
  const submitted = useSelector(field.form.store, (state) => state.submissionAttempts > 0)
  const { isTouched, errors } = field.state.meta
  const message = isTouched || submitted || hasIssue(field) ? firstMessage(errors) : undefined
  return message ? (
    <p className={styles.root} role="alert" data-name={field.name}>
      {message}
    </p>
  ) : null
}
