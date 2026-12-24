/** Bundles everything in src/ into one index.html, next to its service worker and icon. */

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { parseGroups } from './src/digits.ts'
import { figure, trace } from './src/draw.ts'
import { KEYPADS } from './src/keypad.ts'
import { toPath } from './src/path.ts'

const read = (file: string): string => readFileSync(new URL(file, import.meta.url), 'utf8')
const write = (file: string, content: string): void => writeFileSync(new URL(file, import.meta.url), content)

const bundle = (file: string): string =>
    execFileSync('esbuild', [file, '--bundle', '--format=iife', '--target=es2022'], {
        cwd: new URL('.', import.meta.url),
        encoding: 'utf8',
    })

const css = read('src/style.css')

// Replacement functions, because `$` is special in replacement strings.
write('index.html', read('src/index.html')
    .replace('/*STYLE*/', () => `\n${css}`)
    .replace('/*SCRIPT*/', () => `\n${bundle('src/main.ts')}`))

write('sw.js', bundle('src/sw/sw.ts'))

// The icon is the path of 6283 on a calculator keypad.
const iconStyle = 'rect{fill:#fff}.line{fill:none;stroke:#111;stroke-width:.2;stroke-linecap:round;stroke-linejoin:round}.start{fill:red}.arrow{fill:#111}'
write('icon.svg', parseGroups('6283')
    .map(group => figure(`<style>${iconStyle}</style><rect x="-1" y="-1" width="4" height="4"/>`, trace(KEYPADS.calculator, toPath(group), 'arrow')))
    .join('')
    .replace(/viewBox="[^"]*" aria-hidden="true"/, 'xmlns="http://www.w3.org/2000/svg" viewBox="0 -.5 3 3"') + '\n')
