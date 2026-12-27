import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  redirect,
  RouterProvider,
} from '@tanstack/react-router'
import { useState } from 'react'
import {
  AccessProvider,
  ActionButton,
  Badge,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ListPage,
  Panel,
  RecordPage,
  useSidebar,
} from '../public'
import { createAppForm } from '../public/form'
import {
  AppShell,
  ForgotPasswordPage,
  LinkPage,
  pageViews,
  PasswordPage,
  ReloadAfterActions,
  SignedOutForm,
  SignedOutPage,
  SignInPage,
  signInSearch,
} from '../public/router'
import type { FollowedLink } from '../public/router'
import { ColumnsIcon, FilterIcon, InfoIcon } from '../ui/components/Icons'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Stands in for the server: who is signed in, what they hold, and whether their password is
// still the one somebody else set.
interface Session {
  name: string
  permissions: string[]
  hasFirstPassword: boolean
}
let session: Session | null = null
const people: Record<string, Session> = {
  'ada@example.test': {
    name: 'Ada Admin',
    permissions: ['customer.read', 'report.read'],
    hasFirstPassword: false,
  },
  'vera@example.test': {
    name: 'Vera Viewer',
    permissions: ['customer.read'],
    hasFirstPassword: false,
  },
  'nora@example.test': { name: 'Nora New', permissions: ['customer.read'], hasFirstPassword: true },
  // The server refuses to end his session.
  'kurt@example.test': {
    name: 'Kurt Kept',
    permissions: ['customer.read'],
    hasFirstPassword: false,
  },
}

async function signIn(login: string, password: string) {
  await wait(300)
  if (!people[login] || password !== 'password') {
    throw { status: 401, detail: 'The login or the password is wrong.', issues: [] }
  }
  session = { ...people[login] }
}

const root = createRootRoute({
  component: () => (
    <ReloadAfterActions>
      <Outlet />
    </ReloadAfterActions>
  ),
})

const signInRoute = createRoute({
  getParentRoute: () => root,
  path: '/sign-in',
  validateSearch: signInSearch,
  component: function SignIn() {
    return (
      <SignInPage
        title="Reference"
        description="Ada, Vera or Nora, at example.test, with the password “password”."
        onSignIn={signIn}
        goOnTo={signInRoute.useSearch().goOnTo}
        links={<Link to="/forgot-password">Forgot your password?</Link>}
      />
    )
  },
})

const passwordRoute = createRoute({
  getParentRoute: () => root,
  path: '/password',
  component: () => (
    <PasswordPage
      currentLabel="Password you were given"
      onChangePassword={async (current) => {
        await wait(300)
        if (current !== 'password') {
          throw {
            status: 400,
            detail: 'The password is wrong.',
            issues: [{ path: ['current'], message: 'Not your password' }],
          }
        }
        if (session) session.hasFirstPassword = false
      }}
    />
  ),
})

const forgotRoute = createRoute({
  getParentRoute: () => root,
  path: '/forgot-password',
  component: () => (
    <ForgotPasswordPage
      onAskForLink={() => wait(300)}
      links={<Link to="/sign-in">Back to signing in</Link>}
    />
  ),
})

// The links a mail carries, by their tokens: an invitation, one whose person says their name, a
// new address to sign in with, an invitation to whoever has an account, and one used already.
const followedLinks: Record<string, FollowedLink | null> = {
  invitation: {
    purpose: 'invitation',
    login: 'nora@example.test',
    name: 'Nora New',
    asksName: false,
    asksPassword: true,
  },
  nameless: {
    purpose: 'invitation',
    login: 'nora@example.test',
    name: null,
    asksName: true,
    asksPassword: true,
  },
  login: {
    purpose: 'login',
    login: 'nora.new@example.test',
    name: 'Nora New',
    asksName: false,
    asksPassword: false,
  },
  member: {
    purpose: 'invitation',
    login: 'nora@example.test',
    name: 'Nora New',
    asksName: false,
    asksPassword: false,
  },
  used: null,
}

const linkRoute = createRoute({
  getParentRoute: () => root,
  path: '/link/$token',
  component: function Followed() {
    const link = followedLinks[linkRoute.useParams().token] ?? null
    return (
      <LinkPage
        link={link}
        onFollow={async () => {
          await wait(300)
          session = { ...people['nora@example.test'], hasFirstPassword: false }
        }}
        links={!link && <Link to="/forgot-password">Ask for a new link</Link>}
      />
    )
  },
})

const { useRecordForm } = createAppForm()

// A signed-out page of the app's own that asks for values: a company signs up.
const signUpRoute = createRoute({
  getParentRoute: () => root,
  path: '/sign-up',
  component: function SignUp() {
    const [sentTo, setSentTo] = useState<string>()
    const { form } = useRecordForm({
      initial: { company: '', email: '' },
      required: ['company', 'email'],
      save: async ({ company, email }) => {
        await wait(300)
        if (company.trim() === 'Huber') {
          throw { status: 409, detail: 'Huber has an account already.', issues: [] }
        }
        setSentTo(email)
      },
    })
    if (sentTo) {
      return (
        <SignedOutPage
          title="Look at your mail"
          description={`We sent a link to ${sentTo}. It confirms the address and signs you in.`}
          actions={<Link to="/sign-in">Back to signing in</Link>}
        />
      )
    }
    return (
      <form.AppForm>
        <SignedOutForm
          title="Sign up your company"
          description="“Huber” is taken."
          submitLabel="Sign up"
          links={<Link to="/sign-in">I have an account</Link>}
        >
          <form.AppField name="company">
            {(field) => <field.TextField label="Company" autoComplete="organization" autoFocus />}
          </form.AppField>
          <form.AppField name="email">
            {(field) => <field.TextField label="Email" type="email" autoComplete="username" />}
          </form.AppField>
        </SignedOutForm>
      </form.AppForm>
    )
  },
})

// One that asks for nothing but a press: the link mailed to a new address. "used" is refused.
const confirmRoute = createRoute({
  getParentRoute: () => root,
  path: '/confirm/$token',
  component: function Confirm() {
    const { token } = confirmRoute.useParams()
    const [done, setDone] = useState(false)
    return done ? (
      <SignedOutPage
        title="Your address is changed"
        description="You sign in with the new one from now on."
        actions={<Link to="/sign-in">Go on</Link>}
      />
    ) : (
      <SignedOutPage
        title="Confirm your new address"
        description="Press the button to sign in with this address from now on."
        actions={
          <ActionButton
            onSelect={async () => {
              await wait(300)
              if (token === 'used') throw { detail: 'The link was used already, or has run out.' }
              setDone(true)
            }}
          >
            Confirm
          </ActionButton>
        }
      />
    )
  },
})

const companies = ['Huber Logistik', 'Meier Transporte', 'Nordfracht']

// What every page is of, chosen under the brand. Collapsed to icons, the navigation has no
// room for it.
function CompanyChoice() {
  const { isMobile, state } = useSidebar()
  if (state === 'collapsed' && !isMobile) return null
  return (
    <Combobox items={companies} defaultValue={companies[0]}>
      <ComboboxInputGroup size="sm">
        <ComboboxInput aria-label="Company" />
        <ComboboxTrigger aria-label="Show the companies" />
      </ComboboxInputGroup>
      <ComboboxContent>
        <ComboboxList>
          {(company: string) => (
            <ComboboxItem key={company} value={company}>
              {company}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

// The route the pages are under asks for a session, and for a password of the person's own.
const pages = createRoute({
  getParentRoute: () => root,
  id: 'pages',
  beforeLoad: ({ location }) => {
    if (!session) throw redirect({ to: '/sign-in', search: { goOnTo: location.href } })
    if (session.hasFirstPassword) throw redirect({ to: '/password' })
    return { session }
  },
  component: function Pages() {
    const { session } = pages.useRouteContext()
    return (
      <AccessProvider held={[{ scope: null, permissions: session.permissions }]}>
        <AppShell
          name="Reference"
          navigation={[
            {
              title: 'Register',
              links: [
                { title: 'Customers', icon: ColumnsIcon, to: '/customers' },
                { title: 'Reports', icon: FilterIcon, to: '/reports', requires: 'report.read' },
              ],
            },
            // Nobody here holds it: the section is left out with its one link.
            { title: 'Setup', links: [{ title: 'Roles', to: '/roles', requires: 'role.write' }] },
          ]}
          header={<CompanyChoice />}
          account={[{ title: 'About', icon: InfoIcon, to: '/about' }]}
          person={session.name}
          onSignOut={async () => {
            await wait(200)
            if (session.name === 'Kurt Kept') {
              throw { status: 503, detail: 'The session could not be ended. Try again.' }
            }
            setSession(null)
          }}
          status={<Badge variant="soft">Test</Badge>}
        >
          <Outlet />
        </AppShell>
      </AccessProvider>
    )
  },
})

function setSession(next: Session | null) {
  session = next
}

const home = createRoute({
  getParentRoute: () => pages,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/customers' })
  },
})

const customers = createRoute({
  getParentRoute: () => pages,
  path: '/customers',
  component: () => (
    <ListPage title="Customers">
      <Panel title="Three of them">
        <Link to="/customers/$customerId" params={{ customerId: 'huber' }}>
          Huber Logistik
        </Link>
        <Link to="/reports">Reports, which Vera may not open</Link>
      </Panel>
    </ListPage>
  ),
})

const customer = createRoute({
  getParentRoute: () => pages,
  path: '/customers/$customerId',
  component: () => <RecordPage title="Huber Logistik" />,
})

const reports = createRoute({
  getParentRoute: () => pages,
  path: '/reports',
  // The API refuses what the page reads to whoever does not hold the permission.
  loader: () => {
    if (!session?.permissions.includes('report.read')) {
      throw { status: 403, detail: 'You may not do this.', issues: [] }
    }
  },
  component: () => <RecordPage title="Reports" />,
})

const about = createRoute({
  getParentRoute: () => pages,
  path: '/about',
  staticData: { wide: true },
  component: () => <RecordPage title="About" />,
})

const routeTree = root.addChildren([
  signInRoute,
  passwordRoute,
  forgotRoute,
  linkRoute,
  signUpRoute,
  confirmRoute,
  pages.addChildren([home, customers, customer, reports, about]),
])

function App({ at, as }: { at: string; as?: string }) {
  const [router] = useState(() => {
    session = as ? { ...people[as] } : null
    return createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [at] }),
      ...pageViews,
    })
  })
  return <RouterProvider router={router} />
}

const meta = {
  title: 'Skelett/Router/Shell',
  component: App,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Nobody is signed in: the route the pages are under leads to signing in, and the page goes
 * on to what was asked for. A wrong password is said under the fields.
 */
export const SignedOut: Story = { args: { at: '/customers/huber' } }

/**
 * The shell around a signed-in person's pages: the navigation with the open page marked, also
 * on a record's page under it, the links the person may follow, and signing out at the foot.
 */
export const SignedIn: Story = { args: { at: '/customers/huber', as: 'ada@example.test' } }

/**
 * A sign-out the server refuses: the shell says why at the button, as an action does, and Kurt
 * stays signed in.
 */
export const SignOutRefused: Story = { args: { at: '/customers', as: 'kurt@example.test' } }

/** Vera holds less: no link to Reports, and the page itself says she may not open it. */
export const NotAllowed: Story = { args: { at: '/reports', as: 'vera@example.test' } }

/** Nora's password was set for her: she chooses her own before anything else. */
export const FirstPassword: Story = { args: { at: '/customers', as: 'nora@example.test' } }

/** Whoever forgot their password asks for a link; the answer does not tell who has an account. */
export const ForgotPassword: Story = { args: { at: '/forgot-password' } }

/** The link of an invitation: Nora chooses her password, is signed in and goes on. */
export const Invitation: Story = { args: { at: '/link/invitation' } }

/** An invitation that says no name: the invited person says theirs, and chooses a password. */
export const InvitationWithoutAName: Story = { args: { at: '/link/nameless' } }

/** The link mailed to a new address: one button makes it what Nora signs in with. */
export const NewLogin: Story = { args: { at: '/link/login' } }

/** An invitation to whoever has an account already: they take it, and keep their password. */
export const InvitationToAnAccount: Story = { args: { at: '/link/member' } }

/** A link that was used already, or has run out. */
export const UsedLink: Story = { args: { at: '/link/used' } }

/**
 * A signed-out page of the app's own: its form in the card signing in has. Sent empty it says
 * Required on the fields, and as “Huber” what was refused; then the page says what was done.
 */
export const OwnSignedOutForm: Story = { args: { at: '/sign-up' } }

/** One that asks for a press alone: an ActionButton runs it, and says why it was refused. */
export const OwnSignedOutPage: Story = { args: { at: '/confirm/used' } }
