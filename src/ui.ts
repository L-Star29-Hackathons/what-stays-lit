import { story } from './content.ts'
import mark from './mark.svg'
const glyphs = {
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  flip: 'M12 2v20M8 4H4v16h4m8-16h4v16h-4M2 12h20m-3-3 3 3-3 3',
  adjust: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  inspect: 'M14 14l7 7M16 9A7 7 0 1 1 2 9a7 7 0 0 1 14 0zM6 9h6m-3-3v6',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  close: 'M5 5l14 14M19 5 5 19',
  wire: 'M4 19v-3c0-5 15-4 15-10M4 13V6M5 16c2-4 7-5 13-3M1 2h6v4H1zM16 2h6v4h-6z',
  back: 'M20 12H4m6-6-6 6 6 6',
}
export const icon = (k: keyof typeof glyphs) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  glyphs[k] +
  '"/></svg>'
const toggle = (id: string, label: string) =>
  '<label class="check"><input type="checkbox" name="' +
  id +
  '" id="' +
  id +
  '"><span></span>' +
  label +
  '</label>'
export function shell() {
  return `<header>
   <div class="brand"><img src="${mark}" width="38" height="38" alt="">${story.subtitle}</div>
   <button id="reset">${icon('reset')}${story.reset}</button>
   <button class="outline" id="save">${icon('save')}<span>Save<span class="long"> my board</span></span></button>
 </header>
 <div class="heading"><div><h1>${story.title}</h1><p id="thought"></p></div>
   <button id="primary" class="primary"></button>
 </div>
 <div id="intro" hidden></div>
 <section id="board" aria-label="My illustrated circuit board" tabindex="-1">
  <div id="turn"><div id="front" class="face"></div><div id="rear" class="face back"></div></div>
 </section>
 <section id="lesson" hidden aria-labelledby="lesson-title"></section>
 <div id="tools">
  <p class="legend"><span aria-hidden="true"></span>${story.legend}</p>
  <div class="controls">
   <button id="adjust" aria-expanded="false" aria-controls="day">${icon('adjust')}Adjust day</button>
   <button id="inspect" aria-expanded="false" aria-controls="routes">${icon('inspect')}<span>Inspect<span class="long"> routes</span></span></button>
   <button id="flip" class="outline">${icon('flip')}<span>Flip board</span></button>
  </div>
 </div>
 <div id="panels">
  <section id="day" hidden aria-labelledby="day-title">
   <div class="panel-head"><h2 id="day-title">${story.dayTitle}</h2><button data-close="adjust" aria-label="Close day settings">${icon('close')}</button></div>
   <div class="settings">
    <div class="budget"><label for="minutes">Spare time</label><output for="minutes" id="total"></output>
    <input id="minutes" type="range" name="minutes" step="5" min="0" max="90"></div>
    ${toggle('lab', 'Lab open')}${toggle('laptop', 'Laptop available')}${toggle('family', 'Protect family time')}
   </div>
   <p class="note">${story.note}</p>
   <div class="result"><div><strong id="plan-summary"></strong><p id="why"></p></div><button class="primary" id="use"></button></div>
   <p id="comparison"></p>
  </section>
  <section id="routes" hidden aria-labelledby="route-title">
   <div class="panel-head"><h2 id="route-title" tabindex="-1">${story.routeTitle}</h2><button data-close="inspect" aria-label="Close routes">${icon('close')}</button></div>
   <p id="route-summary"></p><p id="priority" hidden></p>
   <div id="list"></div>
  </section>
 </div>
 <section id="saved" hidden aria-label="Wallpaper preview"></section>`
}
