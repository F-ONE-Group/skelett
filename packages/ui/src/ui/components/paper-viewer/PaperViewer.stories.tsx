import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { PaperViewer } from './PaperViewer'
import type { PaperViewerMark } from './PaperViewer'

/** A drawn page of an export accompanying document, so the stories need no file. */
function drawnPage(number: number): string {
  const boxes = [
    [40, 120, 360, 90, 'Box 2  Consignor  ALPEN LOGISTIK GMBH, KUFSTEIN'],
    [420, 120, 340, 90, 'Box 8  Consignee  BRENNER FOODS LTD, DOVER'],
    [40, 230, 720, 70, 'Box 18  Means of transport  W-123AB / W-456CD'],
    [40, 320, 360, 70, 'Box 6  Packages  33'],
    [420, 320, 340, 70, 'Box 35  Gross mass (kg)  12 480'],
    [40, 410, 720, 160, 'Box 31  Goods  CHEESE, HARD, 33 PALLETS'],
  ] as const
  const rects = boxes
    .map(
      ([x, y, w, h, text]) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#999"/><text x="${x + 10}" y="${y + 28}" font-family="sans-serif" font-size="18">${text}</text>`,
    )
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1131"><rect width="800" height="1131" fill="#fff"/><text x="40" y="70" font-family="sans-serif" font-size="28" font-weight="bold">EXPORT ACCOMPANYING DOCUMENT</text><text x="560" y="70" font-family="monospace" font-size="18">26AT320000E0418275</text>${number === 1 ? rects : '<text x="40" y="160" font-family="sans-serif" font-size="18">Continuation: goods items 2 to 4</text>'}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const pages = [1, 2].map((number) => ({ src: drawnPage(number), width: 800, height: 1131 }))

const grossMass: PaperViewerMark = {
  page: 1,
  region: { x: 420 / 800, y: 320 / 1131, width: 340 / 800, height: 70 / 1131 },
  label: 'Gross mass, read in box 35',
}

const meta = {
  title: 'Skelett/Components/PaperViewer',
  component: PaperViewer,
  args: { title: 'ead-26AT320000E0418275.pdf', pages, page: 1, onPageChange: () => {} },
  render: function Render(args) {
    const [page, setPage] = useState(args.page)
    return (
      <div style={{ maxWidth: 480 }}>
        <PaperViewer {...args} page={page} onPageChange={setPage} />
      </div>
    )
  },
} satisfies Meta<typeof PaperViewer>
export default meta
type Story = StoryObj<typeof meta>

/** Where a value was read, marked on its page. */
export const Marked: Story = { args: { mark: grossMass } }

/** On another page than the mark's: the place says where, and takes the member there. */
export const MarkElsewhere: Story = { args: { mark: grossMass, page: 2 } }

/** Where the app knows the page and the place in words, but not where on the page. */
export const PlaceInWords: Story = {
  args: { mark: { page: 1, label: 'Gross mass, read in box 35' } },
}
