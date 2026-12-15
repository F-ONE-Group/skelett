/**
 * Color families every component accepts through its intent prop and data-intent attribute.
 * tokens/intents.css maps each one to --intent-* roles; keep both lists in sync.
 */
export const intents = ['accent', 'neutral', 'danger', 'success', 'warning', 'info'] as const

export type Intent = (typeof intents)[number]
