export type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export type NonEmpty<T> = readonly [T, ...T[]]

/** The digits remembered together, as one path. */
export type Group = NonEmpty<Digit>

export const DIGITS: NonEmpty<Digit> = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

export const isNonEmpty = <T>(xs: readonly T[]): xs is NonEmpty<T> => xs.length > 0

export const last = <T>(xs: NonEmpty<T>): T => xs[xs.length - 1] ?? xs[0]

export const append = <T>(xs: readonly T[], x: T): NonEmpty<T> => {
    const [first, ...rest] = xs
    return first === undefined ? [x] : [first, ...rest, x]
}

export const parseDigit = (char: string): Digit | undefined =>
    DIGITS.find(digit => String(digit) === char)

/**
 * Reads text as groups of digits. Dots, commas and apostrophes sit inside a
 * number and are skipped; anything else that is not a digit starts a new group.
 */
export const parseGroups = (text: string): readonly Group[] =>
    text
        .replace(/[.,'’]/g, '')
        .split(/[^0-9]+/)
        .map(word => [...word].flatMap(char => parseDigit(char) ?? []))
        .flatMap(digits => isNonEmpty(digits) ? [digits] : [])
