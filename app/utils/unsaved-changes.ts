/**
 * Flags the current annotation as having unsaved changes: the browser warns before closing the tab
 * and the task page leave guard shows its confirm dialog. Reset to null once the annotation is saved.
 */
export function markUnsavedChanges(): void {
  if (window.onbeforeunload != null) return
  window.onbeforeunload = (event: BeforeUnloadEvent) => {
    event.preventDefault()
    event.returnValue = true
  }
}
