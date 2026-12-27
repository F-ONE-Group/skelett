import { useRouter } from '@tanstack/react-router'
import { use, useState } from 'react'
import type { ReactNode } from 'react'
import { useFormContext } from '../form/contexts'
import { FormMessagesContext } from '../form/messages'
import { submitForm } from '../form/save/submit'
import { createAppForm, formComponents } from '../form-ui'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../ui/components/card'
import { Notice } from '../ui/components/notice'
import { LayoutMessagesContext } from '../ui/layouts/messages'
import { PageContainer } from '../ui/layouts/page-container'
import { ownPath } from './signInSearch'
import styles from './SignedOutPages.module.css'

const { useRecordForm } = createAppForm()

export interface SignedOutPageProps {
  /** What the page is for, or the app's logo, as its heading. */
  title: ReactNode
  /** A line under it: what is asked of the person, or what became of it. */
  description?: ReactNode
  /** What the page says beyond that. */
  children?: ReactNode
  /** At its foot: the button that does what the page is for, and links to where else to go. */
  actions?: ReactNode
}

/** The card both are: its heading, what it holds, and its foot. */
function SignedOutCard({ title, description, children, actions }: SignedOutPageProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h1 />}>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
      {actions && <CardFooter className={styles.foot}>{actions}</CardFooter>}
    </Card>
  )
}

/**
 * A page of an app's own for a person who is not signed in, or need not be, as SignInPage
 * looks: one small card in the middle of the screen. For what a mailed link leads to that asks
 * nothing but a press, such as confirming a new address with an ActionButton, and for what is
 * said once a form is sent. A page that asks for values is a SignedOutForm.
 *
 * @example
 * <SignedOutPage
 *   title="Confirm your new address"
 *   actions={<ActionButton onSelect={confirm}>Confirm</ActionButton>}
 * />
 */
export function SignedOutPage(props: SignedOutPageProps) {
  return (
    <PageContainer centered>
      <SignedOutCard {...props} />
    </PageContainer>
  )
}

export interface SignedOutFormProps {
  /** What the page is for, or the app's logo, as its heading. */
  title: ReactNode
  /** A line under it: what is asked of the person. */
  description?: ReactNode
  /** The fields, and what is said under them, such as the terms that sending accepts. */
  children: ReactNode
  /** The button that sends the form. */
  submitLabel: string
  /** In place of the fields and the button, once there is nothing left to send. */
  done?: ReactNode
  /** Beside the button: where else to go from here. */
  links?: ReactNode
}

/**
 * The surrounding form as a signed-out page of an app's own, as SignInPage looks: its heading,
 * its fields, what was refused of it that is of no field, and the button that sends it, which
 * Enter in a field presses too. For what the app asks of a person before they are signed in
 * that Skelett has no page for, such as signing up a company.
 *
 * @example
 * <form.AppForm>
 *   <SignedOutForm title="Sign up your company" submitLabel="Sign up">
 *     <form.AppField name="company">
 *       {(field) => <field.TextField label="Company" autoFocus />}
 *     </form.AppField>
 *   </SignedOutForm>
 * </form.AppForm>
 */
export function SignedOutForm({
  title,
  description,
  children,
  submitLabel,
  done,
  links,
}: SignedOutFormProps) {
  const failed = use(FormMessagesContext).formActions.saveFailed
  const form = useFormContext()
  return (
    <PageContainer centered>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submitForm(form, event.currentTarget, failed)
        }}
      >
        <SignedOutCard
          title={title}
          description={description}
          actions={
            (!done || links) && (
              <>
                {!done && <formComponents.SubmitButton>{submitLabel}</formComponents.SubmitButton>}
                {links && <span className={styles.links}>{links}</span>}
              </>
            )
          }
        >
          {done || children}
          <formComponents.FormError />
        </SignedOutCard>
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

export interface ForgotPasswordPageProps {
  /** @default the messages' forgotPasswordPage.title: 'Forgot your password?' */
  title?: ReactNode
  /** @default the messages' forgotPasswordPage.description */
  description?: ReactNode
  /** What a person signs in with. @default the messages' signInPage.login: 'Email' */
  loginLabel?: string
  /**
   * Asks for the link: the app's call of POST /account-links, which answers alike whether or
   * not the login is anybody's.
   */
  onAskForLink: (login: string) => Promise<unknown>
  /** Beside the button: such as a link back to signing in. */
  links?: ReactNode
}

/**
 * The page a person who forgot their password asks for a link on, with skelett.accounts: what
 * they sign in with, and one button. Once asked, it says that a mail is on its way if there is
 * an account, and no more, so the page does not tell who has one.
 */
export function ForgotPasswordPage({
  title,
  description,
  loginLabel,
  onAskForLink,
  links,
}: ForgotPasswordPageProps) {
  const messages = use(LayoutMessagesContext)
  const [sent, setSent] = useState(false)
  const { form } = useRecordForm({
    initial: { login: '' },
    required: ['login'],
    save: async ({ login }) => {
      await onAskForLink(login.trim())
      setSent(true)
    },
  })
  return (
    <form.AppForm>
      <SignedOutForm
        title={title ?? messages.forgotPasswordPage.title}
        description={description ?? messages.forgotPasswordPage.description}
        submitLabel={messages.forgotPasswordPage.submit}
        done={sent && <Notice intent="success" title={messages.forgotPasswordPage.sent} />}
        links={links}
      >
        <form.AppField name="login">
          {(field) => (
            <field.TextField
              label={loginLabel ?? messages.signInPage.login}
              autoComplete="username"
              autoFocus
            />
          )}
        </form.AppField>
      </SignedOutForm>
    </form.AppForm>
  )
}

/**
 * What a link is for, whose it is and what following it asks for, as skelett.accounts answers
 * GET /account-links/{token}.
 */
export interface FollowedLink {
  /** invitation, password, sign_up or login, or a purpose of the app's own. */
  purpose: string
  /** The address it was mailed to: what the account signs in with once it is followed. */
  login: string
  /** What the account is called; null where the person says it here. */
  name: string | null
  asksName: boolean
  asksPassword: boolean
}

export interface LinkPageProps {
  /**
   * The link, as the route's loader read it by the token of its address; null where the API
   * answered 404, since the link is used up or has run out.
   */
  link: FollowedLink | null
  /** The shortest password the API takes. @default 10, as skelett.access has it */
  minLength?: number
  /**
   * Follows the link, with what the page asked for: the app's call of POST
   * /account-links/{token}, which signs the person in where they chose a password.
   */
  onFollow: (given: { password?: string; name?: string }) => Promise<unknown>
  /** The page to go on to: signed in, or by way of signing in. @default the app's first */
  goOnTo?: string
  /** Beside the button, and where the link no longer works: a link to asking for a new one. */
  links?: ReactNode
}

/**
 * The page a link mailed by skelett.accounts leads to, which does what the link is for. An
 * invited person, one who signed up or one who forgot their password chooses a password,
 * twice, saying their name first where nobody said it for them, and is signed in and goes on.
 * Whoever asked to sign in with another address, or is invited and has an account already,
 * says yes with one button. A link that is used up or has run out says so.
 */
export function LinkPage({ link, minLength = 10, onFollow, goOnTo, links }: LinkPageProps) {
  const messages = use(LayoutMessagesContext)
  const texts = messages.linkPage
  const router = useRouter()
  const asksName = link?.asksName ?? false
  const asksPassword = link?.asksPassword ?? false
  const { form } = useRecordForm({
    initial: { name: '', next: '', repeated: '' },
    required: [...(asksName ? ['name' as const] : []), ...(asksPassword ? ['next' as const] : [])],
    rules: ({ next, repeated }) => {
      const fields: Record<string, string> = {}
      if (!asksPassword) return { fields }
      if (next && next.length < minLength) {
        fields.next = messages.passwordPage.tooShort(minLength)
      }
      if (repeated !== next) fields.repeated = messages.passwordPage.differ
      return { fields }
    },
    save: async ({ name, next }) => {
      await onFollow({
        ...(asksName && { name: name.trim() }),
        ...(asksPassword && { password: next }),
      })
      await router.invalidate()
      router.history.push(ownPath(goOnTo))
    },
  })
  const words = !link
    ? { title: texts.invalid, description: texts.invalidText, submit: texts.submit }
    : link.purpose === 'login'
      ? {
          title: texts.newLogin,
          description: texts.newLoginText(link.login),
          submit: texts.useLogin,
        }
      : !asksPassword
        ? {
            title: texts.invited,
            description: texts.invitedText(link.login),
            submit: texts.accept,
          }
        : {
            title:
              link.purpose === 'password'
                ? texts.newPassword
                : link.name
                  ? texts.welcome(link.name)
                  : texts.welcomeNew,
            description: texts.description(link.login),
            submit: texts.submit,
          }
  return (
    <form.AppForm>
      <SignedOutForm
        title={words.title}
        description={words.description}
        submitLabel={words.submit}
        done={!link && <></>}
        links={links}
      >
        {/* For the browser, which keeps the password under what the person signs in with. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={link?.login ?? ''}
          readOnly
          hidden
        />
        {asksName && (
          <form.AppField name="name">
            {(field) => <field.TextField label={texts.name} autoComplete="name" autoFocus />}
          </form.AppField>
        )}
        {asksPassword && (
          <>
            <form.AppField name="next">
              {(field) => (
                <field.TextField
                  label={texts.password}
                  type="password"
                  autoComplete="new-password"
                  autoFocus={!asksName}
                >
                  {messages.passwordPage.tooShort(minLength)}
                </field.TextField>
              )}
            </form.AppField>
            <form.AppField name="repeated">
              {(field) => (
                <field.TextField
                  label={messages.passwordPage.repeated}
                  type="password"
                  autoComplete="new-password"
                />
              )}
            </form.AppField>
          </>
        )}
      </SignedOutForm>
    </form.AppForm>
  )
}
