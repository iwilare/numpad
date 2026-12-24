/** The few Node functions used here, to avoid depending on @types/node. */

declare module 'node:test' {
    export default function test(name: string, body: () => void): void
}
declare module 'node:assert/strict' {
    const assert: {
        equal<T>(actual: T, expected: T): void
        deepEqual<T>(actual: T, expected: T): void
    }
    export default assert
}
declare module 'node:fs' {
    export function readFileSync(path: URL, encoding: 'utf8'): string
    export function writeFileSync(path: URL, content: string): void
}
declare module 'node:child_process' {
    export function execFileSync(file: string, args: readonly string[], options: { cwd: URL; encoding: 'utf8' }): string
}
