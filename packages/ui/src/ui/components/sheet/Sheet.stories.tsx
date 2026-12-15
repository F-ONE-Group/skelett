import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../button'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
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
