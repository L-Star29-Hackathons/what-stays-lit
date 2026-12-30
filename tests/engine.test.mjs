import test from 'node:test'
import assert from 'node:assert/strict'
import { assessment, compare, opening, plan, preview, reason, solve, tuesday } from '../src/planner.ts'
import { trace } from '../src/trace.ts'
import { layout } from '../src/geometry.ts'
import { lesson, actions } from '../src/content.ts'

test('Opening, hard Tuesday, alternate days, family trade and no spurious repair', () => {
  assert.deepEqual(preview(opening), plan(['A', 'B', 'C']))
  assert.equal(preview(opening).cost, 65)
  assert.equal(preview({ ...opening, minutes: 30 }).key, 'BC')
  assert.equal(preview(tuesday).key, 'C')
  assert.equal(assessment(tuesday, false).repair, 'Connect both')
  assert.deepEqual(assessment(tuesday, true).p, {
    key: 'CJ',
    cost: 20,
    selected: ['C', 'J'],
    lights: ['R', 'M', 'F'],
  })
  assert.equal(plan(['J', 'J']).cost, 15)
  assert.equal(solve(tuesday, false).key, 'CD')
  assert.deepEqual(compare(tuesday), { separate: 25, shared: 20, saved: 5 })
  for (const [minutes, laptop, family, key, cost] of [
    [20, false, true, 'CD', 15],
    [25, false, true, 'CDE', 25],
    [15, true, true, 'CD', 15],
    [15, true, false, 'J', 15],
    [5, false, true, 'C', 5],
    [0, false, false, '', 0],
  ]) {
    const d = { ...tuesday, minutes, laptop, family },
      p = solve(d)
    assert.equal(p.key, key)
    assert.equal(p.cost, cost)
    assert.equal(assessment(d, true).offer, false)
    if (minutes === 5) assert.equal(assessment(d, false).offer, false)
  }
  assert.equal(solve({ ...opening, minutes: 0 }), null)
  assert.match(assessment({ ...opening, minutes: 0 }, false).explanation, /5 more minutes/)
})

// Independent dynamic program. A state holds the cheapest way to attain a mask.
// F is bit 4 and only C can reach it. No production utilities are reused.
const count = (mask) => mask.toString(2).replaceAll('0', '').length
const rank = (a, b) =>
  count(b.m) - count(a.m) || a.t - b.t || a.k.length - b.k.length || a.k.localeCompare(b.k)
function table(d, j) {
  const map = new Map([[0, { k: '', t: 0, m: 0 }]])
  for (const [k, t, m, available] of [
    ['A', 35, 1, d.lab],
    ['B', 25, 2, d.lab],
    ['C', 5, 4, true],
    ['D', 10, 1, true],
    ['E', 10, 2, true],
    ['J', 15, 3, j && d.laptop],
  ]) {
    if (!available) continue
    for (const prev of [...map.values()]) {
      const entry = { k: prev.k + k, t: prev.t + t, m: prev.m | m }
      if (!map.has(entry.m) || rank(entry, map.get(entry.m)) < 0) map.set(entry.m, entry)
    }
  }
  return [...map.values()].filter((s) => !d.family || s.m & 4).sort(rank)
}
test('All 152 settings match a goal-mask table, with and without J', () => {
  let runs = 0
  for (const lab of [false, true])
    for (const laptop of [false, true])
      for (const family of [false, true]) {
        const last = [0, 0]
        for (let minutes = 0; minutes <= 90; minutes += 5) {
          runs++
          const d = { lab, laptop, family, minutes }
          const { p, offer, best, explanation } = assessment(d, false)
          assert.equal(offer, !!best && p.key !== best.key)
          assert.ok(explanation)
          const expectedPreview =
            lab && minutes >= 65
              ? 'ABC'
              : lab && minutes >= 40
                ? 'AC'
                : lab && minutes >= 30
                  ? 'BC'
                  : minutes >= 5
                    ? 'C'
                    : ''
          assert.equal(p.key, expectedPreview)
          const expectedMask =
            (minutes >= 5 ? 4 : 0) |
            (expectedPreview.includes('A') ? 1 : 0) |
            (expectedPreview.includes('B') ? 2 : 0)
          const allowed = table(d, true)
          const current = allowed.find((opt) => opt.t <= minutes)
          const applied = assessment(d, true)
          const names = ['R', 'M', 'F']
          const goalsFor = (mask) => names.filter((_, i) => mask & (1 << i))
          assert.deepEqual(applied.added, goalsFor((current?.m ?? 0) & ~expectedMask))
          assert.deepEqual(applied.displaced, goalsFor(expectedMask & ~(current?.m ?? 0)))
          assert.deepEqual(assessment(d, false).gaps, {})
          if (minutes === 15 && laptop && !family) {
            assert.match(applied.consequence, /Robotics and Mentoring.*family photo waits/)
            assert.match(assessment(d, false).repair, /15-min lesson/)
          } else assert.equal(applied.consequence, '')
          for (const [i, goal] of names.entries()) {
            const gap = applied.gaps[goal]
            if (!minutes || current.m & (1 << i)) {
              assert.equal(gap, undefined)
              continue
            }
            const keep = current.m | (1 << i)
            const extension = allowed
              .filter((opt) => (opt.m & keep) === keep)
              .sort((a, b) => a.t - b.t)[0]
            const action = [...extension.k].find((k) => ['ADJ', 'BEJ', 'C'][i].includes(k))
            assert.equal(gap.minutes, extension.t - minutes)
            assert.equal(gap.action, action)
            assert.match(gap.detail, new RegExp('With ' + (extension.t - minutes) + ' more minutes'))
            assert.match(
              gap.detail,
              { C: /family photo/, D: /sketch a step/, E: /LED activity on paper/, J: /shared lesson/ }[
                action
              ],
            )
          }
          assert.ok(p.cost <= minutes)
          assert.equal(p.selected.includes('C'), minutes >= 5)
          for (const j of [0, 1]) {
            const options = table(d, j)
            const ref = options.find((s) => s.t <= minutes)
            const result = solve(d, !!j)
            const all = options.find((s) => s.m === 7)
            assert.equal(j ? compare(d).shared : compare(d).separate, all?.t ?? null)
            if (!ref) {
              assert.equal(result, null)
              assert.ok(family && minutes === 0)
              assert.match(explanation, /5 more/)
              continue
            }
            assert.equal(result.key, ref.k)
            assert.equal(result.cost, ref.t)
            assert.equal(result.lights.length, count(ref.m))
            assert.deepEqual(
              result.lights,
              ['R', 'M', 'F'].filter((_, i) => ref.m & (1 << i)),
            )
            if (family) assert.ok(result.selected.includes('C'))
            assert.ok(result.lights.length >= last[j])
            last[j] = result.lights.length
            for (const [k, a] of Object.entries(actions)) {
              const why = reason(k, d, result)
              if (result.key.includes(k)) assert.equal(why, 'In this plan')
              else if (a.need && !d[a.need])
                assert.equal(why, a.need === 'lab' ? 'Lab closed' : 'No laptop')
              else if (result.cost + a.min > minutes) assert.match(why, /short/)
              else assert.equal(why, 'Available')
            }
          }
        }
      }
  assert.equal(runs, 152)
})

test('Mirrored hole, key, pin and wire coordinates for wide and tall boards', () => {
  for (const tall of [true, false]) {
    const f = layout(tall, false),
      b = layout(tall, true)
    const mirror = ([x, y]) => [f.w - x, y]
    assert.deepEqual(b.holes, f.holes.map(mirror))
    assert.deepEqual(b.edge, f.edge.map(mirror))
    for (const [k, pt] of Object.entries(f.pins)) assert.deepEqual(b.pins[k], mirror(pt))
    for (const [i, w] of f.wires.entries()) {
      assert.deepEqual(b.wires[i].path, w.path.map(mirror))
      assert.deepEqual(w.path[0], f.pins[w.from])
      assert.deepEqual(w.path.at(-1), f.pins[w.to])
    }
    for (const [k, a] of Object.entries(actions)) {
      assert.deepEqual(
        f.wires.filter((w) => w.id === k && w.to !== 'fork').map((w) => w.to),
        a.reaches,
      )
    }
  }
})
test('Two switch examples, flat and edited signals, all 256 eight-bit streams', () => {
  assert.deepEqual(trace(lesson.samples), {
    filtered: [0, 0, 0, 0, 1, 1, 1, 0],
    rawRises: [2, 4],
    cleanRises: [5],
  })
  assert.deepEqual(trace(lesson.pair).cleanRises, [3, 7])
  assert.equal(trace([0, 0, 0]).rawRises.length, 0)
  assert.deepEqual(trace([1, 1, 1]).cleanRises, [2])
  for (let n = 0; n < 256; n++) {
    const bits = n.toString(2).padStart(8, '0')
    const expected = [...bits].map((_, i) => {
      const prefix = bits.slice(0, i + 1)
      return Number(prefix.lastIndexOf('11') > prefix.lastIndexOf('00'))
    })
    const result = trace([...bits].map(Number))
    assert.deepEqual(result.filtered, expected)
    assert.equal(result.cleanRises.length, ('0' + expected.join('')).split('01').length - 1)
    assert.equal(result.rawRises.length, ('0' + bits).split('01').length - 1)
  }
})
