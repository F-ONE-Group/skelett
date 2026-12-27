import { LinkPage } from '@f-one/skelett/router'
import { createFileRoute, Link } from '@tanstack/react-router'
import { followLink, readLink } from '../data/accounts'

/**
 * Where a mailed link leads: an invited person, or one who forgot theirs, chooses a password,
 * and whoever asked to sign in with another address makes it theirs.
 */
export const Route = createFileRoute('/link/$token')({
  loader: ({ params }) => readLink(params.token),
  gcTime: 0,
  component: function LinkRoute() {
    const { token } = Route.useParams()
    const link = Route.useLoaderData()
    return (
      <LinkPage
        link={link}
        onFollow={(given) => followLink(token, given)}
        links={!link && <Link to="/forgot-password">Ask for a new link</Link>}
      />
    )
  },
})
