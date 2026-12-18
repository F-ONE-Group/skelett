import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../../components/button'
import { DataGrid } from '../../components/data-grid'
import type { DataGridColumn } from '../../components/data-grid'
import { InlineField } from '../../components/inline-field'
import { Notice } from '../../components/notice'
import { PageContainer } from '../page-container'
import { Panel } from '../panel'
import { Row } from '../row'
import { ListPage } from './ListPage'

const meta = {
  title: 'Skelett/Layouts/ListPage',
  component: ListPage,
  parameters: { layout: 'fullscreen' },
  // Framed as an app frames a page: a PageContainer in a column of a set height. The list fills
  // what the heading leaves.
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', flexDirection: 'column', blockSize: '100dvh' }}>
        <PageContainer>{Story()}</PageContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof ListPage>

export default meta
type Story = StoryObj<typeof meta>

interface Shipment {
  id: string
  customer: string
  from: string
  to: string
  weight: number
}

const places = ['Kufstein', 'Linz', 'Wels', 'Graz', 'Passau', 'Verona', 'Birmingham', 'Calais']
const customers = ['Alpen Logistik', 'Donau Transporte', 'Brenner Fracht', 'Innviertler Holz']

const shipments: Shipment[] = Array.from({ length: 40 }, (_, index) => ({
  id: `SHP-${1001 + index}`,
  customer: customers[index % customers.length],
  from: places[index % places.length],
  to: places[(index + 3) % places.length],
  weight: 4000 + ((index * 1730) % 18000),
}))

const columns: DataGridColumn<Shipment>[] = [
  { id: 'id', header: 'Shipment', kind: 'text', required: true, value: (row) => row.id },
  { id: 'customer', header: 'Customer', kind: 'text', value: (row) => row.customer },
  { id: 'from', header: 'From', kind: 'text', value: (row) => row.from },
  { id: 'to', header: 'To', kind: 'text', value: (row) => row.to },
  { id: 'weight', header: 'Weight (kg)', kind: 'number', value: (row) => row.weight },
]

const list = (
  <DataGrid label="Shipments" rows={shipments} rowKey={(row) => row.id} columns={columns} />
)

/** The list takes the height the heading leaves, and its rows scroll under its own header. */
export const List: Story = {
  args: { title: 'Shipments', actions: <Button>New shipment</Button>, children: list },
}

function Span() {
  const [from, setFrom] = useState<string | null>('2026-11-01')
  const [until, setUntil] = useState<string | null>('2026-11-30')
  return (
    <Panel title="Span">
      <Row>
        <InlineField type="date" label="From" value={from} onValueChange={setFrom} />
        <InlineField type="date" label="Until" value={until} onValueChange={setUntil} />
      </Row>
    </Panel>
  )
}

/** What narrows the list leads into it, at a panel's width. */
export const WithLead: Story = {
  args: { title: 'Shipments', lead: <Span />, children: list },
}

/** What has to be read before the list goes across the page, apart from what narrows the list. */
export const WithNotice: Story = {
  args: {
    title: 'Shipments',
    notice: (
      <Notice intent="warning" title="Shipments are not booked for real yet">
        What you enter here is a trial, until the account is opened.
      </Notice>
    ),
    lead: <Span />,
    children: list,
  },
}
