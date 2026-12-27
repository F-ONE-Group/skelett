import { ApiError } from '@f-one/skelett/api'
import { createQueries } from '@f-one/skelett/query'
import { QueryClient } from '@tanstack/query-core'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // What the API refuses, it refuses again: asked once. What failed otherwise, as with no
      // network or an error of the server's, is tried three more times.
      retry: (failures, error) =>
        !(error instanceof ApiError && error.status < 500) && failures < 3,
    },
  },
})
export const { useObserved, useGridRows, useGridViews } = createQueries(queryClient)
