import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  useToast,
} from '@f-one/skelett'
import { CopyIcon } from 'lucide-react'
import type { HandedLink } from '../../../../data/accounts'

interface HandedLinkDialogProps {
  link: HandedLink
  onClose: () => void
}

/**
 * A link the app did not mail, since it has nothing to mail with: whoever asked for it passes
 * it on. It is shown this once.
 */
export function HandedLinkDialog({ link, onClose }: HandedLinkDialogProps) {
  const toast = useToast()
  const copy = async () => {
    await navigator.clipboard.writeText(link.url)
    toast.add({ title: 'Link copied', intent: 'success' })
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pass this link on to {link.login}</DialogTitle>
          <DialogDescription>
            Nothing was mailed: this app has no mailbox to send from. Whoever opens the link chooses
            the password, so give it to nobody else. It is shown here once.
          </DialogDescription>
        </DialogHeader>
        <Input readOnly aria-label="Link" value={link.url} onFocus={(e) => e.target.select()} />
        <DialogFooter>
          <Button variant="outline" onClick={() => void copy()}>
            <CopyIcon data-icon="inline-start" />
            Copy link
          </Button>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
