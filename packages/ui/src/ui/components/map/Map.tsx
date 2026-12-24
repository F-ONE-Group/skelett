import { control, divIcon, geoJSON, map as createMap, marker, polyline, tileLayer } from 'leaflet'
import type { Map as LeafletMap, Path } from 'leaflet'
import type { MultiPolygon, Polygon } from 'geojson'
import { createContext, use, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../../utils/classNames'
import type { Intent } from '../intent'
import { ComponentMessagesContext } from '../messages'
import './leaflet.css'
import styles from './Map.module.css'

/** A place on the map as latitude and longitude, in degrees. */
export type MapPoint = readonly [latitude: number, longitude: number]

/** Where the map's background tiles come from, and whom to credit for them. */
export interface MapTiles {
  /** A tile URL template, such as https://tile.example.org/{z}/{x}/{y}.png. */
  url: string
  /** Shown in the corner as the tile provider requires; may contain links. */
  attribution: string
}

const MapContext = createContext<LeafletMap | null>(null)

// The world without the poles, for a map with nothing to frame.
const WORLD = { south: -60, west: -170, north: 75, east: 170 }

export interface MapViewProps {
  tiles: MapTiles
  /** The points to show: the map frames them all whenever they change. */
  frame: readonly MapPoint[]
  /** Names the map for assistive technology. */
  label: string
  className?: string
  /** MapArea, MapLine and MapMarker elements. */
  children?: ReactNode
}

/**
 * A pannable, zoomable map with lines and markers drawn on it. It fills its box, which
 * the caller sizes; lines and markers take their colours from Skelett's intents.
 */
export function MapView({ tiles, frame, label, className, children }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<LeafletMap | null>(null)
  const { zoomIn, zoomOut } = use(ComponentMessagesContext).map

  useEffect(() => {
    const element = container.current
    if (!element) return
    // A view from the start: until it has one, the map defers adding lines and markers.
    // Without Leaflet's zoom buttons: they are added below, named in the app's language.
    const created = createMap(element, { zoomControl: false }).setView([0, 0], 1)
    tileLayer(tiles.url, {
      attribution: tiles.attribution,
      maxZoom: 19,
      className: styles.tiles,
    }).addTo(created)
    // The map measures its box once; keep the tiles filling it as the layout changes.
    const resizes = new ResizeObserver(() => created.invalidateSize())
    resizes.observe(element)
    setMap(created)
    return () => {
      resizes.disconnect()
      created.remove()
      setMap(null)
    }
  }, [tiles.url, tiles.attribution])

  // Leaflet's own zoom buttons. Apart from the map, so that another language renames them and
  // leaves the map, and where the person has moved it to, as it is.
  useEffect(() => {
    if (!map) return
    const zoom = control.zoom({ zoomInTitle: zoomIn, zoomOutTitle: zoomOut }).addTo(map)
    return () => {
      zoom.remove()
    }
  }, [map, zoomIn, zoomOut])

  const { south, west, north, east } = extent(frame) ?? WORLD
  useEffect(() => {
    map?.fitBounds(
      [
        [south, west],
        [north, east],
      ],
      { padding: [32, 32], maxZoom: 13 },
    )
  }, [map, south, west, north, east])

  return (
    <>
      <div ref={container} role="region" aria-label={label} className={cx(styles.map, className)} />
      {map && <MapContext value={map}>{children}</MapContext>}
    </>
  )
}

export interface MapLineProps {
  points: readonly MapPoint[]
  /** Dashed for what is planned, solid for what happened. @default 'solid' */
  variant?: 'solid' | 'dashed'
  /** @default 'neutral' */
  intent?: Intent
}

/** A line through the points, in order. Draws nothing with fewer than two. */
export function MapLine({ points, variant = 'solid', intent = 'neutral' }: MapLineProps) {
  const map = use(MapContext)
  const [line] = useState(() => polyline([], { interactive: false, className: styles.line }))

  useEffect(() => {
    if (!map) return
    line.addTo(map)
    const path = line.getElement()
    path?.setAttribute('data-variant', variant)
    path?.setAttribute('data-intent', intent)
    return () => {
      line.remove()
    }
  }, [map, line, variant, intent])

  useEffect(() => {
    line.setLatLngs(points.map(([latitude, longitude]) => [latitude, longitude]))
  }, [line, points])

  return null
}

/** A shape on the map: a GeoJSON polygon or multipolygon, in WGS84 [longitude, latitude]. */
export type MapShape = Polygon | MultiPolygon

export interface MapAreaProps {
  shape: MapShape
  /** Names the area: shown beside the pointer while it is over it, and read by assistive technology. */
  label: string
  /** @default 'neutral' */
  intent?: Intent
  /** How strongly the area is filled, from 0 for its outline alone to 1. @default 0.5 */
  strength?: number
}

/** A region of the map, filled in its intent's colour, such as a postal area. */
export function MapArea({ shape, label, intent = 'neutral', strength = 0.5 }: MapAreaProps) {
  const map = use(MapContext)

  useEffect(() => {
    if (!map) return
    const area = geoJSON(shape, {
      style: { className: styles.area, weight: 1, fillOpacity: strength },
    })
    area.bindTooltip(label, { sticky: true })
    area.addTo(map)
    area.eachLayer((layer) => {
      const path = (layer as Path).getElement()
      path?.setAttribute('data-intent', intent)
      path?.setAttribute('role', 'img')
      path?.setAttribute('aria-label', label)
    })
    return () => {
      area.remove()
    }
  }, [map, shape, label, intent, strength])

  return null
}

export interface MapMarkerProps {
  position: MapPoint
  /** Names the marker: shown on hover and read by assistive technology. */
  label: string
  /** Drawn above the other markers, such as where a vehicle is now. */
  raised?: boolean
  /** What the marker shows, centred on its position. */
  children: ReactNode
}

/** Any content pinned to a place on the map. */
export function MapMarker({ position, label, raised = false, children }: MapMarkerProps) {
  const map = use(MapContext)
  const [latitude, longitude] = position
  // The marker's element, which the map places; the content renders into it.
  const [host] = useState(() => document.createElement('div'))
  const [pin] = useState(() =>
    marker([latitude, longitude], {
      // No size of its own: the content sizes and centres itself on the point.
      icon: divIcon({ html: host, className: styles.marker, iconSize: undefined }),
      keyboard: false,
      interactive: false,
    }),
  )

  useEffect(() => {
    if (!map) return
    pin.addTo(map)
    return () => {
      pin.remove()
    }
  }, [map, pin])

  useEffect(() => {
    pin.setLatLng([latitude, longitude])
  }, [pin, latitude, longitude])

  useEffect(() => {
    pin.setZIndexOffset(raised ? 1000 : 0)
  }, [pin, raised])

  return createPortal(
    <div className={styles.content} role="img" aria-label={label} title={label}>
      {children}
    </div>,
    host,
  )
}

function extent(points: readonly MapPoint[]) {
  if (points.length === 0) return null
  const latitudes = points.map(([latitude]) => latitude)
  const longitudes = points.map(([, longitude]) => longitude)
  return {
    south: Math.min(...latitudes),
    west: Math.min(...longitudes),
    north: Math.max(...latitudes),
    east: Math.max(...longitudes),
  }
}
