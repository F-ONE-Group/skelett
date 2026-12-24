import { use, useId, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../alert-dialog'
import { Button } from '../button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu'
import { ChevronDownIcon } from '../Icons'
import { Input } from '../input'
import { Label } from '../label'
import { ComponentMessagesContext } from '../messages'
import type { DataGridView } from './types'
import type { GridConfigState } from './useGridConfig'
import styles from './DataGrid.module.css'

// The radio value of the standard config, which has no view.
const standard = ''

/** Picks the view, and saves, discards, defaults or deletes it, or saves the config as a new one. */
export function ViewMenu({
  views,
  state,
}: {
  views: readonly DataGridView[]
  state: GridConfigState
}) {
  const messages = use(ComponentMessagesContext).dataGrid
  const [dialog, setDialog] = useState<'saveAs' | 'delete' | null>(null)
  const { selected, modified } = state
  const standardIsDefault = !views.some((view) => view.isDefault)
  const isDefault = selected ? selected.isDefault : standardIsDefault
  const close = () => setDialog(null)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" intent="neutral" />}>
          {selected?.name ?? messages.standardView}
          {modified && <span className={styles.modified}>({messages.modified})</span>}
          <ChevronDownIcon data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{messages.views}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={selected?.id ?? standard}
              onValueChange={(id: string) => state.select(id === standard ? null : id)}
            >
              <ViewItem
                value={standard}
                name={messages.standardView}
                isDefault={standardIsDefault}
              />
              {views.map((view) => (
                <ViewItem
                  key={view.id}
                  value={view.id}
                  name={view.name}
                  isDefault={view.isDefault}
                />
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!modified || !selected} onClick={state.save}>
            {messages.saveView}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setDialog('saveAs')}>
            {messages.saveViewAs}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!modified} onClick={state.discard}>
            {messages.discardChanges}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isDefault} onClick={state.makeDefault}>
            {messages.makeDefault}
          </DropdownMenuItem>
          <DropdownMenuItem
            intent="danger"
            disabled={!selected}
            onClick={() => setDialog('delete')}
          >
            {messages.deleteView}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SaveAsDialog
        open={dialog === 'saveAs'}
        names={views.map((view) => view.name)}
        onClose={close}
        onSave={state.saveAs}
      />
      {selected && (
        <AlertDialog open={dialog === 'delete'} onOpenChange={(open) => !open && close()}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{messages.deleteViewTitle(selected.name)}</AlertDialogTitle>
              <AlertDialogDescription>{messages.deleteViewDescription}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{messages.cancel}</AlertDialogCancel>
              <AlertDialogAction intent="danger" onClick={state.remove}>
                {messages.delete}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}

function ViewItem({ value, name, isDefault }: { value: string; name: string; isDefault: boolean }) {
  const messages = use(ComponentMessagesContext).dataGrid
  return (
    <DropdownMenuRadioItem value={value} closeOnClick>
      {name}
      {isDefault && <span className={styles.modified}>({messages.defaultView})</span>}
    </DropdownMenuRadioItem>
  )
}

/** Asks for the new view's name, which no other view of the grid may have. */
function SaveAsDialog({
  open,
  names,
  onClose,
  onSave,
}: {
  open: boolean
  names: readonly string[]
  onClose: () => void
  onSave: (name: string) => void
}) {
  const messages = use(ComponentMessagesContext).dataGrid
  const id = useId()
  const [name, setName] = useState('')
  const trimmed = name.trim()
  const taken = names.some((other) => other.toLowerCase() === trimmed.toLowerCase())
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!trimmed || taken) return
    onSave(trimmed)
    onClose()
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      onOpenChangeComplete={(next) => !next && setName('')}
    >
      <DialogContent>
        <form className={styles.dialogForm} onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{messages.newViewTitle}</DialogTitle>
          </DialogHeader>
          <div className={styles.rangeField}>
            <Label htmlFor={id}>{messages.viewName}</Label>
            <Input
              id={id}
              value={name}
              aria-invalid={taken || undefined}
              aria-describedby={taken ? `${id}-error` : undefined}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
            {taken && (
              <p id={`${id}-error`} className={styles.error}>
                {messages.nameTaken}
              </p>
            )}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" intent="neutral" />}>
              {messages.cancel}
            </DialogClose>
            <Button type="submit" disabled={!trimmed || taken}>
              {messages.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
