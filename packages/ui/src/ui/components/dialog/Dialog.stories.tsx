import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from './Dialog'

const meta = { title: 'Skelett/Components/Dialog', component: Dialog } satisfies Meta<typeof Dialog>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger>Open details</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shipment details</DialogTitle>
          <DialogDescription>Review this shipment.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

/** Wider, for a dialog holding a form's panels. */
export const Large: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger>Open details</DialogTrigger>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Shipment details</DialogTitle>
          <DialogDescription>Review this shipment.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}
