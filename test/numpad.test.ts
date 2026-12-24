import assert from 'node:assert/strict'
import test from 'node:test'
import { init, update } from '../src/app.ts'
import { DIGITS, type Digit, type Group, parseGroups } from '../src/digits.ts'
import { figure, trace } from '../src/draw.ts'
import { KEYPADS } from '../src/keypad.ts'
import { runsOf, toPath } from '../src/path.ts'
import { type Practice, peek, press, recalled, start } from '../src/practice.ts'
import { BLOCK, chunk, decodeLibrary, encodeLibrary, makeSequence, showGroups, store } from '../src/sequence.ts'
import { TAU } from '../src/tau.ts'

/** Machin: π/4 = 4 atan(1/5) − atan(1/239), so τ = 32 atan(1/5) − 8 atan(1/239). */
const tauDecimals = (count: number): string => {
    const unit = 10n ** BigInt(count + 10)
    const atanInverse = (x: bigint): bigint => {
        const sum = (power: bigint, k: bigint, total: bigint): bigint =>
            power === 0n ? total : sum(-power / (x * x), k + 2n, total + power / k)
        return sum(unit / x, 1n, 0n)
    }
    return String(32n * atanInverse(5n) - 8n * atanInverse(239n)).slice(1, count + 1)
}

const digits = (text: string): Group => {
    const [group] = parseGroups(text)
    if (group === undefined) throw new Error(`No digits in ${text}`)
    return group
}

const pressAll = (practice: Practice, text: string): Practice => digits(text).reduce(press, practice)

test('the table holds the first 800 decimals of τ', () => {
    assert.equal(TAU.flat().join(''), tauDecimals(800))
})

test('the table is made of eight blocks of a hundred digits', () => {
    assert.deepEqual(chunk(TAU, BLOCK).map(block => block.flat().length), Array(8).fill(100))
    assert.deepEqual(chunk(TAU, BLOCK).map(block => block.length), [20, 20, 20, 20, 20, 20, 20, 18])
})

test('each keypad gives every digit its own place', () => {
    Object.values(KEYPADS).forEach(keypad =>
        assert.equal(new Set(DIGITS.map(digit => keypad[digit].join())).size, 10))
})

test('punctuation stays inside a number, other characters split it', () => {
    assert.deepEqual(parseGroups("6.283 1,000 12'3 555-0199 x").map(group => group.join('')),
        ['6283', '1000', '123', '555', '0199'])
    assert.deepEqual(parseGroups(' . '), [])
})

test('repeated digits become one run', () => {
    assert.deepEqual(runsOf(toPath(digits('6655900'))),
        [{ digit: 6, count: 2 }, { digit: 5, count: 2 }, { digit: 9, count: 1 }, { digit: 0, count: 2 }])
    assert.deepEqual(toPath(digits('777')), { kind: 'dot', at: { digit: 7, count: 3 } })
})

test('a dot has no arrow, and an open path does not either', () => {
    const { calculator } = KEYPADS
    assert.equal(figure(trace(calculator, toPath(digits('77')), 'arrow')).includes('arrow'), false)
    assert.equal(trace(calculator, toPath(digits('12')), 'open').includes('arrow'), false)
    assert.equal(trace(calculator, toPath(digits('12')), 'arrow').includes('arrow'), true)
})

test('practice advances on the right digit only', () => {
    const begun = start(parseGroups('28 31'))
    const wrong = press(pressAll(begun, '2'), 5)
    assert.equal(recalled(wrong), 1)
    assert.equal(wrong.slips.mistakes, 1)
    const done = pressAll(wrong, '831')
    assert.deepEqual(done, { kind: 'finished', past: parseGroups('28 31'), slips: { mistakes: 1, peeks: 0 } })
    assert.equal(press(done, 1), done)
})

test('a peek counts once and ends with its group', () => {
    const peeked = pressAll(peek(peek(start(parseGroups('28 31')))), '2')
    assert.equal(peeked.kind === 'recalling' && peeked.prompt.kind, 'peek')
    const next = pressAll(peeked, '8')
    assert.equal(next.kind === 'recalling' && next.prompt.kind, 'ready')
    assert.equal(next.slips.peeks, 1)
})

test('all of τ can be recalled from any block', () => {
    chunk(TAU, BLOCK).forEach((_, from) => {
        const groups = TAU.slice(from * BLOCK)
        const rest: readonly Digit[] = groups.flat()
        const done = rest.reduce(press, start(groups))
        assert.equal(done.kind, 'finished')
        assert.equal(recalled(done), 800 - 100 * from)
    })
})

test('the address selects the view and the number', () => {
    assert.equal(init('phone', [], '').view, 'table')
    assert.equal(init('phone', [], '#practice').view, 'practice')
    const drawn = init('phone', [], '#draw/283-185')
    assert.equal(drawn.draft.text, '283 185')
    assert.equal(update(drawn, { kind: 'navigate', hash: '#draw' }).draft.text, '283 185')
})

test('a sequence needs a name of its own and some digits', () => {
    assert.equal(makeSequence(' ', '12'), undefined)
    assert.equal(makeSequence('τ', '12'), undefined)
    assert.equal(makeSequence('π', 'none'), undefined)
    assert.equal(makeSequence(' π ', '3.14')?.name, 'π')
})

test('τ can be copied, extended, stored and practised', () => {
    const edited = update(init('phone', [], ''), { kind: 'edit' })
    assert.deepEqual(parseGroups(edited.draft.text), TAU)
    const saved = update(
        update(edited, { kind: 'draft', draft: { ...edited.draft, text: `${edited.draft.text} 6377` } }),
        { kind: 'save' },
    )
    assert.equal(saved.current.groups.length, TAU.length + 1)
    assert.deepEqual(decodeLibrary(encodeLibrary(saved.library)), saved.library)
    const last = update(saved, { kind: 'start', from: 7 })
    assert.equal(last.practice.kind === 'recalling' && last.practice.future.length, 18)
    const deleted = update(saved, { kind: 'delete' })
    assert.equal(deleted.library.length, 0)
    assert.equal(deleted.current.kind, 'tau')
})

test('saving under a used name replaces it', () => {
    const [first, second] = [makeSequence('π', '314'), makeSequence('π', '3 14')]
    if (!first || !second) throw new Error('Both are valid')
    assert.deepEqual(store([first], second), [second])
})

test('stored data that is not a sequence is skipped', () => {
    assert.deepEqual(decodeLibrary('{"a":1}'), [])
    assert.deepEqual(decodeLibrary('[null, 3, {"name":"x"}, {"name":"e","digits":"2 71"}]').map(({ groups }) => showGroups(groups)), ['2 71'])
})
