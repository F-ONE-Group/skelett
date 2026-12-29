import type { Meta, StoryObj } from '@storybook/react-vite'
import { SummaryTable } from '../summary-table'
import { Tabs, TabsList, TabsTrigger, TabsContent } from './Tabs'

const meta = { title: 'Skelett/Components/Tabs', component: Tabs } satisfies Meta<typeof Tabs>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="details">
      <TabsList>
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
      </TabsList>
      <TabsContent value="details">Shipment details</TabsContent>
      <TabsContent value="history">No events yet.</TabsContent>
    </Tabs>
  ),
}

/** The tabs of a part of a page: its bar, over what the open one holds. */
export const OfAPart: Story = {
  render: () => (
    <Tabs defaultValue="costs">
      <TabsList variant="line">
        <TabsTrigger value="route">Route</TabsTrigger>
        <TabsTrigger value="costs">Costs</TabsTrigger>
        <TabsTrigger value="mail">Mail 0</TabsTrigger>
      </TabsList>
      <TabsContent value="route">
        <SummaryTable
          label="Route"
          rows={[{ place: 'Kufstein', at: '10.11.2026' }]}
          rowKey={(row) => row.place}
          columns={[
            { id: 'place', header: 'Place', cell: (row) => row.place },
            { id: 'at', header: 'At', cell: (row) => row.at },
          ]}
        />
      </TabsContent>
      <TabsContent value="costs">
        <SummaryTable
          label="Costs"
          rows={[
            { what: 'Freight', price: '€ 1 950.00' },
            { what: 'GMR filing', price: '€ 230.00' },
          ]}
          rowKey={(row) => row.what}
          columns={[
            { id: 'what', header: 'Service', cell: (row) => row.what },
            { id: 'price', header: 'Price', numeric: true, cell: (row) => row.price },
          ]}
          totals={[{ label: 'Total', cells: { price: '€ 2 180.00' } }]}
        />
      </TabsContent>
      <TabsContent value="mail" />
    </Tabs>
  ),
}
