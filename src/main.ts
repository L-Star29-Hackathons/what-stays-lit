import { story, actions, ids, type ID } from './content.ts'
import { assessment, opening, tuesday, targets, reason, type Day, type Plan } from './planner.ts'
import { energize, openNotebook, stopMotion } from './motion.ts'
import { face, illuminate } from './board.ts'
import { shell, icon } from './ui.ts'
import { notebook } from './notebook.ts'
import { wallpaper } from './wallpaper.ts'

const el = (id: string) => document.getElementById(id)!
const input = (id: string) => el(id) as HTMLInputElement
const say = (msg: string) => {
  el('live').textContent = msg
}
history.scrollRestoration = 'manual'
document.title = story.title + ' | ' + story.subtitle
el('app').innerHTML = shell()
el('save').setAttribute('aria-label', story.save)
const previewOpening = assessment(opening, false).p.selected
const compact = matchMedia('(max-width: 790px)')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let d: Day = { ...opening },
  patched = false,
  back = false,
  initial = true,
  isTuesday = false,
  reading = false
let next = 0,
  saveVersion = 0,
  cleanSave = () => {}
let favorite: ID | undefined
let previous = 'primary'
let waiting = false
let keyboard = false
function plates() {
  el('front').innerHTML = face(compact.matches, false)
  el('rear').innerHTML = face(compact.matches, true) + '<button id="jump" hidden></button>'
  el('jump').onclick = () => (patched ? openLesson('jump') : patch())
}
function cancelTurn() {
  stopMotion()
  clearTimeout(next)
  waiting = false
}
function turn(side: boolean) {
  back = side
  el('turn').classList.toggle('turned', side)
  el('front').inert = side
  el('rear').inert = !side
  el('front').setAttribute('aria-hidden', String(side))
  el('rear').setAttribute('aria-hidden', String(!side))
  el('flip').setAttribute('aria-label', side ? 'View front of board' : 'Flip board to back')
  el('flip').querySelector('span')!.textContent = side ? 'View front' : 'Flip board'
}
const summary = (p: Plan) => p.cost + ' of ' + d.minutes + ' min · ' + p.lights.length + ' of 3 lit'
const actionNames = (p: Plan) => p.selected.map((k) => actions[k].name).join(' + ') || 'No actions'
function update(msg = '') {
  const { p, best, offer, repair, explanation, comparison, withJ, base, gaps, detail, consequence } =
    assessment(d, patched)
  const hasJ = p.selected.includes('J')
  const pinned = favorite && p.selected.includes(favorite) ? favorite : undefined
  el('jump').hidden = !(hasJ || (offer && withJ))
  el('jump').setAttribute(
    'aria-label',
    hasJ ? 'Open the lesson on the orange jumper' : 'Seat the orange jumper',
  )
  const original = !patched && !initial
  const mode = story.plans[patched ? 2 : initial ? 0 : 1]
  const status = mode + ' · ' + summary(p)
  for (const side of ['front', 'rear'])
    illuminate(el(side), p, d, side === 'rear', offer && withJ, gaps)
  turn(back)
  const primary = el('primary')
  const first = initial && !back
  el('thought').textContent = reading
    ? story.bridge
    : first
      ? pinned
        ? story.first + actions[pinned].cue
        : story.thought
      : original && isTuesday
        ? story.tuesday
        : status
  if (reading) primary.innerHTML = icon('back') + 'Back to board'
  else if (first) primary.innerHTML = '<span class="switch" aria-hidden="true"></span>' + story.hard
  else if (offer) primary.innerHTML = icon('wire') + repair
  else if (hasJ) primary.innerHTML = icon('book') + story.lesson
  else if (patched) primary.innerHTML = icon('inspect') + 'See my steps'
  else primary.innerHTML = icon('adjust') + 'Adjust day'
  primary.dataset.act = reading
    ? 'return'
    : first
      ? 'hard'
      : offer
        ? 'patch'
        : hasJ
          ? 'lesson'
          : patched
            ? 'steps'
            : 'adjust'
  el('board').hidden = reading
  el('tools').hidden = reading
  el('panels').hidden = reading
  el('lesson').hidden = !reading
  const intro = el('intro')
  intro.hidden = reading || first
  const photo = actions.C.min + ' min · ' + actions.C.cue
  const proof = original && isTuesday ? story.plans[1] + ' · ' + p.lights.length + ' of 3 lit. ' : ''
  const warning = offer ? consequence : ''
  const details =
    warning ||
    detail ||
    (offer
      ? withJ
        ? comparison
        : best
          ? 'With this change, ' + summary(best)
          : ''
      : hasJ && p.selected.includes('C')
        ? photo
        : patched
          ? comparison
          : p.lights.length
            ? actionNames(p)
            : '')
  const lead = hasJ ? actions.J.min + ' min · ' + actions.J.cue : patched ? actionNames(p) : explanation
  intro.innerHTML =
    '<strong>' +
    lead +
    '</strong> <span id="plan-detail">' +
    proof +
    details +
    '</span>' +
    (patched ? '<button id="undo">View original plan</button>' : '')
  for (const id of ['primary', 'jump', 'use']) {
    if (warning && !reading)
      el(id).setAttribute('aria-describedby', id === 'use' ? 'why' : 'plan-detail')
    else el(id).removeAttribute('aria-describedby')
  }
  if (patched) el('undo').onclick = () => restore()
  for (const k of ['lab', 'laptop', 'family'] as const) input(k).checked = d[k]
  input('minutes').value = String(d.minutes)
  input('minutes').setAttribute('aria-valuetext', d.minutes + ' minutes')
  el('total').textContent = d.minutes + ' min'
  el('plan-summary').textContent = status
  el('why').textContent =
    warning ||
    detail ||
    (offer ? explanation + ' → ' + summary(best!) : patched ? actionNames(p) : explanation)
  el('use').hidden = !offer && !patched
  el('use').textContent = patched ? 'View original plan' : repair
  el('comparison').textContent =
    comparison + (base ? ' Without the jumper today, ' + base.lights.length + ' of 3 fit.' : '')
  el('route-summary').textContent = status + '. ' + (detail ? detail + ' ' : '') + comparison
  for (const k of ids) {
    const row = el('action-' + k)
    row.querySelector('.availability')!.textContent = reason(k, d, p)
    row.classList.toggle('selected', p.selected.includes(k))
    const pin = row.querySelector<HTMLButtonElement>('[data-pin]')!
    pin.hidden = !p.selected.includes(k)
    pin.setAttribute('aria-pressed', String(pinned === k))
    pin.textContent = pinned === k ? story.pinned : story.pin
    pin.setAttribute('aria-label', pin.textContent + ' · ' + actions[k].name)
  }
  el('priority').hidden = !pinned
  el('priority').textContent = pinned ? story.first + actions[pinned].cue : ''
  el('example').textContent = hasJ ? story.lesson : story.preview
  if (msg) say([msg, status + '.', warning || (patched ? lead + ' ' + details : explanation)].join(' '))
}
function go(id: string, focus = false) {
  if (focus) el(id).focus({ preventScroll: true })
  el(id).scrollIntoView({ block: 'nearest', behavior: 'instant' })
}
function transition(toBack: boolean) {
  cancelTurn()
  const animate = !(keyboard || reduce.matches)
  if (!animate) back = toBack
  const { consequence, p, before } = assessment(d, patched)
  const addedRoutes = p.selected.filter((k) => !before.selected.includes(k))
  update(toBack ? story.tuesday : consequence || 'Plan connected.')
  if (animate && !toBack) energize(el(back ? 'rear' : 'front'), addedRoutes, compact.matches)
  if (animate && back !== toBack) {
    waiting = true
    next = window.setTimeout(
      () => {
        waiting = false
        turn(toBack)
        if (!toBack) energize(el('front'), addedRoutes, compact.matches, 240)
        say(
          [
            toBack ? 'Back of board.' : 'Front of board.',
            consequence,
            el('plan-summary').textContent + '.',
            el('intro').querySelector('strong')!.textContent,
            el('plan-detail').textContent,
          ]
            .filter(Boolean)
            .join(' '),
        )
      },
      toBack ? 600 : 650,
    )
  }
}
function discardPreview() {
  saveVersion++
  cleanSave()
  cleanSave = () => {}
  el('saved').hidden = true
  el('saved').replaceChildren()
  el('save').removeAttribute('aria-busy')
}
function patch() {
  if (!assessment(d, patched).offer) return
  patched = true
  initial = false
  discardPreview()
  transition(false)
  go('primary', true)
}
function restore() {
  cancelTurn()
  discardPreview()
  patched = false
  update('Original choices restored.')
  go('primary', true)
}
function panel(id: 'adjust' | 'inspect', force = false) {
  const name = id === 'adjust' ? 'day' : 'routes'
  const open = force || el(name).hidden
  el(name).hidden = !open
  el(id).setAttribute('aria-expanded', String(open))
  if (open) {
    if (name === 'day') go('day')
    else el('route-title').scrollIntoView({ block: 'start' })
  } else go(id, true)
}
const book = notebook(el('lesson'), say, closeLesson)
function openLesson(from: string) {
  cancelTurn()
  reading = true
  previous = from
  update('Lesson open. The plan is unchanged.')
  openNotebook(el('lesson'))
  go('lesson-title', true)
  el('lesson').scrollIntoView({ block: 'nearest' })
}
function closeLesson() {
  stopMotion()
  reading = false
  update('Back at the board.')
  go(previous, true)
}
el('list').innerHTML = ids
  .map((k) => {
    const a = actions[k]
    return (
      '<article id="action-' +
      k +
      '"><span class="wire">' +
      k +
      '</span><div><h3>' +
      a.name +
      '</h3><p>' +
      a.detail +
      '</p><small>' +
      a.min +
      ' min · ' +
      (a.need || 'paper') +
      ' · ' +
      targets(k) +
      '</small></div><span class="availability"></span>' +
      '<div class="row-actions"><button data-pin="' +
      k +
      '" hidden></button>' +
      (k === 'J' ? '<button class="outline" id="example"></button>' : '') +
      '</div></article>'
    )
  })
  .join('')
el('list')
  .querySelectorAll<HTMLButtonElement>('[data-pin]')
  .forEach((button) => {
    button.onclick = () => {
      const id = button.dataset.pin as ID
      favorite = favorite === id ? undefined : id
      discardPreview()
      update(favorite ? story.first + actions[id].cue : story.unpin)
    }
  })
el('skip').onclick = () => go(reading ? 'lesson-title' : 'board', true)
el('example').onclick = () => openLesson('example')
el('primary').onclick = () => {
  switch (el('primary').dataset.act) {
    case 'hard':
      d = { ...tuesday }
      initial = false
      isTuesday = true
      discardPreview()
      transition(true)
      break
    case 'patch':
      patch()
      break
    case 'lesson':
      openLesson('primary')
      break
    case 'return':
      closeLesson()
      break
    case 'steps':
      panel('inspect', true)
      go('route-title', true)
      break
    default:
      panel('adjust', true)
      go('minutes', true)
  }
}
el('flip').onclick = () => {
  cancelTurn()
  back = !back
  update(back ? 'Back of board.' : 'Front of board.')
  go('board')
}
el('adjust').onclick = () => panel('adjust')
el('inspect').onclick = () => panel('inspect')
el('use').onclick = () => (patched ? restore() : patch())
document
  .querySelectorAll<HTMLButtonElement>('[data-close]')
  .forEach((b) => (b.onclick = () => panel(b.dataset.close as 'adjust' | 'inspect')))
el('day').oninput = () => {
  cancelTurn()
  discardPreview()
  d = {
    minutes: +input('minutes').value,
    lab: input('lab').checked,
    laptop: input('laptop').checked,
    family: input('family').checked,
  }
  initial = patched = isTuesday = false
  update('Day adjusted.')
}
el('reset').onclick = () => {
  cancelTurn()
  discardPreview()
  d = { ...opening }
  initial = true
  patched = back = reading = isTuesday = false
  favorite = undefined
  book.reset()
  for (const id of ['adjust', 'inspect'])
    if (el(id).getAttribute('aria-expanded') === 'true') panel(id as 'adjust' | 'inspect')
  update('Board reset.')
  energize(el('front'), previewOpening, compact.matches)
  el('reset').focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
el('save').onclick = async () => {
  discardPreview()
  const ticket = saveVersion
  const snapshot = assessment(d, patched).p
  el('save').setAttribute('aria-busy', 'true')
  say('Preparing wallpaper…')
  try {
    const download = await wallpaper(snapshot, favorite)
    if (ticket !== saveVersion) {
      download.release()
      return
    }
    cleanSave = download.release
    const saved = el('saved')
    saved.hidden = false
    saved.innerHTML =
      '<div class="panel-head"><h2>' +
      story.saved +
      '</h2><button id="dismiss" aria-label="Close wallpaper">' +
      icon('close') +
      '</button></div><p>Save the image below if your browser didn’t download it.</p>'
    saved.append(download.link, download.image)
    el('dismiss').onclick = () => {
      discardPreview()
      go('save', true)
    }
    say(story.saved + '. ' + download.link.textContent)
    if ('download' in download.link) download.link.click()
    else go('saved')
  } catch {
    if (ticket === saveVersion) {
      el('saved').hidden = false
      el('saved').textContent = 'Couldn’t create the wallpaper. Try saving again in another browser.'
      say(el('saved').textContent!)
      go('saved')
    }
  } finally {
    if (ticket === saveVersion) el('save').removeAttribute('aria-busy')
  }
}
document.addEventListener('keydown', (e) => {
  if (!keyboard) stopMotion()
  keyboard = true
  document.documentElement.classList.add('keys')
  if (e.key === 'Escape') {
    if (!el('saved').hidden) {
      discardPreview()
      go('save', true)
    } else if (reading) closeLesson()
    else if (!el('routes').hidden) panel('inspect')
    else if (!el('day').hidden) panel('adjust')
  }
})
document.addEventListener('pointerdown', () => {
  keyboard = false
  document.documentElement.classList.remove('keys')
})
window.addEventListener('resize', () => {
  if (waiting) {
    cancelTurn()
    turn(!patched)
  }
})
compact.onchange = () => {
  stopMotion()
  plates()
  update()
}
reduce.onchange = () => {
  stopMotion()
  if (waiting) {
    cancelTurn()
    turn(!patched)
  }
}
plates()
update()
energize(el('front'), previewOpening, compact.matches)
