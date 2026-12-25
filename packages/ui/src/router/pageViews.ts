import { PageFailed, PageLoading, PageNotFound } from './Pages'

/**
 * What a router shows in place of a page that is being read, could not be read or is not
 * there, for every route that does not say its own: spread into createRouter's options.
 *
 * @example
 * createRouter({ routeTree, ...pageViews })
 */
export const pageViews = {
  defaultPendingComponent: PageLoading,
  defaultErrorComponent: PageFailed,
  defaultNotFoundComponent: PageNotFound,
}
