import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../../components/button'
import { InlineField } from '../../components/inline-field'
import { Panel } from '../panel'
import { Row } from './Row'

const meta = {
  title: 'Skelett/Layouts/Row',
  component: Row,
  decorators: [(Story) => <div style={{ maxInlineSize: '24rem' }}>{Story()}</div>],
} satisfies Meta<typeof Row>

export default meta
type Story = StoryObj<typeof meta>

/** A field that keeps its edits, without a form around it. */
function Field({ label, initial }: { label?: string; initial: string | null }) {
  const [value, setValue] = useState(initial)
  return (
    <InlineField
      type="string"
      label={label}
      aria-label={label ? undefined : 'Value'}
      value={value}
      onValueChange={setValue}
    />
  )
}

/** Equal shares, the borders between the fields shared. */
export const EqualShares: Story = {
  args: {
    children: [
      <Field key="date" label="Date" initial="03.11.2026" />,
      <Field key="from" label="From" initial="08:00" />,
      <Field key="to" label="To" initial="12:00" />,
    ],
  },
}

/** Shares of 1 and 2, and a button at its own width as the last cell. */
export const SharesAndAuto: Story = {
  args: {
    columns: [1, 2, 'auto'],
    children: [
      <Field key="kind" initial="Abholnummer" />,
      <Field key="value" initial="4711" />,
      <Button key="remove" variant="outline" intent="neutral" size="sm">
        Remove
      </Button>,
    ],
  },
}

/** Rows in a panel whose shares add up alike line their columns up, as in a spreadsheet. */
export const AlignedInAPanel: Story = {
  args: { children: null },
  render: () => (
    <Panel title="Measures">
      <Row columns={[2, 1, 1]}>
        <Field label="Goods" initial="Machine parts" />
        <Field label="Gross kg" initial="4 200" />
        <Field label="Net kg" initial="3 900" />
      </Row>
      <Row columns={[1, 1, 1, 1]}>
        <Field label="Volume m³" initial="18" />
        <Field label="Loading m" initial="4,8" />
        <Field label="Pallets" initial="6" />
        <Field label="TAPA" initial={null} />
      </Row>
    </Panel>
  ),
}
