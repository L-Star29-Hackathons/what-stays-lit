import { actions, ids, goals, scenes, story, type ID, type Action, type Goal } from './content.ts'
export type Day = { minutes: number; lab: boolean; laptop: boolean; family: boolean }
export const opening: Day = { minutes: 65, lab: true, laptop: true, family: true }
export const tuesday: Day = { ...opening, minutes: 20, lab: false }
export function plan(picks: readonly ID[]) {
  const selected = ids.filter((k) => picks.includes(k))
  const cost = selected.reduce((sum, k) => sum + actions[k].min, 0)
  const lights = goals.filter((g) => selected.some((k) => (actions[k] as Action).reaches.includes(g)))
  return { selected, cost, lights, key: selected.join('') }
}
export type Plan = ReturnType<typeof plan>
function available(k: ID, d: Day) {
  const need = actions[k].need
  return !need || d[need]
}
export function preview(d: Day) {
  const keep: ID[] = []
  let remaining = d.minutes
  for (const id of ['C', 'A', 'B'] as const) {
    if (available(id, d) && actions[id].min <= remaining) {
      remaining -= actions[id].min
      keep.push(id)
    }
  }
  return plan(keep)
}
// Precompute every distinct combination, keeping only one copy of each action.
const subsets = Array.from({ length: 1 << ids.length }, (_, mask) =>
  plan(ids.filter((_, i) => mask & (1 << i))),
).sort(
  (a, b) =>
    b.lights.length - a.lights.length ||
    a.cost - b.cost ||
    a.selected.length - b.selected.length ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
)
export function solve(d: Day, allowJ = true): Plan | null {
  return (
    subsets.find(
      (p) =>
        p.cost <= d.minutes &&
        (!d.family || p.selected.includes('C')) &&
        p.selected.every((k) => (allowJ || k !== 'J') && available(k, d)),
    ) ?? null
  )
}
export function compare(d: Day) {
  const uncapped = { ...d, minutes: Infinity }
  const full = (allowJ: boolean) => {
    const p = solve(uncapped, allowJ)
    return p?.lights.length === goals.length ? p.cost : null
  }
  const shared = full(true),
    separate = full(false)
  return { shared, separate, saved: shared === null || separate === null ? null : separate - shared }
}
export function reason(id: ID, d: Day, p: Plan) {
  if (p.selected.includes(id)) return 'In this plan'
  if (!available(id, d)) return actions[id].need === 'lab' ? 'Lab closed' : 'No laptop'
  const left = d.minutes - p.cost
  const gap = actions[id].min - left
  if (gap > 0) return gap + ' min short with current plan'
  return 'Available'
}
export function blocked(g: Goal, d: Day, p: Plan) {
  if (!d.minutes) return 'No time today'
  if (g === 'F') return 'No time left for a photo'
  const original = g === 'R' ? 'A' : 'B'
  if (!d.lab) return 'Lab closed'
  return reason(original, d, p).split(' with')[0]
}
// A goal can survive a change of activity. Search by total time, not by
// number of lights, and allow a shared lesson to replace individual work.
const byTime = [...subsets].sort((a, b) => a.cost - b.cost || a.selected.length - b.selected.length)
type Gap = { minutes: number; action: ID; detail: string }
export type Gaps = Partial<Record<Goal, Gap>>
function remainingGoals(d: Day, p: Plan) {
  const gaps: Gaps = {}
  for (const g of goals) {
    if (p.lights.includes(g)) continue
    const route = byTime.find(
      (candidate) =>
        (!d.family || candidate.selected.includes('C')) &&
        candidate.selected.every((k) => available(k, d)) &&
        candidate.lights.includes(g) &&
        p.lights.every((goal) => candidate.lights.includes(goal)),
    )
    if (!route) continue
    const action = route.selected.find((k) => actions[k].reaches.some((goal) => goal === g))!
    const minutes = route.cost - d.minutes
    if (minutes > 0) gaps[g] = { minutes, action, detail: story.extra(minutes, actions[action].next) }
  }
  return gaps
}
export function assessment(d: Day, patched: boolean) {
  const before = preview(d),
    best = solve(d),
    base = solve(d, false)
  const p = (patched && best) || before
  const offer = !!best && best.key !== p.key
  const withJ = !!best?.selected.includes('J')
  const { shared, separate, saved } = compare(d)
  const comparison =
    saved === null
      ? 'There’s no full plan to compare.'
      : saved
        ? story.fullPlan(separate!, shared!)
        : 'All three need ' + separate + ' min without a laptop.'
  const additions = best?.selected.filter((k) => !before.selected.includes(k)) ?? []
  const added = best?.lights.filter((g) => !before.lights.includes(g)) ?? []
  const displaced = before.lights.filter((g) => best && !best.lights.includes(g))
  const consequence = displaced.length
    ? story.trade(
        added.map((g) => scenes[g].title).join(' and '),
        displaced.map((g) => (g === 'F' ? story.photo : scenes[g].title)).join(' and '),
      )
    : ''
  const gaps = patched && best && d.minutes ? remainingGoals(d, p) : {}
  const detail = Object.values(gaps)
    .map((gap) => gap.detail)
    .join(' ')
  const repair =
    consequence && withJ
      ? story.tradeLabel
      : withJ
        ? p.lights.length === 3
          ? 'Use shared lesson'
          : story.connect
        : additions.map((k) => actions[k].name).join(' + ') || 'Use shorter plan'
  const explanation = !best
    ? story.photoGap
    : !d.minutes
      ? story.rest
      : !p.lights.length && !offer
        ? 'No step fits yet.'
        : !offer && patched
          ? 'My next steps'
          : !offer
            ? 'This plan already fits best.'
            : withJ
              ? actions.J.min + ' min · ' + actions.J.name
              : additions.map((k) => actions[k].min + ' min · ' + actions[k].name).join(' + ')
  return {
    p,
    before,
    best,
    base,
    offer,
    withJ,
    comparison,
    repair,
    explanation,
    added,
    displaced,
    consequence,
    gaps,
    detail,
  }
}
export function targets(k: ID) {
  return actions[k].reaches.map((g) => scenes[g].title).join(' + ')
}
