import { createAppForm } from '@f-one/skelett/form'
import { UnsavedChangesGuard } from '@f-one/skelett/router'

export const { useAppForm, useRecordForm } = createAppForm({
  formComponents: { UnsavedChangesGuard },
})
