import type { Digit } from './digits.ts'

/** Column and row on the keypad, one unit apart. */
export type Point = readonly [x: number, y: number]

/** Every digit has exactly one place. */
export type Keypad = Readonly<Record<Digit, Point>>

export const KEYPADS = {
    calculator: {
        7: [0, 0], 8: [1, 0], 9: [2, 0],
        4: [0, 1], 5: [1, 1], 6: [2, 1],
        1: [0, 2], 2: [1, 2], 3: [2, 2],
                   0: [1, 3],
    },
    phone: {
        1: [0, 0], 2: [1, 0], 3: [2, 0],
        4: [0, 1], 5: [1, 1], 6: [2, 1],
        7: [0, 2], 8: [1, 2], 9: [2, 2],
                   0: [1, 3],
    },
} as const satisfies Record<string, Keypad>

export type KeypadName = keyof typeof KEYPADS

export const isKeypadName = (name: unknown): name is KeypadName =>
    typeof name === 'string' && Object.hasOwn(KEYPADS, name)
