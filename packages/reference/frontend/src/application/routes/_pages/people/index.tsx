import { ActionMenu, Badge, Button, DataGrid, ListPage, useGridConfig } from '@f-one/skelett'
import type { DataGridColumn } from '@f-one/skelett'
import { createFileRoute } from '@tanstack/react-router'
import { UserPlusIcon } from 'lucide-react'
import { useState } from 'react'
import { May } from '../../../data/access'
import { accounts, getAccount, getRoles, sendLinkAgain } from '../../../data/accounts'
import type { Account, AccountRow } from '../../../data/accounts'
import { useGridRows } from '../../../data/queryClient'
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
  return (
    <ListPage
      title="People"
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
                label: 'Mail a link again',
                requires: 'account.manage',
                onSelect: () => sendLinkAgain(person.id),
                done: `A link was mailed to ${person.login}`,
              },
            ]}
          />
        )}
      />
      {open && <PersonDialog person={open.person} roles={roles} onClose={() => setOpen(null)} />}
    </ListPage>
  )
}
