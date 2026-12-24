import { type Digit, type Group, type NonEmpty, append, isNonEmpty, last } from './digits.ts'

/** The same digit, `count` times in a row. */
export type Run = Readonly<{ digit: Digit; count: number }>

/** A path that never moves has no direction, so it cannot end in an arrow. */
export type Path =
    | Readonly<{ kind: 'dot'; at: Run }>
    | Readonly<{ kind: 'line'; start: Run; middle: readonly Run[]; end: Run }>

export const toRuns = ([first, ...rest]: Group): NonEmpty<Run> =>
    rest.reduce<NonEmpty<Run>>(
        (runs, digit) => {
            const { digit: current, count } = last(runs)
            return digit === current
                ? append(runs.slice(0, -1), { digit, count: count + 1 })
                : append(runs, { digit, count: 1 })
        },
        [{ digit: first, count: 1 }],
    )

export const toPath = (group: Group): Path => {
    const [start, ...rest] = toRuns(group)
    return isNonEmpty(rest)
        ? { kind: 'line', start, middle: rest.slice(0, -1), end: last(rest) }
        : { kind: 'dot', at: start }
}

export const runsOf = (path: Path): NonEmpty<Run> =>
    path.kind === 'dot' ? [path.at] : [path.start, ...path.middle, path.end]
