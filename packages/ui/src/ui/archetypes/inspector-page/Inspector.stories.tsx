import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../../components/button'
import { InlineField } from '../../components/inline-field'
import { PageViewer } from '../../components/page-viewer'
import type { PageViewerHighlight } from '../../components/page-viewer'
import { PageContainer } from '../../layouts/page-container'
import { Panel } from '../../layouts/panel'
import { Row } from '../../layouts/row'
import { useInspector } from './useInspector'

const meta = {
  title: 'Skelett/Archetypes/Inspector',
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

/** A drawn page of a form, so the stories need no file. */
function drawnPage(): string {
  const boxes = [
    [40, 120, 360, 90, 'Box 2  Sender  ALPEN LOGISTIK GMBH'],
    [420, 120, 340, 90, 'Box 8  Receiver  BRENNER FOODS LTD'],
    [40, 320, 360, 70, 'Box 6  Packages  33'],
    [420, 320, 340, 70, 'Box 35  Gross weight (kg)  12 480'],
  ] as const
  const rects = boxes
    .map(
      ([x, y, w, h, text]) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#999"/><text x="${x + 10}" y="${y + 28}" font-family="sans-serif" font-size="18">${text}</text>`,
    )
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1131"><rect width="800" height="1131" fill="#fff"/><text x="40" y="70" font-family="sans-serif" font-size="28" font-weight="bold">ACCOMPANYING DOCUMENT</text>${rects}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const pages = [{ src: drawnPage(), width: 800, height: 1131 }]

const places: Record<string, PageViewerHighlight> = {
  packages: {
    page: 1,
    region: { x: 40 / 800, y: 320 / 1131, width: 360 / 800, height: 70 / 1131 },
    label: 'Packages, box 6',
  },
  weight: {
    page: 1,
    region: { x: 420 / 800, y: 320 / 1131, width: 340 / 800, height: 70 / 1131 },
    label: 'Gross weight, box 35',
  },
  // No area is known for it: the caption says where, in words.
  receiver: { page: 1, label: 'Receiver, near the top of page 1' },
}

/** What an app writes: where the two stand, and which one is out of sight in a narrow place. */
const css = `
.check { container: check / inline-size; }
.check-tabs { display: flex; gap: var(--space-2); margin-block-end: var(--part-gap); }
.check-sides { position: relative; display: grid; gap: var(--part-gap); }
.check-sides > * { min-inline-size: 0; }
.check-fields { display: grid; align-content: start; gap: var(--part-gap); }
.check[data-view='fields'] .check-source,
.check[data-view='source'] .check-fields { position: absolute; inset: 0; visibility: hidden; overflow: hidden; }
@container check (width >= 52rem) {
  .check-tabs { display: none; }
  .check-sides { grid-template-columns: 5fr 7fr; }
  .check[data-view] .check-sides > * { position: static; visibility: inherit; overflow: visible; }
}`

/**
 * Both sides where they fit, and one at a time, by name, where they do not. Show points the
 * paper at a field's value; coming back to Fields gives that field the focus. The arrangement
 * is the story's own.
 */
function Check() {
  const { show, rootProps, tabListProps, tabProps, sideProps } = useInspector()
  const [shown, setShown] = useState<keyof typeof places>('weight')
  const [values, setValues] = useState<Record<string, string | null>>({
    packages: '33',
    weight: '12 480',
    receiver: 'Brenner Foods Ltd',
  })
  const field = (name: keyof typeof places, label: string) => (
    <Row columns={[1, 'auto']}>
      <InlineField
        type="string"
        label={label}
        value={values[name]}
        onValueChange={(value) => setValues((all) => ({ ...all, [name]: value }))}
      />
      <Button
        variant="outline"
        intent="neutral"
        onClick={() => {
          setShown(name)
          show('source')
        }}
      >
        Show
      </Button>
    </Row>
  )
  return (
    <div {...rootProps} className="check">
      <style>{css}</style>
      <div {...tabListProps} aria-label="Views" className="check-tabs">
        <Button {...tabProps.fields} size="sm" variant="outline">
          Fields
        </Button>
        <Button {...tabProps.source} size="sm" variant="outline">
          Paper
        </Button>
      </div>
      <div className="check-sides">
        <div {...sideProps.fields} className="check-fields">
          <Panel title="Goods">
            {field('packages', 'Packages')}
            {field('weight', 'Gross weight, kg')}
          </Panel>
          <Panel title="Receiver">{field('receiver', 'Name')}</Panel>
        </div>
        <div {...sideProps.source} className="check-source">
          <PageViewer
            title="accompanying-document.pdf"
            pages={pages}
            page={1}
            onPageChange={() => {}}
            highlight={places[shown]}
          />
        </div>
      </div>
    </div>
  )
}

export const FieldsAndPaper: Story = { render: () => <Check /> }
