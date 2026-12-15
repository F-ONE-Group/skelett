import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../button'
import { useToast } from './useToast'

// Toasts render through the SkelettProvider that Storybook's preview wraps every story in.
const meta = { title: 'Skelett/Components/Toast' } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

function ToastButtons() {
  const toast = useToast()

  function save() {
    const id = toast.add({ title: 'Saving order…', timeout: 0 })
    setTimeout(
      () => toast.update(id, { title: 'Order saved', intent: 'success', timeout: 5000 }),
      1500,
    )
  }

  function archive() {
    const id = toast.add({
      title: 'Order archived',
      actionProps: {
        children: 'Undo',
        // The action does not close its toast by itself.
        onClick: () => {
          toast.close(id)
          toast.add({ title: 'Order restored', intent: 'success' })
        },
      },
    })
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      <Button
        variant="outline"
        intent="neutral"
        onClick={() =>
          toast.add({
            title: 'Order saved',
            description: 'AT-2024-0815 is ready for dispatch.',
            intent: 'success',
          })
        }
      >
        Success
      </Button>
      <Button
        variant="outline"
        intent="neutral"
        onClick={() =>
          toast.add({
            title: 'Could not save the order',
            description: 'The server did not answer. Try again in a moment.',
            intent: 'danger',
            priority: 'high',
          })
        }
      >
        Danger
      </Button>
      <Button
        variant="outline"
        intent="neutral"
        onClick={() => toast.add({ title: 'Customs papers missing', intent: 'warning' })}
      >
        Warning
      </Button>
      <Button variant="outline" intent="neutral" onClick={archive}>
        With action
      </Button>
      <Button variant="outline" intent="neutral" onClick={save}>
        Update
      </Button>
    </div>
  )
}

export const Default: Story = { render: () => <ToastButtons /> }
