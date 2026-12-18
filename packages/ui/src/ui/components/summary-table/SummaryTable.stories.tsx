import type { Meta, StoryObj } from '@storybook/react-vite'
import { TablePanel } from '../../layouts/table-panel'
import { ActionMenu } from '../action-group'
import { Badge } from '../badge'
import { SummaryTable } from './SummaryTable'
import type { SummaryTableColumn } from './SummaryTable'

const meta = {
  title: 'Skelett/Components/SummaryTable',
  component: SummaryTable,
} satisfies Meta<typeof SummaryTable>

export default meta
type Story = StoryObj<typeof meta>

interface Line {
  product: string
  quantity: number
  rate: string | null
  amount: string
}

const lines: Line[] = [
  { product: 'Standard parcel', quantity: 412, rate: '€ 1.20', amount: '€ 494.40' },
  { product: 'Express parcel', quantity: 38, rate: '€ 3.50', amount: '€ 133.00' },
  { product: 'Return', quantity: 7, rate: null, amount: '—' },
]

const columns: SummaryTableColumn<Line>[] = [
  { id: 'product', header: 'Product', cell: (line) => line.product },
  { id: 'quantity', header: 'Quantity', numeric: true, cell: (line) => line.quantity },
  {
    id: 'rate',
    header: 'Rate',
    numeric: true,
    cell: (line) =>
      line.rate ?? (
        <Badge variant="soft" intent="warning">
          No rate
        </Badge>
      ),
  },
  { id: 'amount', header: 'Amount', numeric: true, cell: (line) => line.amount },
]

const totals = [{ label: 'Total', cells: { quantity: 457, amount: '€ 627.40' } }]

const table = (
  <SummaryTable
    label="To invoice"
    rows={lines}
    rowKey={(line) => line.product}
    columns={columns}
    totals={totals}
  />
)

/** Wide enough for its columns: a table, with what it comes to under it. */
export const Wide: Story = {
  args: { label: '', rows: [], rowKey: () => '', columns: [] },
  render: () => <div style={{ maxInlineSize: '48rem' }}>{table}</div>,
}

/** In a panel's column, at a phone's width: each row is stacked, its values under their names. */
export const InAPanelColumn: Story = {
  args: { label: '', rows: [], rowKey: () => '', columns: [] },
  render: () => (
    <div style={{ inlineSize: '20rem', maxInlineSize: '100%' }}>
      <TablePanel title="To invoice" count={lines.length}>
        {table}
      </TablePanel>
    </div>
  ),
}

/** An action at each row's end, the same menu a list's item has. */
export const WithActions: Story = {
  args: { label: '', rows: [], rowKey: () => '', columns: [] },
  render: () => (
    <div style={{ maxInlineSize: '48rem' }}>
      <SummaryTable
        label="To invoice"
        rows={lines}
        rowKey={(line) => line.product}
        columns={columns}
        totals={totals}
        actions={(line) => (
          <ActionMenu
            label={`${line.product}: actions`}
            actions={[
              { key: 'open', label: 'Open' },
              { key: 'export', label: 'Export' },
            ]}
          />
        )}
      />
    </div>
  ),
}

/** With no table, the panel is one line; loading and an error are lines of their own. */
export const EmptyLoadingFailed: Story = {
  args: { label: '', rows: [], rowKey: () => '', columns: [] },
  render: () => (
    <div style={{ display: 'grid', gap: '1.5rem', inlineSize: '20rem', maxInlineSize: '100%' }}>
      <TablePanel title="Invoices" count={0} />
      <TablePanel title="Invoices" loading />
      <TablePanel title="Invoices" error="The invoices could not be read." />
      <TablePanel
        title="Invoices"
        count={0}
        hint="Each month is invoiced in the first days of the next."
      />
    </div>
  ),
}
