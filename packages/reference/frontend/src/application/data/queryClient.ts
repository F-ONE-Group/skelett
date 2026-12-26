import { createQueries } from '@f-one/skelett/query'
import { QueryClient } from '@tanstack/query-core'

export const queryClient = new QueryClient()
export const { useGridRows, useGridViews } = createQueries(queryClient)
