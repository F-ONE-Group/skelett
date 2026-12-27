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
  /** ForgotPasswordPage, where a person asks for a link to a new password. */
  forgotPasswordPage: {
    title: string
    /** Under it: what happens. */
    description: string
    /** The button that asks. */
    submit: string
    /** Said once asked, whether or not the login is anybody's. */
    sent: string
  }
  /** Inspector and InspectorPage. */
  inspector: {
    /** Names the choice of the side shown, where only one fits. */
    views: string
    /** Names the fields' side, unless the app's fieldsLabel does. */
    fields: string
  }
  /** LinkPage, where a person chooses a password by a link mailed to them. */
  linkPage: {
    /** The heading for an invitation or a sign-up, with the person's name. */
    welcome: (name: string) => string
    /** The same where the person says their name on the page. */
    welcomeNew: string
    /** The field of the person's name, where nobody said it for them. */
    name: string
    /** The heading for a forgotten password. */
    newPassword: string
    /** Under it: whose password it is, by what they sign in with. */
    description: (login: string) => string
    /** The field of the password. */
    password: string
    /** The button that sets it and signs in. */
    submit: string
    /** The heading for a new address to sign in with. */
    newLogin: string
    /** Under it: the address, which is the person's login once they say so. */
    newLoginText: (login: string) => string
    /** The button that makes it their login. */
    useLogin: string
    /** The heading for an invitation to whoever has an account already. */
    invited: string
    /** Under it: the account that takes the invitation. */
    invitedText: (login: string) => string
    /** The button that takes it. */
    accept: string
    /** The heading where the link is used up or has run out. */
    invalid: string
    /** What to do then. */
    invalidText: string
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
    /** The heading where the signed-in person may not open the page. */
    notAllowed: string
    /** What that means, where the API says no more. */
    notAllowedText: string
  }
  /** PasswordPage, where a person chooses a password of their own. */
  passwordPage: {
    /** The heading. */
    title: string
    /** Under it, for a password somebody else set: why a new one is asked for. */
    firstPassword: string
    /** The field of the password the person has. */
    current: string
    /** The field of the new one. */
    next: string
    /** The field it is typed into once more. */
    repeated: string
    /** On the new one while it is shorter than the API takes. */
    tooShort: (length: number) => string
    /** On the second while the two differ. */
    differ: string
    /** The button that changes it. */
    submit: string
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
  /** AppShell. */
  shell: {
    /** Names the links to the app's pages. */
    navigation: string
    /** The button that ends the session, with the signed-in person's name. */
    signOut: (name: string) => string
    /** The same where the app names no person. */
    signOutUnnamed: string
  }
  /** SignInPage. */
  signInPage: {
    /** The field of what a person signs in with, unless the app names it. */
    login: string
    password: string
    /** The button that signs in. */
    submit: string
  }
}

export const englishLayoutMessages: LayoutMessages = {
  flowPage: { steps: 'Steps', back: 'Back' },
  forgotPasswordPage: {
    title: 'Forgot your password?',
    description: 'We mail you a link to choose a new one.',
    submit: 'Send the link',
    sent: 'If there is an account for it, a mail with a link is on its way.',
  },
  inspector: { views: 'Views', fields: 'Fields' },
  linkPage: {
    welcome: (name) => `Welcome, ${name}`,
    welcomeNew: 'Welcome',
    name: 'Your name',
    newPassword: 'Choose a new password',
    description: (login) => `The password you sign in with as ${login}.`,
    password: 'Password',
    submit: 'Set password and sign in',
    newLogin: 'Sign in with a new address',
    newLoginText: (login) => `From now on you sign in as ${login}, with the password you have.`,
    useLogin: 'Use this address',
    invited: 'You are invited',
    invitedText: (login) => `You take the invitation as ${login}, and sign in as you do.`,
    accept: 'Accept the invitation',
    invalid: 'This link no longer works',
    invalidText: 'It was used already or has run out. Ask for a new one.',
  },
  listDetailPage: { openRecord: 'Open record', back: 'Back', close: 'Close' },
  page: {
    loading: 'Loading…',
    failed: 'This page could not be loaded',
    tryAgain: 'Try again',
    notFound: 'Page not found',
    notFoundText: 'Nothing is at this address.',
    notAllowed: 'You may not open this page',
    notAllowedText: 'Your account does not hold the permission it asks for.',
  },
  panel: { loading: 'Loading…' },
  passwordPage: {
    title: 'Choose your password',
    firstPassword:
      'The password you signed in with was set for you. Choose one of your own to go on.',
    current: 'Current password',
    next: 'New password',
    repeated: 'Once more',
    tooShort: (length) => `At least ${length} characters`,
    differ: 'The two differ',
    submit: 'Change password',
  },
  recordPage: { context: 'Context' },
  shell: {
    navigation: 'Main navigation',
    signOut: (name) => `Sign out ${name}`,
    signOutUnnamed: 'Sign out',
  },
  signInPage: { login: 'Email', password: 'Password', submit: 'Sign in' },
}

/** The layouts' texts in German. */
export const germanLayoutMessages: LayoutMessages = {
  flowPage: { steps: 'Schritte', back: 'Zurück' },
  forgotPasswordPage: {
    title: 'Passwort vergessen?',
    description: 'Wir senden Ihnen einen Link, mit dem Sie ein neues wählen.',
    submit: 'Link senden',
    sent: 'Falls es dazu ein Konto gibt, ist eine E-Mail mit einem Link unterwegs.',
  },
  inspector: { views: 'Ansichten', fields: 'Felder' },
  linkPage: {
    welcome: (name) => `Willkommen, ${name}`,
    welcomeNew: 'Willkommen',
    name: 'Ihr Name',
    newPassword: 'Neues Passwort wählen',
    description: (login) => `Das Passwort, mit dem Sie sich als ${login} anmelden.`,
    password: 'Passwort',
    submit: 'Passwort setzen und anmelden',
    newLogin: 'Mit neuer Adresse anmelden',
    newLoginText: (login) =>
      `Ab jetzt melden Sie sich als ${login} an, mit Ihrem bisherigen Passwort.`,
    useLogin: 'Diese Adresse verwenden',
    invited: 'Sie sind eingeladen',
    invitedText: (login) =>
      `Sie nehmen die Einladung als ${login} an und melden sich an wie bisher.`,
    accept: 'Einladung annehmen',
    invalid: 'Dieser Link funktioniert nicht mehr',
    invalidText: 'Er wurde bereits verwendet oder ist abgelaufen. Fordern Sie einen neuen an.',
  },
  listDetailPage: { openRecord: 'Eintrag öffnen', back: 'Zurück', close: 'Schließen' },
  page: {
    loading: 'Wird geladen…',
    failed: 'Diese Seite konnte nicht geladen werden',
    tryAgain: 'Erneut versuchen',
    notFound: 'Seite nicht gefunden',
    notFoundText: 'Unter dieser Adresse gibt es nichts.',
    notAllowed: 'Sie dürfen diese Seite nicht öffnen',
    notAllowedText: 'Ihrem Konto fehlt die Berechtigung, die sie verlangt.',
  },
  panel: { loading: 'Wird geladen…' },
  passwordPage: {
    title: 'Passwort wählen',
    firstPassword:
      'Das Passwort, mit dem Sie sich angemeldet haben, wurde für Sie vergeben. Wählen Sie ein eigenes, um fortzufahren.',
    current: 'Aktuelles Passwort',
    next: 'Neues Passwort',
    repeated: 'Noch einmal',
    tooShort: (length) => `Mindestens ${length} Zeichen`,
    differ: 'Die beiden stimmen nicht überein',
    submit: 'Passwort ändern',
  },
  recordPage: { context: 'Kontext' },
  shell: {
    navigation: 'Hauptnavigation',
    signOut: (name) => `${name} abmelden`,
    signOutUnnamed: 'Abmelden',
  },
  signInPage: { login: 'E-Mail', password: 'Passwort', submit: 'Anmelden' },
}

/** The layouts' texts; SkelettProvider passes the app's, and English stands without one. */
export const LayoutMessagesContext = createContext(englishLayoutMessages)
