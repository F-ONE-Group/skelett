// A time filters by the user's day: the tests are a user in Vienna.
process.env.TZ = 'Europe/Vienna'

import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { DataGridConfig } from '../ui/components/data-grid/types.ts'
import { rowRequest } from './rows.ts'
import type { RowField } from './rows.ts'

const columns: RowField[] = [
  { id: 'number', kind: 'text' },
  { id: 'customer', kind: 'text' },
  { id: 'weight', kind: 'number' },
  { id: 'loading', kind: 'date' },
  { id: 'entered', kind: 'datetime' },
  { id: 'status', kind: 'enum' },
  { id: 'hazardous', kind: 'boolean' },
]
const byNumber = { column: 'number', descending: false }
const config = (given: Partial<DataGridConfig>): DataGridConfig => ({
  columns: columns.map((column) => column.id),
  sort: null,
  search: '',
  filters: [],
  ...given,
})
const filtersOf = (given: Partial<DataGridConfig>) =>
  rowRequest(columns, config(given), byNumber).filters

test('a config that asks nothing asks for every row, in the default order', () => {
  assert.deepEqual(rowRequest(columns, config({}), byNumber), {
    filters: [],
    sort: { field: 'number', descending: false },
  })
})

test("the config's sort stands over the default", () => {
  const { sort } = rowRequest(
    columns,
    config({ sort: { column: 'weight', descending: true } }),
    byNumber,
  )
  assert.deepEqual(sort, { field: 'weight', descending: true })
})

test('a text filter contains its text or equals it, in any case and without its spaces', () => {
  assert.deepEqual(
    filtersOf({
      filters: [
        { kind: 'text', column: 'customer', operator: 'contains', value: ' alpen ' },
        { kind: 'text', column: 'number', operator: 'equals', value: 'SHP-1' },
      ],
    }),
    [
      { kind: 'comparison', field: 'customer', operator: 'ilike', value: '%alpen%' },
      { kind: 'comparison', field: 'number', operator: 'ilike', value: 'SHP-1' },
    ],
  )
})

test('what a person types is found as written: %, _ and \\ stand for themselves', () => {
  assert.deepEqual(
    filtersOf({
      search: '100%',
      columns: ['customer'],
      filters: [
        { kind: 'text', column: 'number', operator: 'equals', value: 'A_1' },
        { kind: 'text', column: 'customer', operator: 'contains', value: 'abc\\' },
      ],
    }),
    [
      { kind: 'comparison', field: 'number', operator: 'ilike', value: 'A\\_1' },
      { kind: 'comparison', field: 'customer', operator: 'ilike', value: '%abc\\\\%' },
      {
        kind: 'any',
        comparisons: [
          { kind: 'comparison', field: 'customer', operator: 'ilike', value: '%100\\%%' },
        ],
      },
    ],
  )
})

test('a number filter includes both ends, and an open end asks nothing', () => {
  assert.deepEqual(
    filtersOf({ filters: [{ kind: 'number', column: 'weight', min: 0, max: 12.5 }] }),
    [
      { kind: 'comparison', field: 'weight', operator: 'gte', value: 0 },
      { kind: 'comparison', field: 'weight', operator: 'lte', value: 12.5 },
    ],
  )
  assert.deepEqual(
    filtersOf({ filters: [{ kind: 'number', column: 'weight', min: null, max: 3 }] }),
    [{ kind: 'comparison', field: 'weight', operator: 'lte', value: 3 }],
  )
})

test('a date filters by its days, both included', () => {
  assert.deepEqual(
    filtersOf({
      filters: [{ kind: 'date', column: 'loading', start: '2026-11-03', end: '2026-11-04' }],
    }),
    [
      { kind: 'comparison', field: 'loading', operator: 'gte', value: '2026-11-03' },
      { kind: 'comparison', field: 'loading', operator: 'lte', value: '2026-11-04' },
    ],
  )
})

test("a time filters by the user's days: from the first's start to before the day after the last", () => {
  assert.deepEqual(
    filtersOf({
      filters: [{ kind: 'date', column: 'entered', start: '2026-11-03', end: '2026-11-03' }],
    }),
    [
      { kind: 'comparison', field: 'entered', operator: 'gte', value: '2026-11-02T23:00:00.000Z' },
      { kind: 'comparison', field: 'entered', operator: 'lt', value: '2026-11-03T23:00:00.000Z' },
    ],
  )
})

test('the day the clocks go back is an hour longer', () => {
  assert.deepEqual(
    filtersOf({
      filters: [{ kind: 'date', column: 'entered', start: '2026-10-25', end: '2026-10-25' }],
    }),
    [
      { kind: 'comparison', field: 'entered', operator: 'gte', value: '2026-10-24T22:00:00.000Z' },
      { kind: 'comparison', field: 'entered', operator: 'lt', value: '2026-10-25T23:00:00.000Z' },
    ],
  )
})

test('an enum is any of its values, and a boolean is its value', () => {
  assert.deepEqual(
    filtersOf({
      filters: [
        { kind: 'enum', column: 'status', values: ['planned', 'underway'] },
        { kind: 'boolean', column: 'hazardous', value: false },
      ],
    }),
    [
      { kind: 'comparison', field: 'status', operator: 'in', value: ['planned', 'underway'] },
      { kind: 'comparison', field: 'hazardous', operator: 'eq', value: false },
    ],
  )
})

test("the search finds its text in a visible text column or one of the list's searched fields", () => {
  const { filters } = rowRequest(
    columns,
    config({ columns: ['customer', 'weight', 'status'], search: ' alp ' }),
    byNumber,
    { searched: ['id', 'customer'] },
  )
  assert.deepEqual(filters, [
    {
      kind: 'any',
      comparisons: [
        { kind: 'comparison', field: 'customer', operator: 'ilike', value: '%alp%' },
        { kind: 'comparison', field: 'id', operator: 'ilike', value: '%alp%' },
      ],
    },
  ])
})

test('a search with no text column in sight and no searched field asks nothing', () => {
  assert.deepEqual(filtersOf({ columns: ['weight', 'status'], search: 'alp' }), [])
})

test('among narrows the list whatever the config', () => {
  const among = [
    { kind: 'comparison' as const, field: 'department', operator: 'eq' as const, value: 'uk' },
  ]
  const { filters } = rowRequest(
    columns,
    config({ filters: [{ kind: 'boolean', column: 'hazardous', value: true }] }),
    byNumber,
    { among },
  )
  assert.deepEqual(filters, [
    { kind: 'comparison', field: 'department', operator: 'eq', value: 'uk' },
    { kind: 'comparison', field: 'hazardous', operator: 'eq', value: true },
  ])
})
