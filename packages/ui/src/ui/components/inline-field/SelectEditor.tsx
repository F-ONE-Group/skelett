import { use, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  useComboboxFilter,
} from '../combobox'
import { ComponentMessagesContext } from '../messages'
import type { ComponentMessages } from '../messages'
import type { AccessibleName, EditEnd } from './Editors'
import styles from './InlineField.module.css'

export type SelectOption = {
  value: string
  label: string
  /** A second line in the list, such as a customer's city; also matched when filtering. */
  description?: string
}

/**
 * Creates an option from the typed text, for example by opening a dialog or saving a record.
 * Resolve with the new option to select it, or with null when the user cancelled.
 */
export type CreateOption = (text: string) => SelectOption | null | Promise<SelectOption | null>

/**
 * Finds the options for the typed text, for a list too long to hold whole: the first ones for
 * no text. The list then shows what it resolves with, as it gives them.
 */
export type SearchOptions = (text: string) => Promise<SelectOption[]>

// Long lists, such as all customers, render this many matches; typing narrows them down.
const visibleLimit = 50

// How long a search waits for the next key before it asks.
const searchDelayMs = 250

type ListItem = SelectOption & { create?: true }

export interface SelectEditorProps {
  multiple: boolean
  /** The committed value: one entry for a single select, empty for none. */
  initial: string[]
  /** Text typed to start the edit, which filters the list from the start. */
  initialQuery?: string
  /** The choices, or with onSearch those the field already knows, such as its value's. */
  options: SelectOption[]
  onSearch?: SearchOptions
  onCreate?: CreateOption
  /**
   * Remembers an option created or found here, so the field can show it before the options
   * include it.
   */
  onCreated: (option: SelectOption) => void
  onCommit: (value: string[], end: EditEnd) => void
  onCancel: (end: EditEnd) => void
  /** Reports a failed create, so the field can show why. */
  onError: (message: string) => void
  locale: string
  name: AccessibleName
  describedBy?: string
  error: boolean
}

/**
 * Replaces the value with a filtering input and opens the list. Typing filters by label and
 * description, ignoring case and accents. A single select commits the picked option; a
 * multiple one keeps the list open, shows the picks as chips, clears the search after each, and
 * commits when focus leaves.
 * Escape cancels either. With onCreate, a "Create" item follows the matches when no option
 * has exactly the typed text. With onSearch, the list is what the search finds for the typed
 * text, asked once typing pauses.
 */
export function SelectEditor(props: SelectEditorProps) {
  const { multiple, options, locale } = props
  const edit = useSelectEdit(props)
  const filter = useComboboxFilter({ locale, sensitivity: 'base' })

  const text = edit.query.trim()
  const search = useSearch(props.onSearch, text)
  const byValue = new Map([...search.found, ...options].map((option) => [option.value, option]))
  // A value missing from the options, such as one still loading, stays picked, shown as is.
  const selected = edit.draft.map((value) => byValue.get(value) ?? { value, label: value })
  const { items, hidden } = listItems(
    props,
    text,
    props.onSearch ? search.found : matching(options, text, filter),
    edit.messages,
  )

  return (
    <div className={styles.editor}>
      <Combobox<ListItem, boolean>
        multiple={multiple}
        items={items}
        // The items are filtered above, with the description and the "Create" item.
        filter={null}
        value={multiple ? selected : (selected[0] ?? null)}
        itemToStringLabel={(item) => item.label}
        isItemEqualToValue={(item, value) => item.value === value.value}
        inputValue={edit.query}
        onInputValueChange={(value) => edit.setQuery(value)}
        open={edit.open}
        onOpenChange={(next, details) => openChanged(edit, next, details)}
        onValueChange={(value, details) => valueChanged(edit, text, value, details)}
        autoHighlight
      >
        <SelectInput {...props} selected={selected} inputRef={edit.inputRef} />
        <ComboboxContent>
          <ComboboxEmpty>
            {search.searching ? edit.messages.searching : edit.messages.noMatches}
          </ComboboxEmpty>
          <ComboboxList>
            {(item: ListItem) => (
              <ComboboxItem key={item.value} value={item} description={item.description}>
                {item.label}
              </ComboboxItem>
            )}
          </ComboboxList>
          {hidden > 0 && <p className={styles.selectMore}>{edit.messages.more(hidden)}</p>}
        </ComboboxContent>
      </Combobox>
    </div>
  )
}

/**
 * What a search found for the typed text, and whether its answer is still awaited. The list
 * keeps what the text before found until then. A failed search finds nothing.
 */
function useSearch(onSearch: SearchOptions | undefined, text: string) {
  const [answer, setAnswer] = useState<{ text: string; found: SelectOption[] } | null>(null)
  // The search as last passed in, so that a new function for the same search asks nothing.
  const latest = useRef(onSearch)
  useEffect(() => {
    latest.current = onSearch
  })
  const searches = onSearch !== undefined
  // The first list shows at once; a typed text waits for the next key.
  const asked = useRef(false)
  useEffect(() => {
    if (!searches) return
    let current = true
    const timer = setTimeout(
      () => {
        asked.current = true
        const settle = (found: SelectOption[]) => {
          if (current) setAnswer({ text, found })
        }
        latest.current?.(text).then(settle, () => settle([]))
      },
      asked.current ? searchDelayMs : 0,
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [searches, text])
  return { found: answer?.found ?? [], searching: searches && answer?.text !== text }
}

/** The options with the text in their label or description. */
function matching(
  options: SelectOption[],
  text: string,
  filter: ReturnType<typeof useComboboxFilter>,
) {
  if (!text) return options
  return options.filter(
    (option) =>
      filter.contains(option.label, text) ||
      (option.description !== undefined && filter.contains(option.description, text)),
  )
}

/** The matches, as many as show, and the "Create" item when it applies. */
function listItems(
  { onCreate, locale }: SelectEditorProps,
  text: string,
  matches: SelectOption[],
  messages: ComponentMessages['inlineField'],
) {
  const exact = matches.some(
    (option) => option.label.localeCompare(text, locale, { sensitivity: 'base' }) === 0,
  )
  const items: ListItem[] = matches.slice(0, visibleLimit)
  if (onCreate && text && !exact) {
    items.push({ value: `create:${text}`, label: messages.create(text), create: true })
  }
  return { items, hidden: matches.length - Math.min(matches.length, visibleLimit) }
}

function SelectInput({
  multiple,
  name,
  describedBy,
  error,
  selected,
  inputRef,
}: SelectEditorProps & { selected: SelectOption[]; inputRef: RefObject<HTMLInputElement | null> }) {
  const messages = use(ComponentMessagesContext).inlineField
  const input = {
    ref: inputRef,
    ...name,
    'aria-describedby': describedBy,
    'aria-invalid': error || undefined,
    autoFocus: true,
  }
  return (
    <ComboboxInputGroup size="sm" className={styles.selectGroup}>
      {multiple ? (
        <ComboboxChips>
          {selected.map((option) => (
            <ComboboxChip key={option.value} removeLabel={messages.remove(option.label)}>
              {option.label}
            </ComboboxChip>
          ))}
          <ComboboxInput {...input} />
        </ComboboxChips>
      ) : (
        <>
          <ComboboxInput {...input} placeholder={selected[0]?.label} />
          <ComboboxClear aria-label={messages.clear} />
        </>
      )}
    </ComboboxInputGroup>
  )
}

function useSelectEdit(props: SelectEditorProps) {
  const [query, setQuery] = useState(props.initialQuery ?? '')
  const [draft, setDraft] = useState(props.initial)
  const [open, setOpen] = useState(true)
  const inputRef = useRef<HTMLInputElement>(null)
  // A create in progress, such as a dialog, takes focus away without ending the edit. A ref, as
  // the close handler runs before a state update would reach it.
  const creating = useRef(false)
  // Set once the edit commits or cancels; Base UI may still report the popup closing after.
  const ended = useRef(false)
  const messages = use(ComponentMessagesContext).inlineField
  return {
    ...props,
    messages,
    query,
    setQuery,
    draft,
    setDraft,
    open,
    setOpen,
    inputRef,
    creating,
    ended,
  }
}

type SelectEdit = ReturnType<typeof useSelectEdit>

function end(edit: SelectEdit, action: () => void) {
  if (edit.ended.current) return
  edit.ended.current = true
  action()
}

/** Back to the open list, as closing it is what ends the edit. */
function resume(edit: SelectEdit) {
  edit.setOpen(true)
  edit.inputRef.current?.focus()
}

async function create(edit: SelectEdit, typed: string, keyboard: boolean) {
  if (!edit.onCreate) return
  edit.creating.current = true
  try {
    const option = await edit.onCreate(typed)
    if (!option) return resume(edit)
    edit.onCreated(option)
    edit.setQuery('')
    if (edit.multiple) {
      edit.setDraft((current) => [...current, option.value])
      resume(edit)
    } else {
      end(edit, () => edit.onCommit([option.value], keyboard ? 'keyboard' : 'pointer'))
    }
  } catch {
    edit.onError(edit.messages.createFailed)
    resume(edit)
  } finally {
    edit.creating.current = false
  }
}

function openChanged(
  edit: SelectEdit,
  next: boolean,
  details: { reason: string; cancel: () => void },
) {
  if (next) return edit.setOpen(true)
  if (edit.multiple && details.reason === 'item-press') return details.cancel()
  edit.setOpen(false)
  if (edit.creating.current) return
  if (details.reason === 'escape-key') end(edit, () => edit.onCancel('keyboard'))
  else if (details.reason === 'outside-press' || details.reason === 'focus-out') {
    end(edit, () =>
      edit.multiple ? edit.onCommit(edit.draft, 'pointer') : edit.onCancel('pointer'),
    )
  }
}

function valueChanged(edit: SelectEdit, text: string, value: unknown, details: { event: Event }) {
  const picked = (Array.isArray(value) ? value : value ? [value] : []) as ListItem[]
  const keyboard = details.event instanceof KeyboardEvent
  const creation = picked.find((item) => item.create)
  if (creation) return void create(edit, text, keyboard)
  // What a search found is gone with the next one: the field keeps the options picked from it.
  if (edit.onSearch) for (const { create: _, ...option } of picked) edit.onCreated(option)
  const values = picked.map((item) => item.value)
  if (edit.multiple) {
    // The pick is a chip now; the search starts over for the next one.
    edit.setDraft(values)
    edit.setQuery('')
  } else end(edit, () => edit.onCommit(values, keyboard ? 'keyboard' : 'pointer'))
}
