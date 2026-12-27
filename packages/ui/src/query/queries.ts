import { InfiniteQueryObserver, keepPreviousData, QueryObserver } from '@tanstack/query-core'
import type {
  InfiniteData,
  QueryClient,
  QueryKey,
  QueryObserverOptions,
} from '@tanstack/query-core'
import { use, useEffect, useState, useSyncExternalStore } from 'react'
import { refusalReason } from '../ui/components/action-group'
import type {
  DataGridConfig,
  DataGridPaging,
  DataGridSort,
  DataGridView,
  DataGridViewStore,
} from '../ui/components/data-grid'
import { ComponentMessagesContext } from '../ui/components/messages'
import { useToast } from '../ui/components/toast'
import { rowRequest } from './rows'
import type { RowField, RowFilter, RowList, RowPage } from './rows'

/** How many rows a grid shows before it asks for more, and how many more each time. */
const PAGE_SIZE = 100

/** How long the search waits for the next key before the list is asked. */
const SEARCH_DELAY_MS = 300

/** The rows a grid shows of a list, and what its loading, error and paging take. */
export interface GridRows<TRow> {
  rows: TRow[]
  loading: boolean
  failed: boolean
  paging: DataGridPaging
}

/** A grid's saved view as the backend keeps it (skelett.grid_views): with the grid it is of. */
export interface StoredGridView extends DataGridView {
  grid: string
}

/**
 * The calls that keep a grid's saved views, as skelett.grid_views answers them under
 * /grid-views: the app's API functions.
 */
export interface GridViewApi {
  /** GET /grid-views?grid=… */
  list: (grid: string) => Promise<StoredGridView[]>
  /** PUT /grid-views/{id}, for a new view as for a changed one. */
  save: (view: StoredGridView) => Promise<unknown>
  /** DELETE /grid-views/{id} */
  remove: (id: string) => Promise<unknown>
}

const EMPTY: readonly StoredGridView[] = []

/**
 * An app's queries: what its screens read through the app's query client, which stays the
 * app's to make, to configure and to signal changes on. An app calls it once.
 *
 * useObserved is what a query finds, kept current while a screen shows it. useGridRows is the
 * rows of a list too long to hold whole, as a DataGrid's config asks for them. useGridViews is a
 * grid's saved views, kept by the backend.
 *
 * @example
 * export const queryClient = new QueryClient()
 * export const { useObserved, useGridRows, useGridViews } = createQueries(queryClient)
 */
export function createQueries(client: QueryClient) {
  /** What the query finds, kept current while a screen shows it. */
  function useObserved<T>(options: QueryObserverOptions<T, Error, T, T, QueryKey>) {
    const [observer] = useState(() => new QueryObserver(client, options))
    useEffect(() => observer.setOptions(options))
    // One subscription for as long as the screen shows it: a new one would ask the query again.
    const [subscribe] = useState(() => (changed: () => void) => observer.subscribe(changed))
    return useSyncExternalStore(subscribe, () => observer.getCurrentResult())
  }

  /**
   * The rows of a list a grid's config asks for, as far as the grid has scrolled, and what the
   * grid's paging takes to get the next ones. The backend filters, searches and sorts (see
   * rowRequest); the search waits until the typing has paused.
   *
   * The pages are kept under the resource's name, so a change to the resource fetches the
   * loaded ones again, and coming back to the list shows them at once. The rows of the config
   * before stay until the new ones are there, unless they are of another scope.
   *
   * @example
   * const grid = useGridConfig(columns)
   * const { rows, loading, failed, paging } = useGridRows(trucks, columns, grid.config, {
   *   column: 'registration',
   *   descending: false,
   * })
   */
  function useGridRows<TRow>(
    { resource, scope = '', searched, list }: RowList<TRow>,
    columns: readonly RowField[],
    config: DataGridConfig,
    /** The order while the config sorts by no column. */
    defaultSort: DataGridSort,
    /** What narrows the list whatever the config, as a department picked elsewhere does. */
    among?: RowFilter[],
  ): GridRows<TRow> {
    const search = useSettled(config.search, SEARCH_DELAY_MS)
    const request = rowRequest(columns, { ...config, search }, defaultSort, { searched, among })
    const options = {
      queryKey: [resource, 'pages', scope, request],
      queryFn: ({ pageParam, signal }: { pageParam: string | null; signal: AbortSignal }) =>
        list({ ...request, cursor: pageParam, limit: PAGE_SIZE }, { signal }),
      initialPageParam: null,
      getNextPageParam: (page: RowPage<TRow>) => page.nextCursor ?? undefined,
      placeholderData: (
        previous: InfiniteData<RowPage<TRow>, string | null> | undefined,
        before: { queryKey: readonly unknown[] } | undefined,
      ) => (before?.queryKey[2] === scope ? keepPreviousData(previous) : undefined),
    }

    const [observer] = useState(() => new InfiniteQueryObserver(client, options))
    useEffect(() => observer.setOptions(options))
    const [subscribe] = useState(() => (changed: () => void) => observer.subscribe(changed))
    const found = useSyncExternalStore(subscribe, () => observer.getCurrentResult())

    return {
      rows: found.data?.pages.flatMap((page) => page.rows) ?? [],
      loading: found.isPending,
      failed: found.isError,
      paging: {
        hasMore: found.hasNextPage,
        loadingMore: found.isFetchingNextPage,
        onLoadMore: () => void observer.fetchNextPage(),
      },
    }
  }

  /**
   * The signed-in person's saved views of a grid, kept by the backend: what a DataGrid and
   * useGridConfig take as views. A change shows at once and is then saved; were it refused, the
   * views are read again and show what is kept, and a toast says why the change is gone, in
   * the API's words where it has any. Making a view the default makes the grid's former default
   * an ordinary view, as the backend does.
   *
   * grid names the grid among the app's, such as "customers". newId makes a new view's id.
   *
   * @example
   * const views = useGridViews('customers', gridViews, () => newId('grdv'))
   * const grid = useGridConfig(columns, views)
   */
  function useGridViews(grid: string, api: GridViewApi, newId: () => string): DataGridViewStore {
    const queryKey = ['grid-views', grid]
    const { data } = useObserved({ queryKey, queryFn: () => api.list(grid) })
    const toast = useToast()
    const notSaved = use(ComponentMessagesContext).dataGrid.viewNotSaved
    const keep = (
      change: (views: readonly StoredGridView[]) => StoredGridView[],
      store: Promise<unknown>,
    ) => {
      client.setQueryData<readonly StoredGridView[]>(queryKey, (views = EMPTY) => change(views))
      void store
        .catch((error: unknown) => {
          toast.add({
            title: refusalReason(error) ?? notSaved,
            intent: 'danger',
            priority: 'high',
          })
        })
        .then(() => client.invalidateQueries({ queryKey }))
    }
    const put = (view: StoredGridView) =>
      keep(
        (views) => [
          ...views
            .filter((other) => other.id !== view.id)
            .map((other) => (view.isDefault ? { ...other, isDefault: false } : other)),
          view,
        ],
        api.save(view),
      )
    return {
      views: [...(data ?? EMPTY)].sort((a, b) => a.name.localeCompare(b.name)),
      create: (view) => {
        const id = newId()
        put({ ...view, id, grid })
        return id
      },
      update: (view) => put({ ...view, grid }),
      remove: (id) => keep((views) => views.filter((view) => view.id !== id), api.remove(id)),
    }
  }

  return { useObserved, useGridRows, useGridViews }
}

/** The value once it has stayed the same for the delay. */
function useSettled<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return settled
}
