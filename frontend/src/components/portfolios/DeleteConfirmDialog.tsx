import {
  Dialog,
  Modal,
  ModalOverlay,
  Heading,
  Button,
} from 'react-aria-components'
import { AlertTriangle } from 'lucide-react'

interface DeleteConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  isLoading?: boolean
}

export function DeleteConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  isLoading,
}: DeleteConfirmDialogProps) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable={!isLoading}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <Modal className="w-full max-w-sm bg-background rounded-lg shadow-lg outline-none">
        <Dialog className="outline-none p-6">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <Heading slot="title" className="text-lg font-semibold mb-2">
              {title}
            </Heading>
            <p className="text-sm text-muted-foreground mb-6">
              {message}
            </p>
            <div className="flex gap-3 w-full">
              <Button
                onPress={onClose}
                isDisabled={isLoading}
                className="flex-1 px-4 py-2 border border-border rounded-md hover:bg-secondary transition-colors disabled:opacity-50"
              >
                Annuler
              </Button>
              <Button
                onPress={onConfirm}
                isDisabled={isLoading}
                className="flex-1 px-4 py-2 bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/90 transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Suppression...' : 'Supprimer'}
              </Button>
            </div>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
