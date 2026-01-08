import {
  Dialog,
  Modal,
  ModalOverlay,
  Heading,
  Button,
  type ModalOverlayProps,
} from 'react-aria-components'
import { X } from 'lucide-react'

interface DrawerProps extends Omit<ModalOverlayProps, 'children'> {
  title: string
  children: React.ReactNode
  onClose: () => void
}

export function Drawer({ title, children, onClose, ...props }: DrawerProps) {
  return (
    <ModalOverlay
      {...props}
      onOpenChange={(open) => !open && onClose()}
      isDismissable
      className="fixed inset-0 z-50 bg-black/50 data-[entering]:animate-fade-in data-[exiting]:animate-fade-out"
    >
      <Modal className="fixed inset-y-0 right-0 w-full max-w-lg bg-background shadow-xl outline-none data-[entering]:animate-slide-in-right data-[exiting]:animate-slide-out-right flex flex-col">
        <Dialog className="outline-none flex flex-col h-full">
          {({ close }) => (
            <>
              <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
                <Heading slot="title" className="text-lg font-semibold">
                  {title}
                </Heading>
                <Button
                  onPress={close}
                  className="p-2 hover:bg-secondary rounded-md transition-colors -mr-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {children}
              </div>
            </>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
