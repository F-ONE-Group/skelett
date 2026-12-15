import { createContext } from 'react'

/**
 * Hears what the page is called, from its titled PageHeader: provided by what frames the page
 * and shows its name, such as its tab. A title that is not plain text is not told.
 */
export const PageTitleContext = createContext<((title: string) => void) | null>(null)
