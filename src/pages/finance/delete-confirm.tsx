import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// One confirm dialog, reused by every finance section's delete button.
// Renders nothing until a delete is pending (label = null).
export function DeleteConfirm(props: {
  label: string | null
  description: string
  deleting: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  if (props.label == null) return null
  return (
    <AlertDialog open onOpenChange={(o) => !o && props.onCancel()}>
      <AlertDialogContent>
        <AlertDialogTitle>Delete {props.label}?</AlertDialogTitle>
        <AlertDialogDescription>{props.description}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={props.deleting}
            onClick={props.onConfirm}
          >
            {props.deleting ? "deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
