import { Toast as BaseToast } from '@base-ui/react/toast'
import type { ToastObject } from '@base-ui/react/toast'
import { use } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../button'
import { CheckIcon, CircleAlertIcon, InfoIcon, TriangleAlertIcon, XIcon } from '../Icons'
import type { Intent } from '../intent'
import { ComponentMessagesContext } from '../messages'
import type { ToastData } from './useToast'
import styles from './Toast.module.css'

const icons: Partial<Record<Intent, ReactNode>> = {
  success: <CheckIcon />,
  danger: <CircleAlertIcon />,
  warning: <TriangleAlertIcon />,
  info: <InfoIcon />,
}

function ToastItem({ toast }: { toast: ToastObject<ToastData> }) {
  const messages = use(ComponentMessagesContext).toast
  const intent = toast.data?.intent ?? 'neutral'
  const icon = icons[intent]

  return (
    <BaseToast.Root toast={toast} data-slot="toast" data-intent={intent} className={styles.root}>
      <BaseToast.Content data-slot="toast-content" className={styles.content}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <div className={styles.text}>
          <BaseToast.Title data-slot="toast-title" className={styles.title} />
          <BaseToast.Description data-slot="toast-description" className={styles.description} />
        </div>
        <BaseToast.Action
          data-slot="toast-action"
          render={<Button variant="outline" intent="neutral" size="sm" />}
        />
        <BaseToast.Close
          data-slot="toast-close"
          aria-label={messages.close}
          render={<Button variant="ghost" intent="neutral" size="sm" iconOnly />}
        >
          <XIcon data-icon="only" />
        </BaseToast.Close>
      </BaseToast.Content>
    </BaseToast.Root>
  )
}

function ToastList() {
  const { toasts } = BaseToast.useToastManager<ToastData>()
  return toasts.map((toast) => <ToastItem key={toast.id} toast={toast} />)
}

/**
 * Owns the toasts and renders them as a stack at the bottom inline end; SkelettProvider mounts it.
 * F6 moves focus into the stack and back.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <BaseToast.Provider>
      {children}
      <BaseToast.Portal>
        <BaseToast.Viewport data-slot="toast-viewport" className={styles.viewport}>
          <ToastList />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  )
}
