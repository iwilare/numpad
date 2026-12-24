import { type Group, type NonEmpty, isNonEmpty } from './digits.ts'
import { type Entry, parseEntries, showEntry } from './entry.ts'
import { TAU } from './tau.ts'

/** A number to remember. Only `makeSequence` builds the saved ones. */
export type Sequence =
    | Readonly<{ kind: 'tau'; name: 'τ'; entries: readonly Entry[] }>
    | Saved

export type Saved = Readonly<{ kind: 'saved'; name: string; entries: NonEmpty<Entry> }>

export const TAU_SEQUENCE: Sequence = { kind: 'tau', name: 'τ', entries: TAU }

/** Needs a name, which τ already has, and at least one digit. */
export const makeSequence = (name: string, text: string): Saved | undefined => {
    const entries = parseEntries(text)
    const trimmed = name.trim()
    return trimmed !== '' && trimmed !== TAU_SEQUENCE.name && isNonEmpty(entries)
        ? { kind: 'saved', name: trimmed, entries }
        : undefined
}

/** A block of the table is four rows of five groups. */
export const ROW = 5
export const BLOCK = 4 * ROW

export const chunk = <T>(xs: readonly T[], size: number): readonly (readonly T[])[] =>
    Array.from({ length: Math.ceil(xs.length / size) }, (_, i) => xs.slice(i * size, (i + 1) * size))

export const showGroup = (group: Group): string => group.join('')

/** A description ends its line, so that the next group does not read as part of it. */
const showRow = (row: readonly Entry[]): string =>
    row.map((entry, i) => showEntry(entry) + (i === row.length - 1 ? '' : entry.description ? '\n' : ' ')).join('')

/** Text that parses back to the same entries, laid out like the table. */
export const showEntries = (entries: readonly Entry[]): string =>
    chunk(entries, BLOCK)
        .map(block => chunk(block, ROW).map(showRow).join('\n'))
        .join('\n\n')

/** Replaces the sequence of the same name, or adds a new one at the end. */
export const store = (library: readonly Saved[], sequence: Saved): readonly Saved[] =>
    library.some(({ name }) => name === sequence.name)
        ? library.map(other => other.name === sequence.name ? sequence : other)
        : [...library, sequence]

export const remove = (library: readonly Saved[], name: string): readonly Saved[] =>
    library.filter(other => other.name !== name)

export const encodeLibrary = (library: readonly Saved[]): string =>
    JSON.stringify(library.map(({ name, entries }) => ({ name, digits: showEntries(entries) })))

/** Skips whatever is not a valid sequence. Throws only on malformed JSON. */
export const decodeLibrary = (json: string): readonly Saved[] => {
    const entries: unknown = JSON.parse(json)
    return !Array.isArray(entries) ? [] : entries.flatMap((entry: unknown) => {
        if (typeof entry !== 'object' || entry === null || !('name' in entry) || !('digits' in entry)) return []
        const { name, digits } = entry
        return typeof name === 'string' && typeof digits === 'string' ? makeSequence(name, digits) ?? [] : []
    }).reduce(store, [])
}
