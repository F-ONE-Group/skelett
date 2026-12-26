import { Panel } from '@f-one/skelett'
import { invite, saveAccount } from '../../../../data/accounts'
import type { Account, Role } from '../../../../data/accounts'
import { useRecordForm } from '../../../../skelett-adapter/form'

interface PersonDialogProps {
  /** The account to change; null to invite a new person. */
  person: Account | null
  roles: Role[]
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
export function PersonDialog({ person, roles, onClose }: PersonDialogProps) {
  const { form } = useRecordForm({
    initial: person ?? newPerson(),
    // An invitation may leave the name to the invited person.
    required: person ? ['name'] : ['login'],
    save: (values) => (person ? saveAccount(values) : invite(values)),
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
        done={person ? undefined : 'The invitation was mailed'}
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
