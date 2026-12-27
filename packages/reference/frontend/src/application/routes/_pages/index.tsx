import { createFileRoute, redirect } from '@tanstack/react-router'

/** The app's first page is its one list. */
export const Route = createFileRoute('/_pages/')({
  beforeLoad: () => {
    throw redirect({ to: '/customers' })
  },
})
