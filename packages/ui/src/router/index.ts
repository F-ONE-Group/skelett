/*
 * Skelett on TanStack Router: what needs to know where a page is and how it is read again. An
 * app that uses another router leaves this entry out, and writes these few parts itself.
 */

export { AppShell } from './AppShell'
export type { AppShellProps, ShellLink, ShellSection } from './AppShell'
export { PageFailed, PageLoading, PageNotAllowed, PageNotFound } from './Pages'
export { pageViews } from './pageViews'
export { loadRecord, useOpenCreated } from './record'
export type { LoadedRecord, LoadRecordOptions } from './record'
export {
  ForgotPasswordPage,
  LinkPage,
  PasswordPage,
  SignedOutForm,
  SignedOutPage,
  SignInPage,
} from './SignedOutPages'
export type {
  FollowedLink,
  ForgotPasswordPageProps,
  LinkPageProps,
  PasswordPageProps,
  SignedOutFormProps,
  SignedOutPageProps,
  SignInPageProps,
} from './SignedOutPages'
export { signInSearch } from './signInSearch'
export { ReloadAfterActions } from './ReloadAfterActions'
export { UnsavedChangesGuard } from './UnsavedChangesGuard'
