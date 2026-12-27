import { createContext } from 'react'

/**
 * What the components say in words of their own, apart from what an app passes them: one group
 * per component, each text in the app's language. A text that takes values is a function of
 * them, so a language puts them where its grammar wants them.
 */
export interface ComponentMessages {
  /** ActionGroup and ActionMenu. */
  actionGroup: {
    /** Names the button that opens the actions that are not buttons. */
    moreActions: string
    /** The button that leaves an action it asked about, unless the action says another. */
    cancel: string
    /** Why an action could not be done, where neither the error nor the action says. */
    failed: string
  }
  /** Breadcrumb. */
  breadcrumb: {
    /** Names the trail for a screen reader, unless the app gives it an aria-label. */
    label: string
  }
  /** History, what happened to a record. */
  history: {
    /** What an entry says of a record that was made, changed or deleted. */
    created: string
    updated: string
    deleted: string
    /** In place of a name, for what the app did by itself. */
    system: string
    /** In place of a secret field's values, such as a password's. */
    changed: string
    /** A yes-or-no field's value. */
    yes: string
    no: string
    /** In place of the entries, while there are none. */
    empty: string
  }
  /** DataGrid: its toolbar, filters, columns menu, views and the line under the rows. */
  dataGrid: {
    /** A yes-or-no column's value, and the choice in its filter. */
    yes: string
    no: string
    /** The search box's placeholder. */
    search: string
    /** Names the search box for a screen reader, with the grid's label, such as "Orders". */
    searchLabel: (label: string) => string
    /** Heads the column of the rows' actions, for a screen reader. */
    actions: string
    /** While the rows are being read. */
    loading: string
    /** While more rows are being read, under the ones shown. */
    loadingMore: string
    /** The button that reads more rows. */
    loadMore: string
    /** While there are no rows at all, unless the app's emptyText says otherwise. */
    empty: string
    /** While the search or the filters leave no row. */
    noMatches: string
    /** Under the rows: how many show of how many; shown equals total while none is left out. */
    rowCount: (shown: number, total: number) => string
    /** Under paged rows: how many are shown, and whether more follow below. */
    loadedCount: (shown: number, more: boolean) => string
    /** The button that clears the filters, with how many there are. */
    clearFilters: (count: number) => string
    /** Names a column's filter button and heads its filter, with the column's header. */
    filter: (header: string) => string
    /** The filter's buttons. */
    apply: string
    clear: string
    /** A text filter's choices: the text is in the value, or is the value. */
    contains: string
    equals: string
    /** Names, for a screen reader, the choice between contains and equals. */
    match: string
    /** Names, for a screen reader, the field of a filter's value. */
    value: string
    /** A range filter's two ends, of numbers or dates. */
    from: string
    to: string
    /** Names, for a screen reader, the choices of a filter by several values. */
    values: string
    /** The button that picks and orders the columns, and its title. */
    columns: string
    /** Moves a column, named by its header, in the columns menu. */
    moveUp: (header: string) => string
    moveDown: (header: string) => string
    /** Heads the list of saved views. */
    views: string
    /** The view that is no saved one: every column as the app sets it. */
    standardView: string
    /** Beside the view the grid opens with, in brackets. */
    defaultView: string
    /** Beside a view that has been changed since it was saved, in brackets. */
    modified: string
    /** The views menu's actions. */
    saveView: string
    saveViewAs: string
    discardChanges: string
    makeDefault: string
    deleteView: string
    /** The new view's name, as its field's label. */
    viewName: string
    /** The new view dialog's buttons. */
    save: string
    cancel: string
    /** Heads the dialog that saves a new view. */
    newViewTitle: string
    /** Under the name, when a view has it already. */
    nameTaken: string
    /**
     * In a toast, where a change to a view, saving or deleting it, was refused without a reason
     * and is taken back.
     */
    viewNotSaved: string
    /** Asks before a view, named, is deleted, with what that means and the button that does it. */
    deleteViewTitle: (name: string) => string
    deleteViewDescription: string
    delete: string
  }
  /** Dialog. */
  dialog: {
    /** The close button: its name for a screen reader, and its text where it has one. */
    close: string
  }
  /** FileField. */
  fileField: {
    /** After the field's label, before what it expects: one of several, or the one. */
    oneOf: string
    expected: string
    /** Between the things it expects. */
    or: string
    /** The button that adds a file: the first one, and another. */
    upload: string
    another: string
    /** Under the button: what may be added, and how. */
    drop: string
    /** While the app checks a file. */
    checking: string
    /** The button that takes a doubtful file as it is, and the line under a file taken so. */
    useAnyway: string
    forced: string
    /** Names, for a screen reader, the button that removes a file, named. */
    remove: (name: string) => string
  }
  /** InlineField: why typed text is not taken, and its select's list. */
  inlineField: {
    /** Why the text typed is not taken, by the field's type. */
    invalidNumber: string
    invalidInteger: string
    invalidDate: string
    invalidTime: string
    invalidDateTime: string
    /** A date and time in a given time zone, such as at a time the clocks skip. */
    invalidZonedDateTime: string
    /** The button that edits a long text in a larger box. */
    expand: string
    /** A select's list, when nothing matches what is typed, and while it searches. */
    noMatches: string
    searching: string
    /** The item that creates an option of the text typed. */
    create: (text: string) => string
    /** Under the list: how many more matches there are than show. */
    more: (count: number) => string
    /** Names, for a screen reader, the button that removes a chosen option, named. */
    remove: (label: string) => string
    /** Names, for a screen reader, the button that clears the choice. */
    clear: string
    /** When the app could not create the option. */
    createFailed: string
  }
  /** MapView: its zoom buttons' names. */
  map: {
    zoomIn: string
    zoomOut: string
  }
  /** PageViewer. */
  pageViewer: {
    /** Name, for a screen reader, the buttons that turn to the page before and the page after. */
    previousPage: string
    nextPage: string
    /** Describes the page shown, for a screen reader: its number, and how many there are. */
    page: (page: number, pages: number) => string
    /** The button that turns to the page, by its number, that the highlight is on. */
    showPage: (page: number) => string
  }
  /** ProgressRing. */
  progressRing: {
    /** Says how far it is, for a screen reader: how many are done, of how many. */
    value: (done: number, total: number) => string
  }
  /** Sheet. */
  sheet: {
    /** Names the close button for a screen reader. */
    close: string
  }
  /** Sidebar and SidebarTrigger. */
  sidebar: {
    /** Names the button and the edge that open and close the sidebar, and is the edge's tooltip. */
    toggle: string
    /** Names the sidebar for a screen reader where it opens over the page, and says what it is. */
    title: string
    description: string
  }
  /** SummaryTable. */
  summaryTable: {
    /** Heads the column of the rows' actions, for a screen reader. */
    actions: string
  }
  /** The toasts. */
  toast: {
    /** Names a toast's close button for a screen reader. */
    close: string
  }
  /** Workspace and its tabs. */
  workspace: {
    /** Name, for a screen reader, the buttons that minimize, maximize and close the workspace. */
    minimize: string
    maximize: string
    close: string
    /** Names the button that closes a tab, named. */
    closeTab: (label: string) => string
    /** Read with a tab that has unsaved changes. */
    unsaved: string
  }
}

export const englishComponentMessages: ComponentMessages = {
  actionGroup: { moreActions: 'More actions', cancel: 'Cancel', failed: 'That did not work' },
  breadcrumb: { label: 'Breadcrumb' },
  history: {
    created: 'Created',
    updated: 'Changed',
    deleted: 'Deleted',
    system: 'The system',
    changed: 'changed',
    yes: 'Yes',
    no: 'No',
    empty: 'Nothing has happened yet',
  },
  dataGrid: {
    yes: 'Yes',
    no: 'No',
    search: 'Search',
    searchLabel: (label) => `Search ${label}`,
    actions: 'Actions',
    loading: 'Loading',
    loadingMore: 'Loading more',
    loadMore: 'Load more',
    empty: 'No rows',
    noMatches: 'No rows match',
    rowCount: (shown, total) =>
      shown === total ? `${total} ${total === 1 ? 'row' : 'rows'}` : `${shown} of ${total} rows`,
    loadedCount: (shown, more) =>
      `${shown} ${shown === 1 ? 'row' : 'rows'}${more ? ', more below' : ''}`,
    clearFilters: (count) => `Clear ${count === 1 ? 'filter' : `${count} filters`}`,
    filter: (header) => `Filter ${header}`,
    apply: 'Apply',
    clear: 'Clear',
    contains: 'Contains',
    equals: 'Equals',
    match: 'Match',
    value: 'Value',
    from: 'From',
    to: 'To',
    values: 'Values',
    columns: 'Columns',
    moveUp: (header) => `Move ${header} up`,
    moveDown: (header) => `Move ${header} down`,
    views: 'Views',
    standardView: 'Standard',
    defaultView: 'default',
    modified: 'modified',
    saveView: 'Save changes',
    saveViewAs: 'Save as new view…',
    discardChanges: 'Discard changes',
    makeDefault: 'Open with this view',
    deleteView: 'Delete view',
    viewName: 'Name',
    save: 'Save',
    cancel: 'Cancel',
    newViewTitle: 'Save as new view',
    nameTaken: 'A view has this name already',
    viewNotSaved: 'The change to the view could not be saved',
    deleteViewTitle: (name) => `Delete the view "${name}"?`,
    deleteViewDescription: 'This cannot be undone.',
    delete: 'Delete',
  },
  dialog: { close: 'Close' },
  fileField: {
    oneOf: 'One of these',
    expected: 'Expected',
    or: 'or',
    upload: 'Upload a file',
    another: 'Add another',
    drop: 'PDF or photo, chosen or dropped here. It is checked as soon as it is in.',
    checking: 'Checking…',
    useAnyway: 'Use it anyway',
    forced: 'Used anyway: check what was read from it.',
    remove: (name) => `Remove ${name}`,
  },
  inlineField: {
    invalidNumber: 'Enter a number',
    invalidInteger: 'Enter a whole number',
    invalidDate: 'Enter a date, such as 3.11 or 3.11.26',
    invalidTime: 'Enter a time on the 24-hour clock, such as 8 or 14:30',
    invalidDateTime: 'Enter a date and a time, such as 3.11 14:30',
    invalidZonedDateTime:
      'Enter a date and a time, such as 3.11 14:30. A time skipped as the clocks go forward does not exist.',
    expand: 'Edit in a larger box',
    noMatches: 'No matches',
    searching: 'Searching…',
    create: (text) => `Create "${text}"`,
    more: (count) => `${count} more, type to narrow down`,
    remove: (label) => `Remove ${label}`,
    clear: 'Clear',
    createFailed: 'Could not create',
  },
  map: { zoomIn: 'Zoom in', zoomOut: 'Zoom out' },
  pageViewer: {
    previousPage: 'Previous page',
    nextPage: 'Next page',
    page: (page, pages) => `Page ${page} of ${pages}`,
    showPage: (page) => `Show page ${page}`,
  },
  progressRing: { value: (done, total) => `${done} of ${total}` },
  sheet: { close: 'Close' },
  sidebar: {
    toggle: 'Toggle sidebar',
    title: 'Sidebar',
    description: 'Displays the mobile sidebar.',
  },
  summaryTable: { actions: 'Actions' },
  toast: { close: 'Close' },
  workspace: {
    minimize: 'Minimize',
    maximize: 'Maximize',
    close: 'Close',
    closeTab: (label) => `Close ${label}`,
    unsaved: 'unsaved changes',
  },
}

/** The components' texts in German. */
export const germanComponentMessages: ComponentMessages = {
  actionGroup: {
    moreActions: 'Weitere Aktionen',
    cancel: 'Abbrechen',
    failed: 'Das hat nicht geklappt',
  },
  breadcrumb: { label: 'Navigationspfad' },
  history: {
    created: 'Angelegt',
    updated: 'Geändert',
    deleted: 'Gelöscht',
    system: 'Das System',
    changed: 'geändert',
    yes: 'Ja',
    no: 'Nein',
    empty: 'Noch ist nichts geschehen',
  },
  dataGrid: {
    yes: 'Ja',
    no: 'Nein',
    search: 'Suchen',
    searchLabel: (label) => `${label} durchsuchen`,
    actions: 'Aktionen',
    loading: 'Wird geladen',
    loadingMore: 'Weitere werden geladen',
    loadMore: 'Weitere laden',
    empty: 'Keine Einträge',
    noMatches: 'Keine passenden Einträge',
    rowCount: (shown, total) =>
      shown === total
        ? `${total} ${total === 1 ? 'Eintrag' : 'Einträge'}`
        : `${shown} von ${total} Einträgen`,
    loadedCount: (shown, more) =>
      `${shown} ${shown === 1 ? 'Eintrag' : 'Einträge'}${more ? ', weitere darunter' : ''}`,
    clearFilters: (count) => (count === 1 ? 'Filter zurücksetzen' : `${count} Filter zurücksetzen`),
    filter: (header) => `${header} filtern`,
    apply: 'Anwenden',
    clear: 'Zurücksetzen',
    contains: 'Enthält',
    equals: 'Ist gleich',
    match: 'Vergleich',
    value: 'Wert',
    from: 'Von',
    to: 'Bis',
    values: 'Werte',
    columns: 'Spalten',
    moveUp: (header) => `${header} nach oben`,
    moveDown: (header) => `${header} nach unten`,
    views: 'Ansichten',
    standardView: 'Standard',
    defaultView: 'voreingestellt',
    modified: 'geändert',
    saveView: 'Änderungen speichern',
    saveViewAs: 'Als neue Ansicht speichern…',
    discardChanges: 'Änderungen verwerfen',
    makeDefault: 'Mit dieser Ansicht öffnen',
    deleteView: 'Ansicht löschen',
    viewName: 'Name',
    save: 'Speichern',
    cancel: 'Abbrechen',
    newViewTitle: 'Als neue Ansicht speichern',
    nameTaken: 'Eine Ansicht mit diesem Namen gibt es schon',
    viewNotSaved: 'Die Änderung an der Ansicht konnte nicht gespeichert werden',
    deleteViewTitle: (name) => `Die Ansicht „${name}“ löschen?`,
    deleteViewDescription: 'Das lässt sich nicht rückgängig machen.',
    delete: 'Löschen',
  },
  dialog: { close: 'Schließen' },
  fileField: {
    oneOf: 'Eines davon',
    expected: 'Erwartet',
    or: 'oder',
    upload: 'Datei hochladen',
    another: 'Weitere hinzufügen',
    drop: 'PDF oder Foto auswählen oder hier ablegen. Es wird sofort geprüft.',
    checking: 'Wird geprüft…',
    useAnyway: 'Trotzdem verwenden',
    forced: 'Trotzdem verwendet: Prüfen Sie, was daraus gelesen wurde.',
    remove: (name) => `${name} entfernen`,
  },
  inlineField: {
    invalidNumber: 'Geben Sie eine Zahl ein',
    invalidInteger: 'Geben Sie eine ganze Zahl ein',
    invalidDate: 'Geben Sie ein Datum ein, z. B. 3.11 oder 3.11.26',
    invalidTime: 'Geben Sie eine Uhrzeit im 24-Stunden-Format ein, z. B. 8 oder 14:30',
    invalidDateTime: 'Geben Sie Datum und Uhrzeit ein, z. B. 3.11 14:30',
    invalidZonedDateTime:
      'Geben Sie Datum und Uhrzeit ein, z. B. 3.11 14:30. Eine Uhrzeit, die bei der Umstellung auf Sommerzeit übersprungen wird, gibt es nicht.',
    expand: 'In einem größeren Feld bearbeiten',
    noMatches: 'Keine Treffer',
    searching: 'Wird gesucht…',
    create: (text) => `„${text}“ anlegen`,
    more: (count) => `${count} weitere, tippen Sie zum Eingrenzen`,
    remove: (label) => `${label} entfernen`,
    clear: 'Leeren',
    createFailed: 'Konnte nicht angelegt werden',
  },
  map: { zoomIn: 'Vergrößern', zoomOut: 'Verkleinern' },
  pageViewer: {
    previousPage: 'Vorherige Seite',
    nextPage: 'Nächste Seite',
    page: (page, pages) => `Seite ${page} von ${pages}`,
    showPage: (page) => `Seite ${page} anzeigen`,
  },
  progressRing: { value: (done, total) => `${done} von ${total}` },
  sheet: { close: 'Schließen' },
  sidebar: {
    toggle: 'Seitenleiste ein- oder ausblenden',
    title: 'Seitenleiste',
    description: 'Zeigt die Seitenleiste auf dem Handy an.',
  },
  summaryTable: { actions: 'Aktionen' },
  toast: { close: 'Schließen' },
  workspace: {
    minimize: 'Minimieren',
    maximize: 'Maximieren',
    close: 'Schließen',
    closeTab: (label) => `${label} schließen`,
    unsaved: 'ungespeicherte Änderungen',
  },
}

/** The components' texts; SkelettProvider passes the app's, and English stands without one. */
export const ComponentMessagesContext = createContext(englishComponentMessages)
