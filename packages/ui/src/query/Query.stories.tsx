import type { Meta, StoryObj } from '@storybook/react-vite'
import { QueryClient } from '@tanstack/query-core'
import { DataGrid, PageHeader, useGridConfig } from '../public'
import type { DataGridColumn } from '../public'
import { createQueries } from '../public/query'
import type { GridViewApi, RowComparison, RowList, StoredGridView } from '../public/query'

// An app makes its client and its queries once, the same way.
const queryClient = new QueryClient()
const { useGridRows, useGridViews } = createQueries(queryClient)

interface Shipment {
  id: string
  customer: string
  status: 'planned' | 'underway' | 'delivered'
  weight: number
  pickup: string
}

const customers = ['Alpen Logistik', 'Donau Transporte', 'Brenner Fracht', 'Tauern Cargo']
const statuses = ['planned', 'underway', 'delivered'] as const
const stored: Shipment[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `SHP-${1001 + index}`,
  customer: customers[index % customers.length]!,
  status: statuses[index % statuses.length]!,
  weight: 500 + ((index * 37) % 240) * 100,
  pickup: `2026-11-${String(1 + (index % 28)).padStart(2, '0')}`,
}))

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Stands in for the backend, which filters, sorts and pages the list.
function passes(row: Shipment, { field, operator, value }: RowComparison) {
  const held = row[field as keyof Shipment]
  switch (operator) {
    case 'eq':
      return held === value
    case 'in':
      return (value as string[]).includes(String(held))
    case 'ilike': {
      const pattern = String(value).toLowerCase().replaceAll('%', '')
      const text = String(held).toLowerCase()
      return String(value).includes('%') ? text.includes(pattern) : text === pattern
    }
    case 'gt':
      return held > value!
    case 'gte':
      return held >= value!
    case 'lt':
      return held < value!
    case 'lte':
      return held <= value!
  }
}

const shipments: RowList<Shipment> = {
  resource: 'shipments',
  list: async ({ filters, sort, cursor, limit = 100 }) => {
    await wait(400)
    const field = sort.field as keyof Shipment
    const found = stored
      .filter((row) =>
        filters.every((filter) =>
          filter.kind === 'any'
            ? filter.comparisons.some((each) => passes(row, each))
            : passes(row, filter),
        ),
      )
      .toSorted(
        (a, b) =>
          (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0) * (sort.descending ? -1 : 1),
      )
    const from = Number(cursor ?? 0)
    const next = from + limit
    return { rows: found.slice(from, next), nextCursor: next < found.length ? String(next) : null }
  },
}

const columns: DataGridColumn<Shipment>[] = [
  { id: 'id', header: 'Shipment', kind: 'text', required: true },
  { id: 'customer', header: 'Customer', kind: 'text' },
  {
    id: 'status',
    header: 'Status',
    kind: 'enum',
    options: [
      { value: 'planned', label: 'Planned' },
      { value: 'underway', label: 'Underway' },
      { value: 'delivered', label: 'Delivered' },
    ],
  },
  { id: 'weight', header: 'Weight (kg)', kind: 'number' },
  { id: 'pickup', header: 'Pickup', kind: 'date' },
]

// Stands in for skelett.grid_views, which keeps each person's views: it refuses the name
// "Refused", with a reason, and deleting a view fails without one, as with no network.
let keptViews: StoredGridView[] = [
  {
    id: 'grdv_heavy',
    grid: 'shipments',
    name: 'Heaviest first',
    isDefault: false,
    config: {
      columns: ['id', 'customer', 'weight'],
      sort: { column: 'weight', descending: true },
      search: '',
      filters: [],
    },
  },
]
const gridViews: GridViewApi = {
  list: async () => {
    await wait(200)
    return keptViews
  },
  save: async (view) => {
    await wait(400)
    if (view.name === 'Refused') throw { detail: 'A view cannot be called "Refused".' }
    keptViews = [
      ...keptViews
        .filter((kept) => kept.id !== view.id)
        .map((kept) => (view.isDefault ? { ...kept, isDefault: false } : kept)),
      view,
    ]
  },
  remove: async () => {
    await wait(400)
    throw new TypeError('Failed to fetch')
  },
}

let viewCount = 0

function Shipments({ savedViews = false }: { savedViews?: boolean }) {
  return savedViews ? <ShipmentsWithViews /> : <ShipmentsAlone />
}

function ShipmentsWithViews() {
  const views = useGridViews('shipments', gridViews, () => `grdv_${++viewCount}`)
  const grid = useGridConfig(columns, views)
  const { rows, loading, failed, paging } = useGridRows(shipments, columns, grid.config, {
    column: 'id',
    descending: false,
  })
  return (
    <>
      <PageHeader title="Shipments" />
      <DataGrid
        label="Shipments"
        rows={rows}
        rowKey={(row) => row.id}
        columns={columns}
        views={views}
        state={grid}
        paging={paging}
        loading={loading}
        error={failed && 'The shipments could not be loaded.'}
      />
    </>
  )
}

function ShipmentsAlone() {
  const grid = useGridConfig(columns, undefined)
  const { rows, loading, failed, paging } = useGridRows(shipments, columns, grid.config, {
    column: 'id',
    descending: false,
  })
  return (
    <>
      <PageHeader title="Shipments" />
      <DataGrid
        label="Shipments"
        rows={rows}
        rowKey={(row) => row.id}
        columns={columns}
        state={grid}
        paging={paging}
        loading={loading}
        error={failed && 'The shipments could not be loaded.'}
      />
    </>
  )
}

const meta = {
  title: 'Skelett/Query',
  component: Shipments,
} satisfies Meta<typeof Shipments>

export default meta
type Story = StoryObj<typeof meta>

/**
 * A grid over a list too long to hold whole: a thousand shipments, a hundred at a time. The
 * search, a column's filter and its sort are asked of the list, and the grid asks for the next
 * rows as its end comes into view.
 */
export const GridOverALongList: Story = {}

/**
 * The grid's saved views, kept by the backend: useGridViews gives the grid and its config the
 * person's views. Save the config as a new view and it is there at once, and after loading the
 * page again. A change the backend refuses is taken back, and a toast says why: save a view as
 * "Refused" for the backend's reason, and delete "Heaviest first" for a failure without one.
 */
export const SavedViews: Story = { args: { savedViews: true } }
