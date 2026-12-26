import { AccessProvider } from '@f-one/skelett'
import { AppShell } from '@f-one/skelett/router'
import { createFileRoute, Outlet, redirect, useRouter } from '@tanstack/react-router'
import { BuildingIcon, UserCogIcon, UsersIcon } from 'lucide-react'
import { useEffect } from 'react'
import { onSignedOut } from '../data/api'
import { readSession, signOut } from '../data/session'

export const Route = createFileRoute('/_pages')({
  // Every page under here is a signed-in person's: whoever is not is sent to sign in, and
  // comes back to the page they asked for.
  beforeLoad: async ({ location }) => {
    const session = await readSession()
    if (!session) throw redirect({ to: '/sign-in', search: { goOnTo: location.href } })
    if (session.hasFirstPassword) throw redirect({ to: '/password' })
    return { session }
  },
  component: Pages,
})

function Pages() {
  const { session } = Route.useRouteContext()
  const router = useRouter()
  // A session that runs out while a page is open leads back to signing in.
  useEffect(() => onSignedOut(() => void router.invalidate()), [router])
  return (
    <AccessProvider held={session.held}>
      <AppShell
        name="Reference"
        navigation={[
          {
            links: [
              {
                title: 'Customers',
                icon: BuildingIcon,
                to: '/customers',
                requires: 'customer.read',
              },
            ],
          },
          // Whoever may not look after people is shown no section for it.
          {
            title: 'Setup',
            links: [{ title: 'People', icon: UsersIcon, to: '/people', requires: 'account.read' }],
          },
        ]}
        account={[{ title: 'Your account', icon: UserCogIcon, to: '/account' }]}
        person={session.name}
        onSignOut={signOut}
      >
        <Outlet />
      </AppShell>
    </AccessProvider>
  )
}
