import { pageViews } from '@f-one/skelett/router'
import { createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  // The page scrolls inside the shell, not the window: a new page starts at its top there.
  scrollToTopSelectors: ['[data-scroll-restoration-id="page"]'],
  ...pageViews,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
