import { createContext } from 'react'

/**
 * What is done once an action or a form in a dialog is done, before it says so: reading the
 * page again, so that it shows what the action changed. Given by what knows how the page is
 * read, such as the router's entry, and awaited, so the action is running until the page is
 * current. Without one, a page shows its change itself.
 */
export const AfterActionContext = createContext<(() => unknown) | null>(null)
