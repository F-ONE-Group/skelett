import type { AnyFormApi } from '@tanstack/react-form'
import { clearIssues, isIssueReport, showIssues, showRecordIssues, standingIssues } from './issues'

// Text that did not parse, per form and field. The value behind it is stale, so saving waits.
// Keyed by the form's store: an app's form hook returns a copy of the FormApi with components
// added, while fields hold the FormApi itself, and both share one store.
const unparsed = new WeakMap<AnyFormApi['store'], Map<string, string>>()

/** Records or clears a field's unparsed text; FormInlineField reports it. */
export function setUnparsed(form: AnyFormApi, name: string, message: string | null) {
  const fields = unparsed.get(form.store) ?? new Map<string, string>()
  if (message === null) fields.delete(name)
  else fields.set(name, message)
  unparsed.set(form.store, fields)
}

/**
 * Asks what hides a field to show it, such as a closed Disclosure or an Inspector showing its
 * other side: the event goes up from the field, and a holder that shows it cancels the event.
 * The UI's utils have the same name for it in reveal.ts; the form layer imports no UI, so the
 * name is said here again.
 */
const revealEvent = 'skelett:reveal'

/**
 * Focuses the first field, in page order, that needs fixing (unparsed text, a failed rule or a
 * shown issue): its display button or its open editor. Fields are found by their data-name; a
 * field editing several form fields lists their names, separated by spaces. A field inside
 * something closed is shown first, and focused once that has opened.
 */
function focusFirstInvalid(form: AnyFormApi, element: ParentNode) {
  const names = new Set(unparsed.get(form.store)?.keys())
  for (const name of Object.keys(form.fieldInfo)) {
    if ((form.getFieldMeta(name)?.errors.length ?? 0) > 0) names.add(name)
  }
  if (names.size === 0) return
  for (const field of element.querySelectorAll<HTMLElement>('[data-name]')) {
    if (!(field.dataset.name ?? '').split(' ').some((name) => names.has(name))) continue
    const target = field.querySelector<HTMLElement>('input, textarea, button:not(:disabled)')
    if (!target) continue
    const opened = !field.dispatchEvent(
      new CustomEvent(revealEvent, { bubbles: true, cancelable: true }),
    )
    // What opened is laid out by the frame after next; until then the field takes no focus.
    if (opened) requestAnimationFrame(() => requestAnimationFrame(() => target.focus()))
    else target.focus()
    return
  }
}

/**
 * Validates and submits the form, then focuses the first field inside element that needs
 * fixing, if any.
 *
 * An edit still open in a field is ended first, so its text is committed, or shown as not
 * parsing, before anything is saved. Unparsed text blocks the save. A rejected save, an error
 * carrying issues such as a backend's 422 (see IssueReport), shows them on the fields and the
 * form; one without issues, such as a 500, shows its detail on the form. Anything else, such as
 * a network failure or a bug in onSubmit, shows saveFailed, such as "Could not save", and is
 * rethrown, so it still reaches the console. A refused save keeps the issues still standing;
 * once a save succeeds, the record's show again (see showRecordIssues). True once it is saved.
 */
export async function submitForm(
  form: AnyFormApi,
  element: ParentNode,
  saveFailed: string,
): Promise<boolean> {
  const active = document.activeElement
  if (active instanceof HTMLElement && active.closest('[data-name]')) active.blur()
  if (unparsed.get(form.store)?.size) {
    focusFirstInvalid(form, element)
    return false
  }
  // Issues no change has cleared still stand if the save is refused, so they show again then.
  const standing = standingIssues(form)
  clearIssues(form)
  // On a first attempt, handleSubmit skips validation while any field already has an error,
  // leaving the other rules unchecked. Validating first flags every field that needs fixing.
  await form.validateAllFields('submit')
  await form.validate('submit')
  try {
    await form.handleSubmit()
  } catch (error) {
    const report = isIssueReport(error) ? error : undefined
    const issues = report?.issues ?? []
    const message = issues.length > 0 ? undefined : report?.detail || saveFailed
    // The refusal's own come first, so a field shows the newer issue.
    showIssues(form, [...issues, ...standing], message)
    focusFirstInvalid(form, element)
    if (!report) throw error
    return false
  }
  showRecordIssues(form)
  focusFirstInvalid(form, element)
  // A rule that does not hold stops the save before it is sent.
  return form.state.isSubmitSuccessful
}
