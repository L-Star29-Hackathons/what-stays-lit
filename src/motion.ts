import { actions, type ID } from './content.ts'

const still = matchMedia('(prefers-reduced-motion: reduce)')
const pending = new Set<Animation>()
export function stopMotion() {
  for (const motion of pending) motion.cancel()
  pending.clear()
}

function play(
  node: Element | null,
  frames: Keyframe[],
  duration: number,
  delay = 0,
  easing = 'ease-out',
) {
  if (!node?.animate || still.matches || document.documentElement.classList.contains('keys')) return
  const motion = node.animate(frames, { duration, delay, easing, fill: 'backwards' })
  pending.add(motion)
  motion.onfinish = motion.oncancel = () => pending.delete(motion)
}

// Only energize new connections. In particular, the photo stays steady when
// the lesson connects, including during the turn back to the illustrated side.
export function energize(face: HTMLElement, routes: readonly ID[], tall: boolean, start = 0) {
  if (still.matches || document.documentElement.classList.contains('keys')) return
  // A nonzero start means the reverse has already drawn these traces.
  const reveal = start > 0
  const rear = face.id === 'rear'
  const find = (selector: string) => face.querySelector(selector)
  routes.forEach((id, i) => {
    const delay = start + 110 * i
    const shared = id === 'J'
    if (shared && rear) {
      play(
        find('.seated'),
        [
          { transform: tall ? 'rotate(-6deg) scaleX(.73)' : 'rotate(1deg) scaleY(.76)' },
          { transform: 'none' },
        ],
        255,
        delay,
        'cubic-bezier(.45,0,.22,1)',
      )
    }
    const flow = delay + (shared && rear ? 235 : 0)
    const travel = rear ? 240 : 360
    if (!reveal)
      face
        .querySelectorAll<SVGPathElement>('[data-route="' + id + '"] .trace')
        .forEach((path, index) => {
          const length = Math.ceil(path.getTotalLength()) + 1
          const trunk = shared && index === 0
          const offset = shared && !trunk ? 55 : 0
          play(
            path,
            [
              { strokeDasharray: String(length), strokeDashoffset: String(length) },
              { strokeDasharray: String(length), strokeDashoffset: '0' },
            ],
            trunk ? 55 : travel - offset,
            flow + offset,
            'linear',
          )
        })
    for (const goal of actions[id].reaches) {
      const lit = reveal ? delay : flow + travel - 60
      if (!reveal)
        play(
          find('[data-lamp="' + goal + '"] .bulb'),
          [
            { transform: 'scale(.42)', opacity: 0.35 },
            { transform: 'scale(1.16)', opacity: 1, offset: 0.63 },
            { transform: 'scale(1)', opacity: 1 },
          ],
          335,
          lit,
        )
      if (rear) continue
      if (goal === 'R')
        play(
          find('.spotter'),
          [{ transform: 'translateY(9px) rotate(7deg)' }, { transform: 'none' }],
          690,
          lit,
        )
      if (goal === 'M') {
        play(
          find('.aura'),
          [
            { transform: 'scale(.55)', opacity: 0.38 },
            { transform: 'scale(1.16)', opacity: 1 },
            { transform: 'none' },
          ],
          630,
          lit,
        )
        play(
          find('.rays'),
          [
            { transform: 'scale(.7)', opacity: 0.15 },
            { transform: 'none', opacity: 1 },
          ],
          430,
          lit + 95,
        )
      }
      if (goal === 'F')
        play(
          find('.photographer'),
          [{ transform: 'translateX(16px) rotate(6deg)' }, { transform: 'none' }],
          660,
          lit,
        )
    }
  })
}

export function openNotebook(root: HTMLElement) {
  play(
    root.querySelector('.boot'),
    [{ transform: 'translateY(-5px) rotate(5deg)' }, { transform: 'none' }],
    310,
    50,
    'ease-in',
  )
  play(
    root.querySelector('.pages'),
    [
      { opacity: 0.4, transform: 'translateY(7px)' },
      { opacity: 1, transform: 'none' },
    ],
    205,
  )
}
