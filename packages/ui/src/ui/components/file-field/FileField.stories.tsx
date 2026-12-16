import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../button'
import { FileField } from './FileField'
import type { FileFieldFile } from './FileField'

const meta = {
  title: 'Skelett/Components/FileField',
  component: FileField,
  decorators: [(Story) => <div style={{ maxInlineSize: '28rem' }}>{Story()}</div>],
} satisfies Meta<typeof FileField>

export default meta
type Story = StoryObj<typeof meta>

const base = {
  label: 'Customs out of the EU',
  expects: [] as string[],
  files: [],
  onAdd: () => {},
  onRemove: () => {},
}

/**
 * Each state of the app's check: under way, accepted, doubtful with a way out, and used
 * anyway. A file added is checked for a moment, then doubted if its name says invoice.
 */
export const States: Story = {
  args: base,
  render: function Render() {
    const [files, setFiles] = useState<FileFieldFile[]>([
      {
        id: '1',
        name: 'EAD Berglandmilch.pdf',
        state: 'accepted',
        detail: 'EU export declaration · 26AT410000E0072213',
      },
      {
        id: '2',
        name: 'Import declaration KN 3.pdf',
        state: 'doubtful',
        message:
          'This looks like a UK import declaration, not the export or transit declaration this is for.',
        actions: <Button size="sm">Use it as UK import</Button>,
      },
      { id: '3', name: 'T1 Calais.pdf', state: 'forced', detail: 'Transit declaration' },
    ])
    const set = (id: string, change: Partial<FileFieldFile>) =>
      setFiles((all) => all.map((f) => (f.id === id ? { ...f, ...change } : f)))
    return (
      <FileField
        label="Customs out of the EU"
        expects={['Export declaration (EAD)', 'Transit declaration (TAD or TSAD)']}
        hint="The declaration the goods leave the EU on."
        files={files}
        onAdd={(file) => {
          const id = `${file.name}-${Date.now()}`
          setFiles((all) => [...all, { id, name: file.name, state: 'checking' }])
          setTimeout(
            () =>
              set(
                id,
                /invoice/i.test(file.name)
                  ? {
                      state: 'doubtful',
                      message: 'No MRN in it: it does not look like a declaration.',
                    }
                  : { state: 'accepted', detail: 'Read as an export declaration' },
              ),
            1200,
          )
        }}
        onRemove={(id) => setFiles((all) => all.filter((f) => f.id !== id))}
        onUseAnyway={(id) => set(id, { state: 'forced' })}
      />
    )
  },
}
