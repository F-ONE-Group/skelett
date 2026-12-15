import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/components/alert-dialog'

export interface UnsavedChangesDialogProps {
  open: boolean
  /** Stays on the page with the changes; also called when the dialog is dismissed. */
  onKeepEditing: () => void
  /** Leaves the page, losing the changes. The dialog stays open until open turns false. */
  onDiscard: () => void
}

/**
 * Asks whether to leave a form with unsaved changes. It knows no router: an app's guard opens
 * it when its router blocks a navigation, then proceeds or stays with the answer.
 */
export function UnsavedChangesDialog({
  open,
  onKeepEditing,
  onDiscard,
}: UnsavedChangesDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onKeepEditing()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
          <AlertDialogDescription>
            Your changes on this page have not been saved and will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction
            intent="danger"
            onClick={(event) => {
              // Closing here would also report Keep editing; the guard closes it as it leaves.
              event.preventBaseUIHandler()
              onDiscard()
            }}
          >
            Discard
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
