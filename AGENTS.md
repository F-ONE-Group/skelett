## philosophy

skelett is what the apps are made of: packages an app depends on, so that what the apps share is written once. we're building to last: simple and maintainable code, readable and strongly typed.

## packages

each package is a folder of `packages` and complete in it: its manifest, its tooling and its checks are there and are run from there. the repository's folder holds what the packages share and nothing that is installed or run: these instructions, the readme and its picture, the map, the licence, and how text is checked out and edited. a package for another side of an app, such as its backend, goes beside the others, in its own language and with its own tooling, and no package an app depends on imports another.

- `packages/ui`: `@f-one/skelett`, for npm. what the apps' pages are made of.
- `packages/backend`: `skelett`, for python. what the apps' backends are made of, for litestar, sqlalchemy and postgres.
- `packages/reference`: the reference app, which no app depends on: a small app made of the other two as an app is, the one place that takes both. it shows how an app is written, and its browser test is how a change to either package is tried in a whole app.

## coding guidelines

- the repository has one readme, `README.md`: its front page, and the packages' page on npm and on pypi, which take it as they are packed. it says what skelett is, in a screen, and holds the prompt an app's agent is given. it stays that short: what a package does is said here and in its guide, and no package gets a readme of its own.
- an app may take a new version without changing its own code: a change that breaks an app is made together with the apps that use it.

## `packages/ui`

what the apps' pages are made of: its fields, components, layouts and form layer, and the look they share. an app states what its content is, and skelett decides how it is drawn.

### how an app takes it

it is the package `@f-one/skelett`. it ships its sources, typescript and css as they are, and the app's vite compiles them: there is no build of its own. an app takes what the package exports and nothing else of `src`:

- `@f-one/skelett`: what an app gets by importing skelett, including its global styles.
- `@f-one/skelett/form`: the form layer, from which an app builds its forms with `createAppForm`.
- `@f-one/skelett/router`: skelett on tanstack router, for an app that uses it: the guard that asks before a page with unsaved changes is left, what reads the page again once an action is done, the pages a router shows while a page is read, where it could not be read and where there is none, and a record's route: `loadRecord` for its loader, with a new record at the address `new` and not found where there is none, and `useOpenCreated`, which puts the stored record's page in the new one's place. such a route says `gcTime: 0` and keys its page by the id of its address. also what frames a signed-in person's pages and what is shown before: `AppShell`, the navigation beside the pages, which leaves out a link the person does not hold the permission for, with signing out at its foot; `SignInPage` and `PasswordPage`, with `signInSearch` for the page to go on to; `ForgotPasswordPage` and `LinkPage`, for the links `skelett.accounts` mails: `LinkPage` does what a link is for, which is choosing a password, with a name where nobody said one, or saying yes to a new address to sign in with or to an invitation; `SignedOutPage` and `SignedOutForm`, the card those pages are, for a signed-out page of an app's own, such as signing up a company; and `PageNotAllowed`, which `pageViews` shows where the api refused a page with a 403. each is optional: an app whose people keep several pages open frames them in a `Workspace`. the router is an optional peer, and nothing else of skelett imports it.
- `@f-one/skelett/query`: skelett on tanstack query, for an app that uses it: `createQueries` makes the app's queries from its query client, among them the rows of a list too long to hold whole, as a `DataGrid`'s config asks for them, the protocol such a list speaks, and `useGridViews`, a grid's saved views as `skelett.grid_views` keeps them. the query core is an optional peer, and nothing else of skelett imports it.
- `@f-one/skelett/api`: the pages' end of the api's contract: `createApiFetch`, the fetch every api function calls, and the `ApiError` it throws for a refusal, with the issues a form shows on its fields and the pages' words for what the backend refuses by a code, in english and german; and `newId`, an id as the backend writes them, which a new record's page makes.
- `@f-one/skelett/vite`: the plugin for the app's `vite.config.ts`. it keeps skelett out of vite's pre-bundling and names what skelett imports from other packages, runs the react compiler over skelett's sources, gives every stylesheet the `@custom-media` breakpoints, declares the order of the cascade layers ahead of every stylesheet, and applies the saved appearance before first paint.
- `@f-one/skelett/stylelint`: the styling contract as a stylelint config, to which an app names the folders of its theme. it refuses `visibility: visible`: what is shown again says `inherit`, so that an ancestor out of sight, as a `Workspace`'s tab is, hides it too.

the package carries its guide, `GUIDE.md`, for whoever builds an app on it, a person or an agent: how an app is set up, how a page is built, and every export with its doc comment and its props'. an app's own instructions point there.

an app pins a version of the package as that version's packed file, checked in beside its frontend (`"@f-one/skelett": "file:vendor/f-one-skelett-0.2.2.tgz"`), so an install asks nothing of this repository: not in ci, not in an image's build, not on a machine without access to it. a version is a release published on github, on a tag named `v<version>`, or `v<version>-alpha.<n>`, `-beta.<n>`, `-rc.<n>` or `-next.<n>` before a release: what both packages can be named by. the tag is the version: `version` in `packages/ui/package.json` stays `0.0.0`, and is not set by hand. `.github/workflows/release.yml` packs each release with its tag's version, and publishes it to npm once that is set up, as the file says. until then an app takes the packed file from the release's run, its artifact `npm-ui`, into `vendor` beside its `frontend`: `npm install ./vendor/f-one-skelett-<version>.tgz`, and removes the file it replaces.

### coding guidelines

- the apps' builds are skelett's builds. what holds in an app's dev server does not have to hold in its production build, so a change to `build`, to `package.json` or to how styles are imported is checked in an app's production build too. no `sideEffects` in `package.json`: modules import their styles for the effect, and a bundler told otherwise drops them.
- a new import of another package in `src` goes on the list in `build/vite.js`, or an app's first page reloads when vite finds it late.
- css: every rule is in a cascade layer, `base`, `vendor`, `tokens` or `components`, in the order `src/public/base.css` declares. an app's theme is unlayered, so it wins over the tokens. colors come from the tokens' semantic roles, never as literals outside `src/ui/tokens`.
- layout: an app states what its content is, and skelett decides where it goes. what an app passes to a layout is true at every width: what a part is, what belongs together, in what order. no column counts and no widths.
  - a page is an archetype, picked by what a person does on it: `ListPage` to find records, with what leads into the list, in panels that share the page's width, and the list filling the page; `RecordPage` to look at one record or edit it, with its own panels, the context beside them, and its sections; `FlowPage` to do a task in steps; `ListDetailPage` to work through records one by one, the list staying as it is while the open record changes, which the app names by its key; `InspectorPage` to check fields against their source. an archetype has the page's one header, with `status` beside the title apart from `actions`, answers to its own width by container query, not the screen's, so a narrow pane on a large screen lays out as a phone does, and is only as wide as its content can fill. resizing never loses the open record, a draft or the place in the task: a part that leaves sight stays mounted.
  - a record page has one set of columns, each a panel wide, at most 24rem: 1, 2, 3 and 4 of them from 0, 44, 68 and 92rem. panels fill them top to bottom, then across, at their own heights; the context is the last column from 68rem, and follows the record's panels below that.
  - a `Section` is a part of a page under its own heading: its panels fill the same columns, and anything else in it, such as a table, takes its whole width. a `Panel` is the unit of design, and says `wide` when its content needs more than a column. a `Row` is its fields side by side, in shares. `Grid` is for panels that belong together inside a part: a stack, or flush, one rectangle; it lays out no page.
  - what is done belongs to what it is done to. a heading's actions are an `ActionGroup`: the main one, a second where it fits, the rest under More actions. the same actions under one button are an `ActionMenu`, for a `ListItem`'s action, a `DataGrid`'s or a `SummaryTable`'s row and a `TimelineStep`'s action; one action by itself is an `ActionButton`. an action says what it does, and what holds it does the rest: it asks first where the action says so, shows it running, and shows why it was refused where it was started, until it is tried again. a page keeps no state for an action. a toast is for what the page does not show: what happened elsewhere, or to what is gone.
  - a table is for reading, a grid for exploring, a list panel for editing: `SummaryTable` shows every row, with optional actions and totals, and stacks each row's values under their names where its columns do not fit, in a `TablePanel` where it is read in one column; `DataGrid` sorts, filters and pages; `ListPanel` holds rows of fields.
  - details open in place, in a `Disclosure` under a line that sums them up, and stay mounted while closed. a short task of its own, a few fields done in a moment, such as inviting a person, opens in a dialog as a form: `form.Dialog`. a longer one opens in a `Sheet`, and so does a record looked at over the list it is from, with `modal={false}` so the list stays usable; fields saved with the record stay inline. a field that has to be shown inside something closed, or on an inspector's side that is out of sight, is brought into sight first: `focusField`, and the form layer when a save is refused.
  - an `Inspector` puts fields beside what they are checked against, and shows one side at a time, by name, where both do not fit; within a record or a step it is a part of that page, and `InspectorPage` is the page that is nothing else.
  - an empty `Panel` or `Section` is one line: its heading, its `count` and what adds to it. its `hint`, that it is `loading` and its `error` are lines of their own, so none is taken for an empty result.
  - a page that fits no archetype is a sign: a new archetype here, or a component of the app with its own css, as a planning board is.
- responsiveness contract: nothing scrolls horizontally at 320px, and a panel looks right from there to 24rem.
- the guide is written as a release is packed, by `guide/guide.js`, and nothing in it is written twice: the setup is `guide/setup.md`, the rules for a page are the `layout` and `responsiveness contract` guidelines above, and the reference is the sources' doc comments. so an export's doc comment and its props' say what an app needs to know of it, and a change to how an app is set up is made in `guide/setup.md` too. `npm run guide` writes it to look at.
- stories: each component has its stories beside it, shown without an app's theme. from `packages/ui`, `npm run storybook`.
- tests: plain logic, such as parsing and formatting, has its tests beside it as `*.test.ts`, run by node's own test runner without a dependency: `npm test`.
- checks, from `packages/ui`: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run guide`.

## `packages/backend`

what the apps' backends are made of: the api's contract with the pages, the list a grid pages through, and the database under both. it is the python package `skelett`, in `src/skelett`, and an app takes a part of it by its module, `from skelett.api import ApiSchema`, and names no file of it. it speaks the contract `packages/ui` reads: what `skelett.rows` answers is what `@f-one/skelett/query` asks for, and what `skelett.api` refuses with is what the form layer shows on a field. a change to one side of that contract is made with the other.

### how an app takes it

- an app pins a version of the package as that version's wheel, checked in beside its backend (`skelett = { path = "vendor/skelett-0.8.0-py3-none-any.whl" }` under `[tool.uv.sources]`), so an install asks nothing of this repository, as with the pages' packed file. `.github/workflows/release.yml` builds the wheel of each release with its tag's version, as python writes it (`v0.8.0-beta.1` is `0.8.0b1`), once the checks have passed, and an app takes it from the release's run, its artifact `python-backend`, into `vendor` beside its `backend`, and removes the file it replaces.
- the app's tables and skelett's own are declared on one base, `skelett.database.BaseWithTimestamps`, and so are one metadata: skelett ships models and no migrations, and the app's alembic writes the revision for both. an app keeps what it wants to say of a row of skelett's in a table of its own that names the row.
- the app connects once, `skelett.database.connect(url)`, and repos open their sessions on that.
- the app is made by `skelett.app.create_app`, of its routes, its `Access`, its engine and its metadata: litestar with the parts wired as the points below say, each part taken where its table is in the metadata. as it starts it stops where a route says no policy, before it touches its database, then brings the database to the newest revision, one process at a time where several start at once. an app that wants another wiring makes its litestar itself, of the same parts.
- the app gives litestar `skelett.api.refusal_handlers` as its `exception_handlers`, beside any of its own.
- a record two people may have open is declared with `skelett.database.RevisionMixin`. its document carries its revision, the pages send it back with what they save, with `null` from a page that read none, as a new record's does, and the operation that stores it asks `skelett.api.same_revision`: a save of another revision than the stored one, of a record that is gone, or of a new record where one is stored, is a stale save, refused with a 409 and the code `stale`. a new record is stored under the id its page made, where `skelett.database.is_id` says that it is one of the model's, and what is none is answered as a record that is not there.
- the app makes one `skelett.access.Access`, of its permissions and of where a request is about, and gives litestar its guard, its controller and `check_routes`. every route says who it is for in its `opt`, `requires(OrderPermission.READ)`, `SIGNED_IN` or `PUBLIC`, and an app with a route that does not say refuses to start. with `describe_routes` beside it, as `create_app` wires it, the api's description says each route's policy, the permission it asks for; an app whose description is written for its customers leaves that out. a route never checks a role: it names a permission, and roles are data.
- an app that invites people or lets them sign up makes one `skelett.accounts.Accounts`, with the function that mails a link, and lists its two controllers among its routes. writing the mail and sending it stay the app's. where an app has nothing to mail with, on a developer's machine or before its mailbox is set up, it says `hand_over`: a link that whoever looks after people asked for is then theirs to pass on, and a link asked for any other way is told to nobody. an app that keeps routes of its own for this mails from its operations, by `link` and `follow`, gives no such function and lists neither controller. a link is mailed to an address, and whoever follows it shows the address to be theirs: so an invitation or a sign-up makes no account until its link is followed, and a new address is an account's login once its link is. what an app adds to that, such as the company a sign-up names, it keeps in the link's `data` and does in `followed`; a flow of its own is a link with a purpose of its own.
- the app says which of its models the audit trail watches, `skelett.audit.watch(OrderModel, "order", label="number")`, and `watch_access()` for who was given what. an app that takes `skelett.accounts` watches its links too, `watch(AccountLinkModel, "account_link", label="login", parent=("account", "account_id"), left_out={"token_hash"})`, for who asked for which link and that it was followed. what is written past the orm, with a bulk update or delete, the trail does not see: an operation that does that records it itself.
- time and randomness are asked of `skelett.ports`, by skelett and by the app, so a test or a simulation replaces them once for both.

### coding guidelines

- what an app does today is the default: a part is taken from the apps' own code, and stays as they wrote it where they agree.
- a part is useful on its own. an app that wants the list and not the sessions takes the list.
- skelett names no table of an app's and no setting of an app's: what it needs to know, the app passes in.
- a record's id is a string to skelett, whatever an app writes in it.
- tests: `tests`, run from `packages/backend` with `uv run pytest`, on a database of their own in the postgres of `compose.yaml` (`docker compose up -d --wait`), or the one `TEST_DATABASE_URL` names, whose name ends in `_test`: the tests drop their database and make it anew. they run `tests/example`, a small app made of skelett, as an app's own tests run the app: through `skelett.testing`, which an app's tests use too.
- checks, from `packages/backend`: `uv run ruff check .`, `uv run ruff format --check .`, `uv run pyright`, `uv run pytest`.

## `packages/reference`

the reference app: a register of customers, with a backend in `backend` and pages in `frontend`, each laid out as an app's is. it is one resource end to end, so that every part of skelett has one place where it is used as meant: the list a grid pages through with its saved views, a record's page with its form, a save refused on a field and a stale one taken, actions that ask and are refused, permissions on routes and on what the pages show, the history of a record, signing in and the shell, people invited by a mailed link and looked after on a page of their own, and a person's own account, where they ask to sign in with another address.

- it is an example and a test, and no product: it gets no feature skelett does not need shown.
- its code is what an app's agent copies: it is written as an app's own is, takes skelett as an app does (`frontend` as the packed package, `backend` by path), and uses nothing of either package that an app could not.
- a part added to skelett is used here in the same change, and what is clumsy to use here is changed in skelett, not worked around here.
- backend, from `packages/reference/backend`: `uv run ruff check .`, `uv run ruff format --check .`, `uv run pyright`, `uv run pytest`, on the postgres of `packages/backend/compose.yaml`. `uv run alembic revision --autogenerate -m "…"` writes a revision.
- frontend, from `packages/reference/frontend`: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`. it installs `packages/ui` as packed files, a copy: `npm run skelett` takes it again after a change there.
- the browser test, `npm run e2e` from `frontend`, clicks through the built app against the backend's app for it, `app/e2e.py` (`uv run litestar --app app.e2e:app run --port 8011` from `backend`): the app with two people, a few customers and an outbox that shows anybody what it would have mailed. what an app deploys is `app/app.py`, which has none of these and no setting that adds them: what is for trying an app out is a start of its own, not a setting of the deployed one.

## modules

each folder named here is one module. it may import itself and what's listed here, nothing else. the map, `tomography.yaml` in the repository's folder, declares this for every package, each a zone of its own, and tomography checks the code against it: `tomography check`, from anywhere in the repository. the check passes without a baseline: fix a new error, do not excuse it.

### `packages/ui`

- `src/public`: what an app gets by importing skelett, including its global styles: the package's entries. imports `form`, `form-ui`, `router`, `query`, `api`, `ui/layouts`, `ui/components`, `ui/format`, `ui/appearance`.
- `src/form`: form state and submission, with no ui. imports nothing.
- `src/form-ui`: where `form` and `ui/components` meet, so neither depends on the other. imports `form`, `ui/components`.
- `src/router`: skelett on tanstack router, an entry of its own. imports `form`, `form-ui`, `ui/components`, `ui/layouts`.
- `src/query`: skelett on tanstack query, an entry of its own. imports `ui/components`.
- `src/api`: the fetch an app's api functions call and the error it throws, read from the refusal `skelett.api` sends. an entry of its own. imports nothing.
- `src/ui/components`: the reusable ui components and their css, with `access` among them: `AccessProvider`, which takes what the session's document says the person holds, `useMay` and `May`, and an action's `requires`, by which a group leaves out what the person may not do. imports `ui/format`, `ui/utils`.
- `src/ui/layouts`: components that arrange a page and its content. imports `ui/utils`.
- `src/ui/format`: locale-aware formatting and parsing of values. imports nothing.
- `src/ui/appearance`: the appearance preference and what applies it. imports `ui/tokens`, and from `build` the script that applies the saved appearance.
- `src/ui/utils`: small helpers shared by components and layouts. imports nothing.
- `src/ui/tokens`: the design tokens as css variables, which other css reads through `var(--x)`. imports nothing.
- `guide`: what writes the guide a release ships. imports nothing.
- `build`: what an app's build takes from skelett, as plain javascript that node runs from `node_modules`, each file with its types beside it: the vite plugin, the stylelint config and the appearance script. imports nothing of `src`.

### `packages/backend`

each folder of `src/skelett` is one module, and a part an app takes.

- `ports`: the clock and the randomness, which a test or a simulation replaces. imports nothing.
- `database`: the base the tables are declared on, their ids and what tells one of a model's from what is none, a record's revision, the connection, the repo, and bringing a database to the newest revision, which one process does at a time. imports `ports`.
- `api`: the api's contract with the pages: `ApiSchema`, camelCase on the wire, and how a request is refused, with a stale save among it. what the database refuses of a request is a conflict, a 409; of that, only a duplicate key, a missing reference or a row still referenced is the caller's, and anything else is logged as the app's fault. imports nothing.
- `rows`: the list a grid pages through, filtered, sorted and paged by the database. a value that is not of its field's type is refused, not passed on to the database. text is found by a pattern, `ilike`, in which `%` is any text, `_` any one character, and `\` before one of those two or itself says that it is the character: whoever sends what a person typed writes those three so, as `rowRequest` of `@f-one/skelett/query` does, and a pattern that ends in a single `\` is refused. imports `api`, `database`.
- `access`: who is calling and what they may do. accounts, their passwords and sessions; permissions, which an app names in code as enums of `Permission`; roles, each a set of them, which an account holds in a scope or everywhere; api keys, which hold permissions of the same catalog; the guard that asks every route's policy, and `/session`. imports `api`, `database`, `ports`.
- `audit`: who changed what, from what to what. an app names the models to `watch`, and every row of them that is made, changed or deleted is an entry, written in the transaction that does it; what changes no row, an operation records with `record`. an entry names who did it by the request's principal. the database refuses to change one, to delete one while it is kept, which is for ever unless the app says for how many years, and to empty the trail, by triggers the app's revision makes from `protection`, and `check_protected` stops an app whose database lacks them or has them run anything else: a trail made by an earlier skelett is brought to this by a revision that runs `protection` again. it holds against everybody but the role that owns the table. imports `access`, `rows`, `api`, `database`, `ports`.
- `grid_views`: a grid's saved views, each person's own: a view's schema, which is the `DataGridConfig` of `packages/ui` and changes with it, no larger than a grid makes one, the table, which keeps one default per grid and person, and the routes a grid's view store calls. imports `access`, `api`, `database`.
- `accounts`: how people come by an account and how accounts are looked after, optional on top of `access`: one kind of single-use link, mailed by the app to an address that whoever follows it shows to be theirs, for an invitation, into a scope or everywhere, a sign-up, which an app lets people do or not, a forgotten password and a new address to sign in with; and the routes of the page that manages people, their invitations, their roles and their lock, for whoever holds `AccountPermission` everywhere, whatever the app says a request is about. imports `access`, `rows`, `api`, `database`, `ports`.
- `app`: an app's start in one call, `create_app`: litestar with the parts wired as they belong together. imports `grid_views`, `audit`, `access`, `api`, `database`.
- `testing`: what an app's tests are written with: the app on a database of its own, which they drop and make anew and so take only where its name ends in `_test`, its clock, and a client signed in as a person who holds what the test says. imports `access`, `ports`.

### `packages/reference`

an app's layers, in both halves; a layer imports the ones below it.

- `backend`: `app` (the app, made by `create_app`, and the browser test's start of it), `migrations` (the revisions, beside the app: nothing imports them), `controllers` (the routes, each with its policy), `operations` (the work behind a route), `repos` (the queries), `models` (the tables), `database` (the engine), `config` (the settings and the app's `Access`), `datatypes` (the schemas and the permissions).
- `frontend/src/application`: `app` (the root and the router), `routes` (the pages, one file per address), `data` (what reads and writes each resource, and the session), `skelett-adapter` (the form hook and the theme).
