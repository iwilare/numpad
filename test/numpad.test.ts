import assert from 'node:assert/strict'
import test from 'node:test'
import { draftHash, drawHash, init, update } from '../src/app.ts'
import { DIGITS, type Digit, type Group, parseGroups } from '../src/digits.ts'
import { figure, trace } from '../src/draw.ts'
import { groupsOf, parseEntries } from '../src/entry.ts'
import { KEYPADS } from '../src/keypad.ts'
import { runsOf, toPath } from '../src/path.ts'
import { type Practice, peek, press, recalled, start } from '../src/practice.ts'
import { BLOCK, chunk, decodeLibrary, encodeLibrary, makeSequence, showEntries, store } from '../src/sequence.ts'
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

const TAU_GROUPS = groupsOf(TAU)

const described = (text: string): readonly (readonly [string, string | undefined])[] =>
    parseEntries(text).map(({ group, description }) => [group.join(''), description])

test('the table holds the first 800 decimals of τ', () => {
    assert.equal(TAU_GROUPS.flat().join(''), tauDecimals(800))
})

test('the table is made of eight blocks of a hundred digits', () => {
    assert.deepEqual(chunk(TAU_GROUPS, BLOCK).map(block => block.flat().length), Array(8).fill(100))
    assert.deepEqual(chunk(TAU_GROUPS, BLOCK).map(block => block.length), [20, 20, 20, 20, 20, 20, 20, 18])
})

test('the first block of τ is described', () => {
    assert.deepEqual(TAU.slice(0, BLOCK).map(({ description }) => description !== undefined), Array(BLOCK).fill(true))
    assert.equal(TAU[2]?.description, 'Lightning 69')
})

test('quoted words describe the group before them', () => {
    assert.deepEqual(described('34782234 "elephant in the room" 83748234 “miao 12 asd’s”  9'),
        [['34782234', 'elephant in the room'], ['83748234', 'miao 12 asd’s'], ['9', undefined]])
    assert.deepEqual(described('"nothing before" 1 "a" "b" 2 ""'), [['1', 'a b'], ['2', undefined]])
    assert.deepEqual(described('1 "still typing 2'), [['1', 'still typing 2']])
    assert.deepEqual(described('1 “say "hi"” 2 "a ”b”"'), [['1', 'say "hi"'], ['2', 'a ”b”']])
})

test('entries are shown as text that reads back the same', () => {
    const entries = parseEntries('1 “say "hi"” 2 3 "x" 4 5 6 7')
    assert.equal(showEntries(entries), '1 “say "hi"”\n2 3 "x"\n4 5\n6 7')
    assert.deepEqual(parseEntries(showEntries(entries)), entries)
    assert.deepEqual(parseEntries(showEntries(TAU)), TAU)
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
    chunk(TAU_GROUPS, BLOCK).forEach((_, from) => {
        const groups = TAU_GROUPS.slice(from * BLOCK)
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

test('the address holds the whole draft', () => {
    const draft = { name: 'Elephant / 100%', text: '34782234 "elephant in the room + 1" 83748234 “miao "asd" sd”' }
    const hash = draftHash(draft)
    assert.equal(hash, '#draw/34782234%22elephant+in+the+room+%2B+1%22-83748234%E2%80%9Cmiao+%22asd%22+sd%E2%80%9D/Elephant+%2F+100%25')
    const opened = init('phone', [], hash).draft
    assert.equal(opened.name, draft.name)
    assert.deepEqual(parseEntries(opened.text), parseEntries(draft.text))
    assert.equal(draftHash(opened), hash)
    assert.equal(drawHash([]), '#draw')
    assert.equal(drawHash([], 'π'), '#draw//%CF%80')
    assert.deepEqual(init('phone', [], '#draw//%CF%80').draft, { name: 'π', text: '' })
    assert.equal(init('phone', [], '#draw/12%E0').draft.text, '12 0')
})

test('a sequence needs a name of its own and some digits', () => {
    assert.equal(makeSequence(' ', '12'), undefined)
    assert.equal(makeSequence('τ', '12'), undefined)
    assert.equal(makeSequence('π', 'none'), undefined)
    assert.equal(makeSequence(' π ', '3.14')?.name, 'π')
})

test('τ can be copied, extended, stored and practised', () => {
    const edited = update(init('phone', [], ''), { kind: 'edit' })
    assert.deepEqual(parseEntries(edited.draft.text), TAU)
    const saved = update(
        update(edited, { kind: 'draft', draft: { ...edited.draft, text: `${edited.draft.text} 6377` } }),
        { kind: 'save' },
    )
    assert.equal(saved.current.entries.length, TAU.length + 1)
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
    assert.deepEqual(decodeLibrary('[null, 3, {"name":"x"}, {"name":"e","digits":"2 71"}]').map(({ entries }) => showEntries(entries)), ['2 71'])
})
