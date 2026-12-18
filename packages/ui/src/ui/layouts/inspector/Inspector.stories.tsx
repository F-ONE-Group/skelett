import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../../components/button'
import { InlineField } from '../../components/inline-field'
import { PageViewer } from '../../components/page-viewer'
import type { PageViewerHighlight } from '../../components/page-viewer'
import { InspectorPage } from '../inspector-page'
import { PageContainer } from '../page-container'
import { Panel } from '../panel'
import { Row } from '../row'
import { Inspector } from './Inspector'
import type { InspectorView } from './Inspector'

const meta = {
  title: 'Skelett/Layouts/Inspector',
  component: Inspector,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', flexDirection: 'column', blockSize: '100dvh' }}>
        <PageContainer>{Story()}</PageContainer>
      </div>
    ),
  ],
} satisfies Meta<typeof Inspector>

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

function Check({ page }: { page?: boolean }) {
  const [view, setView] = useState<InspectorView>('fields')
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
          setView('source')
        }}
      >
        Show
      </Button>
    </Row>
  )
  const shared = {
    sourceLabel: 'Paper',
    view,
    onViewChange: setView,
    source: (
      <PageViewer
        title="accompanying-document.pdf"
        pages={pages}
        page={1}
        onPageChange={() => {}}
        highlight={places[shown]}
      />
    ),
    children: (
      <>
        <Panel title="Goods">
          {field('packages', 'Packages')}
          {field('weight', 'Gross weight, kg')}
        </Panel>
        <Panel title="Receiver">{field('receiver', 'Name')}</Panel>
      </>
    ),
  }
  return page ? <InspectorPage title="Check the paper" {...shared} /> : <Inspector {...shared} />
}

/**
 * Within a page: both sides where they fit, and one at a time, by name, where they do not.
 * Show points the paper at a field's value; coming back to Fields gives that field the focus.
 */
export const WithinAPage: Story = {
  args: { source: null, sourceLabel: '' },
  render: () => <Check />,
}

/** As a page of its own, filling it: each side scrolls by itself. */
export const AsAPage: Story = {
  args: { source: null, sourceLabel: '' },
  render: () => <Check page />,
}
