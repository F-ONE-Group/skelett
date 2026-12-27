import { createContext } from 'react'

/**
 * The first readable message among a field's or form's errors. Validators may return strings,
 * Standard Schema issues ({ message }), or lists of either.
 */
export function firstMessage(errors: readonly unknown[]): string | undefined {
  for (const error of errors.flat()) {
    if (typeof error === 'string' && error) return error
    if (error && typeof error === 'object' && 'message' in error) {
      const { message } = error
      if (typeof message === 'string' && message) return message
    }
  }
  return undefined
}

/**
 * What the form layer says in words of its own, apart from what an app passes it: one group per
 * component, each text in the app's language.
 */
export interface FormMessages {
  /** FormActions, the form's Save and Discard. */
  formActions: {
    /** The save button, unless the app's saveLabel or saveChoice says otherwise. */
    save: string
    /** The button that drops the changes and shows the record as it was loaded. */
    discard: string
    /** Beside the buttons, while the form has changes that are not saved. */
    unsavedChanges: string
    /** Beside the buttons, when a save failed without saying why, such as with no network. */
    saveFailed: string
    /**
     * Beside the buttons, when somebody else saved the record since it was opened and the form
     * cannot read it again: nothing was saved.
     */
    stale: string
    /**
     * Beside the buttons, when somebody else saved the record since it was opened and the form
     * has taken theirs: what this person changed is kept, to be checked and saved again.
     */
    staleTaken: string
    /**
     * On a field both changed since the record was opened, which keeps this person's value: what
     * somebody else stored there, where it is a text or a number.
     */
    staleTheirs: (theirs: string) => string
    /** The same where theirs is not said in a line: none, a yes or a no, a list. */
    staleTheirsUnsaid: string
  }
  /** FormDialog, a short form in a dialog. */
  formDialog: {
    /** The button that leaves the form without sending it, unless the app says another. */
    cancel: string
  }
  /** What a form's own rules say of a field. */
  rules: {
    /** On a required field while it is empty. */
    required: string
  }
  /** UnsavedChangesDialog, which asks before a page with unsaved changes is left. */
  unsavedChangesDialog: {
    title: string
    description: string
    /** The button that stays on the page. */
    keepEditing: string
    /** The button that leaves it, losing the changes. */
    discard: string
  }
}

export const englishFormMessages: FormMessages = {
  formActions: {
    save: 'Save',
    discard: 'Discard',
    unsavedChanges: 'Unsaved changes',
    saveFailed: 'Could not save',
    stale:
      'Somebody else has saved this since you opened it. Nothing was saved: load the page again to see theirs.',
    staleTaken:
      'Somebody else has saved this since you opened it. Theirs is loaded, with your changes kept: check them and save again.',
    staleTheirs: (theirs) => `Somebody else saved ${theirs} here`,
    staleTheirsUnsaid: 'Somebody else changed this too. Discard shows theirs.',
  },
  formDialog: { cancel: 'Cancel' },
  rules: { required: 'Required' },
  unsavedChangesDialog: {
    title: 'Discard unsaved changes?',
    description: 'Your changes on this page have not been saved and will be lost.',
    keepEditing: 'Keep editing',
    discard: 'Discard',
  },
}

/** The form layer's texts in German. */
export const germanFormMessages: FormMessages = {
  formActions: {
    save: 'Speichern',
    discard: 'Verwerfen',
    unsavedChanges: 'Ungespeicherte Änderungen',
    saveFailed: 'Konnte nicht gespeichert werden',
    stale:
      'Jemand anderes hat dies gespeichert, seit Sie es geöffnet haben. Nichts wurde gespeichert: Laden Sie die Seite neu, um den aktuellen Stand zu sehen.',
    staleTaken:
      'Jemand anderes hat dies gespeichert, seit Sie es geöffnet haben. Der aktuelle Stand ist geladen, Ihre Änderungen sind erhalten: Bitte prüfen und erneut speichern.',
    staleTheirs: (theirs) => `Jemand anderes hat hier ${theirs} gespeichert`,
    staleTheirsUnsaid:
      'Jemand anderes hat dies ebenfalls geändert. Verwerfen zeigt den aktuellen Stand.',
  },
  formDialog: { cancel: 'Abbrechen' },
  rules: { required: 'Pflichtfeld' },
  unsavedChangesDialog: {
    title: 'Ungespeicherte Änderungen verwerfen?',
    description: 'Ihre Änderungen auf dieser Seite wurden nicht gespeichert und gehen verloren.',
    keepEditing: 'Weiter bearbeiten',
    discard: 'Verwerfen',
  },
}

/** The form layer's texts; SkelettProvider passes the app's, and English stands without one. */
export const FormMessagesContext = createContext(englishFormMessages)
