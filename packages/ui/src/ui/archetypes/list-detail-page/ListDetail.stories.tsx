import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ActionGroup } from '../../components/action-group'
import { Button } from '../../components/button'
import { DataGrid } from '../../components/data-grid'
import type { DataGridColumn } from '../../components/data-grid'
import { InlineField } from '../../components/inline-field'
import { PageContainer } from '../../layouts/page-container'
import { PageHeader } from '../../layouts/page-header'
import { Panel } from '../../layouts/panel'
import { useListDetail } from './useListDetail'

const meta = {
  title: 'Skelett/Archetypes/List and detail',
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', flexDirection: 'column', blockSize: '100dvh' }}>
        <PageContainer>{Story()}</PageContainer>
      </div>
    ),
  ],
} satisfies Meta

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

/** What an app writes: where the two stand, and which one is out of sight in a narrow place. */
const css = `
.notes { container: notes / inline-size; display: flex; flex: 1 1 0; flex-direction: column; }
.notes-body { position: relative; display: grid; flex: 1 1 0; grid-template-rows: minmax(0, 1fr); gap: var(--part-gap); min-block-size: 24rem; }
.notes-list { display: grid; grid-template-rows: minmax(0, 1fr); min-inline-size: 0; min-block-size: 0; }
.notes[data-open] .notes-list { position: absolute; inset: 0; visibility: hidden; }
.notes-detail { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: var(--part-gap); min-block-size: 0; }
.notes-record { overflow-y: auto; }
@container notes (width >= 60rem) {
  .notes[data-open] .notes-body { grid-template-columns: 5fr 7fr; }
  .notes[data-open] .notes-list { position: static; visibility: inherit; }
}`

/**
 * Open a note: wide, it stands beside the list; narrow, in its place. Next goes on through the
 * list. Closing gives the focus back to the row. The arrangement is the story's own.
 */
export const Notes: Story = {
  render: function Render() {
    const [openId, setOpenId] = useState<string | null>(null)
    const open = notes.find((note) => note.id === openId)
    const at = notes.findIndex((note) => note.id === openId)
    const { listProps, detailProps, scrollerProps } = useListDetail(open?.id)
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
      <div className="notes" data-open={open ? '' : undefined}>
        <style>{css}</style>
        <PageHeader title="Notes" />
        <div className="notes-body">
          <div {...listProps} className="notes-list">
            <DataGrid label="Notes" rows={notes} rowKey={(note) => note.id} columns={columns} />
          </div>
          {open && (
            <section {...detailProps} aria-label="Open note" className="notes-detail">
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button size="sm" variant="outline" onClick={() => setOpenId(null)}>
                  Close
                </Button>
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
              </div>
              <div {...scrollerProps} className="notes-record">
                <Panel title={open.subject}>
                  <InlineField type="string" label="From" readOnly value={open.from} />
                  <InlineField type="longText" label="Text" lines={8} readOnly value={open.text} />
                </Panel>
              </div>
            </section>
          )}
        </div>
      </div>
    )
  },
}
