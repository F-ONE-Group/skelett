import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './Card'

const meta = { title: 'Skelett/Components/Card', component: Card } satisfies Meta<typeof Card>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Card style={{ maxWidth: 360 }}>
      <CardHeader>
        <CardTitle>Shipment</CardTitle>
        <CardDescription>Order 123</CardDescription>
      </CardHeader>
      <CardContent>Ready for dispatch.</CardContent>
    </Card>
  ),
}
