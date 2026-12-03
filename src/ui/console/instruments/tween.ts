const DURATION_MS = 520

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts a number up or down in an element ("n. d." for null); instant under reduced motion. */
export function tweenNumber(
  el: HTMLElement,
  to: number | null,
  format: (n: number) => string = (n) => String(Math.round(n))
): void {
  if (to === null) {
    el.textContent = 'n. d.'
    delete el.dataset.v
    return
  }
  const from = Number(el.dataset.v ?? 0)
  el.dataset.v = String(to)
  if (reducedMotion() || from === to) {
    el.textContent = format(to)
    return
  }
  const start = performance.now()
  const step = (now: number): void => {
    // A newer target replaced this one: stop.
    if (el.dataset.v !== String(to)) return
    const t = Math.min((now - start) / DURATION_MS, 1)
    el.textContent = format(from + (to - from) * (1 - Math.pow(1 - t, 3)))
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
