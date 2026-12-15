import { useState } from 'react'
import { defaultConfig, normalizeConfig } from './config'
import type { DataGridColumn, DataGridConfig, DataGridView, DataGridViewStore } from './types'

export interface GridConfigState {
  /** What the grid shows: the selected view's config with the changes made to it. */
  config: DataGridConfig
  change: (config: DataGridConfig) => void
  /** The selected view; null for the standard config, every column but those hidden by default. */
  selected: DataGridView | null
  /** Whether the config was changed since the view was selected or saved. */
  modified: boolean
  select: (id: string | null) => void
  discard: () => void
  /** Saves the changes into the selected view. */
  save: () => void
  saveAs: (name: string) => void
  /** Makes the grid open with the selected view, or the standard config with none selected. */
  makeDefault: () => void
  remove: () => void
}

/**
 * The grid's config: the selected view's, starting with the default view, and the changes made to
 * it until they are saved or discarded. Without a store, only the standard config.
 */
export function useGridConfig<Row>(
  columns: readonly DataGridColumn<Row>[],
  store: DataGridViewStore | undefined,
): GridConfigState {
  // undefined until the user picks: the default view, also once the views have loaded.
  const [selectedId, setSelectedId] = useState<string | null>()
  const [changed, setChanged] = useState<DataGridConfig | null>(null)
  const views = store?.views ?? []
  const selected =
    (selectedId === undefined
      ? views.find((view) => view.isDefault)
      : views.find((view) => view.id === selectedId)) ?? null
  const config = normalizeConfig(changed ?? selected?.config ?? defaultConfig(columns), columns)

  const select = (id: string | null) => {
    setSelectedId(id)
    setChanged(null)
  }
  return {
    config,
    change: setChanged,
    selected,
    modified: changed !== null,
    select,
    discard: () => setChanged(null),
    save: () => {
      if (!store || !selected) return
      store.update({ ...selected, config })
      setChanged(null)
    },
    saveAs: (name) => {
      if (store) select(store.create({ name, isDefault: false, config }))
    },
    makeDefault: () => {
      if (!store) return
      for (const view of views) {
        if (view.isDefault && view.id !== selected?.id) store.update({ ...view, isDefault: false })
      }
      if (selected && !selected.isDefault) store.update({ ...selected, isDefault: true })
      // Keeps the selection while the default changes under it.
      setSelectedId(selected?.id ?? null)
    },
    remove: () => {
      if (!store || !selected) return
      store.remove(selected.id)
      select(null)
    },
  }
}
