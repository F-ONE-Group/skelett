import { useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { Panel } from '../../layouts/panel'
import { Button } from '../button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../dialog'
import { InlineField } from './InlineField'
import type { BadgeOption, InlineFieldProps, SelectOption } from './InlineField'

/**
 * Keeps the committed value in state so edits stick, as a form would; the Actions panel still
 * logs each commit. See Skelett/Form for fields bound to a form.
 */
function Stateful(props: InlineFieldProps) {
  const [value, setValue] = useState(props.value)
  const field = {
    ...props,
    value,
    onValueChange: (next: typeof value) => {
      setValue(next)
      ;(props.onValueChange as (next: typeof value) => void)(next)
    },
  } as InlineFieldProps
  return <InlineField {...field} />
}

const meta = {
  title: 'Skelett/Components/InlineField',
  component: InlineField,
  render: (args) => <Stateful {...args} />,
} satisfies Meta<typeof InlineField>

export default meta
type Story = StoryObj<typeof meta>

const statusOptions: BadgeOption[] = [
  { value: 'adr', label: 'ADR', intent: 'danger' },
  { value: 'cooled', label: 'Cooled', intent: 'info' },
  { value: 'express', label: 'Express', intent: 'warning' },
  { value: 'tail-lift', label: 'Tail lift' },
  { value: 'fragile', label: 'Fragile' },
]

export const Text: Story = {
  args: { type: 'string', label: 'Reference', value: 'PO-2026-10-4471', onValueChange: fn() },
}

/**
 * Multi-line text, always three lines tall: the rest shows after an ellipsis and on hover, and
 * scrolls while editing in place. The button at the end, or Shift+F2, edits it in a larger box.
 * Enter starts a new line; Ctrl or Cmd+Enter, or clicking away, commits.
 */
export const LongText: Story = {
  args: {
    type: 'longText',
    label: 'Driver instructions',
    value:
      'Ring at gate 3 and report to the dispatch office.\nForklift available until 14:00, afterwards hand unloading only.\nPallets must be wrapped; loose cartons will be refused.',
    onValueChange: fn(),
  },
}

/** Read-only, a text longer than its lines scrolls within them, so all of it can be read. */
export const LongTextReadOnly: Story = {
  args: {
    type: 'longText',
    label: 'Terms of carriage',
    lines: 4,
    readOnly: true,
    onValueChange: fn(),
    value: Array.from(
      { length: 8 },
      (_, index) =>
        `${index + 1}. The carrier takes the goods over as the consignment note describes them and delivers them to the consignee named in it, in the state in which they were taken over.`,
    ).join('\n\n'),
  },
}

function NextAsTyped() {
  const [reference, setReference] = useState<string | null>(null)
  // What the field would commit as it stands: its value, until something is typed.
  const [typed, setTyped] = useState<string | null | undefined>(reference)
  return (
    <div style={{ display: 'grid', gap: '1rem', maxWidth: '20rem' }}>
      <InlineField
        type="string"
        label="Your reference"
        placeholder="Tour number"
        width="100%"
        value={reference}
        onValueChange={setReference}
        onDraftChange={setTyped}
      />
      <Button disabled={!typed?.trim()}>Next</Button>
    </div>
  )
}

/** Next waits for the field, and follows it as it is typed, without leaving the field first. */
export const DraftAsTyped: Story = {
  args: Text.args,
  render: () => <NextAsTyped />,
}

/**
 * Typed and shown as the clocks of a given time zone show it, whatever the browser's: London's
 * here. The two fields stand either side of the night its clocks go back, when 01:30 comes twice;
 * typing 01:30 that night is the first, in summer time, and the display names which it is. On the
 * night they go forward, 01:30 does not exist and does not parse.
 */
export const DateTimeInTimeZone: Story = {
  args: {
    type: 'dateTime',
    label: 'Departure',
    timeZone: 'Europe/London',
    value: '2026-10-25T00:30:00Z',
    onValueChange: fn(),
  },
  render: () => (
    <Panel title="Departure, London time">
      <Stateful
        type="dateTime"
        label="Before the clocks go back"
        timeZone="Europe/London"
        value="2026-10-25T00:30:00Z"
        onValueChange={fn()}
      />
      <Stateful
        type="dateTime"
        label="After the clocks go back"
        timeZone="Europe/London"
        value="2026-10-25T01:30:00Z"
        onValueChange={fn()}
      />
    </Panel>
  ),
}

export const Currency: Story = {
  args: {
    type: 'currency',
    label: 'Freight',
    value: '1240.50',
    currency: 'EUR',
    onValueChange: fn(),
  },
}

export const Decimal: Story = {
  args: {
    type: 'decimal',
    label: 'Weight (t)',
    value: '12.4',
    fractionDigits: 1,
    onValueChange: fn(),
  },
}

export const Integer: Story = {
  args: { type: 'integer', label: 'Pallets', value: 33, onValueChange: fn() },
}

/**
 * Typed, what is left out filled in from today: "3" is the 3rd of this month, "3.11" or "0311"
 * the 3rd of November this year, "3.11.26" in 2026.
 */
export const Date: Story = {
  args: { type: 'date', label: 'Delivery date', value: '2026-10-29', onValueChange: fn() },
}

/** On the 24-hour clock, the minutes 00 when left out: "8" is 08:00, "830" is 08:30. */
export const Time: Story = {
  args: { type: 'time', label: 'Cut-off', value: '14:30', onValueChange: fn() },
}

/** A date and a time a space apart, each typed as above: "3.11 8". */
export const DateTime: Story = {
  args: { type: 'dateTime', label: 'Arrived', value: '2026-10-26T07:45:00Z', onValueChange: fn() },
}

const customers: SelectOption[] = [
  { value: 'cust_huber', label: 'Huber Logistik GmbH', description: 'Wels, AT' },
  { value: 'cust_alpen', label: 'Alpentrans AG', description: 'Innsbruck, AT' },
  { value: 'cust_donau', label: 'Donau Spedition', description: 'Linz, AT' },
  { value: 'cust_moser', label: 'Möbel Moser KG', description: 'Wöls, AT' },
  { value: 'cust_bayern', label: 'Bayern Fracht GmbH', description: 'Passau, DE' },
]

/** One option, two lines each. Typing filters label and city, ignoring case and accents. */
export const Select: Story = {
  args: {
    type: 'select',
    label: 'Customer',
    value: 'cust_huber',
    options: customers,
    width: '18rem',
    onValueChange: fn(),
  },
}

/**
 * A list too long to hold: the field knows only its value's option, and asks for the choices as
 * the user types, here after half a second as a server would answer. A picked one shows at once.
 */
export const SearchingSelect: Story = {
  args: {
    type: 'select',
    label: 'Customer',
    value: 'cust_huber',
    options: customers.slice(0, 1),
    onSearch: async (text: string) => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return customers.filter((customer) =>
        customer.label.toLowerCase().includes(text.toLowerCase()),
      )
    },
    width: '18rem',
    onValueChange: fn(),
  },
}

/** Several options: picks show as chips and the list stays open; leaving the field commits. */
export const MultiSelect: Story = {
  args: {
    type: 'multiSelect',
    label: 'Services',
    value: ['loading', 'customs'],
    options: [
      { value: 'loading', label: 'Loading assistance' },
      { value: 'unloading', label: 'Unloading assistance' },
      { value: 'customs', label: 'Customs clearance' },
      { value: 'insurance', label: 'Cargo insurance' },
      { value: 'storage', label: 'Interim storage' },
    ],
    width: '18rem',
    onValueChange: fn(),
  },
}

type CustomerDraft = { name: string | null; city: string | null }

/**
 * A select whose "Create" opens a dialog, filled in with the typed name, to complete the new
 * customer before it exists. Creating picks it; cancelling goes back to the list.
 */
function CreateInDialog(props: Extract<InlineFieldProps, { type: 'select' }>) {
  const [draft, setDraft] = useState<CustomerDraft | null>(null)
  // Settles the onCreate promise once the dialog closes.
  const settle = useRef<(option: SelectOption | null) => void>(() => {})
  const close = (option: SelectOption | null) => {
    settle.current(option)
    setDraft(null)
  }
  const set = (change: Partial<CustomerDraft>) =>
    setDraft((current) => current && { ...current, ...change })
  return (
    <>
      <Stateful
        {...props}
        onCreate={(name) =>
          new Promise<SelectOption | null>((resolve) => {
            settle.current = resolve
            setDraft({ name, city: null })
          })
        }
      />
      <Dialog open={draft !== null} onOpenChange={(open) => !open && close(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New customer</DialogTitle>
          </DialogHeader>
          <Panel>
            <InlineField
              type="string"
              label="Name"
              value={draft?.name ?? null}
              onValueChange={(name) => set({ name })}
            />
            <InlineField
              type="string"
              label="City"
              value={draft?.city ?? null}
              onValueChange={(city) => set({ city })}
            />
          </Panel>
          <DialogFooter>
            <Button variant="outline" intent="neutral" onClick={() => close(null)}>
              Cancel
            </Button>
            <Button
              disabled={!draft?.name}
              onClick={() =>
                draft?.name &&
                close({
                  value: `cust_${draft.name.toLowerCase()}`,
                  label: draft.name,
                  description: draft.city ?? undefined,
                })
              }
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/**
 * Type a name no customer has, such as "Kogler", and pick "Create": a dialog asks for the rest,
 * as creating a record usually needs more than its name.
 */
export const SelectCreate: Story = {
  args: { ...Select.args, value: null } as InlineFieldProps,
  render: (args) => <CreateInDialog {...(args as Extract<InlineFieldProps, { type: 'select' }>)} />,
}

/** 600 options: the list shows the first 50 matches and says how many more there are. */
export const SelectManyOptions: Story = {
  args: {
    ...Select.args,
    label: 'Location',
    value: null,
    options: Array.from({ length: 600 }, (_, index) => ({
      value: `loc_${index}`,
      label: `Warehouse ${index + 1}`,
      description: ['Wels', 'Linz', 'Graz', 'Salzburg'][index % 4],
    })),
  } as InlineFieldProps,
}

export const Badges: Story = {
  args: {
    type: 'badges',
    label: 'Handling',
    value: { adr: true, cooled: false, express: true },
    options: statusOptions,
    onValueChange: fn(),
  },
}

/** Six attributes in 14rem: the badges wrap onto a second line. */
export const BadgesWrapping: Story = {
  args: {
    type: 'badges',
    label: 'Vehicle requirements',
    value: { adr: true, 'tail-lift': true },
    options: [...statusOptions, { value: 'customs', label: 'Customs sealed', intent: 'info' }],
    onValueChange: fn(),
  },
}

export const BadgesReadOnly: Story = {
  args: { ...Badges.args, readOnly: true },
}

export const Empty: Story = {
  args: { type: 'date', label: 'Delivery date', value: null, onValueChange: fn() },
}

export const Overflow: Story = {
  args: {
    type: 'string',
    label: 'Consignee address with a label that is far too long',
    value: 'Spedition Beispiel GmbH, Industriestraße 12, 4600 Wels, Austria',
    width: '12rem',
    onValueChange: fn(),
  },
}

/** No label: a single line for tables and dense rows; aria-label keeps it named. */
export const WithoutLabel: Story = {
  args: {
    type: 'currency',
    'aria-label': 'Freight',
    value: '1240.50',
    currency: 'EUR',
    onValueChange: fn(),
  },
  render: (args) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <span>Freight</span>
      <Stateful {...args} />
      <Stateful
        type="badges"
        aria-label="Handling"
        value={{ adr: true, express: true }}
        options={statusOptions}
        onValueChange={fn()}
      />
    </div>
  ),
}

/** An error passed in, as a form shows a failed rule or a server issue, below the value. */
export const WithError: Story = {
  args: { ...Currency.args, error: 'Exceeds the agreed rate of € 1.100,00' },
}

/**
 * A long error in a field as wide as a phone allows: it wraps under the value, read without
 * hovering, as are a note below and the error of a field without a label.
 */
export const ErrorOnAPhone: Story = {
  args: Text.args,
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '20rem' }}>
      <Stateful
        type="string"
        label="Name"
        width="100%"
        value=""
        onValueChange={fn()}
        error="A name of at most 35 characters, so that it fits on the shipping label"
      />
      <Stateful
        type="date"
        label="Pickup"
        width="100%"
        value="2026-12-01"
        onValueChange={fn()}
        error="Lies before the order date"
        annotations={[
          { intent: 'info', placement: 'below', message: 'Taken from the order confirmation' },
        ]}
      />
      <Stateful
        type="integer"
        aria-label="Packages"
        width="100%"
        value={0}
        onValueChange={fn()}
        error="At least one package"
      />
    </div>
  ),
}

/** Badges with an error, such as "pick at least one" from the form. */
export const BadgesWithError: Story = {
  args: { ...Badges.args, value: {}, error: 'Pick at least one' } as InlineFieldProps,
}

/**
 * A value to check: the field is tinted and its marker's tooltip says why. Unlike an error, it
 * never blocks saving. Hover the icon.
 */
export const WithWarning: Story = {
  args: {
    ...Currency.args,
    annotations: [{ intent: 'warning', message: 'Above the agreed rate of €\u00a01.100,00' }],
  },
}

/** A hint, such as where a value came from, as an info marker. */
export const WithInfo: Story = {
  args: {
    ...Currency.args,
    annotations: [{ intent: 'info', message: 'Rate from the 2026 agreement' }],
  },
}

/**
 * A message below the value with an action. A form derives annotations from its values, so
 * taking the suggestion removes the note.
 */
export const WithNote: Story = {
  args: Currency.args,
  render: function NoteStory(args) {
    const agreed = '1100.00'
    const [value, setValue] = useState<string | null>('1240.50')
    const above = value !== null && Number(value) > Number(agreed)
    return (
      <InlineField
        {...(args as Extract<InlineFieldProps, { type: 'currency' }>)}
        value={value}
        onValueChange={setValue}
        annotations={
          above
            ? [
                {
                  intent: 'warning',
                  placement: 'below',
                  message: 'Above the agreed rate of €\u00a01.100,00',
                  actions: [{ label: 'Use agreed rate', onAction: () => setValue(agreed) }],
                },
              ]
            : []
        }
      />
    )
  },
}

/** A muted note below the value, without an intent: where the value came from. */
export const WithHint: Story = {
  args: {
    ...Currency.args,
    annotations: [{ placement: 'below', message: 'Agreement rate, same as the last 8 orders' }],
  },
}

/** Three bars, filled up to level; stands in for an app's own adornment. */
function ConfidenceBars({ level }: { level: 1 | 2 | 3 }) {
  return (
    <svg viewBox="0 0 11 12" width="11" height="12" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <rect
          key={bar}
          x={bar * 4}
          y={8 - bar * 4}
          width="3"
          height={4 + bar * 4}
          rx="0.5"
          fill="currentColor"
          opacity={bar < level ? 1 : 0.3}
        />
      ))}
    </svg>
  )
}

/**
 * Adornments on the value line, such as how sure an extraction was at the start and a country
 * code at the end. They take their space from the value, so the field keeps its width.
 */
export const WithAdornments: Story = {
  args: Select.args,
  render: (args) => (
    <Stateful
      {...args}
      annotations={[{ adornment: <ConfidenceBars level={2} /> }, { adornment: 'AT', side: 'end' }]}
    />
  ),
}

/**
 * An adornment that is a button: here one that would open a dialog to review how the value
 * was matched with what a message wrote. It sits at the end, beside the marker.
 */
export const WithAdornmentAction: Story = {
  args: Select.args,
  render: (args) => (
    <Stateful
      {...args}
      annotations={[
        {
          intent: 'info',
          message: 'Matched from “Muster GmbH, 4020 Linz”',
          adornment: <ConfidenceBars level={2} />,
          adornmentAction: {
            label: 'Review carrier match',
            onAction: () => alert('Review carrier match'),
          },
        },
      ]}
    />
  ),
}

/**
 * An error and a value to check: the error wins the look and stands below the value, and the
 * marker's tooltip says what to check. Hover the icon.
 */
export const ErrorAndWarning: Story = {
  args: {
    ...Currency.args,
    error: 'Exceeds the credit limit',
    annotations: [{ intent: 'warning', message: 'Above the agreed rate of €\u00a01.100,00' }],
  },
}

export const Disabled: Story = {
  args: { ...Currency.args, disabled: true },
}

export const ReadOnly: Story = {
  args: { ...Currency.args, readOnly: true },
}

/** Every type side by side, as they would sit in a details panel. */
export const AllTypes: Story = {
  args: Text.args,
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem 0.5rem', maxWidth: '46rem' }}>
      {[
        Text,
        LongText,
        Currency,
        Decimal,
        Integer,
        Date,
        Time,
        DateTime,
        Select,
        MultiSelect,
        Badges,
        Empty,
      ].map((story, index) => (
        <Stateful key={index} {...(story.args as InlineFieldProps)} />
      ))}
    </div>
  ),
}
