/*
 * Skelett on TanStack Query: what an app's screens read through its query client, and the
 * protocol of a list too long to hold whole, which a DataGrid pages through. An app that reads
 * its data another way leaves this entry out.
 */

export { createQueries } from './queries'
export type { GridRows, GridViewApi, StoredGridView } from './queries'
export { comparison, like, rowRequest } from './rows'
export type {
  RowAny,
  RowComparison,
  RowField,
  RowFilter,
  RowList,
  RowPage,
  RowPageRequest,
} from './rows'
