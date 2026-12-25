import { useSelector } from '@tanstack/react-form'
import { useRouter } from '@tanstack/react-router'
import { use } from 'react'
import type { ReactNode } from 'react'
import { useFormContext } from '../form/contexts'
import { firstMessage, FormMessagesContext } from '../form/messages'
import { submitForm } from '../form/save/submit'
import { createAppForm } from '../form-ui'
import { Button } from '../ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../ui/components/card'
import { Notice } from '../ui/components/notice'
import { Spinner } from '../ui/components/spinner'
import { LayoutMessagesContext } from '../ui/layouts/messages'
import { PageContainer } from '../ui/layouts/page-container'
import { ownPath } from './signInSearch'

const { useRecordForm } = createAppForm()

interface SignedOutFormProps {
  title: ReactNode
  description?: ReactNode
  /** The fields. */
  children: ReactNode
  /** The button that sends the form. */
  submitLabel: string
  /** Beside the button: where else to go from here. */
  links?: ReactNode
}

/**
 * The surrounding form as one small card in the middle of the screen: its heading, its
 * fields, what was refused of it that is of no field, and the button that sends it, which
 * Enter in a field presses too.
 */
function SignedOutForm({ title, description, children, submitLabel, links }: SignedOutFormProps) {
  const failed = use(FormMessagesContext).formActions.saveFailed
  const form = useFormContext()
  const submitting = useSelector(form.store, (state) => state.isSubmitting)
  const formError = useSelector(form.store, (state) => firstMessage(state.errors))
  return (
    <PageContainer centered>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submitForm(form, event.currentTarget, failed)
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle render={<h1 />}>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </CardHeader>
          <CardContent>
            {children}
            {formError && <Notice intent="danger" title={formError} />}
          </CardContent>
          <CardFooter>
            <Button type="submit" loading={submitting}>
              {submitting && <Spinner data-icon="inline-start" />}
              {submitLabel}
            </Button>
            {links}
          </CardFooter>
        </Card>
      </form>
    </PageContainer>
  )
}

export interface SignInPageProps {
  /** The app's name or its logo, as the page's heading. */
  title: ReactNode
  /** A line under it, such as whom to ask for an account. */
  description?: ReactNode
  /** What a person signs in with. @default the messages' signInPage.login: 'Email' */
  loginLabel?: string
  /**
   * Signs in: the app's call of POST /session. What it refuses shows under the fields, in the
   * API's words: a wrong password, too many of them.
   */
  onSignIn: (login: string, password: string) => Promise<unknown>
  /** The page that asked for the sign-in, from the route's search (signInSearch). */
  goOnTo?: string
  /** Beside the button: links to what else a signed-out person does, such as asking for a new password. */
  links?: ReactNode
}

/**
 * The page a person signs in on: what they sign in with, their password, and one button. Once
 * signed in, it goes on to the page that asked for it, or to the app's first.
 *
 * @example
 * export const Route = createFileRoute('/sign-in')({
 *   validateSearch: signInSearch,
 *   component: function SignInRoute() {
 *     return <SignInPage title="Reference" onSignIn={signIn} goOnTo={Route.useSearch().goOnTo} />
 *   },
 * })
 */
export function SignInPage({
  title,
  description,
  loginLabel,
  onSignIn,
  goOnTo,
  links,
}: SignInPageProps) {
  const messages = use(LayoutMessagesContext).signInPage
  const router = useRouter()
  const { form } = useRecordForm({
    initial: { login: '', password: '' },
    required: ['login', 'password'],
    save: async ({ login, password }) => {
      await onSignIn(login.trim(), password)
      // The routes read who is signed in again, on the way to the page.
      await router.invalidate()
      router.history.push(ownPath(goOnTo))
    },
  })
  return (
    <form.AppForm>
      <SignedOutForm
        title={title}
        description={description}
        submitLabel={messages.submit}
        links={links}
      >
        <form.AppField name="login">
          {(field) => (
            <field.TextField
              label={loginLabel ?? messages.login}
              autoComplete="username"
              autoFocus
            />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.TextField
              label={messages.password}
              type="password"
              autoComplete="current-password"
            />
          )}
        </form.AppField>
      </SignedOutForm>
    </form.AppForm>
  )
}

export interface PasswordPageProps {
  /** @default the messages' passwordPage.title: 'Choose your password' */
  title?: ReactNode
  /**
   * A line under it. @default the messages' passwordPage.firstPassword, which says that the
   * password was set by somebody else
   */
  description?: ReactNode
  /** What the password the person has is called. @default the messages' passwordPage.current */
  currentLabel?: string
  /** The shortest the API takes. @default 10, as skelett.access has it */
  minLength?: number
  /**
   * Changes it: the app's call of PUT /session/password. A wrong current password comes back
   * on its field.
   */
  onChangePassword: (current: string, next: string) => Promise<unknown>
  /** The page to go on to. @default the app's first */
  goOnTo?: string
  /** Beside the button: such as a button that signs out. */
  links?: ReactNode
}

/**
 * The page a person chooses a password of their own on: the one they have, and the new one
 * twice. For whoever signed in with a password somebody else set, to whom the API answers
 * nothing else until it is changed (the session's hasFirstPassword): the route the pages are
 * under sends them here. Once changed, it goes on.
 */
export function PasswordPage({
  title,
  description,
  currentLabel,
  minLength = 10,
  onChangePassword,
  goOnTo,
  links,
}: PasswordPageProps) {
  const messages = use(LayoutMessagesContext).passwordPage
  const router = useRouter()
  const { form } = useRecordForm({
    initial: { current: '', next: '', repeated: '' },
    required: ['current', 'next'],
    rules: ({ next, repeated }) => {
      const fields: Record<string, string> = {}
      if (next && next.length < minLength) fields.next = messages.tooShort(minLength)
      if (repeated !== next) fields.repeated = messages.differ
      return { fields }
    },
    save: async ({ current, next }) => {
      await onChangePassword(current, next)
      await router.invalidate()
      router.history.push(ownPath(goOnTo))
    },
  })
  return (
    <form.AppForm>
      <SignedOutForm
        title={title ?? messages.title}
        description={description ?? messages.firstPassword}
        submitLabel={messages.submit}
        links={links}
      >
        <form.AppField name="current">
          {(field) => (
            <field.TextField
              label={currentLabel ?? messages.current}
              type="password"
              autoComplete="current-password"
              autoFocus
            />
          )}
        </form.AppField>
        <form.AppField name="next">
          {(field) => (
            <field.TextField label={messages.next} type="password" autoComplete="new-password">
              {messages.tooShort(minLength)}
            </field.TextField>
          )}
        </form.AppField>
        <form.AppField name="repeated">
          {(field) => (
            <field.TextField
              label={messages.repeated}
              type="password"
              autoComplete="new-password"
            />
          )}
        </form.AppField>
      </SignedOutForm>
    </form.AppForm>
  )
}
