import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Table,
  TableCaption,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from './Table'

const meta = { title: 'Skelett/Components/Table', component: Table } satisfies Meta<typeof Table>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Table regionLabel="Shipments">
      <TableCaption>Recent shipments</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Reference</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>ORD-123</TableCell>
          <TableCell>In transit</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}
