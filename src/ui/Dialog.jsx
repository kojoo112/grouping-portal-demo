import { Dialog as ModalRoot, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'

// 화면을 띄운 쪽이 열고 닫기를 정한다. side=true면 오른쪽 패널, 아니면 가운데 모달.
export default function Dialog({ title, side, onClose, children, wide }) {
  const onOpenChange = (open) => { if (!open) onClose() }
  if (side) {
    return (
      <Sheet open onOpenChange={onOpenChange}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
          <SheetHeader className="border-b px-6 py-5">
            <SheetTitle className="text-lg font-bold">{title}</SheetTitle>
            <SheetDescription className="sr-only">{title}</SheetDescription>
          </SheetHeader>
          <div className="px-6 py-5">{children}</div>
        </SheetContent>
      </Sheet>
    )
  }
  return (
    <ModalRoot open onOpenChange={onOpenChange}>
      <DialogContent className={`max-h-[calc(100dvh-3rem)] gap-5 overflow-y-auto p-6 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-xl'}`}>
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
          <DialogDescription className="sr-only">{title}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </ModalRoot>
  )
}
