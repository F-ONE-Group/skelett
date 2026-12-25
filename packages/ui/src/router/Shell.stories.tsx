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
import { AccessProvider, Badge, ListPage, Panel, RecordPage } from '../public'
import {
  AppShell,
  ForgotPasswordPage,
  LinkPage,
  pageViews,
  PasswordPage,
  ReloadAfterActions,
  SignInPage,
  signInSearch,
} from '../public/router'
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

// The link a mail carries: its token is of an invitation, or of one that was used already.
const linkRoute = createRoute({
  getParentRoute: () => root,
  path: '/link/$token',
  component: function FollowedLink() {
    const used = linkRoute.useParams().token === 'used'
    return (
      <LinkPage
        link={used ? null : { purpose: 'invitation', login: 'nora@example.test', name: 'Nora New' }}
        onChoosePassword={async () => {
          await wait(300)
          session = { ...people['nora@example.test'], hasFirstPassword: false }
        }}
        links={used && <Link to="/forgot-password">Ask for a new link</Link>}
      />
    )
  },
})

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
          account={[{ title: 'About', icon: InfoIcon, to: '/about' }]}
          person={session.name}
          onSignOut={async () => {
            await wait(200)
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

/** Vera holds less: no link to Reports, and the page itself says she may not open it. */
export const NotAllowed: Story = { args: { at: '/reports', as: 'vera@example.test' } }

/** Nora's password was set for her: she chooses her own before anything else. */
export const FirstPassword: Story = { args: { at: '/customers', as: 'nora@example.test' } }

/** Whoever forgot their password asks for a link; the answer does not tell who has an account. */
export const ForgotPassword: Story = { args: { at: '/forgot-password' } }

/** The link of an invitation: Nora chooses her password, is signed in and goes on. */
export const Invitation: Story = { args: { at: '/link/abc' } }

/** A link that was used already, or has run out. */
export const UsedLink: Story = { args: { at: '/link/used' } }
