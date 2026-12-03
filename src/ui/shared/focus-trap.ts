const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** Keeps Tab and Shift+Tab inside `panel`. Returns the function that removes the trap. */
export function trapFocus(panel: HTMLElement): () => void {
  const handler = (e: KeyboardEvent): void => {
    if (e.key !== 'Tab') return
    const els = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
    if (els.length === 0) return
    const first = els[0]!
    const last = els[els.length - 1]!
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
  panel.addEventListener('keydown', handler)
  return () => panel.removeEventListener('keydown', handler)
}
