# The old addresses

The game was first published as Riftline at `https://anton037.github.io/Riftline/`, then as Lanternfolk at
`https://anton037.github.io/Lanternfolk/`. The repository is now `Anton037/Papertale` and GitHub Pages serves the game
at `https://anton037.github.io/Papertale/`; both old addresses are empty. These two files make old links, bookmarks
and installed copies land on the new address:

- `index.html` sends visitors to the new address (and clears the old address's offline copy in their browser).
- `sw.js` replaces the old service worker: browsers that installed the game at an old address check this file for
  updates, so they receive it, drop the old offline copy, unregister it and move open tabs to the new address.

Progress comes along on its own: every address shares the same site (`anton037.github.io`), so Papertale finds the
Lanternfolk save and carries it over, and it removes the old card game's saves (keeping only the sound volumes and the
performance overlay setting).

## Publishing

For each old name (`Lanternfolk`, and `Riftline` if old links to it still matter):

1. Create a new public repository with that name, put `index.html` and `sw.js` from this folder in its root, and
   enable GitHub Pages for it (Settings > Pages > Deploy from a branch, `main`, `/ (root)`).
2. Open `https://anton037.github.io/<name>/`: it should land on the new address.

A renamed repository redirects its git and web URLs on github.com, but not its Pages site; that is what this
small repository is for. Creating it also ends GitHub's git redirect for the old name, which nothing here needs.
