import { type Message, type Model, draftHash, init, update } from './app.ts'
import { parseDigit } from './digits.ts'
import { isKeypadName } from './keypad.ts'
import { type Saved, decodeLibrary, encodeLibrary, makeSequence } from './sequence.ts'
import { view } from './view.ts'

/** The only effects in the program: the page, the address bar and storage. */

const find = <T extends Element>(selector: string, type: new () => T): T => {
    const element = document.querySelector(selector)
    if (element instanceof type) return element
    throw new Error(`Missing ${selector}`)
}

const number = find('#number', HTMLTextAreaElement)
const name = find('#name', HTMLInputElement)
const save = find('#save', HTMLButtonElement)
const remove = find('#delete', HTMLButtonElement)
const sequence = find('#sequence', HTMLSelectElement)
const from = find('#from', HTMLSelectElement)
const keypad = find('#keypad', HTMLSelectElement)

const KEYPAD_KEY = 'numpad.keypad'
const LIBRARY_KEY = 'numpad.library'

/** Storage throws when the browser blocks it, and may hold anything. */
const load = <T>(key: string, decode: (saved: string) => T, fallback: T): T => {
    try {
        const saved = localStorage.getItem(key)
        return saved === null ? fallback : decode(saved)
    } catch {
        return fallback
    }
}

const store = (key: string, value: string): boolean => {
    try {
        localStorage.setItem(key, value)
        return true
    } catch {
        return false
    }
}

const storeLibrary = (library: readonly Saved[]): void => {
    if (!store(LIBRARY_KEY, encodeLibrary(library)))
        alert('This browser blocks storage, so your numbers will be gone when you close the page.')
}

const setValue = (field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void => {
    if (field.value !== value) field.value = value
}

/** Runs `action` once things have been quiet for `delay` milliseconds. */
const debounce = (action: () => void, delay: number): (() => void) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    return () => {
        clearTimeout(timer)
        timer = setTimeout(action, delay)
    }
}

/** Safari throws when the address changes too often, hence the wait. */
const keepDraftInAddress = debounce(() => {
    const hash = draftHash(model.draft)
    if (model.view !== 'draw' || location.hash === hash) return
    try {
        history.replaceState(null, '', hash)
    } catch (error) {
        console.warn(error)
    }
}, 300)

const render = (model: Model, before?: Model): void => {
    document.body.dataset['view'] = model.view
    document.querySelectorAll('nav a').forEach(link =>
        link.toggleAttribute('aria-current', link.getAttribute('href') === `#${model.view}`))

    // Untouched fragments stay in place, so the pressed key keeps its focus.
    const previous = before && view(before)
    Object.entries(view(model)).forEach(([id, html]) => {
        if (previous?.[id as keyof typeof previous] !== html) find(`#${id}`, HTMLElement).innerHTML = html
    })

    setValue(number, model.draft.text)
    setValue(name, model.draft.name)
    setValue(sequence, model.current.name)
    setValue(keypad, model.keypad)
    setValue(from, String(model.from))
    const draft = makeSequence(model.draft.name, model.draft.text)
    save.disabled = draft === undefined
    save.textContent = model.library.some(({ name }) => name === draft?.name) ? 'Replace' : 'Save'
    remove.hidden = model.current.kind === 'tau'
    keepDraftInAddress()
}

// The one mutable variable, besides the timer above.
let model = init(
    load(KEYPAD_KEY, saved => isKeypadName(saved) ? saved : 'calculator', 'calculator'),
    load(LIBRARY_KEY, decodeLibrary, []),
    location.hash,
)

const dispatch = (message: Message): void => {
    const before = model
    model = update(before, message)
    render(model, before)
}

render(model)

addEventListener('hashchange', () => {
    dispatch({ kind: 'navigate', hash: location.hash })
    scrollTo(0, 0)
})

const draft = (): void => dispatch({ kind: 'draft', draft: { name: name.value, text: number.value } })
number.addEventListener('input', draft)
name.addEventListener('input', draft)
find('#draft', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault()
    dispatch({ kind: 'save' })
    storeLibrary(model.library)
    location.hash = '#table'
})

find('#add', HTMLAnchorElement).addEventListener('click', () =>
    dispatch({ kind: 'draft', draft: { name: '', text: '' } }))
find('#edit', HTMLButtonElement).addEventListener('click', () => {
    dispatch({ kind: 'edit' })
    location.hash = '#draw'
})
remove.addEventListener('click', () => {
    if (!confirm(`Delete “${model.current.name}”?`)) return
    dispatch({ kind: 'delete' })
    storeLibrary(model.library)
})
sequence.addEventListener('change', () => dispatch({ kind: 'select', name: sequence.value }))
keypad.addEventListener('change', () => {
    if (!isKeypadName(keypad.value)) return
    store(KEYPAD_KEY, keypad.value)
    dispatch({ kind: 'keypad', keypad: keypad.value })
})

from.addEventListener('change', () => dispatch({ kind: 'start', from: Number(from.value) }))
find('#restart', HTMLButtonElement).addEventListener('click', () => dispatch({ kind: 'start', from: model.from }))
find('#peek', HTMLButtonElement).addEventListener('click', () => dispatch({ kind: 'peek' }))
find('#keys', HTMLElement).addEventListener('click', ({ target }) => {
    const digit = target instanceof HTMLElement ? parseDigit(target.dataset['digit'] ?? '') : undefined
    if (digit !== undefined) dispatch({ kind: 'press', digit })
})
addEventListener('keydown', event => {
    const digit = parseDigit(event.key)
    const shortcut = event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement
    if (model.view === 'practice' && digit !== undefined && !shortcut) dispatch({ kind: 'press', digit })
})

// Opened from disk the page is already offline, and workers are not allowed.
if (location.protocol === 'https:' || location.hostname === 'localhost')
    navigator.serviceWorker?.register('sw.js').catch(console.warn)
