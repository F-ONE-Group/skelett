import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../../components/button'
import { ChevronUpIcon, XIcon } from '../../components/Icons'
import { InlineField } from '../../components/inline-field'
import { Row } from '../row'
import { Panel } from './Panel'

const meta = {
  title: 'Skelett/Layouts/Panel',
  component: Panel,
  decorators: [(Story) => <div style={{ maxInlineSize: '22rem' }}>{Story()}</div>],
} satisfies Meta<typeof Panel>

export default meta
type Story = StoryObj<typeof meta>

/** A field that keeps its edits, without a form around it. */
function Field({ label, initial }: { label: string; initial: string | null }) {
  const [value, setValue] = useState(initial)
  return <InlineField type="string" label={label} value={value} onValueChange={setValue} />
}

/** Fields alone and in rows, stacked on shared borders under the header bar. */
export const Basic: Story = {
  args: {
    title: 'Order',
    children: [
      <Field key="customer" label="Customer" initial="ACME Maschinenbau GmbH" />,
      <Row key="reference">
        <Field label="Customer reference" initial="PO-2026-4711" />
        <Field label="Status" initial="Draft" />
      </Row>,
      <Row key="who">
        <Field label="Department" initial="Road freight" />
        <Field label="Entered by" initial="AF" />
      </Row>,
    ],
  },
}

/** Icon buttons fill the header bar at its end. */
export const WithActions: Story = {
  args: {
    title: 'Packages',
    actions: [
      <Button key="up" variant="ghost" intent="neutral" size="sm" iconOnly aria-label="Move up">
        <ChevronUpIcon data-icon="" />
      </Button>,
      <Button key="remove" variant="ghost" intent="neutral" size="sm" iconOnly aria-label="Remove">
        <XIcon data-icon="" />
      </Button>,
    ],
    children: (
      <Row columns={[1, 2]}>
        <Field label="Count" initial="6" />
        <Field label="Type" initial="Euro pallets" />
      </Row>
    ),
  },
}

/** Without a title, the fields alone. */
export const Untitled: Story = {
  args: {
    children: [
      <Field key="goods" label="Goods" initial="Machine parts" />,
      <Field key="marks" label="Shipping marks" initial={null} />,
    ],
  },
}

/**
 * Empty, a panel is one line: its title, its count and what adds to it. Its hint, that it is
 * loading and why it could not be read are lines of their own, so none reads as empty.
 */
export const EmptyLoadingFailed: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <Panel title="Keys" count={0} actions={<button type="button">Add</button>} />
      <Panel title="Keys" count={0} hint="A key lets another system act for this account." />
      <Panel title="Keys" loading />
      <Panel title="Keys" error="The keys could not be read." />
    </div>
  ),
}
