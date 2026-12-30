import { goals, actions, type ID, type Goal } from './content.ts'
export type Point = [number, number]
type Box = [number, number, number, number]
type Pin = Goal | ID | 'socket' | 'fork'
type Wire = { id: ID; from: Pin; to: Pin; path: Point[] }
export function layout(tall: boolean, back: boolean) {
  const w = tall ? 360 : 1200,
    h = tall ? 510 : 490
  const flip = ([x, y]: Point): Point => [back ? w - x : x, y]
  const keyed: Point[] = tall
    ? [
        [10, 1],
        [337, 1],
        [359, 23],
        [359, 499],
        [349, 509],
        [11, 509],
        [1, 499],
        [1, 10],
      ]
    : [
        [15, 1],
        [1165, 1],
        [1199, 35],
        [1199, 475],
        [1185, 489],
        [15, 489],
        [1, 475],
        [1, 15],
      ]
  const holes: Point[] = tall
    ? [
        [15, 15],
        [331, 15],
        [345, 495],
        [15, 495],
      ]
    : [
        [23, 23],
        [1163, 24],
        [1177, 467],
        [23, 467],
      ]
  const pins = {} as Record<Pin, Point>,
    art = {} as Record<Goal, Box>
  const wires: Wire[] = []
  function wire(id: ID, from: Pin, to: Pin, ...path: Point[]) {
    wires.push({ id, from, to, path: [pins[from], ...path, pins[to]].map(flip) })
  }
  goals.forEach((g, i) => {
    const x = 380 * i,
      y = 158 * i,
      main = (['A', 'B', 'C'] as const)[i]
    const aux = (['D', 'E', null] as const)[i]
    if (tall) {
      pins[g] = [189, 53 + y]
      pins[main] = [306, y + 23]
      if (aux) pins[aux] = [274, y + 34]
      art[g] = back ? [w - 158, 40 + y, 130, 98] : [22, 35 + y, 147, 126]
      wire(main, main, g, [212, y + 23], [189, y + 47])
      if (aux) wire(aux, aux, g, [219, y + 34], [198, y + 53])
    } else {
      pins[g] = [67 + x, 345]
      pins[main] = [129 + x, 23]
      if (aux) pins[aux] = [176 + x, 23]
      art[g] = back ? [w - x - 337, 60, 234, 176] : [47 + x, 46, 346, 260]
      wire(
        main,
        main,
        g,
        [54 + x, 23],
        [i === 1 ? 413 : 26 + x, 51],
        [i === 1 ? 413 : 26 + x, 318],
        [53 + x, 345],
      )
      if (aux)
        wire(
          aux,
          aux,
          g,
          [163 + x, 36],
          [55 + x, 36],
          [i === 1 ? 422 : 35 + x, 56],
          [i === 1 ? 422 : 35 + x, 314],
          [57 + x, 336],
          [67 + x, 336],
        )
    }
  })
  pins.J = tall ? [38, 177] : [403, 75]
  pins.socket = tall ? [159, 177] : [403, 303]
  pins.fork = tall ? [179, 177] : [393, 323]
  if (tall) {
    wire('J', 'socket', 'fork')
    wire('J', 'fork', actions.J.reaches[0], [179, 63])
    wire('J', 'fork', actions.J.reaches[1], [179, 201])
  } else {
    wire('J', 'socket', 'fork', [403, 313])
    wire('J', 'fork', actions.J.reaches[0], [89, 323])
    wire('J', 'fork', actions.J.reaches[1], [425, 323], [447, 345])
  }
  for (const k of Object.keys(pins) as Pin[]) pins[k] = flip(pins[k])
  return { w, h, tall, back, art, pins, wires, edge: keyed.map(flip), holes: holes.map(flip) }
}
export type Layout = ReturnType<typeof layout>
