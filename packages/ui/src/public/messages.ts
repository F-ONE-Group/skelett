import { englishFormMessages } from '../form/messages'
import type { FormMessages } from '../form/messages'
import { englishComponentMessages } from '../ui/components/messages'
import type { ComponentMessages } from '../ui/components/messages'
import { englishLayoutMessages } from '../ui/layouts/messages'
import type { LayoutMessages } from '../ui/layouts/messages'

/**
 * Every text Skelett shows or reads out in words of its own, grouped by component, for an app
 * to give SkelettProvider in its language. A text is a string, or a function of the values it
 * names, such as a count, so that a language puts them where its grammar wants them and says
 * its own plurals. Typed as SkelettMessages, a language has the typecheck name each text it
 * lacks and each function that takes the wrong values; englishMessages is the one to start
 * from, and shows each function at work.
 *
 * What an app passes a component, such as a label or a title, is the app's to translate and
 * is not here. Dates and numbers follow LocaleContext.
 *
 * @example
 * const german: SkelettMessages = {
 *   actionGroup: { moreActions: 'Weitere Aktionen' },
 *   dataGrid: {
 *     rowCount: (shown, total) =>
 *       shown === total ? `${total} Zeilen` : `${shown} von ${total} Zeilen`,
 *     // …and every other text of the group
 *   },
 *   // …and every other group
 * }
 *
 * <SkelettProvider messages={german}>
 */
export interface SkelettMessages extends ComponentMessages, LayoutMessages, FormMessages {}

/** Skelett's texts in English: what it says without an app's messages. */
export const englishMessages: SkelettMessages = {
  ...englishComponentMessages,
  ...englishLayoutMessages,
  ...englishFormMessages,
}
