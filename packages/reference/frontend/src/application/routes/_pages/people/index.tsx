import {
  ActionMenu,
  Badge,
  Button,
  DataGrid,
  InlineField,
  ListItem,
  ListPanel,
  Row,
  useGridConfig,
  useToast,
} from '@f-one/skelett'
import type { DataGridColumn } from '@f-one/skelett'
import { createFileRoute } from '@tanstack/react-router'
import { UserPlusIcon } from 'lucide-react'
import { useState } from 'react'
import { May } from '../../../data/access'
import {
  accounts,
  getAccount,
  getRoles,
  invite,
  sendLinkAgain,
  useInvitations,
  withdrawInvitation,
} from '../../../data/accounts'
import type { Account, AccountRow, HandedLink, Role } from '../../../data/accounts'
import { useGridRows } from '../../../data/queryClient'
import { ListPage } from '../../../layouts/ListPage'
import { HandedLinkDialog } from './-components/HandedLinkDialog'
import { PersonDialog } from './-components/PersonDialog'

export const Route = createFileRoute('/_pages/people/')({
  // The roles a person can be given, for the dialog.
  loader: () => getRoles(),
  component: PeoplePage,
})

const columns: DataGridColumn<AccountRow>[] = [
  { id: 'name', header: 'Name', kind: 'text', required: true },
  { id: 'login', header: 'Email', kind: 'text' },
  { id: 'lastSignInAt', header: 'Last signed in', kind: 'datetime' },
  {
    id: 'lockedAt',
    header: 'Locked',
    kind: 'datetime',
    cell: (person) =>
      person.lockedAt && (
        <Badge variant="soft" intent="danger">
          Locked
        </Badge>
      ),
  },
]

const byName = { column: 'name', descending: false }

/** The dialog that is open: for a new person, or for one of the list. */
type Open = { person: Account | null } | null

function PeoplePage() {
  const roles = Route.useLoaderData()
  const grid = useGridConfig(columns, undefined)
  const list = useGridRows(accounts, columns, grid.config, byName)
  const [open, setOpen] = useState<Open>(null)
  const [handed, setHanded] = useState<HandedLink | null>(null)
  const told = useTold(setHanded)
  return (
    <ListPage
      title="People"
      lead={<Invited roles={roles} told={told} />}
      actions={
        <May requires="account.manage">
          <Button onClick={() => setOpen({ person: null })}>
            <UserPlusIcon data-icon="inline-start" />
            Invite a person
          </Button>
        </May>
      }
    >
      <DataGrid
        label="People"
        rows={list.rows}
        rowKey={(person) => person.id}
        columns={columns}
        state={grid}
        paging={list.paging}
        loading={list.loading}
        error={list.failed ? 'The people could not be loaded.' : undefined}
        actions={(person) => (
          <ActionMenu
            label={`${person.name}: actions`}
            actions={[
              {
                key: 'edit',
                label: 'Name, roles and lock…',
                requires: 'account.manage',
                onSelect: async () => setOpen({ person: await getAccount(person.id) }),
              },
              {
                key: 'link',
                label: 'Mail a link to a new password',
                requires: 'account.manage',
                onSelect: async () =>
                  told(await sendLinkAgain(person), `A link was mailed to ${person.login}`),
              },
            ]}
          />
        )}
      />
      {open && (
        <PersonDialog
          person={open.person}
          roles={roles}
          onHanded={setHanded}
          onClose={() => setOpen(null)}
        />
      )}
      {handed && <HandedLinkDialog link={handed} onClose={() => setHanded(null)} />}
    </ListPage>
  )
}

/** Says what became of a link that was asked for: mailed, or handed over to pass on. */
type Told = (link: HandedLink | null, mailed: string) => void

function useTold(hand: (link: HandedLink) => void): Told {
  const toast = useToast()
  return (link, mailed) => {
    if (link) hand(link)
    else toast.add({ title: mailed, intent: 'success' })
  }
}

/**
 * Who was invited and has not followed the link yet: they have no account until they do, so
 * the list of people does not hold them. Nothing shows while nobody is.
 */
function Invited({ roles, told }: { roles: Role[]; told: Told }) {
  const invitations = useInvitations().data ?? []
  if (invitations.length === 0) return null
  const named = (ids: string[]) =>
    roles
      .filter((role) => ids.includes(role.id))
      .map((role) => role.name)
      .join(', ')
  return (
    <ListPanel title="Invited" count={invitations.length}>
      {invitations.map((invitation) => (
        <ListItem
          key={invitation.id}
          action={
            <ActionMenu
              label={`${invitation.login}: actions`}
              actions={[
                {
                  key: 'again',
                  label: 'Mail the invitation again',
                  requires: 'account.manage',
                  onSelect: async () =>
                    told(
                      await invite(invitation),
                      `The invitation was mailed to ${invitation.login}`,
                    ),
                },
                {
                  key: 'withdraw',
                  label: 'Withdraw',
                  intent: 'danger',
                  requires: 'account.manage',
                  onSelect: () => withdrawInvitation(invitation.id),
                },
              ]}
            />
          }
        >
          <InlineField type="string" label="Email" readOnly value={invitation.login} />
          <Row>
            <InlineField type="string" label="Name" readOnly value={invitation.name} />
            <InlineField type="string" label="Roles" readOnly value={named(invitation.roleIds)} />
          </Row>
          <InlineField
            type="dateTime"
            label="Link works until"
            readOnly
            value={invitation.expiresAt}
          />
        </ListItem>
      ))}
    </ListPanel>
  )
}
