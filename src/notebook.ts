import { lesson as copy } from './content.ts'
import { trace } from './trace.ts'
import { icon } from './ui.ts'
const shoe = `<svg class="foot" viewBox="0 0 170 105" aria-hidden="true">
 <path d="M8 98h154" stroke="#143c31" stroke-width="4"/><path d="M29 96v-9h103v9" fill="#df8935" stroke="#193a34" stroke-width="3"/>
 <g class="boot"><path d="M52 8l-2 39 32 4 4-45" fill="#678b77" stroke="#193a34" stroke-width="4"/>
 <path d="M35 44l51 2 20 14 31 4 5 16-117 2z" fill="#f5bd6e" stroke="#183931" stroke-width="4"/>
 <path d="M27 75h113v10H27z" fill="#21473a"/><circle cx="67" cy="43" r="19" fill="#f9f2cf" stroke="#193a34" stroke-width="4"/>
 <circle cx="67" cy="43" r="10" fill="#406652"/></g><path d="M147 65l12-6m-21-4 5-13M20 63l-12-9m19-3-4-13" stroke="#d56523" stroke-linecap="round" stroke-width="4"/>
</svg>`
function stairs(values: number[]) {
  const y = (v: number) => (v ? 16 : 67)
  return 'M0 67' + values.map((v, i) => 'H' + (i * 60 + 8) + 'V' + y(v) + 'H' + (i + 1) * 60).join('')
}
export function notebook(root: HTMLElement, say: (s: string) => void, close: () => void) {
  root.innerHTML = `<div class="panel-head"><h2 id="lesson-title" tabindex="-1">${copy.title}</h2>
   <button id="close-book" aria-label="Close lesson">${icon('close')}</button></div>
   <div class="pages">
    <div><p id="lesson-intro"></p><div class="choices">
     <button data-mode="raw">${copy.raw}</button><button data-mode="filter">${copy.filter}</button>
    </div><div id="count"><strong id="result"></strong><span id="comparison-result" class="visually-hidden"></span></div>
    <p class="rule">${copy.rule}</p>
    <button id="ask" aria-expanded="false" aria-controls="answer"></button><p id="answer" hidden></p>
    </div>
    <div class="example">
     <div class="signal-head">${shoe}<strong id="signal"></strong></div>
     <div class="signal-window"><div class="scroll"><div id="wave"></div><div id="samples"></div></div></div>
     <p><span class="blink-key">${copy.legend}</span> Tap a reading to change it.</p>
     <div class="examples"><button class="outline" id="pair">Try two presses</button><button id="restart">${icon('reset')}Reset example</button></div>
    </div>
   </div>
   <p class="note">${copy.scope}</p>`
  const get = (id: string) => root.querySelector<HTMLElement>('#' + id)!
  let values: number[] = [],
    filter = false,
    pair = false,
    compared = false,
    edited = false
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-mode]')
  function update(announce = true) {
    const { rawRises, cleanRises, filtered } = trace(values)
    const width = values.length * 60
    const current = filter ? cleanRises : rawRises
    const result = copy.result(current.length)
    const comparison = copy.compare(rawRises.length, cleanRises.length)
    get('result').textContent = result
    get('comparison-result').textContent = comparison
    get('comparison-result').classList.toggle('visually-hidden', !compared)
    buttons.forEach((b) =>
      b.setAttribute('aria-pressed', String((b.dataset.mode === 'filter') === filter)),
    )
    get('lesson-title').textContent = edited ? copy.editedTitle : pair ? copy.pairTitle : copy.title
    get('signal').textContent = edited ? copy.custom : pair ? copy.two : copy.one
    get('lesson-intro').textContent =
      (edited ? copy.customIntro : pair ? copy.pairIntro : copy.intro) + ' ' + copy.led
    get('ask').textContent = edited || pair ? 'Why do the counts look like this?' : copy.question
    get('answer').textContent = edited || pair ? copy.explain(rawRises, cleanRises) : copy.answer
    get('wave').innerHTML =
      '<svg role="img" viewBox="0 0 ' +
      width +
      ' 100" aria-label="Raw readings ' +
      values.join(', ') +
      '. Stable readings ' +
      filtered.join(', ') +
      '.">' +
      '<path d="' +
      stairs(values) +
      '" class="' +
      (filter ? 'ghost' : 'measure') +
      '"/>' +
      (filter ? '<path d="' + stairs(filtered) + '" class="measure"/>' : '') +
      current
        .map(
          (i) =>
            '<circle cx="' +
            ((i - 1) * 60 + 8) +
            '" cy="16" r="6" fill="#ed7826" stroke="#66340f" stroke-width="2"/>',
        )
        .join('') +
      values
        .map(
          (_, i) =>
            '<text text-anchor="middle" x="' +
            (i * 60 + 30) +
            '" y="95" font-family="monospace" font-size="16" fill="#345e4e">' +
            (i + 1) +
            '</text>',
        )
        .join('') +
      '</svg>' +
      '<span class="visually-hidden">Current output ' +
      (filter ? filtered : values).join(', ') +
      '</span>'
    if (get('samples').children.length !== values.length) {
      get('samples').innerHTML = values
        .map((_, i) => '<button data-sample="' + i + '"></button>')
        .join('')
      get('samples')
        .querySelectorAll('button')
        .forEach(
          (button, i) =>
            (button.onclick = () => {
              values[i] = 1 - values[i]
              edited = true
              update()
            }),
        )
    }
    Array.from(get('samples').children).forEach((button, i) => {
      button.textContent = String(values[i])
      button.setAttribute('data-index', i + 1 + '.')
      button.setAttribute(
        'aria-label',
        'Reading ' + (i + 1) + ', ' + values[i] + '. Change to ' + (1 - values[i]),
      )
    })

    if (announce) say(get('signal').textContent + '. ' + result + '. ' + comparison)
  }
  function reset(two = false, announce = false) {
    pair = two
    edited = filter = compared = false
    values = [...(two ? copy.pair : copy.samples)]
    get('answer').hidden = true
    get('ask').setAttribute('aria-expanded', 'false')
    update(announce)
  }
  get('ask').onclick = () => {
    get('answer').hidden = !get('answer').hidden
    get('ask').setAttribute('aria-expanded', String(!get('answer').hidden))
    if (!get('answer').hidden) {
      compared = true
      get('comparison-result').classList.remove('visually-hidden')
      say(get('answer').textContent! + ' ' + get('comparison-result').textContent!)
    }
  }
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        const next = b.dataset.mode === 'filter'
        if (next !== filter) compared = true
        filter = next
        update()
      }),
  )
  get('close-book').onclick = close
  get('restart').onclick = () => reset(false, true)
  get('pair').onclick = () => reset(true, true)

  reset()
  return { reset }
}
