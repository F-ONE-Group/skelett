import { ReloadAfterActions } from '@f-one/skelett/router'
import { createRootRoute, Outlet } from '@tanstack/react-router'

export const Route = createRootRoute({
  // Once around the pages: an action that is done has the router read the page again.
  component: () => (
    <ReloadAfterActions>
      <Outlet />
    </ReloadAfterActions>
  ),
})
