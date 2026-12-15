import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../../components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/dropdown-menu'
import { MoreHorizontalIcon, PlusIcon } from '../../components/Icons'
import { InlineField } from '../../components/inline-field'
import { Row } from '../row'
import { ListItem, ListPanel } from './ListPanel'

const meta = {
  title: 'Skelett/Layouts/ListPanel',
  component: ListPanel,
  decorators: [(Story) => <div style={{ maxInlineSize: '24rem' }}>{Story()}</div>],
} satisfies Meta<typeof ListPanel>

export default meta
type Story = StoryObj<typeof meta>

interface Line {
  id: number
  goods: string | null
  pallets: string | null
}

/** Lines that are added, removed and totalled, without a form around them. */
function Lines({ initial }: { initial: Line[] }) {
  const [lines, setLines] = useState(initial)
  const [next, setNext] = useState(initial.length + 1)
  const set = (index: number, change: Partial<Line>) =>
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...change } : line)))
  const total = lines.reduce((sum, line) => sum + Number(line.pallets ?? 0), 0)
  return (
    <ListPanel
      title="Goods"
      emptyText="None"
      actions={
        <Button
          type="button"
          variant="ghost"
          intent="neutral"
          size="sm"
          iconOnly
          aria-label="Add line"
          title="Add line"
          onClick={() => {
            setLines((current) => [...current, { id: next, goods: null, pallets: null }])
            setNext(next + 1)
          }}
        >
          <PlusIcon data-icon="" />
        </Button>
      }
      footer={
        <InlineField
          type="decimal"
          label="Pallets in all"
          fractionDigits={0}
          value={String(total)}
          onValueChange={() => {}}
          readOnly
        />
      }
    >
      {lines.map((line, index) => (
        <ListItem
          key={line.id}
          action={
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    intent="neutral"
                    size="sm"
                    iconOnly
                    aria-label={`Line ${index + 1}: actions`}
                    title={`Line ${index + 1}: actions`}
                  />
                }
              >
                <MoreHorizontalIcon data-icon="" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => set(index, { pallets: null })}>
                  Clear pallets
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  intent="danger"
                  onClick={() => setLines((current) => current.filter((_, i) => i !== index))}
                >
                  Remove
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        >
          <Row columns={[3, 1]}>
            <InlineField
              type="string"
              label="Goods"
              value={line.goods}
              onValueChange={(goods) => set(index, { goods })}
            />
            <InlineField
              type="decimal"
              label="Pallets"
              fractionDigits={0}
              value={line.pallets}
              onValueChange={(pallets) => set(index, { pallets })}
            />
          </Row>
        </ListItem>
      ))}
    </ListPanel>
  )
}

/** Each item's menu removes it; the footer totals the list. */
export const Basic: Story = {
  args: { children: null },
  render: () => (
    <Lines
      initial={[
        { id: 1, goods: 'Machine parts', pallets: '6' },
        { id: 2, goods: 'Spare parts', pallets: '2' },
      ]}
    />
  ),
}

/** Without items, a framed line says so. */
export const Empty: Story = {
  args: { children: null },
  render: () => <Lines initial={[]} />,
}
