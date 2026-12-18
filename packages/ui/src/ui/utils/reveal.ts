/**
 * How a field that is out of sight inside something closed is brought into sight before it is
 * focused: the event is sent from the field and goes up through what holds it, and each holder
 * that hides it and hears it, such as a closed Disclosure or an Inspector showing its other
 * side, shows it and cancels the event to say that it did. The form layer sends the same event
 * by this name before it focuses a field that needs fixing.
 */
export const revealEvent = 'skelett:reveal'

/** Has every holder that hides the element show it. True where one had to. */
export function reveal(element: Element): boolean {
  return !element.dispatchEvent(new CustomEvent(revealEvent, { bubbles: true, cancelable: true }))
}
