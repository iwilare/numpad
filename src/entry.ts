import { type Group, parseGroups } from './digits.ts'

declare const described: unique symbol

/**
 * What a group looks like to whoever remembers it: one line of words, never
 * empty. Only `parseEntries` makes one, so it never holds both kinds of quote.
 */
export type Description = string & { readonly [described]: true }

/** A group of digits, with or without its description. */
export type Entry = Readonly<{ group: Group; description?: Description }>

const describe = (text: string): Description | undefined => {
    const words = text.trim().replace(/\s+/g, ' ')
    return words === '' ? undefined : words as Description
}

/** Quoted words describe the group before them. A quote left open runs to the end. */
const TOKENS = /"([^"]*)"?|“([^”]*)”?|[^"“]+/g

const describeLast = (entries: readonly Entry[], text: string): readonly Entry[] => {
    const last = entries.at(-1)
    const description = last && describe(`${last.description ?? ''} ${text}`)
    return last && description ? [...entries.slice(0, -1), { group: last.group, description }] : entries
}

/** Reads groups as `parseGroups` does, with a description after any of them. */
export const parseEntries = (text: string): readonly Entry[] =>
    [...text.matchAll(TOKENS)].reduce<readonly Entry[]>(
        (entries, [plain, straight, curly]) => {
            const quoted = straight ?? curly
            return quoted === undefined
                ? [...entries, ...parseGroups(plain).map(group => ({ group }))]
                : describeLast(entries, quoted)
        },
        [],
    )

const quote = (description: Description): string =>
    description.includes('"') ? `“${description}”` : `"${description}"`

export const showDigits = ({ group }: Entry): string => group.join('')

/** Text that parses back to the same entry. */
export const showEntry = (entry: Entry, separator = ' '): string =>
    [showDigits(entry), ...entry.description ? [quote(entry.description)] : []].join(separator)

export const groupsOf = (entries: readonly Entry[]): readonly Group[] => entries.map(({ group }) => group)
