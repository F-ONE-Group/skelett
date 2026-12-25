import { LinkPage } from '@f-one/skelett/router'
import { createFileRoute, Link } from '@tanstack/react-router'
import { choosePassword, readLink } from '../data/accounts'

/** Where a mailed link leads: an invited person, or one who forgot theirs, chooses a password. */
export const Route = createFileRoute('/link/$token')({
  loader: ({ params }) => readLink(params.token),
  gcTime: 0,
  component: function LinkRoute() {
    const { token } = Route.useParams()
    const link = Route.useLoaderData()
    return (
      <LinkPage
        link={link}
        onChoosePassword={(password) => choosePassword(token, password)}
        links={!link && <Link to="/forgot-password">Ask for a new link</Link>}
      />
    )
  },
})
