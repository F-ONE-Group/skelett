import { Toast as BaseToast } from '@base-ui/react/toast'
import type { ToastManagerAddOptions } from '@base-ui/react/toast'
import type { Intent } from '../intent'

/** What Skelett keeps on each Base UI toast as its data. */
export interface ToastData {
  intent: Intent
}

/** What a toast shows and how long; Base UI's `type` and `data` are replaced by a Skelett intent. */
export interface ToastOptions extends Omit<
  ToastManagerAddOptions<ToastData>,
  'type' | 'data' | 'positionerProps' | 'transitionStatus'
> {
  /** Color family of the icon; neutral and accent show none. @default 'neutral' */
  intent?: Intent
}

export type ToastUpdateOptions = Omit<ToastOptions, 'id'>

export interface ToastApi {
  /** Shows a toast and returns its id. Adding an existing id updates that toast instead. */
  add: (options: ToastOptions) => string
  /** Changes a shown toast, such as from "Saving…" to "Saved". */
  update: (id: string, options: ToastUpdateOptions) => void
  /** Closes the toast with this id, or every toast without one. */
  close: (id?: string) => void
}

/** Passes intent on as Base UI's data, leaving the data unchanged when an update gives none. */
function toBase<Options extends ToastUpdateOptions>({ intent, ...options }: Options) {
  return intent ? { ...options, data: { intent } } : options
}

/**
 * Shows short, non-blocking feedback in the corner of the screen. Works anywhere under
 * SkelettProvider. Toasts close after 5 s unless timeout says otherwise (0 keeps them open);
 * set priority 'high' for messages screen readers should announce at once, such as failures.
 * actionProps adds a button, such as Undo; its children are the label.
 * The returned api stays the same between renders, so it is safe in effect dependencies.
 * @example useToast().add({ title: 'Order saved', intent: 'success' })
 */
export function useToast(): ToastApi {
  // Destructured so the compiler memoizes on Base UI's stable methods, not the manager,
  // which is a new object whenever the list of toasts changes.
  const { add, update, close } = BaseToast.useToastManager<ToastData>()
  return {
    add: (options) => add(toBase(options)),
    update: (id, options) => update(id, toBase(options)),
    close,
  }
}
