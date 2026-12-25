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
import { ActionButton, Button, InlineField, PageTrail, Panel, RecordPage } from '../public'
import { createAppForm } from '../public/form'
import {
  loadRecord,
  pageViews,
  ReloadAfterActions,
  UnsavedChangesGuard,
  useOpenCreated,
} from '../public/router'

// An app builds its forms the same way, with the router's guard among the form's components.
const { useRecordForm } = createAppForm({ formComponents: { UnsavedChangesGuard } })

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Stands in for the server: the trucks, by their ids, and how often one was read.
interface Truck {
  id: string
  registration: string | null
  locked: boolean
}
const fleet = new Map<string, Truck>([
  ['ku482', { id: 'ku482', registration: 'KU-482 XY', locked: false }],
])
let reads = 0

const newTruck = (): Truck => ({ id: `t${fleet.size + 1}`, registration: null, locked: false })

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
  path: '/trucks/$truckId',
  // "new" is a new truck, an id the stored one, and any other id is not found.
  loader: async ({ params }) => {
    await wait(300)
    reads += 1
    const read = (id: string) => fleet.get(id) && { ...fleet.get(id)! }
    return { ...(await loadRecord(params.truckId, { create: newTruck, read })), reads }
  },
  // The form starts from the truck as stored, not from a copy kept from an earlier visit.
  gcTime: 0,
  // Keyed, so another truck starts a fresh form, and so does a new one once it is saved.
  component: () => <TruckPage key={truck.useParams().truckId} />,
})

const trucks = createRoute({
  getParentRoute: () => root,
  path: '/trucks',
  component: () => (
    <RecordPage
      title="Trucks"
      actions={
        <Button
          nativeButton={false}
          render={<Link to="/trucks/$truckId" params={{ truckId: 'new' }} />}
        >
          New truck
        </Button>
      }
    >
      <Panel title="Fleet">
        {[...fleet.values()].map((each) => (
          <Link key={each.id} to="/trucks/$truckId" params={{ truckId: each.id }}>
            {each.registration}
          </Link>
        ))}
      </Panel>
      <Panel title="Pages in place of a page">
        <Link to="/slow">A page that takes its time</Link>
        <Link to="/refused">A page the server refuses once</Link>
        <Link to="/broken">A page that fails without a reason</Link>
        <Link to="/trucks/$truckId" params={{ truckId: 'none' }}>
          A truck there is none of
        </Link>
      </Panel>
    </RecordPage>
  ),
})

const back = (
  <PageTrail>
    <Link to="/trucks">Trucks</Link>
  </PageTrail>
)

const slow = createRoute({
  getParentRoute: () => root,
  path: '/slow',
  loader: () => wait(3000),
  component: () => <RecordPage title="Here at last" trail={back} />,
})

// Stands in for a server that is back after one refusal.
let refusals = 0

const refused = createRoute({
  getParentRoute: () => root,
  path: '/refused',
  loader: async () => {
    await wait(300)
    refusals += 1
    if (refusals % 2) {
      throw Object.assign(new Error('503'), { detail: 'The fleet service is not answering.' })
    }
  },
  component: () => <RecordPage title="Read on the second try" trail={back} />,
})

const broken = createRoute({
  getParentRoute: () => root,
  path: '/broken',
  loader: () => {
    throw new Error('A bug in the loader')
  },
  component: () => null,
})

function TruckPage() {
  const { record, isNew, reads: read } = truck.useLoaderData()
  const openCreated = useOpenCreated()
  const { form, saved } = useRecordForm({
    initial: record,
    required: ['registration'],
    save: async (edited) => {
      await wait(600)
      fleet.set(edited.id, edited)
      return edited
    },
    onCreated: isNew
      ? (created) => openCreated({ to: '/trucks/$truckId', params: { truckId: created.id } })
      : undefined,
  })
  return (
    <form.AppForm>
      <form.Form>
        <RecordPage
          title={isNew ? 'New truck' : saved.registration}
          trail={back}
          actions={
            <form.FormActions saveLabel={isNew ? 'Create truck' : undefined} isNew={isNew} />
          }
        >
          <Panel title="Registration">
            <form.AppField name="registration">
              {(field) => <field.InlineField type="string" label="Number" />}
            </form.AppField>
          </Panel>
          {!isNew && (
            <Panel
              title="Fleet"
              actions={
                <ActionButton
                  variant="outline"
                  size="sm"
                  onSelect={async () => {
                    await wait(600)
                    fleet.set(record.id, { ...fleet.get(record.id)!, locked: !record.locked })
                  }}
                >
                  {record.locked ? 'Unlock' : 'Lock'}
                </ActionButton>
              }
            >
              <InlineField
                type="string"
                label="State"
                value={record.locked ? 'Locked' : 'In service'}
                readOnly
              />
              <InlineField type="integer" label="Times a page was read" value={read} readOnly />
            </Panel>
          )}
        </RecordPage>
        <form.UnsavedChangesGuard />
      </form.Form>
    </form.AppForm>
  )
}

function App() {
  const [router] = useState(() =>
    createRouter({
      routeTree: root.addChildren([truck, trucks, slow, refused, broken]),
      history: createMemoryHistory({ initialEntries: ['/trucks/ku482'] }),
      ...pageViews,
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
 * guard asks before the changes are lost. New truck is the same page at the address "new": once
 * created, the stored truck's page takes its place. Trucks also lists pages that are slow,
 * refused, broken and not there: the router shows pageViews in their place.
 */
export const RecordInARouter: Story = {}
