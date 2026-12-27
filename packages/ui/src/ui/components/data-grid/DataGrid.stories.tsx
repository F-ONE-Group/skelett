import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../button'
import { DataGrid } from './DataGrid'
import type { DataGridColumn, DataGridView, DataGridViewStore } from './types'

interface Shipment {
  id: string
  customer: string
  status: 'planned' | 'underway' | 'delivered'
  weight: number | null
  pickup: string
  booked: string
  hazardous: boolean
}

const shipments: Shipment[] = [
  {
    id: 'SHP-1001',
    customer: 'Alpen Logistik',
    status: 'planned',
    weight: 12400,
    pickup: '2026-11-09',
    booked: '2026-11-02T08:15:00Z',
    hazardous: false,
  },
  {
    id: 'SHP-1002',
    customer: 'Donau Transporte',
    status: 'underway',
    weight: 8000.5,
    pickup: '2026-11-05',
    booked: '2026-10-30T14:40:00Z',
    hazardous: true,
  },
  {
    id: 'SHP-1003',
    customer: 'Brenner Fracht',
    status: 'delivered',
    weight: null,
    pickup: '2026-10-28',
    booked: '2026-10-21T10:05:00Z',
    hazardous: false,
  },
  {
    id: 'SHP-1004',
    customer: 'Alpen Logistik',
    status: 'underway',
    weight: 21000,
    pickup: '2026-11-06',
    booked: '2026-11-01T07:00:00Z',
    hazardous: false,
  },
]

const columns: DataGridColumn<Shipment>[] = [
  { id: 'id', header: 'Shipment', kind: 'text', required: true, value: (row) => row.id },
  { id: 'customer', header: 'Customer', kind: 'text', value: (row) => row.customer },
  {
    id: 'status',
    header: 'Status',
    kind: 'enum',
    value: (row) => row.status,
    options: [
      { value: 'planned', label: 'Planned' },
      { value: 'underway', label: 'Underway' },
      { value: 'delivered', label: 'Delivered' },
    ],
  },
  { id: 'weight', header: 'Weight (kg)', kind: 'number', value: (row) => row.weight },
  { id: 'pickup', header: 'Pickup', kind: 'date', value: (row) => row.pickup },
  {
    id: 'booked',
    header: 'Booked',
    kind: 'datetime',
    defaultHidden: true,
    value: (row) => row.booked,
  },
  { id: 'hazardous', header: 'Hazardous', kind: 'boolean', value: (row) => row.hazardous },
]

const meta = {
  title: 'Skelett/Components/DataGrid',
  component: DataGrid<Shipment>,
  args: { label: 'Shipments', rows: shipments, rowKey: (row) => row.id, columns },
} satisfies Meta<typeof DataGrid<Shipment>>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithActions: Story = {
  args: {
    actions: (row) => (
      <Button size="sm" variant="outline" intent="neutral" onClick={() => alert(row.id)}>
        Open
      </Button>
    ),
  },
}

/** Views kept in memory, as an app keeps them in its backend. */
function useMemoryViews(): DataGridViewStore {
  const [views, setViews] = useState<DataGridView[]>([
    {
      id: 'underway',
      name: 'Underway',
      isDefault: false,
      config: {
        columns: ['id', 'customer', 'weight'],
        sort: { column: 'weight', descending: true },
        search: '',
        filters: [{ kind: 'enum', column: 'status', values: ['underway'] }],
      },
    },
  ])
  return {
    views,
    create: (view) => {
      const id = crypto.randomUUID()
      setViews((current) => [...current, { ...view, id }])
      return id
    },
    update: (view) =>
      setViews((current) => current.map((other) => (other.id === view.id ? view : other))),
    remove: (id) => setViews((current) => current.filter((view) => view.id !== id)),
  }
}

export const WithViews: Story = {
  render: function Render(args) {
    return <DataGrid {...args} views={useMemoryViews()} />
  },
}

export const Loading: Story = { args: { rows: [], loading: true } }

export const Failed: Story = { args: { rows: [], error: 'The shipments could not be loaded.' } }

export const Empty: Story = { args: { rows: [], emptyText: 'No shipments yet' } }

interface Message {
  id: string
  sent: string
  error: string
}

const messages: Message[] = [
  { id: 'M-1', sent: '2026-12-21', error: 'Hier besteht keine Verbindung zum französischen Zoll.' },
  {
    id: 'M-2',
    sent: '2026-12-22',
    error:
      'Die Anmeldung wurde abgelehnt, weil die EORI-Nummer des Anmelders bei der Behörde nicht registriert ist und die Sendung deshalb nicht angenommen werden kann.',
  },
  { id: 'M-3', sent: '2026-12-23', error: 'Angenommen' },
]

/** A long text column with wrap: the table stays as wide as its place, and the text breaks into lines. */
export const WrappedText: StoryObj<typeof DataGrid<Message>> = {
  render: () => (
    <div style={{ maxInlineSize: '40rem' }}>
      <DataGrid<Message>
        label="Messages"
        rows={messages}
        rowKey={(row) => row.id}
        columns={[
          { id: 'id', header: 'Message', kind: 'text', required: true, value: (row) => row.id },
          { id: 'sent', header: 'Sent', kind: 'date', value: (row) => row.sent },
          { id: 'error', header: 'Error', kind: 'text', wrap: true, value: (row) => row.error },
        ]}
      />
    </div>
  ),
}

/** Among more columns than fit, the wrapped text keeps a least width, and the table scrolls sideways. */
export const WrappedTextAmongManyColumns: StoryObj<typeof DataGrid<Message>> = {
  render: () => (
    <div style={{ maxInlineSize: '40rem' }}>
      <DataGrid<Message>
        label="Messages"
        rows={messages}
        rowKey={(row) => row.id}
        columns={[
          { id: 'id', header: 'Message', kind: 'text', required: true, value: (row) => row.id },
          { id: 'sent', header: 'Sent', kind: 'date', value: (row) => row.sent },
          { id: 'error', header: 'Error', kind: 'text', wrap: true, value: (row) => row.error },
          { id: 'office', header: 'Customs office', kind: 'text', value: () => 'AT330400 Wien' },
          {
            id: 'declarant',
            header: 'Declarant',
            kind: 'text',
            value: () => 'Huber Logistik GmbH',
          },
          { id: 'reference', header: 'Reference', kind: 'text', value: (row) => `26AT${row.id}` },
          { id: 'received', header: 'Received', kind: 'date', value: (row) => row.sent },
        ]}
      />
    </div>
  ),
}
