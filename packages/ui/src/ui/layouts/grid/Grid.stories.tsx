import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { InlineField } from '../../components/inline-field'
import { Panel } from '../panel'
import { Row } from '../row'
import { Grid } from './Grid'

const meta = {
  title: 'Skelett/Layouts/Grid',
  component: Grid,
} satisfies Meta<typeof Grid>

export default meta
type Story = StoryObj<typeof meta>

/** A field that keeps its edits, without a form around it. */
function Field({ label, initial }: { label: string; initial: string | null }) {
  const [value, setValue] = useState(initial)
  return <InlineField type="string" label={label} value={value} onValueChange={setValue} />
}

function Stop({ title, place, date }: { title: string; place: string; date: string }) {
  return (
    <Panel title={title}>
      <Field label="Party and place" initial={place} />
      <Row columns={[2, 1, 1]}>
        <Field label="Date" initial={date} />
        <Field label="From" initial="08:00" />
        <Field label="To" initial="12:00" />
      </Row>
      <Field label="Instructions" initial={null} />
    </Panel>
  )
}

const stops = [
  <Stop key="1" title="Loading · Linz" place="Muster GmbH — Werk Linz" date="03.11.2026" />,
  <Stop key="2" title="Loading · Wels" place="Huber AG — Wels" date="03.11.2026" />,
  <Stop key="3" title="Unloading · Kornwestheim" place="Dachser SE" date="04.11.2026" />,
]

/** A stack of panels, as a dialog holds them. */
export const Stack: Story = {
  args: { children: stops },
}

/** Up to three side by side, as many as fit: resize the window to see them wrap. */
export const Columns: Story = {
  args: { columns: 3, children: stops },
}

/** Panels that make up one thing: no gaps and shared borders, one rectangle however they wrap. */
export const Flush: Story = {
  args: {
    flush: true,
    children: [
      <Panel key="place">
        <Field label="Party and place" initial="Muster GmbH — Werk Linz" />
      </Panel>,
      <Grid key="details" flush columns={2}>
        <Panel>
          <Row columns={[2, 1]}>
            <Field label="Date" initial="03.11.2026" />
            <Field label="From" initial="08:00" />
          </Row>
          <Field label="Goods" initial="Machine parts" />
        </Panel>
        <Panel>
          <Field label="Reference" initial="6101111147" />
          <Field label="Instructions" initial={null} />
        </Panel>
      </Grid>,
    ],
  },
}
