import type { Digit } from './digits.ts'
import { type Entry, groupsOf, parseEntries, showEntry } from './entry.ts'
import type { KeypadName } from './keypad.ts'
import { type Practice, peek, press, start } from './practice.ts'
import {
    BLOCK, type Saved, type Sequence, TAU_SEQUENCE,
    makeSequence, remove, showEntries, store,
} from './sequence.ts'

export type View = 'table' | 'draw' | 'practice'

/** What is being written in the Draw view; it may not be a valid sequence yet. */
export type Draft = Readonly<{ name: string; text: string }>

export type Model = Readonly<{
    view: View
    keypad: KeypadName
    library: readonly Saved[]
    /** The sequence shown in the table and practised. */
    current: Sequence
    draft: Draft
    /** The block that practice starts from. */
    from: number
    practice: Practice
}>

export type Message =
    | Readonly<{ kind: 'navigate'; hash: string }>
    | Readonly<{ kind: 'keypad'; keypad: KeypadName }>
    | Readonly<{ kind: 'select'; name: string }>
    | Readonly<{ kind: 'draft'; draft: Draft }>
    | Readonly<{ kind: 'edit' }>
    | Readonly<{ kind: 'save' }>
    | Readonly<{ kind: 'delete' }>
    | Readonly<{ kind: 'start'; from: number }>
    | Readonly<{ kind: 'press'; digit: Digit }>
    | Readonly<{ kind: 'peek' }>

export const init = (keypad: KeypadName, library: readonly Saved[], hash: string): Model =>
    update(
        {
            view: 'table', keypad, library, draft: { name: '', text: '6.283185' },
            current: TAU_SEQUENCE, from: 0, practice: start(groupsOf(TAU_SEQUENCE.entries)),
        },
        { kind: 'navigate', hash },
    )

export const update = (model: Model, message: Message): Model => {
    switch (message.kind) {
        case 'navigate': return { ...model, ...parseHash(message.hash) }
        case 'keypad': return { ...model, keypad: message.keypad }
        case 'select': return choose(model, model.library.find(({ name }) => name === message.name) ?? TAU_SEQUENCE)
        case 'draft': return { ...model, draft: message.draft }
        case 'edit': return { ...model, draft: draftOf(model.current) }
        case 'save': {
            const sequence = makeSequence(model.draft.name, model.draft.text)
            return sequence ? choose({ ...model, library: store(model.library, sequence) }, sequence) : model
        }
        case 'delete': return choose({ ...model, library: remove(model.library, model.current.name) }, TAU_SEQUENCE)
        case 'start': return begin(model, message.from)
        case 'press': return { ...model, practice: press(model.practice, message.digit) }
        case 'peek': return { ...model, practice: peek(model.practice) }
    }
}

const begin = (model: Model, from: number): Model =>
    ({ ...model, from, practice: start(groupsOf(model.current.entries.slice(from * BLOCK))) })

const choose = (model: Model, current: Sequence): Model => begin({ ...model, current }, 0)

/** τ itself stays as it is, so editing it starts a copy. */
const draftOf = ({ kind, name, entries }: Sequence): Draft =>
    ({ name: kind === 'tau' ? 'My τ' : name, text: showEntries(entries) })

/** Readable in the address bar: spaces become `+`, which is escaped where it is meant. */
const encode = (text: string): string => encodeURIComponent(text).replace(/%20/g, '+')

const decode = (text: string): string => {
    const spaced = text.replace(/\+/g, ' ')
    try {
        return decodeURIComponent(spaced)
    } catch {
        return spaced
    }
}

/**
 * `#draw/283-185` opens the Draw view on those groups, `#draw/283"Hook"-185/Mine`
 * also describes the first and names the whole. The address holds all of a draft,
 * so that it can be kept as a bookmark.
 */
export const drawHash = (entries: readonly Entry[], name = ''): string => {
    const text = entries.map(entry => showEntry(entry, '')).join('-')
    const trimmed = name.trim()
    return ['#draw', ...text !== '' || trimmed !== '' ? [encode(text)] : [], ...trimmed !== '' ? [encode(trimmed)] : []].join('/')
}

export const draftHash = ({ name, text }: Draft): string => drawHash(parseEntries(text), name)

/** Without a number in it, the address keeps the draft that is there. */
const parseHash = (hash: string): Partial<Model> => {
    const [view, text, name] = hash.replace(/^#/, '').split('/')
    if (view === 'practice') return { view }
    if (view !== 'draw') return { view: 'table' }
    return text === undefined
        ? { view }
        : { view, draft: { name: decode(name ?? ''), text: showEntries(parseEntries(decode(text))) } }
}
