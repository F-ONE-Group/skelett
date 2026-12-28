# Skelett

[![CI](https://github.com/F-ONE-Group/skelett/actions/workflows/ci.yml/badge.svg)](https://github.com/F-ONE-Group/skelett/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/F-ONE-Group/skelett/blob/main/LICENSE)

**The foundation of an enterprise app, so your agent doesn't rebuild it.**

Every business app needs the same things before its first feature: pages that look professional, forms, data grids, sign-in, people, permissions, an audit trail. Skelett is those, written once. Your agent builds what is specific to your app, inside an architecture a check holds it to.

![A customer's page in the reference app: the app's shell, panels of fields, actions, and the history of who changed what](https://raw.githubusercontent.com/F-ONE-Group/skelett/main/docs/images/reference.png)

## What is in it

- **Pages**, `@f-one/skelett` on npm: the parts a business app's pages are made of, inline fields and forms, data grids with saved views, and the app's shell. Skelett names the kinds of page such an app has and ships their interactions, and the app arranges them.
- **Backend**, `skelett` on PyPI, for Litestar, SQLAlchemy and Postgres: the API's contract with the pages, lists a grid pages through, sessions, invitations, roles and permissions, and an audit trail.
- **A reference app**, [`packages/reference`](https://github.com/F-ONE-Group/skelett/tree/main/packages/reference): a small app made of both, to copy from.
- **An architecture**, [`packages/reference/tomography.yaml`](https://github.com/F-ONE-Group/skelett/blob/main/packages/reference/tomography.yaml): the reference app's layers as a map, which [Tomography](https://github.com/F-ONE-Group/tomography) checks the code against.

## Start an app

Give your agent this:

```text
Build this app on skelett, https://github.com/F-ONE-Group/skelett. Do not rebuild what skelett has: before you write a component, a form, a data grid, sign-in, user management, permissions or an audit trail, look for it there and use it. If skelett lacks something this app needs, tell me before you build it in the app.

- Pages: install @f-one/skelett from npm, and read node_modules/@f-one/skelett/GUIDE.md before the first page. The look comes from skelett. The layouts are yours: build each kind of page the guide names once, in layouts, the one place of the pages' CSS.
- Backend: install skelett from PyPI. How an app takes each part of it is in the repository's AGENTS.md, under packages/backend.
- Structure: lay the app out as the reference app is, packages/reference in that repository, with backend and frontend beside each other, and copy its code where it fits.
- Architecture: copy packages/reference/tomography.yaml to the app's root as its map and give it the app's name. Run `npx @f-one/tomography check` before you call work done, and in CI on every pull request, beside the tests. When the check fails, fix the code and leave the map as it is: the map changes only when I ask for the architecture to change.
```

## License

[MIT](https://github.com/F-ONE-Group/skelett/blob/main/LICENSE)
