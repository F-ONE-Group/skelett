import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/card'
import { PageContainer } from './PageContainer'

const meta = {
  title: 'Skelett/Layouts/PageContainer',
  component: PageContainer,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageContainer>

export default meta
type Story = StoryObj<typeof meta>

/** The whole width of its frame, less the gutters. */
export const Basic: Story = {
  args: {
    children: (
      <Card>
        <CardHeader>
          <CardTitle>Order PO-2026-10-4471</CardTitle>
        </CardHeader>
        <CardContent>Resize the viewport to see the gutters.</CardContent>
      </Card>
    ),
  },
}

/** Centered: a narrow column in the middle of the viewport, for a page of one small thing. */
export const Centered: Story = {
  args: { ...Basic.args, centered: true },
}
