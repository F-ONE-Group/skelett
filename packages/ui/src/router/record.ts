import { notFound, useNavigate } from '@tanstack/react-router'

/** The record a page edits, and whether it has yet to be stored. */
export interface LoadedRecord<TDraft> {
  record: TDraft
  isNew: boolean
}

export interface LoadRecordOptions<TStored, TDraft> {
  /** A new record as the form starts with it: what is yet to be entered is empty. */
  create: () => TDraft
  /** The stored record, or nothing where there is none. */
  read: (id: string) => Promise<TStored | undefined> | TStored | undefined
  /** The stored record as the form holds it, where that is not the same. */
  draft?: (stored: TStored) => TDraft
}

/**
 * The record a page edits, for its route's loader. At the address "new" it is a new one from
 * create; at any other it is the stored one. Where there is none, the route is not found: read
 * returned nothing, or was refused with the status 404, as an API client's error carries it.
 *
 * A record's route says gcTime: 0, so the form starts from the record as stored and not from
 * a copy kept from an earlier visit, and keys its page by the id of its address, so another
 * record starts a fresh form, and so does a new one once it is saved (see useOpenCreated).
 *
 * @example
 * export const Route = createFileRoute('/trucks/$truckId')({
 *   loader: ({ params }) => loadRecord(params.truckId, { create: newTruck, read: getTruck }),
 *   gcTime: 0,
 *   component: function TruckRoute() {
 *     return <TruckPage key={Route.useParams().truckId} />
 *   },
 * })
 */
export async function loadRecord<TStored, TDraft = TStored>(
  id: string,
  { create, read, draft }: LoadRecordOptions<TStored, TDraft>,
): Promise<LoadedRecord<TDraft>> {
  if (id === 'new') return { record: create(), isNew: true }
  let stored: TStored | undefined
  try {
    stored = await read(id)
  } catch (error) {
    if ((error as { status?: unknown } | null)?.status !== 404) throw error
  }
  if (stored === undefined) throw notFound()
  // Without draft, a stored record is a draft whose values are all filled in.
  return { record: draft ? draft(stored) : (stored as unknown as TDraft), isNew: false }
}

/**
 * Goes to the page of a record that was just created, for useRecordForm's onCreated: it takes
 * the new record's place in the history, so Back does not return to an empty form, and is not
 * asked about by the guard, since the changes are saved. It takes what the router's navigate
 * takes.
 *
 * @example
 * const openCreated = useOpenCreated()
 * useRecordForm({
 *   onCreated: isNew
 *     ? (truck) => openCreated({ to: '/trucks/$truckId', params: { truckId: truck.id } })
 *     : undefined,
 * })
 */
export function useOpenCreated() {
  const navigate = useNavigate()
  const open: typeof navigate = (page) => navigate({ ...page, replace: true, ignoreBlocker: true })
  return open
}
