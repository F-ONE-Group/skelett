import { Button, DataGrid, useGridConfig } from '@f-one/skelett'
import type { DataGridColumn } from '@f-one/skelett'
import { newId } from '@f-one/skelett/api'
import { createFileRoute, Link } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-react'
import { May } from '../../../data/access'
import { customers } from '../../../data/customers'
import type { CustomerRow } from '../../../data/customers'
import { gridViews } from '../../../data/gridViews'
import { useGridRows, useGridViews } from '../../../data/queryClient'
import { ListPage } from '../../../layouts/ListPage'

export const Route = createFileRoute('/_pages/customers/')({
  component: CustomersPage,
})

// A column's id is the field of the row it shows: the backend filters and sorts by it.
const columns: DataGridColumn<CustomerRow>[] = [
  {
    id: 'name',
    header: 'Name',
    kind: 'text',
    required: true,
    cell: (customer) => (
      <Link to="/customers/$customerId" params={{ customerId: customer.id }}>
        {customer.name}
      </Link>
    ),
  },
  { id: 'contact', header: 'Contact', kind: 'text' },
  { id: 'city', header: 'City', kind: 'text' },
  // A decimal comes as text, so that none of it is lost on the way: the grid shows a number.
  {
    id: 'creditLimit',
    header: 'Credit limit',
    kind: 'number',
    value: (customer) => (customer.creditLimit === null ? null : Number(customer.creditLimit)),
  },
  { id: 'isActive', header: 'Active', kind: 'boolean' },
]

const byName = { column: 'name', descending: false }

function CustomersPage() {
  const views = useGridViews('customers', gridViews, () => newId('grdv'))
  const grid = useGridConfig(columns, views)
  const list = useGridRows(customers, columns, grid.config, byName)
  return (
    <ListPage
      title="Customers"
      actions={
        <May requires="customer.write">
          <Button
            nativeButton={false}
            render={<Link to="/customers/$customerId" params={{ customerId: 'new' }} />}
          >
            <PlusIcon data-icon="inline-start" />
            New customer
          </Button>
        </May>
      }
    >
      <DataGrid
        label="Customers"
        rows={list.rows}
        rowKey={(customer) => customer.id}
        columns={columns}
        views={views}
        state={grid}
        paging={list.paging}
        loading={list.loading}
        error={list.failed ? 'The customers could not be loaded.' : undefined}
      />
    </ListPage>
  )
}
