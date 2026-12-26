import { useRouter } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { use } from 'react'
import { refusalReason } from '../ui/components/action-group'
import { Button } from '../ui/components/button'
import { Notice } from '../ui/components/notice'
import { LayoutMessagesContext } from '../ui/layouts/messages'
import { RecordPage } from '../ui/layouts/record-page'

/** The page while a route's loader runs for longer than a moment. */
export function PageLoading() {
  const messages = use(LayoutMessagesContext).page
  return <RecordPage title={<span role="status">{messages.loading}</span>} />
}

/**
 * The page where a route's loader failed: why, as whoever refused it says (the error's detail,
 * as an action shows it), and a button that reads the page again. Where the API refused it for
 * want of a permission, with the status 403 as an API client's error carries it, the page is
 * PageNotAllowed.
 */
export function PageFailed({ error }: ErrorComponentProps) {
  const messages = use(LayoutMessagesContext).page
  const router = useRouter()
  const reason = refusalReason(error)
  if ((error as { status?: unknown }).status === 403) return <PageNotAllowed reason={reason} />
  return (
    <RecordPage
      title={messages.failed}
      notice={reason && <Notice intent="danger" title={reason} />}
      actions={<Button onClick={() => void router.invalidate()}>{messages.tryAgain}</Button>}
    />
  )
}

/** The page where there is none at the address, or no such record. */
export function PageNotFound() {
  const messages = use(LayoutMessagesContext).page
  return (
    <RecordPage
      title={messages.notFound}
      notice={<Notice intent="warning" title={messages.notFoundText} />}
    />
  )
}

/**
 * The page where the signed-in person may not open what is at the address: the navigation
 * shows them no link to it, and the API refuses what the page would read.
 */
export function PageNotAllowed({ reason }: { /** Why, as the API says it. */ reason?: string }) {
  const messages = use(LayoutMessagesContext).page
  return (
    <RecordPage
      title={messages.notAllowed}
      notice={<Notice intent="warning" title={reason ?? messages.notAllowedText} />}
    />
  )
}
