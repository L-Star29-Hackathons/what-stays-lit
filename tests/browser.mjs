import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { readFile, writeFile } from 'node:fs/promises'
import { AxeBuilder } from '@axe-core/playwright'
import { fixture } from './fixture.mjs'
const { page: p, browser, shot, url, errors, close } = await fixture()
const click = (id) => p.locator('#' + id).click()
const content = (id) => p.locator('#' + id).innerText()
const resize = (width, height) => p.setViewportSize({ width, height })
const expectActive = async (key) => {
  const state = await p.evaluate(() => ({
    routes: [
      ...new Set(Array.from(document.querySelectorAll('#front .active'), (n) => n.dataset.route)),
    ]
      .sort()
      .join(''),
    on: document.querySelectorAll('#front .lit[data-lamp]').length,
    back: document.querySelectorAll('#rear .lit[data-lamp]').length,
    status: document.getElementById('plan-summary').textContent,
  }))
  assert.equal(state.routes, key)
  assert.equal(state.on, state.back)
  assert.match(state.status, new RegExp(state.on + ' of 3 lit'))
}
const waitFace = async (back) => {
  await p.waitForFunction(
    (value) => document.querySelector('#turn').classList.contains('turned') === value,
    back,
  )
  await p.evaluate(() =>
    Promise.all(
      document
        .getElementById('turn')
        .getAnimations()
        .map((a) => a.finished.catch(() => {})),
    ),
  )
}
const press = (key) => p.keyboard.press(key)
const budget = async (v) => {
  await p.focus('#minutes')
  await press('Home')
  for (let i = 0; i < v / 5; i++) await press('ArrowRight')
  assert.equal(await p.inputValue('#minutes'), String(v))
}
const checkWidth = async () => {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const small = await p.evaluate(() =>
    [...document.querySelectorAll('button:not([hidden]),.check,input')]
      .filter((b) => b.offsetHeight > 0 && (b.offsetWidth < 44 || b.offsetHeight < 44))
      .map((b) => b.id + ':' + b.offsetWidth + 'x' + b.offsetHeight),
  )
  assert.deepEqual(small, [])
}
const findings = []
async function audit(name) {
  if (process.env.TEST_WEBKIT) return
  const { violations } = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  for (const v of violations)
    findings.push([name, v.id, v.nodes.map((n) => [n.target, n.failureSummary])])
}
async function exportFile(name, ext = 'png') {
  const download = p.waitForEvent('download')
  await click('save')
  const item = await download
  assert.equal(item.suggestedFilename(), 'what-stays-lit-2027.' + ext)
  const filename = '.test-artifacts/' + name + '.' + ext
  await item.saveAs(filename)
  const bytes = await readFile(filename)
  if (ext === 'png') {
    assert.equal(bytes.readUInt32BE(16), 1080)
    assert.equal(bytes.readUInt32BE(20), 1920)
    assert.ok(bytes.length > 50000)
  } else {
    const raw = bytes.toString()
    assert.match(raw, /width="1080"/)
    assert.doesNotMatch(raw, /foreignObject|<button|<script|href="http|\bundefined\b/i)
  }
  const img = p.locator('#saved img')
  await img.evaluate((n) => n.decode())
  assert.deepEqual(await img.evaluate((n) => [n.naturalWidth, n.naturalHeight]), [1080, 1920])
  await img.screenshot({ path: '.test-artifacts/' + name + '-small.png' })
  await click('dismiss')
}
try {
  console.log('Testing', url, browser.version())
  let transfer, cold
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1280, 720],
    [360, 800],
    [320, 640],
    [640, 360],
    [768, 1024],
    [820, 1180],
    [1024, 768],
  ]) {
    await resize(width, height)
    const start = performance.now()
    await p.goto(url)
    await p.evaluate(() => document.fonts.ready)
    await expectActive('ABC')
    assert.match(await content('thought'), /step back and when to step into the frame/)
    await checkWidth()
    if (width === 1440) {
      transfer = await p.evaluate(() =>
        [
          ...performance.getEntriesByType('navigation'),
          ...performance.getEntriesByType('resource'),
        ].reduce((n, e) => n + e.transferSize, 0),
      )
      assert.ok(transfer < 2000000)
    }
    if (width === 1440 || width === 390) {
      await click('primary')
      await expectActive('C')
      await waitFace(true)
      for (const g of ['R', 'M'])
        assert.equal(await content('rear [data-goal=' + g + '] .reason'), 'Lab closed')
      assert.match(await content('intro'), /25 min separately or 20 min/)
      await click(width === 390 ? 'jump' : 'primary')
      await waitFace(false)
      await expectActive('CJ')
      assert.match(await content('intro'), /15 min .*One step.*LED blink twice.*\s*5 min .*photo/s)
      assert.match(await p.textContent('#plan-summary'), /20 of 20 min · 3 of 3 lit/)
      await click('primary')
      const result = async (steps) => {
        assert.match(
          await content('result'),
          new RegExp(steps + ' detected steps? · ' + steps + ' LED blinks?$'),
        )
        assert.equal(await p.locator('#wave circle').count(), steps)
      }
      await result(2)
      assert.equal(await p.locator('[data-mode=raw]').innerText(), 'Count every rise')
      assert.equal(await p.locator('[data-mode=filter]').innerText(), 'Wait for two matching readings')
      assert.match(await p.locator('#count').ariaSnapshot(), /Waiting counted 1/)
      assert.match(await p.getAttribute('#comparison-result', 'class'), /visually-hidden/)
      assert.match(await content('lesson-intro'), /blinks once per detected step/)
      await p.locator('[data-mode=filter]').click()
      await result(1)
      assert.match(await content('count'), /Waiting counted 1/)
      assert.doesNotMatch(await p.getAttribute('#comparison-result', 'class'), /visually-hidden/)
      assert.match(await content('count'), /1 detected step/)
      cold = performance.now() - start
      console.log(width, 'cold automatic path through filtered signal (ms)', Math.round(cold))
      assert.ok(cold < 15000)
      await checkWidth()
      await shot('notebook' + width, { fullPage: true })
      await audit('lesson' + width)
      await p.locator('[data-sample="1"]').click()
      assert.match(await content('signal'), /Custom/)
      assert.doesNotMatch(await content('lesson-intro'), /one press|one step|two steps/i)
      await click('ask')
      assert.equal(await p.locator('#answer').isVisible(), true)
      await click('pair')
      await result(2)
      await p.locator('[data-mode=filter]').click()
      assert.match(await content('count'), /2 detected steps/)
      await result(2)
      await click('restart')
      await result(2)
      await click('ask')
      assert.match(await content('answer'), /reading 2.*0 at 3.*reading 5/)
      assert.doesNotMatch(await p.getAttribute('#comparison-result', 'class'), /visually-hidden/)
      for (const i of [1, 3, 4, 5]) await p.locator('[data-sample="' + i + '"]').click()
      await result(0)
      assert.doesNotMatch(await content('answer'), /footfall|one press|two presses|switch briefly/)
      await p.locator('[data-mode=filter]').click()
      await result(0)
      assert.match(await content('live'), /0 LED blinks/)
      await click('restart')
      await result(2)
      await press('Escape')
      await expectActive('CJ')
      if (width === 1440) await exportFile('shared')
      await click('undo')
      await expectActive('C')
      await p.reload()
      await expectActive('ABC')
    }
    assert.equal(await p.isVisible('#rear'), false)
    assert.equal(await p.isVisible('#front'), true)
    assert.equal(await p.evaluate(() => scrollY), 0)
    await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))))
    await shot('opening' + width)
    if ([1440, 1280, 390, 360, 320].includes(width)) {
      await audit('front' + width)
      await click('primary')
      await waitFace(true)
      assert.equal(await p.isVisible('#rear'), true)
      assert.equal(await p.isVisible('#front'), false)
      await shot('reverse' + width, { fullPage: true })
      await audit('reverse' + width)
      const mismatch = await p.evaluate(() => {
        const box = document.getElementById('board').getBoundingClientRect()
        const positions = (face) =>
          Array.from(document.querySelectorAll('#' + face + ' [data-lamp]'), (n) => {
            const r = n.getBoundingClientRect()
            return [r.x + r.width / 2 - box.x, r.y + r.height / 2 - box.y]
          })
        const a = positions('front'),
          b = positions('rear')
        return Math.max(...a.flatMap(([x, y], i) => [Math.abs(x - b[i][0]), Math.abs(y - b[i][1])]))
      })
      console.log(width, 'mirrored lamp error (CSS px)', mismatch)
      assert.ok(mismatch < 1)
      await click('primary')
      await waitFace(false)
      await p.evaluate(() =>
        Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))),
      )
      await shot('repaired' + width, { fullPage: true })
      await click('reset')
    }
  }
  await resize(1280, 720)
  await p.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await p.goto(url)
  assert.equal(
    await p.evaluate(
      () => document.getAnimations().filter((a) => a.constructor.name === 'Animation').length,
    ),
    0,
  )
  await press('Tab')
  assert.equal(await p.evaluate(() => document.activeElement.className), 'skip')
  for (let i = 0; i < 3; i++) await press('Tab')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'primary')
  await press('Enter')
  await waitFace(true)
  await expectActive('C')
  assert.equal(await p.evaluate(() => document.getElementById('turn').getAnimations().length), 0)
  await press('Space')
  await expectActive('CJ')
  await press('Enter')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'lesson-title')
  await press('Escape')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'primary')
  await click('inspect')
  await p.locator('[data-pin="C"]').click()
  assert.match(await content('priority'), /phone/)
  await expectActive('CJ')
  await exportFile('pinned')
  await click('inspect')
  await click('adjust')
  await click('laptop')
  await expectActive('C')
  await click('use')
  const gap = async (n, goal = 'M') => {
    assert.equal(await content('front [data-goal=' + goal + '] .reason'), n + ' more min')
    assert.match(await content('why'), new RegExp(n + ' more minutes'))
    assert.match(await content('intro'), new RegExp(n + ' more minutes'))
  }
  await expectActive('CD')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'primary')
  assert.match(await content('plan-summary'), /15 of 20 min/)
  await gap(5)
  assert.match(await content('intro'), /LED activity on paper/)
  await exportFile('partial')
  await click('flip')
  assert.match(await content('rear [data-goal=M] p'), /E .*10 min/)
  await click('flip')
  await click('lab')
  await click('use')
  await expectActive('CD')
  await gap(5)
  assert.match(await p.textContent('#action-B .availability'), /20 min short/)
  await click('lab')
  await budget(25)
  await click('use')
  await expectActive('CDE')
  await budget(15)
  await click('use')
  await expectActive('CD')
  await gap(10)
  await click('laptop')
  await click('use')
  await expectActive('CD')
  await gap(5)
  assert.match(await content('why'), /shared lesson/)
  await click('family')
  const warn = async () => {
    const warning = /Robotics and Mentoring fit\. The family photo waits\./
    for (const id of ['intro', 'why']) assert.match(await content(id), warning)
    for (const id of ['primary', 'use', 'jump']) {
      const desc = await p.getAttribute('#' + id, 'aria-describedby')
      assert.ok(desc)
      assert.match(await p.textContent('#' + desc), warning)
    }
    assert.match(await content('primary'), /15-min lesson/)
  }
  await expectActive('C')
  await warn()
  await click('use')
  await expectActive('J')
  await gap(5, 'F')
  assert.match(await content('plan-summary'), /15 of 15 min · 2 of 3 lit/)
  assert.match(await content('live'), /family photo waits.*15 of 15 min/)
  await click('undo')
  await expectActive('C')
  await click('flip')
  await warn()
  await audit('family trade')
  await click('jump')
  await expectActive('J')
  await waitFace(false)
  await click('flip')
  await click('jump')
  await click('close-book')
  await waitFace(true)
  assert.equal(await p.evaluate(() => document.activeElement.id), 'jump')
  await expectActive('J')
  await click('flip')
  await click('family')
  await budget(0)
  await expectActive('')
  assert.match(await content('why'), /5 more minutes/)
  await click('family')
  await expectActive('')
  assert.match(await content('why'), /Rest today/)
  await exportFile('rest')
  await click('family')
  await budget(5)
  await click('laptop')
  assert.ok(await p.locator('#use').isHidden())
  await expectActive('C')
  await click('inspect')
  await checkWidth()
  await shot('controls', { fullPage: true })
  await audit('constraints')
  await resize(360, 800)
  await checkWidth()
  await shot('phone-controls', { fullPage: true })
  assert.equal(await content('example'), 'Preview example')
  await click('example')
  await click('close-book')
  await expectActive('C')
  await click('reset')
  await click('flip')
  await click('flip')
  await click('reset')
  await p.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' })
  await click('primary')
  await click('reset')
  await p.waitForTimeout(720)
  await expectActive('ABC')
  await waitFace(false)
  await click('primary')
  await resize(1300, 800)
  await waitFace(true)
  const motion = await p.evaluate(() => {
    document.getElementById('primary').click()
    return ['.seated', '[data-lamp=R] .bulb', '[data-lamp=M] .bulb', '[data-lamp=F] .bulb'].map((s) =>
      document
        .querySelector('#rear ' + s)
        .getAnimations()
        .some((a) => a.constructor.name === 'Animation'),
    )
  })
  assert.deepEqual(motion, [true, true, true, false])
  await click('reset')
  await p.waitForTimeout(750)
  await waitFace(false)
  await expectActive('ABC')
  await p.evaluate(() => {
    document.getElementById('save').click()
    document.getElementById('reset').click()
  })
  await p.waitForTimeout(400)
  assert.ok(await p.locator('#saved').isHidden())
  await exportFile('opening')
  await p.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      callback(null)
    }
  })
  await exportFile('standalone', 'svg')
  await p.reload()
  const durations = await p.evaluate(() => {
    const samples = []
    for (let i = 0; i < 60; i++) {
      document.getElementById('reset').click()
      document.getElementById('primary').click()
      const t = performance.now()
      document.getElementById('primary').click()
      samples.push(performance.now() - t)
    }
    document.getElementById('reset').click()
    return samples.sort((a, b) => a - b)
  })
  await expectActive('ABC')
  console.log(
    'Repair handler ms x60 (median / p95 / max)',
    [durations[30], durations[56], durations[59]].map((n) => n.toFixed(2)),
  )
  console.log('Transfer bytes', transfer)
  // 1280 × 720 at 200% zoom exposes a 640 × 360 CSS viewport.
  const zoom = await browser.newPage({
    deviceScaleFactor: 2,
    viewport: { width: 640, height: 360 },
    reducedMotion: 'reduce',
  })
  await zoom.goto(url)
  for (let i = 0; i < 3; i++) await zoom.click('#primary')
  await zoom.click('[data-sample="7"]')
  assert.match(await zoom.innerText('#signal'), /Custom/)
  assert.ok(await zoom.evaluate(() => document.documentElement.scrollWidth <= 640))
  await zoom.close()
  await p.goto(pathToFileURL('dist/index.html').href)
  await expectActive('ABC')
  await click('primary')
  await waitFace(true)
  await click('primary')
  await waitFace(false)
  await expectActive('CJ')
  await exportFile('offline')
  console.log('External requests or browser errors', errors)
  console.log('Accessibility findings', JSON.stringify(findings).slice(0, 2000))
  await writeFile('.test-artifacts/findings.json', JSON.stringify(findings, null, 2))
  assert.deepEqual(errors, [])
  assert.equal(findings.length, 0)
  console.log('Browser checks passed')
} finally {
  await close()
}
