import type { GridViewApi, StoredGridView } from '@f-one/skelett/query'
import { apiFetch, send } from './api'

/** The signed-in person's saved views of a grid, as the backend keeps them. */
export const gridViews: GridViewApi = {
  list: (grid) => apiFetch<StoredGridView[]>(`/api/grid-views?grid=${grid}`),
  save: (view) => apiFetch(`/api/grid-views/${view.id}`, send('PUT', view)),
  remove: (id) => apiFetch(`/api/grid-views/${id}`, { method: 'DELETE' }),
}
