import { use } from 'react'
import type { RefObject } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../alert-dialog'
import { ComponentMessagesContext } from '../messages'
import { Notice } from '../notice'
import { Popover, PopoverContent } from '../popover'
import type { Action } from './ActionGroup'
import styles from './ActionGroup.module.css'
import type { ActionRun } from './useActionRun'

interface ActionFeedbackProps {
  run: ActionRun
  /** The actions the place holds, for the asked one's label and intent. */
  actions: readonly Action[]
  /** What the refusal's message stands at: the control the action was started from. */
  anchor: RefObject<HTMLElement | null>
}

/**
 * What a place's actions say besides running: the question one asks first, and why one was
 * refused. A refusal shows where the action was started and stays until it is tried again or
 * put away: under the control, or in the dialog that asked, which then stays open to try again.
 */
export function ActionFeedback({ run, actions, anchor }: ActionFeedbackProps) {
  const messages = use(ComponentMessagesContext).actionGroup
  const asked = actions.find((action) => action.key === run.asked?.key)
  const confirm = asked?.confirm
  return (
    <>
      {asked && confirm && (
        <AlertDialog open={run.asking} onOpenChange={(open) => !open && run.cancel()}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
              {confirm.description && (
                <AlertDialogDescription>{confirm.description}</AlertDialogDescription>
              )}
            </AlertDialogHeader>
            {run.failed && <Notice intent="danger" title={run.failed.message} />}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={run.running !== null}>
                {confirm.cancelLabel ?? messages.cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                intent={asked.intent === 'danger' ? 'danger' : 'accent'}
                loading={run.running !== null}
                onClick={(event) => {
                  // It stays open while the action runs, and closes once it is done.
                  event.preventBaseUIHandler()
                  run.confirm()
                }}
              >
                {confirm.label ?? asked.label}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <Popover
        open={run.failed !== null && !run.asking}
        onOpenChange={(open) => !open && run.dismiss()}
      >
        <PopoverContent
          anchor={anchor}
          align="end"
          // The focus stays on the control, so Enter tries again.
          initialFocus={false}
          finalFocus={false}
          className={styles.failure}
        >
          {run.failed && <Notice intent="danger" title={run.failed.message} />}
        </PopoverContent>
      </Popover>
    </>
  )
}
