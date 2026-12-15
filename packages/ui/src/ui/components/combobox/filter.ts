import { Combobox as BaseCombobox } from '@base-ui/react/combobox'

/**
 * Locale-aware matching through Intl.Collator, for Combobox's filter prop or for filtering
 * items yourself: contains, startsWith and endsWith.
 */
export const useComboboxFilter = BaseCombobox.useFilter
