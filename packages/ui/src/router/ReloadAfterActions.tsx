import { useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { AfterActionContext } from '../ui/components/action-group'

/**
 * Has the router read the page again once an action or a form in a dialog is done, so the page
 * shows what was changed without saying how: the routes' loaders run again, and the action is
 * running until they have. Around the app's pages, once, inside the router: in its root route.
 */
export function ReloadAfterActions({ children }: { children: ReactNode }) {
  const router = useRouter()
  return <AfterActionContext value={() => router.invalidate()}>{children}</AfterActionContext>
}
