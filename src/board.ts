import robot from './robot.svg?raw'
import mentor from './mentor.svg?raw'
import family from './family.svg?raw'
import { actions, goals, ids, scenes, story, type ID, type Goal } from './content.ts'
import { layout, type Layout, type Point } from './geometry.ts'
import { blocked, type Gaps, type Day, type Plan } from './planner.ts'

const pictures = { R: robot, M: mentor, F: family }
export const art = (g: Goal, prefix: string, x: number, y: number, w: number, h: number) =>
  pictures[g]
    .replace(/id="|url\(#|href="#/g, (v) => v + prefix + g)
    .replace(
      'width="480" height="360"',
      'x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        w +
        '" height="' +
        h +
        '" preserveAspectRatio="xMidYMid slice" overflow="hidden"',
    )
const repeat = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
function copper(p: string, id: ID) {
  return (
    '<g data-route="' +
    id +
    '"><path stroke="#102e24" stroke-width="7" d="' +
    p +
    '"/><path class="trace" d="' +
    p +
    '"/></g>'
  )
}
function jumper(b: Layout) {
  const [x, y] = b.pins.J,
    [a, c] = b.pins.socket
  const d = b.tall
    ? 'M' + x + ' ' + y + 'c-20 -17 -51 24 -87 13'
    : 'M' + x + ' ' + y + 'c51 30 -74 124 -3 174'
  const end = b.tall ? [x - 87, y + 13] : [x - 3, y + 174]
  function cable(active: boolean) {
    const p = active
      ? b.tall
        ? 'M' +
          x +
          ' ' +
          y +
          'C' +
          (x - 42) +
          ' ' +
          (y + 27) +
          ' ' +
          (a + 33) +
          ' ' +
          (c - 17) +
          ' ' +
          a +
          ' ' +
          c
        : 'M' + x + ' ' + y + 'C' + (x + 69) + ' 114 ' + (x - 70) + ' 213 ' + a + ' ' + c
      : d
    const [ex, ey] = active ? [a, c] : end
    return (
      '<g class="' +
      (active ? 'seated' : 'loose') +
      '" style="transform-origin:' +
      x +
      'px ' +
      y +
      'px"><path d="' +
      p +
      '" transform="translate(3 5)" stroke="#081a17" stroke-width="15" opacity=".62"/>' +
      '<path d="' +
      p +
      '" stroke="#773219" stroke-width="14"/><path d="' +
      p +
      '" stroke="#fa641b" stroke-width="11"/><path d="' +
      p +
      '" stroke="#ffa456" transform="translate(-2 -2)" stroke-width="3"/>' +
      '<g transform="translate(' +
      ex +
      ' ' +
      ey +
      ') rotate(' +
      (b.tall ? 93 : -38) +
      ')">' +
      (active ? '' : '<path d="M0 0v19" stroke="#ffda88" stroke-width="5"/>') +
      '<rect x="-8" y="-13" width="16" height="19" rx="4" fill="#202325" stroke="#111e1b"/><path d="M-4-10V2M4-10V2" stroke="#55594c" stroke-width="2"/></g></g>'
    )
  }
  return '<g class="jumper" fill="none" stroke-linecap="round">' + cable(false) + cable(true) + '</g>'
}
// The front shows the portion of the shared route between the two through-holes.
export function frontLink(b: Layout) {
  const [x, y] = b.pins.J,
    [a, c] = b.pins.socket
  return (
    '<g class="front-link" data-route="J"><path d="M' +
    x +
    ' ' +
    y +
    'L' +
    a +
    ' ' +
    c +
    '" stroke="#723514" stroke-width="8"/><path d="M' +
    x +
    ' ' +
    y +
    'L' +
    a +
    ' ' +
    c +
    '" stroke="#ff8433" stroke-width="5"/>' +
    [b.pins.J, b.pins.socket]
      .map(([u, v]) => '<circle cx="' + u + '" cy="' + v + '" r="4" fill="#ffad52"/>')
      .join('') +
    '</g>'
  )
}
function hardware(b: Layout, prefix: string) {
  const { tall, back, pins } = b
  const metallic = 'url(#' + prefix + 'metal)'
  function label(x: number, y: number, txt: string, size = 12) {
    return (
      '<text text-anchor="middle" x="' +
      x +
      '" y="' +
      y +
      '" font-size="' +
      size +
      '" fill="#dedcb5">' +
      txt +
      '</text>'
    )
  }
  function pin([x, y]: Point, r: number) {
    return (
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" fill="' +
      metallic +
      '" stroke="#112e25" stroke-width="1.5"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r * 0.4 +
      '" fill="#102820"/>'
    )
  }
  function lamp(g: Goal) {
    const [x, y] = pins[g],
      r = tall ? 8 : 13
    return (
      '<g data-lamp="' +
      g +
      '" transform="translate(' +
      x +
      ' ' +
      y +
      ')">' +
      '<circle r="' +
      (r + 4) +
      '" fill="#102a23" stroke="#bca675"/><circle r="' +
      (r + 1) +
      '" fill="' +
      metallic +
      '"/>' +
      '<circle r="' +
      r +
      '" fill="url(#' +
      prefix +
      'hatch)" stroke="#273e34"/>' +
      '<g class="bulb"><circle r="' +
      r * 3.2 +
      '" fill="url(#' +
      prefix +
      'halo)"/><circle r="' +
      r * 0.88 +
      '" fill="url(#' +
      prefix +
      'light)"/><ellipse cx="-2" cy="-3" rx="' +
      r * 0.43 +
      '" ry="' +
      r * 0.3 +
      '" fill="#fffce4"/></g></g>'
    )
  }
  const path = 'M' + b.edge.join('L') + 'Z'
  const def =
    '<defs>' +
    '<linearGradient id="' +
    prefix +
    'mask" x2=".25" y2="1"><stop stop-color="#235744"/><stop offset=".6" stop-color="#154637"/><stop offset="1" stop-color="#103a30"/></linearGradient>' +
    '<linearGradient id="' +
    prefix +
    'metal" x2=".25" y2="1"><stop stop-color="#ffedac"/><stop offset=".43" stop-color="#d49144"/><stop offset=".85" stop-color="#ffdf83"/><stop offset="1" stop-color="#ac652a"/></linearGradient>' +
    '<radialGradient id="' +
    prefix +
    'halo"><stop stop-color="#ffc33d" stop-opacity=".86"/><stop offset="1" stop-color="#ffa421" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="' +
    prefix +
    'light" cx=".37" cy=".36" r=".62"><stop stop-color="#fffef0"/><stop offset=".52" stop-color="#fff79d"/><stop offset=".9" stop-color="#ffb327"/><stop offset="1" stop-color="#d37610"/></radialGradient>' +
    '<pattern id="' +
    prefix +
    'hatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(35)"><rect width="5" height="5" fill="#193b34"/><path d="M0 0V5" stroke="#b2baa1" stroke-width="3"/></pattern>' +
    '</defs>'
  const outline =
    '<path d="' +
    path +
    '" fill="#102a21" stroke="#102a21" stroke-width="2" transform="translate(0 4)"/><path d="' +
    path +
    '" fill="url(#' +
    prefix +
    'mask)" stroke="#0e3023" stroke-width="2"/><path d="' +
    path +
    '" fill="none" stroke="#ffffd2" stroke-opacity=".32" transform="translate(1 1)"/>'
  const holes = b.holes
    .map(
      ([x, y]) =>
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')"><circle r="13" fill="#152f23" stroke="#a9b292"/><circle r="11.7" fill="' +
        metallic +
        '"/><circle r="7.6" fill="#112820"/><ellipse cy="1.6" rx="7" ry="5.9" fill="#d3cfb8"/></g>',
    )
    .join('')
  const edges = tall
    ? repeat(
        3,
        (i) =>
          '<path d="M10 ' + (58 + i * 158) + 'v83l10 10" stroke="#91bb8b" opacity=".46" fill="none"/>',
      ) +
      repeat(
        8,
        (i) =>
          '<rect x="' +
          (146 + i * 9) +
          '" y="497" width="6" height="13" rx="1" fill="' +
          metallic +
          '"/>',
      )
    : '<g transform="' +
      (back ? 'translate(1200 0) scale(-1 1)' : '') +
      '">' +
      repeat(
        3,
        (i) =>
          '<g transform="translate(' +
          380 * i +
          ' 0)">' +
          repeat(
            3,
            (k) =>
              '<path d="M' +
              (245 + k * 30) +
              ' 15v4l' +
              (16 - k * 4) +
              ' ' +
              (16 - k * 4) +
              'H380" fill="none" stroke="#c89e56" stroke-opacity=".64" stroke-width="1.7"/>' +
              pin([245 + k * 30, 15], 4),
          ) +
          repeat(4, (k) => pin([346 + k * 12, 16], 3.3)) +
          '<path d="M45 439h255l17 17h58M45 447h244l17 17h69M53 432h255l17 16h50" transform="translate(0 11)" fill="none" stroke="#508069" stroke-width="1.8"/>' +
          repeat(3, (k) => pin([375, 459 + k * 8], 3.8)) +
          '</g>',
      ) +
      repeat(3, (i) =>
        repeat(
          2,
          (k) =>
            '<path d="M' +
            (399 + i * 380 + k * 8) +
            ' 372v49l-17 17h-30" stroke="#72967a" stroke-width="1.5" fill="none"/>' +
            pin([352, 438 + k * 4], 3),
        ),
      ) +
      repeat(
        12,
        (i) =>
          '<rect x="' +
          (528 + i * 12) +
          '" y="469" width="9" height="21" rx="1.5" fill="' +
          metallic +
          '" stroke="#203826"/>',
      ) +
      '</g>'
  const lines =
    '<g fill="none" stroke-linejoin="round" stroke-linecap="round">' +
    b.wires.map((r) => copper('M' + r.path.join('L'), r.id)).join('') +
    '</g>'
  const sockets = ids
    .map((id) => {
      const [x, y] = pins[id],
        r = tall ? 5 : 7
      if (id === 'J')
        return (
          pin(pins.J, tall ? 7 : 8) +
          pin(pins.socket, tall ? 7 : 8) +
          label(x + (tall ? (back ? 15 : -15) : 0), y - (tall ? -4 : 16), 'J') +
          pin(pins.fork, tall ? 3.5 : 5)
        )
      return pin(pins[id], r) + label(x + (back ? -1 : 1) * (tall ? 12 : 17), y + 4, id, tall ? 10 : 13)
    })
    .join('')
  return (
    def +
    outline +
    edges +
    lines +
    sockets +
    (tall ? b.holes.map(([x, y]) => pin([x, y], 8)).join('') : holes) +
    (back ? jumper(b) : frontLink(b)) +
    goals.map(lamp).join('') +
    (back
      ? ''
      : label(tall ? 268 : 898, tall ? 501 : 477, story.owner + ' / ' + story.year, tall ? 10 : 13))
  )
}
export function face(tall: boolean, back: boolean) {
  const b = layout(tall, back),
    prefix = back ? 'rear' : 'front'
  const pictures = goals
    .map((g) => {
      const [x, y, w, h] = b.art[g],
        clip = prefix + g + 'cut'
      const border =
        'x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (tall ? 6 : 10) + '"'
      return (
        '<clipPath id="' +
        clip +
        '"><rect ' +
        border +
        '/></clipPath>' +
        '<rect ' +
        border +
        ' fill="#16302b" stroke="#071c16" stroke-width="7"/>' +
        '<g clip-path="url(#' +
        clip +
        ')"><g class="scene" data-scene="' +
        g +
        '">' +
        art(g, prefix, x, y, w, h) +
        '</g></g>' +
        '<rect ' +
        border +
        ' fill="none" stroke="#ffe0a0" stroke-opacity=".82" stroke-width="' +
        (tall ? 1.3 : 2) +
        '"/>'
      )
    })
    .join('')
  return (
    '<svg aria-hidden="true" class="plate" viewBox="0 0 ' +
    b.w +
    ' ' +
    b.h +
    '">' +
    hardware(b, prefix) +
    pictures +
    '</svg>' +
    goals
      .map(
        (g, i) =>
          '<div class="caption" data-goal="' +
          g +
          '" style="--i:' +
          i +
          '">' +
          '<h2>' +
          scenes[g].title +
          '</h2><p></p><span class="reason"></span><span class="visually-hidden">' +
          scenes[g].alt +
          '</span></div>',
      )
      .join('')
  )
}
export function illuminate(
  root: HTMLElement,
  p: Plan,
  d: Day,
  back: boolean,
  ready: boolean,
  gaps: Gaps,
) {
  const patched = p.selected.includes('J')
  root.classList.toggle('connected', patched)
  root.classList.toggle('ready', ready)
  root
    .querySelectorAll<SVGGElement>('[data-route]')
    .forEach((el) => el.classList.toggle('active', p.selected.includes(el.dataset.route as ID)))
  for (const g of goals) {
    const lit = p.lights.includes(g)
    root
      .querySelectorAll('[data-lamp="' + g + '"],[data-scene="' + g + '"]')
      .forEach((el) => el.classList.toggle('lit', lit))
    const caption = root.querySelector<HTMLElement>('[data-goal="' + g + '"]')!
    const route = p.selected.find((k) => actions[k].reaches.some((target) => target === g))
    const original = ({ R: 'A', M: 'B', F: 'C' } as const)[g]
    const gap = gaps[g]
    const action = route || gap?.action || original
    const short = action === 'J' ? 'Shared lesson' : actions[action].name
    caption.querySelector('p')!.textContent = back
      ? action + ' / ' + short + ' · ' + actions[action].min + ' min'
      : scenes[g].hope
    const state = caption.querySelector('.reason')!
    state.textContent = lit
      ? back
        ? action === 'J'
          ? 'Counted once'
          : 'Connected'
        : 'Next step ready'
      : gap
        ? back
          ? 'Alternative'
          : story.more(gap.minutes)
        : blocked(g, d, p)
    state.classList.toggle('visually-hidden', lit && !back)
    caption.classList.toggle('dim', !lit)
  }
}
