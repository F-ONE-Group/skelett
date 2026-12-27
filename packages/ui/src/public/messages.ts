import { englishFormMessages, germanFormMessages } from '../form/messages'
import type { FormMessages } from '../form/messages'
import { englishComponentMessages, germanComponentMessages } from '../ui/components/messages'
import type { ComponentMessages } from '../ui/components/messages'
import { englishLayoutMessages, germanLayoutMessages } from '../ui/layouts/messages'
import type { LayoutMessages } from '../ui/layouts/messages'

/**
 * Every text Skelett shows or reads out in words of its own, grouped by component. Skelett says
 * them in English and in German itself: englishMessages and germanMessages, for an app to give
 * SkelettProvider as its language is. A text is a string, or a function of the values it names,
 * such as a count, so that a language puts them where its grammar wants them and says its own
 * plurals. Another language is the app's, typed as SkelettMessages: the typecheck then names
 * each text it lacks and each function that takes the wrong values.
 *
 * What an app passes a component, such as a label or a title, is the app's to translate and
 * is not here. Dates and numbers follow LocaleContext.
 *
 * @example
 * <SkelettProvider messages={language === 'de' ? germanMessages : englishMessages}>
 *
 * @example
 * const french: SkelettMessages = {
 *   actionGroup: { moreActions: 'Autres actions', cancel: 'Annuler', failed: 'Cela n’a pas marché' },
 *   dataGrid: {
 *     rowCount: (shown, total) =>
 *       shown === total ? `${total} lignes` : `${shown} lignes sur ${total}`,
 *     // …and every other text of the group
 *   },
 *   // …and every other group
 * }
 */
export interface SkelettMessages extends ComponentMessages, LayoutMessages, FormMessages {}

/** Skelett's texts in English: what it says without an app's messages. */
export const englishMessages: SkelettMessages = {
  ...englishComponentMessages,
  ...englishLayoutMessages,
  ...englishFormMessages,
}

/** Skelett's texts in German. */
export const germanMessages: SkelettMessages = {
  ...germanComponentMessages,
  ...germanLayoutMessages,
  ...germanFormMessages,
}
