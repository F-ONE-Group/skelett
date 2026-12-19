import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ActionMenu } from '../../components/action-group'
import { Disclosure } from '../../components/disclosure'
import { InlineField } from '../../components/inline-field'
import { Panel } from '../panel'
import { Row } from '../row'
import { Timeline, TimelineStep } from './Timeline'

const meta = {
  title: 'Skelett/Layouts/Timeline',
  component: Timeline,
  decorators: [(Story) => <div style={{ maxInlineSize: '32rem' }}>{Story()}</div>],
} satisfies Meta<typeof Timeline>

export default meta
type Story = StoryObj<typeof meta>

function Field({ label, initial }: { label: string; initial: string | null }) {
  const [value, setValue] = useState(initial)
  return <InlineField type="string" label={label} value={value} onValueChange={setValue} />
}

function Stop({ type, place }: { type: string; place: string }) {
  return (
    <Panel>
      <Row columns={[1, 3]}>
        <Field label="Type" initial={type} />
        <Field label="Place" initial={place} />
      </Row>
    </Panel>
  )
}

/** Markers tell the kinds of step apart; minor steps sit between them, sharing their borders. */
export const Basic: Story = {
  args: {
    children: [
      <TimelineStep key="1" marker={1} markerStyle="accent">
        <Stop type="Loading" place="Muster GmbH, Linz" />
      </TimelineStep>,
      <TimelineStep key="gmr">
        <Field label="Declaration" initial="GMR" />
      </TimelineStep>,
      <TimelineStep key="ens">
        <Field label="Declaration" initial="ENS" />
      </TimelineStep>,
      <TimelineStep key="2" marker={2}>
        <Stop type="Customs" place="Inland Border Facility" />
      </TimelineStep>,
      <TimelineStep key="crossing" marker="→" markerStyle="soft">
        <Stop type="Crossing" place="Folkestone to Coquelles" />
      </TimelineStep>,
      <TimelineStep key="3" marker={3} markerStyle="neutral">
        <Stop type="Unloading" place="Dachser SE, Kempten" />
      </TimelineStep>,
    ],
  },
}

/**
 * Progress on the marks: done, under way and to do, in the colour of each step's data-intent.
 */
export const Progress: Story = {
  args: {
    children: [
      <TimelineStep key="1" marker={1} progress="done" data-intent="success">
        <Stop type="Loading" place="Muster GmbH, Linz" />
      </TimelineStep>,
      <TimelineStep key="way" marker="→" progress="underway" data-intent="warning">
        <Stop type="Movement" place="Linz to Calais" />
      </TimelineStep>,
      <TimelineStep key="ens" progress="done" data-intent="success">
        <Field label="Declaration" initial="ENS" />
      </TimelineStep>,
      <TimelineStep key="gmr" progress="underway" data-intent="danger">
        <Field label="Declaration" initial="GMR" />
      </TimelineStep>,
      <TimelineStep key="elo" progress="todo" data-intent="neutral">
        <Field label="Declaration" initial="ELO" />
      </TimelineStep>,
      <TimelineStep key="2" marker={2} progress="todo" data-intent="neutral">
        <Stop type="Crossing" place="Calais to Dover" />
      </TimelineStep>,
    ],
  },
}

/** Named stops, each holding its items under its name, and a band for the stretch between. */
export const Named: Story = {
  args: {
    children: [
      <TimelineStep key="fr" marker="FR" title="Leaving France" subtitle="Calais">
        <Field label="Declaration" initial="ELO" />
      </TimelineStep>,
      <TimelineStep key="sea" marker="→" band title="Ferry · Calais → Dover">
        <Field label="Departs" initial="17.12.2026 06:00" />
      </TimelineStep>,
      <TimelineStep key="uk" marker="UK" title="Arriving in the UK" subtitle="Dover">
        <Field label="Declaration" initial="GMR" />
      </TimelineStep>,
    ],
  },
}

/**
 * A step's action stands at its end, beside what the step holds: it works while that is closed,
 * as these stops are until they are opened. Several stay open at once.
 */
export const WithActions: Story = {
  render: () => (
    <Timeline>
      {['Kufstein', 'Verona', 'Calais'].map((place, index) => (
        <TimelineStep
          key={place}
          marker={index + 1}
          action={
            <ActionMenu
              label={`Stop ${index + 1}: actions`}
              actions={[
                { key: 'up', label: 'Move up', disabled: index === 0 },
                { key: 'down', label: 'Move down', disabled: index === 2 },
                { key: 'remove', label: 'Remove', intent: 'danger', section: 'remove' },
              ]}
            />
          }
        >
          <Disclosure summary={`${place} · ${index === 0 ? 'Loading' : 'Unloading'}`}>
            <Panel>
              <InlineField
                type="string"
                label="Place"
                readOnly
                value={place}
                onValueChange={() => {}}
              />
            </Panel>
          </Disclosure>
        </TimelineStep>
      ))}
    </Timeline>
  ),
}

/**
 * Only the steps between the numbered ones have an action here, such as one that adds a step
 * there. The others keep the room of one, so what the steps hold ends level.
 */
export const ActionsOnSomeSteps: Story = {
  render: () => (
    <Timeline>
      {['First', 'Between', 'Second', 'Between', 'Third'].map((name, index) => (
        <TimelineStep
          key={index}
          marker={index % 2 === 0 ? index / 2 + 1 : '↓'}
          action={
            index % 2 === 1 && (
              <ActionMenu
                label="Between: actions"
                actions={[{ key: 'add', label: 'Add a step here…' }]}
              />
            )
          }
        >
          <Panel>
            <InlineField
              type="string"
              label="Step"
              readOnly
              value={name}
              onValueChange={() => {}}
            />
          </Panel>
        </TimelineStep>
      ))}
    </Timeline>
  ),
}
