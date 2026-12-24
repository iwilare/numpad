import { type Digit, type Group, append, isNonEmpty } from './digits.ts'

/**
 * A walk through the groups. `rest` is never empty while recalling, so there is
 * always a next digit to ask for; finishing a group moves it to `past` at once.
 */
export type Practice =
    | Readonly<{
        kind: 'recalling'
        past: readonly Group[]
        typed: readonly Digit[]
        rest: Group
        future: readonly Group[]
        prompt: Prompt
        slips: Slips
    }>
    | Readonly<{ kind: 'finished'; past: readonly Group[]; slips: Slips }>

export type Prompt =
    | Readonly<{ kind: 'ready' }>
    | Readonly<{ kind: 'wrong'; digit: Digit }>
    | Readonly<{ kind: 'peek' }>

export type Slips = Readonly<{ mistakes: number; peeks: number }>

const advance = (past: readonly Group[], groups: readonly Group[], slips: Slips): Practice => {
    const [rest, ...future] = groups
    return rest === undefined
        ? { kind: 'finished', past, slips }
        : { kind: 'recalling', past, typed: [], rest, future, prompt: { kind: 'ready' }, slips }
}

export const start = (groups: readonly Group[]): Practice =>
    advance([], groups, { mistakes: 0, peeks: 0 })

export const press = (practice: Practice, digit: Digit): Practice => {
    if (practice.kind === 'finished') return practice

    const { past, typed, rest: [expected, ...rest], future, prompt, slips } = practice
    if (digit !== expected)
        return { ...practice, prompt: { kind: 'wrong', digit }, slips: { ...slips, mistakes: slips.mistakes + 1 } }

    return isNonEmpty(rest)
        // A peek lasts until the end of the group.
        ? { ...practice, typed: [...typed, digit], rest, prompt: prompt.kind === 'peek' ? prompt : { kind: 'ready' } }
        : advance([...past, append(typed, digit)], future, slips)
}

export const peek = (practice: Practice): Practice =>
    practice.kind === 'finished' || practice.prompt.kind === 'peek'
        ? practice
        : { ...practice, prompt: { kind: 'peek' }, slips: { ...practice.slips, peeks: practice.slips.peeks + 1 } }

export const recalled = (practice: Practice): number =>
    practice.past.flat().length + (practice.kind === 'recalling' ? practice.typed.length : 0)
