import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { useState } from 'react'
import { ActionButton, InlineField, PageTrail, Panel, RecordPage } from '../public'
import { createAppForm } from '../public/form'
import { ReloadAfterActions, UnsavedChangesGuard } from '../public/router'

// An app builds its forms the same way, with the router's guard among the form's components.
const { useRecordForm } = createAppForm({ formComponents: { UnsavedChangesGuard } })

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Stands in for the server: the truck, and whether it is locked.
const server = { registration: 'KU-482 XY', locked: false, read: 0 }

const root = createRootRoute({
  // Once around the pages: an action that is done has the router read the page again.
  component: () => (
    <ReloadAfterActions>
      <Outlet />
    </ReloadAfterActions>
  ),
})

const truck = createRoute({
  getParentRoute: () => root,
  path: '/',
  loader: async () => {
    await wait(300)
    server.read += 1
    return { ...server }
  },
  component: TruckPage,
})

const trucks = createRoute({
  getParentRoute: () => root,
  path: '/trucks',
  component: () => (
    <RecordPage title="Trucks">
      <Panel>
        <Link to="/">KU-482 XY</Link>
      </Panel>
    </RecordPage>
  ),
})

function TruckPage() {
  const loaded = truck.useLoaderData()
  const { form, saved } = useRecordForm({
    initial: { registration: loaded.registration as string | null },
    required: ['registration'],
    save: async (record) => {
      await wait(600)
      server.registration = record.registration ?? ''
      return record
    },
  })
  return (
    <form.AppForm>
      <form.Form>
        <RecordPage
          title={saved.registration}
          trail={
            <PageTrail>
              <Link to="/trucks">Trucks</Link>
            </PageTrail>
          }
          actions={<form.FormActions />}
        >
          <Panel title="Registration">
            <form.AppField name="registration">
              {(field) => <field.InlineField type="string" label="Number" />}
            </form.AppField>
          </Panel>
          <Panel
            title="Fleet"
            actions={
              <ActionButton
                variant="outline"
                size="sm"
                onSelect={async () => {
                  await wait(600)
                  server.locked = !server.locked
                }}
              >
                {loaded.locked ? 'Unlock' : 'Lock'}
              </ActionButton>
            }
          >
            <InlineField
              type="string"
              label="State"
              value={loaded.locked ? 'Locked' : 'In service'}
              readOnly
            />
            <InlineField
              type="integer"
              label="Times the page was read"
              value={loaded.read}
              readOnly
            />
          </Panel>
        </RecordPage>
        <form.UnsavedChangesGuard />
      </form.Form>
    </form.AppForm>
  )
}

function App() {
  const [router] = useState(() =>
    createRouter({
      routeTree: root.addChildren([truck, trucks]),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    }),
  )
  return <RouterProvider router={router} />
}

const meta = {
  title: 'Skelett/Router',
  component: App,
} satisfies Meta<typeof App>

export default meta
type Story = StoryObj<typeof meta>

/**
 * A record's page in a router. Lock is an action that says only what it does: once it is done,
 * the page is read again and shows the truck locked. Change the number and follow Trucks: the
 * guard asks before the changes are lost.
 */
export const RecordInARouter: Story = {}
