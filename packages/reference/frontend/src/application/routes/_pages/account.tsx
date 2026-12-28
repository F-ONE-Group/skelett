import { Button, InlineField, Panel } from '@f-one/skelett'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { askForLogin } from '../../data/accounts'
import { RecordPage } from '../../layouts/RecordPage'
import { useRecordForm } from '../../skelett-adapter/form'

export const Route = createFileRoute('/_pages/account')({
  component: AccountPage,
})

/** A person's own account: what they sign in with, and asking to sign in with another address. */
function AccountPage() {
  const { session } = Route.useRouteContext()
  const [asking, setAsking] = useState(false)
  return (
    <RecordPage title="Your account">
      <Panel
        title="Signing in"
        actions={
          <Button variant="outline" size="sm" onClick={() => setAsking(true)}>
            Change address…
          </Button>
        }
      >
        <InlineField type="string" label="Email" readOnly value={session.login} />
      </Panel>
      {asking && <NewLoginDialog onClose={() => setAsking(false)} />}
    </RecordPage>
  )
}

/**
 * A short task in a dialog: the new address is mailed a link, and is what the person signs in
 * with once they followed it. Until then nothing changes.
 */
function NewLoginDialog({ onClose }: { onClose: () => void }) {
  const { form } = useRecordForm({
    initial: { login: '', password: '' },
    required: ['login', 'password'],
    save: ({ login, password }) => askForLogin(login, password),
  })
  return (
    <form.AppForm>
      <form.Dialog
        title="Sign in with another address"
        description="We mail the new address a link. Once you follow it, you sign in with that address; until then, with the one you have."
        submitLabel="Mail the link"
        done="A link was mailed to the new address"
        onClose={onClose}
      >
        <form.AppField name="login">
          {(field) => <field.TextField label="New email" type="email" autoFocus />}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.TextField
              label="Your password"
              type="password"
              autoComplete="current-password"
            />
          )}
        </form.AppField>
      </form.Dialog>
    </form.AppForm>
  )
}
