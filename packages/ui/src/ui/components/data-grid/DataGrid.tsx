import { use, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useLocale } from '../../format'
import { Button } from '../button'
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from '../Icons'
import { Input } from '../input'
import { ComponentMessagesContext } from '../messages'
import { Spinner } from '../spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../table'
import { ColumnFilter } from './ColumnFilter'
import { ColumnsMenu } from './ColumnsMenu'
import { cellText, gridRows } from './rows'
import type { DataGridColumn, DataGridConfig, DataGridFilter, DataGridViewStore } from './types'
import { useGridConfig } from './useGridConfig'
import type { GridConfigState } from './useGridConfig'
import { ViewMenu } from './ViewMenu'
import styles from './DataGrid.module.css'

/** How a grid over a list too long to hold gets the rows after the ones it has. */
export interface DataGridPaging {
  /** Whether the list has rows after the ones given. */
  hasMore: boolean
  /** While the next rows load. */
  loadingMore: boolean
  /** Asks for the next rows. The grid calls it as its last row scrolls into view. */
  onLoadMore: () => void
}

export interface DataGridProps<Row> {
  /** Names the table and its search, such as "Orders". */
  label: string
  /** Every row of the list; with paging, the rows the config shows, as far as they are loaded. */
  rows: readonly Row[]
  /** The row's stable key, such as its id. */
  rowKey: (row: Row) => string
  columns: readonly DataGridColumn<Row>[]
  /** The saved views to pick and save. Without, the grid keeps its config while it is shown. */
  views?: DataGridViewStore
  /**
   * The grid's config, from useGridConfig, for whoever needs it outside the grid, such as to
   * load the rows it asks for. The views are then given to useGridConfig as well.
   */
  state?: GridConfigState
  /**
   * For a list too long to hold whole: the rows are filtered, searched and sorted as state's
   * config says by whoever supplies them, and the grid asks for more as its end comes into view.
   */
  paging?: DataGridPaging
  /** A last column's content for the row, such as a button opening its record. */
  actions?: (row: Row) => ReactNode
  /** While the rows load. */
  loading?: boolean
  /** In place of the rows, such as why they could not be loaded. */
  error?: ReactNode
  /** While there are no rows at all. @default the messages' dataGrid.empty: 'No rows' */
  emptyText?: ReactNode
}

/**
 * A list of like records, such as orders, that the user sorts, searches, filters and picks the
 * columns of: by a column's header, and in the toolbar above. With views, the user saves that as
 * named views and picks among them. It works on the rows it is given, all of them at once,
 * unless they are paged. Where the grid is given a height, such as in a Grid that fills the
 * page, the table scrolls inside it, under its header. Narrower than 40rem, each row is a card:
 * its first column leads it, and every other column follows as a line under its header, so
 * nothing scrolls sideways on a phone. The headers stand over the cards as a line that wraps,
 * so the columns sort and filter there too.
 */
export function DataGrid<Row>({
  label,
  rows,
  rowKey,
  columns,
  views,
  state: givenState,
  paging,
  actions,
  loading = false,
  error,
  emptyText,
}: DataGridProps<Row>) {
  const messages = use(ComponentMessagesContext).dataGrid
  const locale = useLocale()
  const ownState = useGridConfig(columns, views)
  const state = givenState ?? ownState
  const { config, change } = state
  const byId = new Map(columns.map((column) => [column.id, column]))
  const visible = config.columns.flatMap((id) => byId.get(id) ?? [])
  const shown = paging ? rows : gridRows(rows, columns, config, locale, messages)
  const span = visible.length + (actions ? 1 : 0)
  const narrowed = config.search.trim() !== '' || config.filters.length > 0
  const moreRow = useWhenSeen(
    paging?.onLoadMore,
    Boolean(paging?.hasMore && !paging.loadingMore && !loading && !error),
  )
  // Other rows, or the rows in another order, start at their top.
  const table = useRef<HTMLTableElement>(null)
  const asked = JSON.stringify([config.sort, config.search, config.filters])
  useEffect(() => {
    table.current?.parentElement?.scrollTo({ top: 0 })
  }, [asked])

  const setFilter = (column: string, filter: DataGridFilter | null) =>
    change({
      ...config,
      filters: [
        ...config.filters.filter((other) => other.column !== column),
        ...(filter ? [filter] : []),
      ],
    })
  const message = loading ? (
    <span className={styles.message} role="status">
      <Spinner /> {messages.loading}
    </span>
  ) : error ? (
    <span className={styles.message} role="alert">
      {error}
    </span>
  ) : shown.length === 0 ? (
    <span className={styles.message}>
      {(paging ? narrowed : rows.length > 0) ? messages.noMatches : (emptyText ?? messages.empty)}
    </span>
  ) : null

  return (
    <div data-slot="data-grid" className={styles.root}>
      <div className={styles.toolbar}>
        {views && <ViewMenu views={views.views} state={state} />}
        <Input
          type="search"
          className={styles.search}
          placeholder={messages.search}
          aria-label={messages.searchLabel(label)}
          value={config.search}
          onChange={(event) => change({ ...config, search: event.target.value })}
        />
        {config.filters.length > 0 && (
          <Button
            variant="ghost"
            intent="neutral"
            onClick={() => change({ ...config, filters: [] })}
          >
            {messages.clearFilters(config.filters.length)}
          </Button>
        )}
        <div className={styles.toolbarEnd}>
          <ColumnsMenu columns={columns} config={config} onChange={change} />
        </div>
      </div>
      <Table ref={table} regionLabel={label}>
        <TableHeader>
          <TableRow>
            {visible.map((column) => (
              <HeaderCell
                key={column.id}
                column={column}
                config={config}
                onChange={change}
                onFilterChange={(filter) => setFilter(column.id, filter)}
              />
            ))}
            {actions && (
              <TableHead>
                <span className={styles.visuallyHidden}>{messages.actions}</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {message ? (
            <TableRow>
              <TableCell colSpan={Math.max(span, 1)}>{message}</TableCell>
            </TableRow>
          ) : (
            shown.map((row) => (
              <TableRow key={rowKey(row)}>
                {visible.map((column) => (
                  <TableCell
                    key={column.id}
                    data-label={column.header}
                    data-align={column.kind === 'number' ? 'end' : undefined}
                    data-wrap={column.kind === 'text' && column.wrap ? '' : undefined}
                  >
                    {column.cell
                      ? column.cell(row)
                      : (cellText(column, row, locale, messages) ?? '—')}
                  </TableCell>
                ))}
                {actions && <TableCell className={styles.actions}>{actions(row)}</TableCell>}
              </TableRow>
            ))
          )}
          {paging?.hasMore && !message && (
            <TableRow ref={moreRow}>
              <TableCell colSpan={Math.max(span, 1)}>
                {paging.loadingMore ? (
                  <span className={styles.message} role="status">
                    <Spinner /> {messages.loadingMore}
                  </span>
                ) : (
                  <Button variant="ghost" intent="neutral" size="sm" onClick={paging.onLoadMore}>
                    {messages.loadMore}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {!loading && !error && (
        <p className={styles.count} role="status">
          {paging
            ? messages.loadedCount(shown.length, paging.hasMore)
            : messages.rowCount(shown.length, rows.length)}
        </p>
      )}
    </div>
  )
}

/**
 * A ref for the row that calls onSeen when it comes into view, or close to it, while active.
 * Becoming active again while still in view calls it again, so a tall grid fills up.
 */
function useWhenSeen(onSeen: (() => void) | undefined, active: boolean) {
  const ref = useRef<HTMLTableRowElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || !active || !onSeen) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onSeen()
      },
      { rootMargin: '0px 0px 320px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [active, onSeen])
  return ref
}

/** The header, sorting the column on a click, ascending, descending, then unsorted, and its filter. */
function HeaderCell<Row>({
  column,
  config,
  onChange,
  onFilterChange,
}: {
  column: DataGridColumn<Row>
  config: DataGridConfig
  onChange: (config: DataGridConfig) => void
  onFilterChange: (filter: DataGridFilter | null) => void
}) {
  const sort = config.sort?.column === column.id ? config.sort : null
  const SortIcon = !sort ? ArrowUpDownIcon : sort.descending ? ArrowDownIcon : ArrowUpIcon
  const nextSort = !sort
    ? { column: column.id, descending: false }
    : sort.descending
      ? null
      : { column: column.id, descending: true }
  return (
    <TableHead
      scope="col"
      data-align={column.kind === 'number' ? 'end' : undefined}
      aria-sort={sort ? (sort.descending ? 'descending' : 'ascending') : undefined}
    >
      <div className={styles.head}>
        {column.sortable === false ? (
          <span className={styles.headLabel}>{column.header}</span>
        ) : (
          <Button
            variant="ghost"
            intent="neutral"
            size="sm"
            className={styles.sort}
            data-sorted={sort ? '' : undefined}
            onClick={() => onChange({ ...config, sort: nextSort })}
          >
            {column.header}
            <SortIcon data-icon="inline-end" />
          </Button>
        )}
        {column.filterable !== false && (
          <ColumnFilter
            column={column}
            filter={config.filters.find((filter) => filter.column === column.id)}
            onChange={onFilterChange}
          />
        )}
      </div>
    </TableHead>
  )
}
