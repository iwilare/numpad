import { type Model, drawHash } from './app.ts'
import { DIGITS, type Digit, type Group, isNonEmpty, parseGroups } from './digits.ts'
import { type Svg, cross, dots, figure, ghost, numerals, trace } from './draw.ts'
import { KEYPADS, type Keypad } from './keypad.ts'
import { toPath } from './path.ts'
import { type Practice, recalled } from './practice.ts'
import { BLOCK, type Sequence, TAU_SEQUENCE, chunk, showGroup } from './sequence.ts'

/** Markup by element id, for the parts of the page that change. */
export type Fragments = Readonly<Partial<Record<
    'sequence' | 'table' | 'drawing' | 'from' | 'strip' | 'pad' | 'keys' | 'status', string>>>

export const view = (model: Model): Fragments => {
    const keypad = KEYPADS[model.keypad]
    const sequence = [TAU_SEQUENCE, ...model.library].map(({ name }) => option(name, name)).join('')
    const { current, practice } = model
    switch (model.view) {
        case 'table': return { sequence, table: blocksOf(current).map(block(keypad)).join('') }
        case 'draw': return { sequence, drawing: drawing(keypad, parseGroups(model.draft.text)) }
        case 'practice': return {
            sequence,
            from: blocksOf(current).map(({ first }, index) => option(String(index), `from digit ${first}`)).join(''),
            strip: strip(practice, model.from > 0 ? '… ' : current.kind === 'tau' ? '6.' : ''),
            pad: pad(keypad, practice),
            keys: DIGITS.map(key(keypad)).join(''),
            status: status(practice),
        }
    }
}

/** Names are typed by people; everything else here is made of digits. */
const escape = (text: string): string => text.replace(/[&<>"]/g, char => `&#${char.charCodeAt(0)};`)

const option = (value: string, label: string): string =>
    `<option value="${escape(value)}">${escape(label)}</option>`

/** The groups of one block and the positions of its first and last digits. */
type Block = Readonly<{ groups: readonly Group[]; first: number; last: number }>

const blocksOf = ({ groups }: Sequence): readonly Block[] =>
    chunk(groups, BLOCK).reduce<readonly Block[]>((blocks, groups) => {
        const before = blocks.at(-1)?.last ?? 0
        return [...blocks, { groups, first: before + 1, last: before + groups.flat().length }]
    }, [])

const drawGroup = (keypad: Keypad, group: Group): Svg =>
    figure(dots(keypad), trace(keypad, toPath(group), 'arrow'))

const block = (keypad: Keypad) => ({ groups, first, last }: Block): string => {
    const cells = groups.map(group =>
        `<a href="${drawHash([group])}">${drawGroup(keypad, group)}<span>${showGroup(group)}</span></a>`)
    return `<section><h2>${first}–${last}</h2><div class="block">${cells.join('')}</div></section>`
}

const drawing = (keypad: Keypad, groups: readonly Group[]): string =>
    groups.length === 0
        ? '<p class="note">Type some digits.</p>'
        : groups.map(group => `<figure>${drawGroup(keypad, group)}<figcaption>${showGroup(group)}</figcaption></figure>`).join('')

const span = (name: string, content: string): string => `<span class="${name}">${content}</span>`

const strip = (practice: Practice, opening: string): string => {
    const shown = practice.past.slice(-3)
    const lead = practice.past.length > shown.length ? '… ' : opening
    const past = span('past', lead + shown.map(showGroup).join(' ')) + (isNonEmpty(shown) ? ' ' : '')
    if (practice.kind === 'finished') return past
    return past + practice.typed.join('') + span('caret', '')
        + (practice.prompt.kind === 'peek' ? span('hint', showGroup(practice.rest)) : '')
}

/** The group being typed or, before its first digit, the one just finished. */
const current = (keypad: Keypad, practice: Practice): Svg => {
    if (practice.kind === 'recalling' && isNonEmpty(practice.typed))
        return trace(keypad, toPath(practice.typed), 'open')
    const finished = practice.past.at(-1)
    const peeking = practice.kind === 'recalling' && practice.prompt.kind === 'peek'
    return finished && !peeking ? trace(keypad, toPath(finished), 'arrow') : ''
}

const prompt = (keypad: Keypad, practice: Practice): Svg => {
    if (practice.kind === 'finished') return ''
    switch (practice.prompt.kind) {
        case 'ready': return ''
        case 'wrong': return cross(keypad, practice.prompt.digit)
        case 'peek': {
            const [first, ...rest] = [...practice.typed, ...practice.rest]
            return first === undefined ? '' : ghost(trace(keypad, toPath([first, ...rest]), 'arrow'))
        }
    }
}

const pad = (keypad: Keypad, practice: Practice): Svg =>
    figure(dots(keypad), numerals(keypad), current(keypad, practice), prompt(keypad, practice))

const key = (keypad: Keypad) => (digit: Digit): string => {
    const [column, row] = keypad[digit]
    return `<button type="button" data-digit="${digit}" aria-label="${digit}" style="grid-area:${row + 1}/${column + 1}"></button>`
}

const plural = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`

const status = (practice: Practice): string => {
    const { mistakes, peeks } = practice.slips
    return [
        practice.kind === 'finished' ? `Done: ${plural(recalled(practice), 'digit')}` : plural(recalled(practice), 'digit'),
        ...mistakes > 0 ? [plural(mistakes, 'mistake')] : [],
        ...peeks > 0 ? [plural(peeks, 'peek')] : [],
        ...practice.kind === 'recalling' && practice.prompt.kind === 'wrong' ? [span('wrong', `not ${practice.prompt.digit}`)] : [],
    ].join(' · ')
}
