import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Panel } from '../../layouts/panel'
import { Row } from '../../layouts/row'
import { ActionMenu } from '../action-group'
import { Badge } from '../badge'
import { Button } from '../button'
import { InlineField } from '../inline-field'
import { focusField } from '../reveal'
import { Disclosure } from './Disclosure'

const meta = {
  title: 'Skelett/Components/Disclosure',
  component: Disclosure,
} satisfies Meta<typeof Disclosure>

export default meta
type Story = StoryObj<typeof meta>

function Field({ label, name, initial }: { label: string; name?: string; initial: string }) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <InlineField type="string" label={label} name={name} value={value} onValueChange={setValue} />
  )
}

const column = { display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '32rem' }

/** Each opens by itself, so several stay open; a failure is open from the start. */
export const Several: Story = {
  args: { summary: '' },
  render: () => (
    <div style={column as React.CSSProperties}>
      <Disclosure
        summary="Sent · 14:02 · 0.4 s"
        status={
          <Badge variant="soft" intent="success">
            200
          </Badge>
        }
      >
        <p style={{ margin: 0 }}>What was sent, and what came back.</p>
      </Disclosure>
      <Disclosure
        summary="Sent · 14:03 · 30 s"
        intent="danger"
        defaultOpen
        status={
          <Badge variant="soft" intent="danger">
            No answer
          </Badge>
        }
      >
        <p style={{ margin: 0 }}>The request timed out. Nothing came back.</p>
      </Disclosure>
    </div>
  ),
}

/**
 * Its action is beside the line that opens it, so it works while closed. What it holds stays
 * as it was left: type in a field, close, and open again.
 */
export const WithAction: Story = {
  args: { summary: '' },
  render: () => (
    <div style={column as React.CSSProperties}>
      <Disclosure
        summary="Loading · Kufstein · 12 Nov"
        action={
          <ActionMenu
            label="Stop 1: actions"
            actions={[
              { key: 'up', label: 'Move up', disabled: true },
              { key: 'down', label: 'Move down' },
              { key: 'remove', label: 'Remove', intent: 'danger', section: 'remove' },
            ]}
          />
        }
      >
        <Panel>
          <Row>
            <Field label="Place" initial="Kufstein" />
            <Field label="Day" initial="12 Nov" />
          </Row>
        </Panel>
      </Disclosure>
    </div>
  ),
}

/** A field inside a closed one is shown: it opens first, then the field takes the focus. */
export const RevealsAField: Story = {
  args: { summary: '' },
  render: () => (
    <div style={column as React.CSSProperties}>
      <div>
        <Button variant="outline" intent="neutral" onClick={() => void focusField('weight')}>
          Show me the weight
        </Button>
      </div>
      <Disclosure summary="Goods · 33 pallets">
        <Panel>
          <Field label="Description" initial="Cheese, hard" />
          <Field label="Gross weight, kg" name="weight" initial="12 480" />
        </Panel>
      </Disclosure>
    </div>
  ),
}
