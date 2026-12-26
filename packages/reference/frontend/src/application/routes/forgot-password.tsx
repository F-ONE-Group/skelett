import { ForgotPasswordPage } from '@f-one/skelett/router'
import { createFileRoute, Link } from '@tanstack/react-router'
import { askForLink } from '../data/accounts'

export const Route = createFileRoute('/forgot-password')({
  component: () => (
    <ForgotPasswordPage
      onAskForLink={askForLink}
      links={<Link to="/sign-in">Back to signing in</Link>}
    />
  ),
})
