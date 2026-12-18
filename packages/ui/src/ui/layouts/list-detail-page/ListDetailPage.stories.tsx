import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ActionGroup } from '../../components/action-group'
import { DataGrid } from '../../components/data-grid'
import type { DataGridColumn } from '../../components/data-grid'
import { InlineField } from '../../components/inline-field'
import { PageContainer } from '../page-container'
import { Panel } from '../panel'
import { ListDetailPage } from './ListDetailPage'

const meta = {
  title: 'Skelett/Layouts/ListDetailPage',
  component: ListDetailPage,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', flexDirection: 'column', blockSize: '100dvh' }}>
        <PageContainer>{Story()}</PageContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof ListDetailPage>

export default meta
type Story = StoryObj<typeof meta>

interface Note {
  id: string
  subject: string
  from: string
  text: string
}

const senders = ['Alpen Logistik', 'Donau Transporte', 'Brenner Fracht', 'Innviertler Holz']
const notes: Note[] = Array.from({ length: 40 }, (_, index) => ({
  id: `N-${101 + index}`,
  subject: `Delivery note ${101 + index}`,
  from: senders[index % senders.length],
  text: `Please confirm the delivery of note ${101 + index}.\n\nKind regards`,
}))

/**
 * Open a note: wide, it stands beside the list; narrow, in its place, with Back. Next goes on
 * through the list as it is narrowed and sorted. Closing gives the focus back to the row.
 */
export const Notes: Story = {
  args: { title: '', onClose: () => {} },
  render: function Render() {
    const [openId, setOpenId] = useState<string | null>(null)
    const open = notes.find((note) => note.id === openId)
    const at = notes.findIndex((note) => note.id === openId)
    const columns: DataGridColumn<Note>[] = [
      {
        id: 'subject',
        header: 'Subject',
        kind: 'text',
        required: true,
        value: (note) => note.subject,
        cell: (note) => (
          <a
            href={`#${note.id}`}
            aria-current={note.id === openId ? 'true' : undefined}
            onClick={(event) => {
              event.preventDefault()
              setOpenId(note.id)
            }}
          >
            {note.subject}
          </a>
        ),
      },
      { id: 'from', header: 'From', kind: 'text', value: (note) => note.from },
    ]
    return (
      <ListDetailPage
        title="Notes"
        onClose={() => setOpenId(null)}
        detailKey={open?.id}
        detailTitle={open?.subject}
        detailActions={
          <ActionGroup
            size="sm"
            actions={[
              {
                key: 'next',
                label: 'Next',
                disabled: at >= notes.length - 1,
                onSelect: () => setOpenId(notes[at + 1].id),
              },
              {
                key: 'previous',
                label: 'Previous',
                disabled: at <= 0,
                onSelect: () => setOpenId(notes[at - 1].id),
              },
            ]}
          />
        }
        detail={
          open && (
            <Panel title="Note">
              <InlineField
                type="string"
                label="From"
                readOnly
                value={open.from}
                onValueChange={() => {}}
              />
              <InlineField
                type="longText"
                label="Text"
                lines={8}
                readOnly
                value={open.text}
                onValueChange={() => {}}
              />
            </Panel>
          )
        }
      >
        <DataGrid label="Notes" rows={notes} rowKey={(note) => note.id} columns={columns} />
      </ListDetailPage>
    )
  },
}
