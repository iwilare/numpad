import { DIGITS, type Digit } from './digits.ts'
import type { Keypad, Point } from './keypad.ts'
import { type Path, type Run, runsOf } from './path.ts'

/** SVG markup. Built only from digits and numbers, so nothing needs escaping. */
export type Svg = string

/** A finished path ends in an arrow; one still being typed is left open. */
export type Ending = 'arrow' | 'open'

const DOT = 1 / 6
const START = 1.3 / 6
const ARROW = 1 / 2

const round = (n: number): number => Math.round(n * 1000) / 1000

const circle = (name: string, [x, y]: Point, r: number): Svg =>
    `<circle class="${name}" cx="${x}" cy="${y}" r="${round(r)}"/>`

const text = (name: string, [x, y]: Point, content: number): Svg =>
    `<text class="${name}" x="${x}" y="${y}">${content}</text>`

export const dots = (keypad: Keypad): Svg =>
    DIGITS.map(digit => circle('dot', keypad[digit], DOT)).join('')

export const numerals = (keypad: Keypad): Svg =>
    DIGITS.map(digit => text('numeral', keypad[digit], digit)).join('')

/** A double is a plain badge, more than that is numbered. */
const badge = (keypad: Keypad, { digit, count }: Run): Svg =>
    count === 1 ? ''
        : circle('badge', keypad[digit], DOT) + (count > 2 ? text('count', keypad[digit], count) : '')

const arrow = ([fromX, fromY]: Point, [x, y]: Point, double: boolean): Svg => {
    const angle = 90 + Math.atan2(y - fromY, x - fromX) * 180 / Math.PI
    const halfHeight = round(ARROW * Math.sqrt(3) / 4)
    const halfBase = ARROW / 2
    return `<path class="arrow${double ? ' double' : ''}" transform="translate(${x} ${y}) rotate(${round(angle)})" `
        + `d="M0 ${-halfHeight}L${halfBase} ${halfHeight}H${-halfBase}Z"/>`
}

export const trace = (keypad: Keypad, path: Path, ending: Ending): Svg => {
    const runs = runsOf(path)
    const line = `<polyline class="line" pathLength="1" points="${runs.map(({ digit }) => keypad[digit].join()).join(' ')}"/>`
    const start = circle('start', keypad[runs[0].digit], START)
    const badges = (marked: readonly Run[]): Svg => marked.map(run => badge(keypad, run)).join('')

    if (path.kind === 'dot') return start + badges(runs)
    if (ending === 'open') return line + start + badges(runs)

    // Ending on a double turns the arrow blue instead of hiding it under a badge.
    const previous = path.middle.at(-1) ?? path.start
    const double = path.end.count === 2
    return line + start
        + arrow(keypad[previous.digit], keypad[path.end.digit], double)
        + badges(double ? [path.start, ...path.middle] : runs)
}

export const cross = (keypad: Keypad, digit: Digit): Svg => {
    const [x, y] = keypad[digit]
    return `<path class="cross" d="M${round(x - 0.2)} ${round(y - 0.2)}l.4 .4m0 -.4l-.4 .4"/>`
}

export const ghost = (svg: Svg): Svg => `<g class="ghost">${svg}</g>`

export const figure = (...layers: readonly Svg[]): Svg =>
    `<svg viewBox="-.5 -.5 3 4" aria-hidden="true">${layers.join('')}</svg>`
