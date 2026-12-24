import type { Meta, StoryObj } from '@storybook/react-vite'
import { Panel } from '../../layouts/panel'
import { Question } from '../../layouts/question'
import { Button } from '../button'
import { Choices } from '../choices'
import { InlineField } from '../inline-field'
import {
  Sheet,
  SheetClose,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './Sheet'

const meta = { title: 'Skelett/Components/Sheet', component: Sheet } satisfies Meta<typeof Sheet>
export default meta
type Story = StoryObj<typeof meta>

const body = Array.from({ length: 30 }, (_, index) => <p key={index}>Line {index + 1}</p>)

/** Modal: dims the page and closes on a click beside it. */
export const Default: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button />}>Open sheet</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Shipment</SheetTitle>
          <SheetDescription>Kufstein → Calais</SheetDescription>
        </SheetHeader>
        <SheetBody>{body}</SheetBody>
      </SheetContent>
    </Sheet>
  ),
}

/** Beside the page: it stays usable and the sheet stays open until closed. */
export const NonModal: Story = {
  render: () => (
    <Sheet modal={false} disablePointerDismissal defaultOpen>
      <SheetTrigger render={<Button />}>Open sheet</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Shipment</SheetTitle>
          <SheetDescription>The page beside stays usable.</SheetDescription>
        </SheetHeader>
        <SheetBody>{body}</SheetBody>
      </SheetContent>
    </Sheet>
  ),
}

/** side="auto": from the bottom on a phone, from the end on a desk, with Done in its footer. */
export const Auto: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button />}>Open sheet</SheetTrigger>
      <SheetContent side="auto">
        <SheetHeader>
          <SheetTitle>Crossing</SheetTitle>
          <SheetDescription>Your ferry or tunnel booking</SheetDescription>
        </SheetHeader>
        <SheetBody>{body.slice(0, 6)}</SheetBody>
        <SheetFooter>
          <SheetClose render={<Button size="lg" />}>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
}

/** width="narrow": as wide as a form, for a short task, with the page it is about in view. */
export const Narrow: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button />}>Open sheet</SheetTrigger>
      <SheetContent side="auto" width="narrow">
        <SheetHeader>
          <SheetTitle>Add a note</SheetTitle>
          <SheetDescription>Cancelling leaves everything as it is.</SheetDescription>
        </SheetHeader>
        <SheetBody>{body.slice(0, 3)}</SheetBody>
        <SheetFooter>
          <SheetClose render={<Button variant="outline" intent="neutral" />}>Cancel</SheetClose>
          <SheetClose render={<Button />}>Add note</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
}

/**
 * What a sheet holds stands one under the other, apart: a question, a panel of fields, and a line
 * of quick picks wrapped in an element of its own.
 */
export const Blocks: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button />}>Open sheet</SheetTrigger>
      <SheetContent side="auto">
        <SheetHeader>
          <SheetTitle>Delivery</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <Question title="Which depot?">
            <Choices
              aria-label="Which depot?"
              value="linz"
              onValueChange={() => {}}
              options={[
                { value: 'linz', label: 'Linz', description: 'North gate' },
                { value: 'wels', label: 'Wels', description: 'Ramp 4' },
              ]}
            />
          </Question>
          <Panel>
            <InlineField
              type="dateTime"
              label="When does it arrive?"
              width="100%"
              value="2027-01-15T06:00:00Z"
              onValueChange={() => {}}
            />
          </Panel>
          <div>
            <Button size="sm" variant="outline" intent="neutral">
              Tonight 22:00
            </Button>{' '}
            <Button size="sm" variant="outline" intent="neutral">
              Tomorrow 06:00
            </Button>
          </div>
        </SheetBody>
        <SheetFooter>
          <SheetClose render={<Button size="lg" />}>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
}
