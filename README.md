# Numpad

A mnemonic tool for the digits of τ. Groups of digits become paths on a numeric
keypad, like phone lock-screen patterns.

- The red circle is the start and the triangle is the end.
- A blue badge marks a repeated digit, with a number when it repeats more than
  twice. A blue triangle means the path ends on a double.

Open `index.html` in a browser: the whole app is in that file. Served over HTTPS
it also works offline and can be installed.

**Table** shows the first 800 decimals in hand-chosen groups, a hundred per block.
**Draw** shows the path of any number; `#draw/283-185` links to one. Words in
quotes describe the group before them, as in `283 "hook" 185 "zigzag"`; the
first hundred digits of τ come described. The address keeps all of a draft, its
name included, so a bookmark keeps it too.
**Practice** asks for the digits, by tapping the keypad or typing.

To add a number, write it in Draw and save it under a name. To regroup τ or go
past 800 digits, press Edit in its table and save the copy. Saved numbers stay in
that browser.

## Development

The source is in `src/`. The built `index.html`, `sw.js` and `icon.svg` are
committed, so that GitHub Pages can serve the repository as it is.

```sh
nix develop      # Node, esbuild and TypeScript
npm run build    # src/ -> index.html, sw.js, icon.svg
npm run check    # types and tests
```

There are no npm packages to install. The tests compute τ from Machin's formula
and compare it with the table. `icon.png` is `icon.svg` rendered at 512×512.
