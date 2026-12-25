import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Badge } from '../../components/badge'
import { PageTrail } from '../../components/breadcrumb'
import { Button } from '../../components/button'
import { InlineField } from '../../components/inline-field'
import { ListItem, ListPanel } from '../list-panel'
import { Panel } from '../panel'
import { Row } from '../row'
import { Section } from '../section'
import { Timeline, TimelineStep } from '../timeline'
import { RecordPage } from './RecordPage'

const meta = {
  title: 'Skelett/Layouts/RecordPage',
  component: RecordPage,
} satisfies Meta<typeof RecordPage>

export default meta
type Story = StoryObj<typeof meta>

/** A field that keeps its edits, without a form around it. */
function Field({ label, initial }: { label: string; initial: string | null }) {
  const [value, setValue] = useState(initial)
  return <InlineField type="string" label={label} value={value} onValueChange={setValue} />
}

function Text({ label, initial, lines }: { label: string; initial: string; lines: number }) {
  const [value, setValue] = useState<string | null>(initial)
  return (
    <InlineField
      type="longText"
      label={label}
      lines={lines}
      value={value}
      onValueChange={setValue}
    />
  )
}

const save = (
  <>
    <Button variant="ghost" intent="neutral">
      Discard
    </Button>
    <Button>Save</Button>
  </>
)

const add = (label: string) => (
  <Button variant="outline" intent="neutral" size="sm">
    {label}
  </Button>
)

function Stop({ number, place, kind }: { number: number; place: string; kind: string }) {
  return (
    <TimelineStep marker={number}>
      <Panel>
        <Field label="Address" initial={place} />
        <Row columns={[2, 2, 1, 1]}>
          <Field label="Action" initial={kind} />
          <Field label="Date" initial="10.11.2026" />
          <Field label="From" initial="08:00" />
          <Field label="To" initial="12:00" />
        </Row>
        <Row columns={[2, 1, 1, 2]}>
          <Field label="Goods" initial="Machine parts on pallets" />
          <Field label="Packages" initial="12" />
          <Field label="Weight" initial="4 200 kg" />
          <Field label="Reference" initial="LS-88213" />
        </Row>
      </Panel>
    </TimelineStep>
  )
}

/**
 * An order: two panels of its own, three of context, and its stops as a section. Resize the
 * window: the context is a column beside the order where the page is wide, and follows the
 * order's panels where it is not.
 */
export const Order: Story = {
  args: {
    title: 'Order 1085312',
    trail: (
      <PageTrail>
        <a href="#orders">Orders</a>
      </PageTrail>
    ),
    status: (
      <Badge variant="soft" intent="info">
        Confirmed
      </Badge>
    ),
    actions: save,
    summary: [
      { label: 'Route', value: 'Kufstein → Verona → Calais' },
      { label: 'Loading', value: '10.11.2026' },
      { label: 'Total', value: '€ 2 480.00' },
    ],
    aside: (
      <>
        <ListPanel title="Standing knowledge">
          <ListItem>
            <Field label="Reference format" initial="PO-YYYY-NNNN" />
          </ListItem>
          <ListItem>
            <Text
              label="Instruction at Kufstein"
              lines={2}
              initial="Report at gate 2. Unloading only until 14:00."
            />
          </ListItem>
        </ListPanel>
        <Panel title="Imported from">
          <Row>
            <Field label="Number" initial="1085312.0" />
            <Field label="Fetched" initial="10.11.2026 09:14" />
          </Row>
        </Panel>
        <ListPanel title="Mail">
          <ListItem>
            <Field label="Alpenstahl · 09.11.2026" initial="Transportauftrag KW 46" />
          </ListItem>
          <ListItem>
            <Field label="Alpenstahl · 10.11.2026" initial="AW: Transportauftrag KW 46" />
          </ListItem>
        </ListPanel>
      </>
    ),
    sections: (
      <Section title="Stops" count={3} actions={add('Add stop')}>
        <Timeline>
          <Stop number={1} place="Alpenstahl GmbH, Werk Kufstein" kind="Loading" />
          <Stop number={2} place="Eurotunnel, Coquelles" kind="Customs" />
          <Stop number={3} place="Midlands Steel Ltd, Birmingham" kind="Unloading" />
        </Timeline>
      </Section>
    ),
    children: [
      <Panel key="order" title="Order">
        <Field label="Customer" initial="Alpenstahl GmbH" />
        <Row columns={[2, 1, 1]}>
          <Field label="Customer reference" initial="PO-2026-4711" />
          <Field label="Currency" initial="EUR" />
          <Field label="Status" initial="Confirmed" />
        </Row>
        <Row columns={[2, 1, 1]}>
          <Field label="Department" initial="UK traffic" />
          <Field label="Entered by" initial="MH" />
          <Field label="Entered on" initial="09.11.2026" />
        </Row>
        <Row columns={[2, 1, 1]}>
          <Field label="Requirements" initial="Part load (LTL)" />
          <Field label="Declarations" initial="Autopilot" />
          <Field label="TAPA" initial={null} />
        </Row>
      </Panel>,
      <ListPanel
        key="services"
        title="Services"
        footer={<Field label="Total" initial="€ 2 180,00" />}
      >
        <ListItem>
          <Row columns={[2, 1]}>
            <Field label="Service" initial="Freight" />
            <Field label="Price" initial="€ 1 950,00" />
          </Row>
        </ListItem>
        <ListItem>
          <Row columns={[2, 1]}>
            <Field label="Service" initial="GMR filing" />
            <Field label="Price" initial="€ 230,00" />
          </Row>
        </ListItem>
      </ListPanel>,
    ],
  },
}

/** A tour: four short panels of its own, where no panel should be left alone on a row. */
export const Tour: Story = {
  args: {
    title: 'Tour 2026-11-0412',
    aside: (
      <>
        <ListPanel title="Mail">
          <ListItem>
            <Field label="Carrier · 10.11.2026" initial="Abfahrt bestätigt" />
          </ListItem>
        </ListPanel>
        <Panel title="Imported from">
          <Row>
            <Field label="Number" initial="T-0412" />
            <Field label="Fetched" initial="10.11.2026 09:14" />
          </Row>
        </Panel>
      </>
    ),
    sections: (
      <Section title="Waypoints" count={3}>
        <Timeline>
          <Stop number={1} place="Alpenstahl GmbH, Werk Kufstein" kind="Loading" />
          <Stop number={2} place="Eurotunnel, Coquelles" kind="Crossing" />
          <Stop number={3} place="Midlands Steel Ltd, Birmingham" kind="Unloading" />
        </Timeline>
      </Section>
    ),
    children: [
      <Panel key="vehicles" title="Vehicles">
        <Row>
          <Field label="Truck" initial="KU-482TR" />
          <Field label="Trailer" initial="KU-917XA" />
        </Row>
      </Panel>,
      <Panel key="carrier" title="Carrier">
        <Field label="Carrier" initial="Spedition Huber" />
        <Row>
          <Field label="Price" initial="€ 1 400,00" />
          <Field label="Driver" initial="Josef Gruber" />
        </Row>
      </Panel>,
      <Panel key="responsible" title="Responsible">
        <Row>
          <Field label="Employee" initial="MH" />
          <Field label="Department" initial="UK traffic" />
        </Row>
        <Row>
          <Field label="Autopilot" initial="On" />
          <Field label="Projections" initial="On plan" />
        </Row>
      </Panel>,
      <Panel key="plan" title="Plan">
        <Row>
          <Field label="Departure" initial="10.11.2026 06:00" />
          <Field label="Arrival" initial="11.11.2026 16:30" />
        </Row>
        <Row>
          <Field label="Distance" initial="1 412 km" />
          <Field label="Driving time" initial="19 h 20 min" />
        </Row>
      </Panel>,
    ],
  },
}

/** A customer: three panels of its own, no context, and two sections of related rows. */
export const Customer: Story = {
  args: {
    title: 'Alpenstahl GmbH',
    actions: save,
    sections: (
      <>
        <Section title="Agreements" count={2} actions={add('New agreement')}>
          <Panel>
            <Row columns={[1, 1, 1, 2]}>
              <Field label="Valid from" initial="01.01.2026" />
              <Field label="Valid until" initial="31.12.2026" />
              <Field label="Status" initial="In force" />
              <Field label="Services" initial="Freight, GMR filing" />
            </Row>
            <Row columns={[1, 1, 1, 2]}>
              <Field label="Valid from" initial="01.01.2025" />
              <Field label="Valid until" initial="31.12.2025" />
              <Field label="Status" initial="Ended" />
              <Field label="Services" initial="Freight" />
            </Row>
          </Panel>
        </Section>
        <Section title="Customs arrangements" count={1} actions={add('New arrangement')}>
          <Panel>
            <Row columns={[1, 2, 1, 1]}>
              <Field label="Direction" initial="EU → UK" />
              <Field label="Place" initial="Any place" />
              <Field label="Procedure" initial="Transit" />
              <Field label="Valid until" initial={null} />
            </Row>
          </Panel>
        </Section>
      </>
    ),
    children: [
      <Panel key="organisation" title="Organisation">
        <Field label="Type" initial="Organisation" />
        <Field label="Legal name" initial="Alpenstahl GmbH" />
        <Field label="Trading name" initial="Alpenstahl" />
        <Row>
          <Field label="VAT number" initial="ATU12345678" />
          <Field label="Company number" initial="FN 123456a" />
        </Row>
        <Field label="Registered in" initial="Austria" />
      </Panel>,
      <Panel key="contact" title="Contact">
        <Field label="Email" initial="dispo@alpenstahl.example" />
        <Field label="Telephone" initial="+43 5372 0000" />
        <Field label="Website" initial="alpenstahl.example" />
        <Field label="Email domain" initial="alpenstahl.example" />
      </Panel>,
      <Panel key="address" title="Postal address">
        <Field label="Street" initial="Industriestraße 12" />
        <Row columns={[1, 2]}>
          <Field label="Postcode" initial="6330" />
          <Field label="City" initial="Kufstein" />
        </Row>
        <Field label="Country" initial="Austria" />
      </Panel>,
    ],
  },
}
