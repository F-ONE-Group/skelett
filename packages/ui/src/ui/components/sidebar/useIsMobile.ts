import { useSyncExternalStore } from 'react'

/*
 * The JavaScript twin of --viewport-md in tokens/breakpoints.css, where the desktop sidebar's
 * CSS starts. Scripts cannot read @custom-media, so the query repeats its value; keep both in sync.
 */
const mobileQuery = '(width < 48rem)'

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(mobileQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function getSnapshot(): boolean {
  return window.matchMedia(mobileQuery).matches
}

/** Whether the viewport is narrower than --viewport-md. Client rendering only. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot)
}
