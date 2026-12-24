import { use } from 'react'
import { Button } from '../button'
import { ChevronDownIcon, ChevronUpIcon, ColumnsIcon } from '../Icons'
import { ComponentMessagesContext } from '../messages'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../popover'
import { Switch } from '../switch'
import type { DataGridColumn, DataGridConfig } from './types'
import styles from './DataGrid.module.css'

export interface ColumnsMenuProps<Row> {
  columns: readonly DataGridColumn<Row>[]
  config: DataGridConfig
  onChange: (config: DataGridConfig) => void
}

/**
 * Shows and hides columns, and moves the visible ones: those first, in their order, then the
 * hidden ones. Required columns, and the last visible one, stay shown.
 */
export function ColumnsMenu<Row>({ columns, config, onChange }: ColumnsMenuProps<Row>) {
  const messages = use(ComponentMessagesContext).dataGrid
  const byId = new Map(columns.map((column) => [column.id, column]))
  const visible = config.columns.flatMap((id) => byId.get(id) ?? [])
  const hidden = columns.filter((column) => !config.columns.includes(column.id))
  const setColumns = (ids: string[]) => onChange({ ...config, columns: ids })
  const move = (index: number, offset: -1 | 1) => {
    const ids = [...config.columns]
    ;[ids[index], ids[index + offset]] = [ids[index + offset], ids[index]]
    setColumns(ids)
  }
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" intent="neutral" />}>
        <ColumnsIcon data-icon="inline-start" />
        {messages.columns}
      </PopoverTrigger>
      <PopoverContent align="end">
        <PopoverTitle className={styles.filterTitle}>{messages.columns}</PopoverTitle>
        <ul className={styles.columnList}>
          {visible.map((column, index) => (
            <li key={column.id} className={styles.columnItem}>
              <label className={styles.columnToggle}>
                <Switch
                  size="sm"
                  checked
                  disabled={column.required || visible.length === 1}
                  onCheckedChange={() =>
                    setColumns(config.columns.filter((id) => id !== column.id))
                  }
                />
                {column.header}
              </label>
              <Button
                variant="ghost"
                intent="neutral"
                size="sm"
                iconOnly
                aria-label={messages.moveUp(column.header)}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ChevronUpIcon data-icon="only" />
              </Button>
              <Button
                variant="ghost"
                intent="neutral"
                size="sm"
                iconOnly
                aria-label={messages.moveDown(column.header)}
                disabled={index === visible.length - 1}
                onClick={() => move(index, 1)}
              >
                <ChevronDownIcon data-icon="only" />
              </Button>
            </li>
          ))}
          {hidden.map((column) => (
            <li key={column.id} className={styles.columnItem}>
              <label className={styles.columnToggle}>
                <Switch
                  size="sm"
                  checked={false}
                  onCheckedChange={() => setColumns([...config.columns, column.id])}
                />
                {column.header}
              </label>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
