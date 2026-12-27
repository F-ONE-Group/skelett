import { Panel, useToast } from '@f-one/skelett'
import { invite, saveAccount } from '../../../../data/accounts'
import type { Account, HandedLink, Role } from '../../../../data/accounts'
import { useRecordForm } from '../../../../skelett-adapter/form'

interface PersonDialogProps {
  /** The account to change; null to invite a new person. */
  person: Account | null
  roles: Role[]
  /** The invitation's link, where the app mailed none: the page shows it, to pass on. */
  onHanded: (link: HandedLink) => void
  onClose: () => void
}

const newPerson = (): Account => ({
  id: '',
  login: '',
  name: '',
  isLocked: false,
  hasPassword: false,
  roleIds: [],
})

/**
 * A short task in a dialog: inviting a person, who is mailed a link and has an account once
 * they followed it, or changing what an account is called, which roles it holds and whether it is locked.
 */
export function PersonDialog({ person, roles, onHanded, onClose }: PersonDialogProps) {
  const toast = useToast()
  const { form } = useRecordForm({
    initial: person ?? newPerson(),
    // An invitation may leave the name to the invited person.
    required: person ? ['name'] : ['login'],
    save: async (values) => {
      if (person) return saveAccount(values)
      const link = await invite(values)
      if (link) onHanded(link)
      else toast.add({ title: 'The invitation was mailed', intent: 'success' })
    },
  })
  return (
    <form.AppForm>
      <form.Dialog
        title={person ? person.login : 'Invite a person'}
        description={
          person
            ? undefined
            : 'They are mailed a link, and have an account once they chose their password by it.'
        }
        submitLabel={person ? 'Save' : 'Send invitation'}
        onClose={onClose}
      >
        {!person && (
          <form.AppField name="login">
            {(field) => <field.TextField label="Email" type="email" autoFocus />}
          </form.AppField>
        )}
        <form.AppField name="name">
          {(field) => (
            <field.TextField label="Name">
              {!person && 'Left empty, they say it themselves.'}
            </field.TextField>
          )}
        </form.AppField>
        <Panel>
          <form.AppField name="roleIds">
            {(field) => (
              <field.InlineField
                type="multiSelect"
                label="Roles"
                options={roles.map((role) => ({
                  value: role.id,
                  label: role.name,
                  description: role.description ?? undefined,
                }))}
              />
            )}
          </form.AppField>
          {person && (
            <form.JoinedField
              type="badges"
              label="Access"
              names={{ isLocked: 'isLocked' }}
              options={[{ value: 'isLocked', label: 'Locked', intent: 'danger' }]}
            />
          )}
        </Panel>
      </form.Dialog>
    </form.AppForm>
  )
}
