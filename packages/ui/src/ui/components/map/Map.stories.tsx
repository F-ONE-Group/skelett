import type { Meta, StoryObj } from '@storybook/react-vite'
import { MapArea, MapLine, MapMarker, MapView } from './Map'
import type { MapPoint, MapShape, MapTiles } from './Map'

// OpenStreetMap's own tiles, which its tile policy allows for development but not production.
const tiles: MapTiles = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}

const kufstein: MapPoint = [47.583, 12.17]
const munich: MapPoint = [48.137, 11.575]
const stuttgart: MapPoint = [48.776, 9.183]
const strasbourg: MapPoint = [48.573, 7.752]
const planned = [kufstein, munich, stuttgart, strasbourg]
const driven: MapPoint[] = [
  kufstein,
  [47.71, 12.0],
  [47.86, 11.8],
  [48.02, 11.66],
  munich,
  [48.4, 10.9],
]

const meta = {
  title: 'Skelett/Components/Map',
  component: MapView,
  decorators: [
    (Story) => (
      <div style={{ display: 'grid', blockSize: '28rem' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MapView>
export default meta
type Story = StoryObj<typeof meta>

const pin = {
  display: 'grid',
  placeItems: 'center',
  inlineSize: '1.5rem',
  blockSize: '1.5rem',
  border: '2px solid var(--text-primary)',
  background: 'var(--surface-panel)',
  fontSize: 'var(--font-size-xs)',
  fontWeight: 600,
} as const

/** The plan dashed, what was driven solid, the stops numbered and the vehicle on top. */
export const Route: Story = {
  args: { tiles, frame: [...planned, ...driven], label: 'Route from Kufstein to Strasbourg' },
  render: (args) => (
    <MapView {...args}>
      <MapLine points={planned} variant="dashed" />
      <MapLine points={driven} intent="info" />
      {planned.map((point, index) => (
        <MapMarker key={point.join()} position={point} label={`Stop ${index + 1}`}>
          <span style={pin}>{index + 1}</span>
        </MapMarker>
      ))}
      <MapMarker position={driven.at(-1)!} label="Vehicle" raised>
        <span style={{ ...pin, borderColor: 'var(--info-solid)', color: 'var(--info-solid)' }}>
          ●
        </span>
      </MapMarker>
    </MapView>
  ),
}

// Two rough boxes around Tyrol and Bavaria, as [longitude, latitude].
const box = (west: number, south: number, east: number, north: number): MapShape => ({
  type: 'Polygon',
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ],
})

/** Regions filled by intent, more strongly for more weight; hover one for its name. */
export const Areas: Story = {
  args: { tiles, frame: [stuttgart, kufstein, [47.0, 12.9]], label: 'Areas of Tyrol and Bavaria' },
  render: (args) => (
    <MapView {...args}>
      <MapArea
        shape={box(10.5, 47.0, 12.9, 47.7)}
        label="Tyrol: 12 more loadings"
        intent="success"
        strength={0.7}
      />
      <MapArea
        shape={box(9.2, 47.7, 12.9, 48.8)}
        label="Bavaria: 3 more unloadings"
        intent="danger"
        strength={0.3}
      />
    </MapView>
  ),
}

/** Nothing to frame: the map shows the world. */
export const Empty: Story = {
  args: { tiles, frame: [], label: 'Empty map' },
}
