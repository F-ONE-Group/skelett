## philosophy

skelett is what the apps are made of: packages an app depends on, so that what the apps share is written once. we're building to last: simple and maintainable code, readable and strongly typed.

## packages

each package is a folder of `packages` and complete in it: its manifest, its tooling and its checks are there and are run from there. the repository's folder holds what the packages share and nothing that is installed or run: these instructions, the map, the licence, and how text is checked out and edited. a package for another side of an app, such as its backend, goes beside the others, in its own language and with its own tooling, and no package imports another.

- `packages/ui`: `@f-one/skelett`, for npm. what the apps' pages are made of.

## coding guidelines

- do not write or modify readmes
- an app may take a new version without changing its own code: a change that breaks an app is made together with the apps that use it.

## `packages/ui`

what the apps' pages are made of: its fields, components, layouts and form layer, and the look they share. an app states what its content is, and skelett decides how it is drawn.

### how an app takes it

it is the package `@f-one/skelett`. it ships its sources, typescript and css as they are, and the app's vite compiles them: there is no build of its own. an app takes what the package exports and nothing else of `src`:

- `@f-one/skelett`: what an app gets by importing skelett, including its global styles.
- `@f-one/skelett/form`: the form layer, from which an app builds its own form hook.
- `@f-one/skelett/vite`: the plugin for the app's `vite.config.ts`. it keeps skelett out of vite's pre-bundling and names what skelett imports from other packages, runs the react compiler over skelett's sources, gives every stylesheet the `@custom-media` breakpoints, declares the order of the cascade layers ahead of every stylesheet, and applies the saved appearance before first paint.
- `@f-one/skelett/stylelint`: the styling contract as a stylelint config, to which an app names the folders of its theme.

an app pins a version of the package as that version's packed file, checked in beside its frontend (`"@f-one/skelett": "file:vendor/f-one-skelett-0.2.2.tgz"`), so an install asks nothing of this repository: not in ci, not in an image's build, not on a machine without access to it. a version is a release published on github, on a tag named `v<version>`. the tag is the version: `version` in `packages/ui/package.json` stays `0.0.0`, and is not set by hand. `.github/workflows/release.yml` packs each release with its tag's version, and publishes it to npm once that is set up, as the file says. until then an app takes the packed file from the release's run, its artifact `npm-ui`, into `vendor` beside its `frontend`: `npm install ./vendor/f-one-skelett-<version>.tgz`, and removes the file it replaces.

### coding guidelines

- the apps' builds are skelett's builds. what holds in an app's dev server does not have to hold in its production build, so a change to `build`, to `package.json` or to how styles are imported is checked in an app's production build too. no `sideEffects` in `package.json`: modules import their styles for the effect, and a bundler told otherwise drops them.
- a new import of another package in `src` goes on the list in `build/vite.js`, or an app's first page reloads when vite finds it late.
- css: every rule is in a cascade layer, `base`, `vendor`, `tokens` or `components`, in the order `src/public/base.css` declares. an app's theme is unlayered, so it wins over the tokens. colors come from the tokens' semantic roles, never as literals outside `src/ui/tokens`.
- layout: an app states what its content is, and skelett decides where it goes. what an app passes to a layout is true at every width: what a part is, what belongs together, in what order. no column counts and no widths.
  - a page is an archetype. `RecordPage` is one record: its own panels, the context beside them, and its sections. `ListPage` is many rows: what leads into the list, and the list filling the page. an archetype has the page's header, answers to its own width by container query, not the screen's, and is only as wide as its content can fill.
  - a record page has one set of columns, each a panel wide, at most 24rem: 1, 2, 3 and 4 of them from 0, 44, 68 and 92rem. panels fill them top to bottom, then across, at their own heights; the context is the last column from 68rem, and follows the record's panels below that.
  - a `Section` is a part of a page under its own heading: its panels fill the same columns, and anything else in it, such as a table, takes its whole width. a `Panel` is the unit of design, and says `wide` when its content needs more than a column. a `Row` is its fields side by side, in shares. `Grid` is for panels that belong together inside a part: a stack, or flush, one rectangle; it lays out no page.
  - a page that fits no archetype is a sign: a new archetype here, or a component of the app with its own css, as a planning board is.
- responsiveness contract: nothing scrolls horizontally at 320px, and a panel looks right from there to 24rem.
- stories: each component has its stories beside it, shown without an app's theme. from `packages/ui`, `npm run storybook`.
- checks, from `packages/ui`: `npm run typecheck`, `npm run lint`, `npm run format:check`.

## modules

each folder named here is one module. it may import itself and what's listed here, nothing else. the map, `tomography.yaml` in the repository's folder, declares this for every package, each a zone of its own, and tomography checks the code against it: `tomography check`, from anywhere in the repository. the check passes without a baseline: fix a new error, do not excuse it.

### `packages/ui`

- `src/public`: what an app gets by importing skelett, including its global styles: the package's entries. imports `form`, `form-ui`, `ui/layouts`, `ui/components`, `ui/format`, `ui/appearance`.
- `src/form`: form state and submission, with no ui. imports nothing.
- `src/form-ui`: where `form` and `ui/components` meet, so neither depends on the other. imports `form`, `ui/components`.
- `src/ui/components`: the reusable ui components and their css. imports `ui/format`, `ui/utils`.
- `src/ui/layouts`: components that arrange a page and its content. imports `ui/utils`.
- `src/ui/format`: locale-aware formatting and parsing of values. imports nothing.
- `src/ui/appearance`: the appearance preference and what applies it. imports `ui/tokens`, and from `build` the script that applies the saved appearance.
- `src/ui/utils`: small helpers shared by components and layouts. imports nothing.
- `src/ui/tokens`: the design tokens as css variables, which other css reads through `var(--x)`. imports nothing.
- `build`: what an app's build takes from skelett, as plain javascript that node runs from `node_modules`, each file with its types beside it: the vite plugin, the stylelint config and the appearance script. imports nothing of `src`.
