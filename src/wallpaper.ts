import { actions, goals, scenes, story, type ID } from './content.ts'
import { face } from './board.ts'
import type { Plan } from './planner.ts'

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function wrap(s: string, n: number) {
  const lines: string[] = []
  for (const word of s.split(' ')) {
    if (!lines.length || lines.at(-1)!.length + 1 + word.length > n) lines.push(word)
    else lines[lines.length - 1] += ' ' + word
  }
  return lines
}
// Build an independent portrait. Only trusted local SVG and escaped static copy enter the image.
export function portrait(p: Plan, favorite?: ID) {
  const doc = new DOMParser().parseFromString(
    face(true, false)
      .split('<div class="caption"')[0]
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '),
    'image/svg+xml',
  )
  const svg = doc.documentElement
  if (svg.localName !== 'svg') throw new Error('Cannot read board artwork')
  // Keep the signature on the interactive board only.
  svg.querySelectorAll('text').forEach((n) => {
    if (n.textContent?.includes(story.owner)) n.remove()
  })
  svg.setAttribute('width', '972')
  svg.setAttribute('height', '1377')
  svg.setAttribute('x', '54')
  svg.setAttribute('y', '438')
  svg.setAttribute('font-family', 'monospace')
  svg.querySelectorAll('[data-route]').forEach((r) => {
    const live = p.selected.some((k) => k === r.getAttribute('data-route'))
    if (r.classList.contains('front-link')) {
      if (!live) r.remove()
      return
    }
    const path = r.querySelector('.trace')!
    path.setAttribute('stroke', live ? '#ffcb6b' : '#927542')
    path.setAttribute('stroke-width', live ? '2.5' : '1.4')
    if (!live) path.setAttribute('stroke-dasharray', '4 3')
  })
  const text = (
    x: number,
    y: number,
    s: string,
    size: number,
    color: string,
    bold = false,
    serif = false,
  ) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    color +
    '" font-family="' +
    (serif ? 'Georgia,serif' : 'Arial,sans-serif') +
    '" font-size="' +
    size +
    '" font-weight="' +
    (bold ? 700 : 400) +
    '">' +
    escape(s) +
    '</text>'
  const lines = goals
    .map((g, i) => {
      const k = p.selected.find((id) => actions[id].reaches.some((target) => target === g))
      const y = 438 + (60 + 158 * i) * 2.7
      if (!k) {
        svg.querySelector('[data-lamp="' + g + '"] .bulb')!.remove()
        svg.querySelector('[data-scene="' + g + '"]')!.setAttribute('opacity', '.54')
      }
      const cue = k === 'J' ? story.lessonCard[g as 'R' | 'M'] : k ? actions[k].cue : scenes[g].hope
      const status =
        k === favorite && k && !(k === 'J' && g === 'M')
          ? 'First / ' + actions[k].min + ' min'
          : k === 'J'
            ? g === 'M'
              ? 'Same 15 min'
              : '15 min together'
            : k
              ? actions[k].min + ' min'
              : 'For another day'
      return (
        text(617, y, scenes[g].title, 50, '#fff8db', true, true) +
        text(559, y + 60, status, 35, '#ffcf7c', true) +
        wrap(cue, 19)
          .map((l, j) => text(559, y + 118 + j * 46, l, 38, '#fff8e8'))
          .join('')
      )
    })
    .join('')
  const subtitle = p.cost
    ? p.cost + ' min  /  ' + (p.selected.includes('J') ? story.goal : 'My next steps')
    : story.rest
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">' +
    '<rect width="1080" height="1920" fill="#f7f3e4"/>' +
    text(55, 337, story.title, 94, '#173d30', true, true) +
    text(865, 337, story.year, 65, '#173d30', true, true) +
    text(60, 400, subtitle, 39, '#37533e') +
    new XMLSerializer().serializeToString(svg) +
    lines +
    '</svg>'
  )
}
export async function wallpaper(p: Plan, favorite?: ID) {
  const source = portrait(p, favorite)
  const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }))
  const image = new Image(1080, 1920)
  image.alt = 'Current 2027 board and next steps, formatted for a phone lock screen'
  let src = url,
    ext = 'svg'
  try {
    await document.fonts.ready
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1920
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable')
    context.drawImage(image, 0, 0)
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'))
    if (!blob || !blob.size || blob.type !== 'image/png') throw new Error('PNG unavailable')
    src = URL.createObjectURL(blob)
    image.src = src
    await image.decode()
    if (image.naturalWidth !== 1080 || image.naturalHeight !== 1920) throw new Error('Invalid PNG')
    ext = 'png'
    URL.revokeObjectURL(url)
  } catch {
    if (src !== url) URL.revokeObjectURL(src)
    src = url
    image.src = url
  }
  const link = document.createElement('a')
  link.href = src
  link.download = 'what-stays-lit-2027.' + ext
  link.textContent = 'Download ' + ext.toUpperCase() + ' wallpaper'
  return { image, link, release: () => URL.revokeObjectURL(src) }
}
