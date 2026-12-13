# The old address

The game was first published as Riftline at `https://anton037.github.io/Riftline/`. The repository is now
`Anton037/Lanternfolk`, GitHub Pages serves the game at `https://anton037.github.io/Lanternfolk/`, and the old address
is empty. These two files make old links and installed copies land on the new address:

- `index.html` sends visitors to the new address (and clears the old offline copy in their browser).
- `sw.js` replaces the old service worker: browsers that installed Riftline check this file for updates, so they
  receive it, drop the old offline copy, unregister it and move open tabs to the new address.

Old saves don't matter here: Lanternfolk 8 is a new game, and it removes the old game's saves itself (keeping only
the sound volumes and the performance overlay setting).

## Publishing

1. Create a new public repository named `Riftline`, put `index.html` and `sw.js` from this folder in its root, and
   enable GitHub Pages for it (Settings > Pages > Deploy from a branch, `main`, `/ (root)`).
2. Open `https://anton037.github.io/Riftline/`: it should land on the new address.

A renamed repository redirects its git and web URLs on github.com, but not its Pages site; that is what this
small repository is for. Creating it also ends GitHub's git redirect for the old name, which nothing here needs.
