import { createContext } from 'react'

/**
 * What the layouts say in words of their own, apart from what an app passes them: one group per
 * layout, each text in the app's language. Most are names a screen reader reads.
 */
export interface LayoutMessages {
  /** FlowPage. */
  flowPage: {
    /** Names the list of the steps. */
    steps: string
    /** Names the button that goes back a step. */
    back: string
  }
  /** Inspector and InspectorPage. */
  inspector: {
    /** Names the choice of the side shown, where only one fits. */
    views: string
    /** Names the fields' side, unless the app's fieldsLabel does. */
    fields: string
  }
  /** ListDetailPage: the open record's pane. */
  listDetailPage: {
    /** Names the pane. */
    openRecord: string
    /** The button that closes it where it covers the list, as on a phone. */
    back: string
    /** Names the button that closes it beside the list. */
    close: string
  }
  /** A page in place of the one asked for, as the router's entry shows them. */
  page: {
    /** The heading while the page is being read. */
    loading: string
    /** The heading where the page could not be read. */
    failed: string
    /** The button that reads it again. */
    tryAgain: string
    /** The heading where there is no such page. */
    notFound: string
    /** What that means, under the heading. */
    notFoundText: string
  }
  /** Panel and Section. */
  panel: {
    /** The line while their content is being read. */
    loading: string
  }
  /** RecordPage. */
  recordPage: {
    /** Names what the app gives as the record's context, its aside. */
    context: string
  }
}

export const englishLayoutMessages: LayoutMessages = {
  flowPage: { steps: 'Steps', back: 'Back' },
  inspector: { views: 'Views', fields: 'Fields' },
  listDetailPage: { openRecord: 'Open record', back: 'Back', close: 'Close' },
  page: {
    loading: 'Loading…',
    failed: 'This page could not be loaded',
    tryAgain: 'Try again',
    notFound: 'Page not found',
    notFoundText: 'Nothing is at this address.',
  },
  panel: { loading: 'Loading…' },
  recordPage: { context: 'Context' },
}

/** The layouts' texts in German. */
export const germanLayoutMessages: LayoutMessages = {
  flowPage: { steps: 'Schritte', back: 'Zurück' },
  inspector: { views: 'Ansichten', fields: 'Felder' },
  listDetailPage: { openRecord: 'Eintrag öffnen', back: 'Zurück', close: 'Schließen' },
  page: {
    loading: 'Wird geladen…',
    failed: 'Diese Seite konnte nicht geladen werden',
    tryAgain: 'Erneut versuchen',
    notFound: 'Seite nicht gefunden',
    notFoundText: 'Unter dieser Adresse gibt es nichts.',
  },
  panel: { loading: 'Wird geladen…' },
  recordPage: { context: 'Kontext' },
}

/** The layouts' texts; SkelettProvider passes the app's, and English stands without one. */
export const LayoutMessagesContext = createContext(englishLayoutMessages)
