import { SignInPage, signInSearch } from '@f-one/skelett/router'
import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { readSession, signIn } from '../data/session'

export const Route = createFileRoute('/sign-in')({
  validateSearch: signInSearch,
  // Whoever is signed in has nothing to do here.
  beforeLoad: async () => {
    if (await readSession()) throw redirect({ to: '/' })
  },
  component: function SignInRoute() {
    return (
      <SignInPage
        title="Reference"
        onSignIn={signIn}
        goOnTo={Route.useSearch().goOnTo}
        links={<Link to="/forgot-password">Forgot your password?</Link>}
      />
    )
  },
})
