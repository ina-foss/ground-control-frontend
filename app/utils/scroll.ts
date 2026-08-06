/** Fraction of the remaining distance covered per frame — a natural ease-out. */
const APPROACH_PER_FRAME = 0.18

/** Frame budget, so a target that never settles cannot animate forever. */
const MAX_FRAMES = 90

/** Nearest ancestor that scrolls `el`, or null when nothing does. */
function getScrollParent(el: Element): Element | null {
  let node = el.parentElement

  while (node) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll') return node
    node = node.parentElement
  }

  return null
}

/** How far `scroller` must move for `target` to reach its `block` alignment. */
function distanceToAlignment(target: Element, scroller: Element, block: 'center' | 'start'): number {
  const port = scroller.getBoundingClientRect()
  const rect = target.getBoundingClientRect()

  if (block === 'center') return (rect.top + rect.height / 2) - (port.top + port.height / 2)

  const scrollMargin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
  return rect.top - scrollMargin - port.top
}

/**
 * Scrolls towards `target` by a fraction of the remaining distance per frame,
 * recomputing that distance every time.
 *
 * `scrollIntoView({ behavior: 'smooth' })` animates towards an offset computed
 * once, which is the wrong one here: the segments the scroll travels over are
 * skipped by `content-visibility: auto`, so they still contribute their
 * `contain-intrinsic-size` estimate instead of their real height when the
 * animation starts, and they grow as they get rendered along the way. Re-aiming
 * every frame follows the target while it moves, and the movement stays smooth
 * because each step is a fraction of what is left.
 */
function animateScrollTo(
  target: Element,
  scroller: Element,
  block: 'center' | 'start',
  perFrame: number
): Promise<void> {
  return new Promise(resolve => {
    let cancelled = false
    const cancel = () => { cancelled = true }

    // hand the scroll back as soon as the user takes over
    scroller.addEventListener('wheel', cancel, { passive: true })
    scroller.addEventListener('touchstart', cancel, { passive: true })

    const stop = () => {
      scroller.removeEventListener('wheel', cancel)
      scroller.removeEventListener('touchstart', cancel)
      resolve()
    }

    let framesAtRest = 0

    const step = (frame: number) => {
      if (cancelled || frame >= MAX_FRAMES) return stop()

      const distance = distanceToAlignment(target, scroller, block)

      if (Math.abs(distance) <= 1) {
        // Two still frames in a row: the segments around the target have
        // finished rendering, so this really is the final position.
        if (++framesAtRest >= 2) return stop()
      }
      else {
        framesAtRest = 0

        const move = Math.min(Math.abs(distance), Math.max(Math.abs(distance) * perFrame, 1))
        const before = scroller.scrollTop
        scroller.scrollTop = before + Math.sign(distance) * move

        // the scrollport is at its end: `target` cannot be aligned any better
        if (scroller.scrollTop === before) return stop()
      }

      requestAnimationFrame(() => step(frame + 1))
    }

    requestAnimationFrame(() => step(0))
  })
}

/**
 * Scrolls `target` into view, correctly even when it sits inside a list whose
 * off-screen items are skipped by `content-visibility: auto` (the transcription
 * segments of MoleculeSpan.vue).
 *
 * A skipped item contributes its `contain-intrinsic-size` estimate instead of
 * its real height, so the offset of a target further down the list — the sum of
 * everything above it — is only an estimate until those items have been rendered
 * once. Scrolling renders whatever it passes over, which replaces the estimates
 * with real heights and moves the target, hence the frame-by-frame re-aiming of
 * `animateScrollTo`.
 */
export async function scrollSegmentIntoView(
  target: Element,
  block: 'center' | 'start' = 'center'
): Promise<void> {
  const scroller = getScrollParent(target)

  // nothing to re-aim inside of, so let the browser do the whole thing
  if (!scroller) {
    target.scrollIntoView({ block, behavior: 'smooth' })
    return
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  // `perFrame: 1` aims straight at the target each frame instead of easing
  // towards it, which is the jump-there-and-correct behaviour reduced motion asks for
  await animateScrollTo(target, scroller, block, reducedMotion ? 1 : APPROACH_PER_FRAME)
}
