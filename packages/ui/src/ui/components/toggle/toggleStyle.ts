import styles from './Toggle.module.css'

export type ToggleVariant = 'ghost' | 'outline'
export type ToggleSize = 'sm' | 'md' | 'lg'

/** Internal: the class and styling attributes shared by Toggle and ToggleGroupItem. */
export function toggleStyleProps(
  slot: 'toggle' | 'toggle-group-item',
  variant: ToggleVariant = 'ghost',
  size: ToggleSize = 'md',
) {
  return {
    className: styles.root,
    'data-slot': slot,
    'data-variant': variant,
    'data-size': size,
  } as const
}
