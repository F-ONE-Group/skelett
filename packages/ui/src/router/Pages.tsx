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
 * as an action shows it), and a button that reads the page again.
 */
export function PageFailed({ error }: ErrorComponentProps) {
  const messages = use(LayoutMessagesContext).page
  const router = useRouter()
  const reason = refusalReason(error)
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
