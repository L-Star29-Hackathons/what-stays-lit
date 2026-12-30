// The editable story, estimates, button copy and teaching examples.
export const story = {
  title: 'What Stays Lit',
  subtitle: 'My 2027 vision board',
  owner: 'Lokesh',
  year: '2027',
  thought: 'I’m learning when to step back and when to step into the frame.',
  legend: 'A light means I have a next step.',
  hard: 'Try a hard Tuesday',
  tuesday: 'The lab closed. I have 20 minutes.',
  rest: 'Rest today. My three hopes can wait.',
  save: 'Save my board',
  saved: 'Wallpaper ready',
  reset: 'Reset',
  lesson: 'Try the lesson',
  preview: 'Preview example',
  connect: 'Connect both',
  tradeLabel: 'Use 15-min lesson',
  trade: (added: string, displaced: string) => added + ' fit. ' + displaced + ' waits.',
  photo: 'The family photo',
  extra: (minutes: number, step: string) => 'With ' + minutes + ' more minutes I can ' + step + '.',
  more: (minutes: number) => minutes + ' more min',
  lessonCard: {
    R: 'Prepare an example of one step counting twice.',
    M: 'Ask a beginner, “Why did the LED blink twice?”',
  },
  note: 'An imagined day. These are my time estimates. I always have paper and a pencil.',
  pin: 'Pin first',
  pinned: 'Pinned first',
  first: 'First today, ',
  unpin: 'Pin removed.',
  bridge: 'One small test can give me something to teach.',
  goal: 'Two hopes, one lesson',
  photoGap: 'I need 5 more minutes to protect the family photo.',
  fullPlan: (separate: number, shared: number) =>
    'All three take ' + separate + ' min separately or ' + shared + ' min with one shared lesson.',
  dayTitle: 'What do I have today?',
  routeTitle: 'Follow the wires',
  plans: ['Opening plan', 'Original plan preview', 'New plan'],
}
export const goals = ['R', 'M', 'F'] as const
export type Goal = (typeof goals)[number]
export const scenes = {
  R: {
    title: 'Robotics',
    hope: 'I want to see our robot take three steps without a hand on its shoulder.',
    alt: 'A hand lifts away from a little biped facing three tape marks on a lab bench.',
  },
  M: {
    title: 'Mentoring',
    hope: 'I want a newcomer to light their first LED at chip club before I touch their board.',
    alt: 'Amber light reaches a beginner’s fingers while my hands stay back.',
  },
  F: {
    title: 'Family',
    hope: 'I want to be in the family picture, too.',
    alt: 'A ten-second phone timer runs as I squeeze into the family portrait in my orange jacket.',
  },
}
export type Action = {
  min: number
  need: 'lab' | 'laptop' | null
  reaches: readonly Goal[]
  name: string
  detail: string
  cue: string
  next: string
}
export const actions = {
  A: {
    next: 'run the walking test',
    min: 35,
    need: 'lab',
    reaches: ['R'],
    name: 'Walking test',
    detail: 'Run a supported walking test with the team and note the first uneven step.',
    cue: 'Note the first uneven step in a supported walk.',
  },
  B: {
    next: 'set up the LED exercise',
    min: 25,
    need: 'lab',
    reaches: ['M'],
    name: 'First LED',
    detail: 'Set up a first LED exercise with a newcomer.',
    cue: 'Set up a first LED exercise with a newcomer.',
  },
  C: {
    next: 'plan the family photo too',
    min: 5,
    need: null,
    reaches: ['F'],
    name: 'Plan the photo',
    detail: 'Choose a place to prop my phone and write down when I’ll try the group timer.',
    cue: 'Pick a phone spot and a time for the photo.',
  },
  D: {
    next: 'sketch a step on paper',
    min: 10,
    need: null,
    reaches: ['R'],
    name: 'Sketch a step',
    detail: 'Sketch one foot contact and mark where a false second contact could appear.',
    cue: 'Sketch where one footfall might count twice.',
  },
  E: {
    next: 'draw the LED activity on paper',
    min: 10,
    need: null,
    reaches: ['M'],
    name: 'Draw the LED lesson',
    detail: 'Draw a first LED activity on paper, then cross out one unexplained term.',
    cue: 'Draw an LED activity. Cross out one jargon word.',
  },
  J: {
    next: 'turn the sketch into a shared lesson',
    min: 15,
    need: 'laptop',
    reaches: ['R', 'M'],
    name: 'Turn one robot misstep into a lesson',
    detail: 'Prepare a question for a beginner using an imaginary foot-switch signal and an LED.',
    cue: 'Ask a beginner, “One step. Why did the LED blink twice?”',
  },
} as const satisfies Record<string, Action>
export type ID = keyof typeof actions
export const ids = Object.keys(actions) as ID[]
export const lesson = {
  title: 'When one step counts twice',
  pairTitle: 'Two separate steps',
  editedTitle: 'Testing my own readings',
  intro:
    'Imagine a switch under a robot’s foot. As the foot lands, the contacts bounce apart for an instant.',
  pairIntro: 'Two longer contacts have a gap in between. Do both counting rules see them?',
  customIntro: 'In your edited signal, 1 means contact and 0 means a gap. What does each rule detect?',
  led: 'An imaginary LED blinks once per detected step.',
  legend: 'Each orange dot marks one blink.',
  raw: 'Count every rise',
  filter: 'Wait for two matching readings',
  result: (n: number) =>
    n +
    (n === 1 ? ' detected step' : ' detected steps') +
    ' · ' +
    n +
    (n === 1 ? ' LED blink' : ' LED blinks'),
  compare: (raw: number, stable: number) =>
    'Every rise counted ' + raw + '. Waiting counted ' + stable + '.',
  scope:
    'My 15 minutes are for preparing this example. The readings are illustrative. A real sensor needs measured timing.',
  question: 'Which brief contact fooled the counter?',
  answer:
    'The switch briefly touches at reading 2, drops back to 0 at 3 and closes again at 4. Counting every rise gives two blinks. Waiting for a match confirms contact at reading 5, the second 1 in a row. Just one blink.',
  explain: (raw: number[], stable: number[]) => {
    const blinks = (at: number[]) =>
      at.length === 0
        ? 'no blinks'
        : (at.length === 1 ? 'a blink at reading ' : 'blinks at readings ') + at.join(', ')
    return (
      'Counting every rise gives ' +
      blinks(raw) +
      '. Waiting gives ' +
      blinks(stable) +
      '. A single change can’t move the stable line.'
    )
  },
  rule: 'Start at 0. A rise from 0 to 1 counts as a step. The second rule waits for two matching readings before changing either way.',
  samples: [0, 1, 0, 1, 1, 1, 0, 0],
  pair: [0, 1, 1, 0, 0, 1, 1, 0, 0],
  one: 'Illustrative signal · one press',
  two: 'Illustrative signal · two presses',
  custom: 'Custom signal',
}
