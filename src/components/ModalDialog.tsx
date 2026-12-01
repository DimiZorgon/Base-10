import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

export interface ModalDialogProps {
  open: boolean
  title: string
  onClose: () => void
  lightDismiss?: boolean
  closeLabel?: string
  children: ReactNode
}

export function ModalDialog({
  open,
  title,
  onClose,
  lightDismiss = true,
  closeLabel = 'Close',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const openRef = useRef(open)
  const onCloseRef = useRef(onClose)
  openRef.current = open
  onCloseRef.current = onClose
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal()
        } else {
          dialog.setAttribute('open', '')
        }
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      if (openRef.current) {
        onCloseRef.current()
      }
    }

    const handleCancel = (e: Event) => {
      if (!lightDismiss) {
        e.preventDefault()
      }
    }

    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('cancel', handleCancel)

    let removeFallback: (() => void) | undefined
    if (lightDismiss && !('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect()
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      }
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e)
      }
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close()
        }
        pressedOutside = false
      }
      dialog.addEventListener('pointerdown', onDown)
      dialog.addEventListener('pointerup', onUp)
      removeFallback = () => {
        dialog.removeEventListener('pointerdown', onDown)
        dialog.removeEventListener('pointerup', onUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('cancel', handleCancel)
      removeFallback?.()
    }
  }, [lightDismiss])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
      className="w-full"
    >
      <div className="neo-card flex max-h-[88dvh] flex-col overflow-hidden bg-[var(--paper-card)] p-4 sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3 border-b-2 border-[var(--ink)] pb-2.5">
          <h1 id={titleId} className="text-xl font-bold leading-tight text-[var(--ink)] sm:text-2xl">
            {title}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="neo-btn h-9 w-9 shrink-0 bg-[#fee2e2] p-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto pr-0.5">{children}</div>
      </div>
    </dialog>
  )
}
