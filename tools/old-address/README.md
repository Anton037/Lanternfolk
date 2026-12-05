# The old address

The game was published as Riftline at `https://anton037.github.io/Riftline/`. After the repository is renamed to
Lanternfolk, GitHub Pages serves it at `https://anton037.github.io/Lanternfolk/` and the old address would be empty.
These two files keep old links and installed copies working:

- `index.html` sends visitors to the new address (and clears the old offline copy in their browser).
- `sw.js` replaces the old service worker: browsers that installed Riftline check this file for updates, so they
  receive it, drop the old offline copy, unregister it and move open tabs to the new address.

Saves are not affected: they belong to `https://anton037.github.io` as a whole, not to a path.

## Publishing

1. Rename the repository `Anton037/Riftline` to `Anton037/Lanternfolk` (Settings > General) and wait for the Pages
   deployment of `main` to finish at the new address.
2. Create a new public repository named `Riftline`, put `index.html` and `sw.js` from this folder in its root, and
   enable GitHub Pages for it (Settings > Pages > Deploy from a branch, `main`, `/ (root)`).
3. Open `https://anton037.github.io/Riftline/`: it should land on the new address.

A renamed repository redirects its git and web URLs on github.com, but not its Pages site; that is what this
small repository is for. Creating it also ends GitHub's git redirect for the old name, which nothing here needs.
