import { use, useEffect, useRef, useState } from 'react'
import { ComponentMessagesContext } from '../messages'
import { useToast } from '../toast/useToast'
import type { Action } from './ActionGroup'
import { AfterActionContext } from './afterAction'

/** What an action needs of the one asked to do it: which it is, and what it does. */
export type Runnable = Pick<Action, 'key' | 'onSelect' | 'confirm' | 'done' | 'failed'>

/**
 * Why it was refused, as whoever refused it says: the detail of the error, which an API
 * client's error carries as the server's reason. An error without one is not a refusal.
 */
export function refusalReason(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined
  const { detail } = error as { detail?: unknown }
  return typeof detail === 'string' && detail ? detail : undefined
}

/**
 * How the actions of one place are run, for what shows them. An action that asks first waits
 * for the answer; one that takes time is running until it settles, and no other of the place
 * starts meanwhile; one that was refused has failed, with the reason, until it is tried again or
 * the message is put away. Where the place is gone by then, as a row that was removed is, a
 * toast says what could not be said there.
 */
export function useActionRun() {
  const toast = useToast()
  const messages = use(ComponentMessagesContext).actionGroup
  const afterAction = use(AfterActionContext)
  const [running, setRunning] = useState<string | null>(null)
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null)
  // The action being asked about. It stays while its dialog closes, so the dialog keeps its words.
  const [asked, setAsked] = useState<Runnable | null>(null)
  const [asking, setAsking] = useState(false)
  const here = useRef(true)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])

  async function run(action: Runnable) {
    setFailed(null)
    const done = action.onSelect?.()
    // Done at once: nothing to wait for, and nothing that could be refused.
    if (!(done instanceof Promise)) {
      setAsking(false)
      return
    }
    setRunning(action.key)
    try {
      try {
        await done
      } catch (error) {
        const reason = refusalReason(error)
        const message = reason ?? action.failed ?? messages.failed
        if (here.current) setFailed({ key: action.key, message })
        else toast.add({ title: message, intent: 'danger', priority: 'high' })
        // Not a refusal but something broken, such as no network or a bug: it still reaches the
        // console, as a save's does.
        if (reason === undefined) throw error
        return
      }
      try {
        // The page is read again while the action still shows as running, so it never shows stale.
        await afterAction?.()
      } finally {
        // Done it is, whatever became of reading the page again: a page that could not be read
        // says so itself, and the action is not offered to be done a second time.
        if (action.done) toast.add({ title: action.done, intent: 'success' })
        if (here.current) setAsking(false)
      }
    } finally {
      if (here.current) setRunning(null)
    }
  }

  return {
    /** The key of the action that is running, if one is. */
    running,
    /** The action that was refused and why, until it is tried again or put away. */
    failed,
    /** The action that asks first, and whether it is asking now. */
    asked,
    asking,
    /** Does the action, or asks first where it says so. Nothing while another is running. */
    select(action: Runnable) {
      if (running !== null) return
      if (!action.confirm) return void run(action)
      setFailed(null)
      setAsked(action)
      setAsking(true)
    },
    /** The answer to what was asked: yes. */
    confirm() {
      if (asked && running === null) void run(asked)
    },
    /** The answer to what was asked: no. Not while it is running. */
    cancel() {
      if (running !== null) return
      setAsking(false)
      setFailed(null)
    },
    /** Puts the refusal's message away. */
    dismiss() {
      setFailed(null)
    },
  }
}

export type ActionRun = ReturnType<typeof useActionRun>
