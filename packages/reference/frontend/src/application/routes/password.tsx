import { PasswordPage } from '@f-one/skelett/router'
import { createFileRoute } from '@tanstack/react-router'
import { changePassword } from '../data/session'

/** Where a person whose password somebody else set chooses their own, before anything else. */
export const Route = createFileRoute('/password')({
  component: () => (
    <PasswordPage currentLabel="Password you were given" onChangePassword={changePassword} />
  ),
})
