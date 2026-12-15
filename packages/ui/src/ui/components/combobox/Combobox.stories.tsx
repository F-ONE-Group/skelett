import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxList,
  ComboboxItem,
} from './Combobox'

const meta = { title: 'Skelett/Components/Combobox', component: Combobox } satisfies Meta<
  typeof Combobox
>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Combobox items={['Berlin', 'Hamburg', 'Munich']}>
      <ComboboxInput aria-label="Destination" placeholder="Choose a destination" />
      <ComboboxContent>
        <ComboboxEmpty>No destinations found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
}
