An app is a Vite and React app that takes `@f-one/skelett`, which ships its sources: the app's Vite compiles them, so the app's build is Skelett's. The files below are the whole of the setup. Everything else in an app is its own pages, data and texts.

### Packages

`@f-one/skelett`, `react`, `react-dom` and `@tanstack/react-form`. With `@tanstack/react-router` the app takes `@f-one/skelett/router`, and with `@tanstack/query-core` it takes `@f-one/skelett/query`; both are optional. For the build: `vite`, `@vitejs/plugin-react`, `@rolldown/plugin-babel`, `babel-plugin-react-compiler`, and `stylelint` for the styling contract.

### `vite.config.ts`

```ts
import babel from '@rolldown/plugin-babel'
import { skelett } from '@f-one/skelett/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), skelett()],
})
```

`skelett()` compiles Skelett's sources, gives every stylesheet the `@custom-media` breakpoints, declares the order of the cascade layers and applies the saved appearance before first paint. A router's plugin, if any, goes before `react()`.

### `stylelint.config.js`

```js
import { skelettStylelint } from '@f-one/skelett/stylelint'

export default skelettStylelint({ themeDirectories: ['src/application/skelett-adapter/theme'] })
```

The theme's folder is the one place for the app's colours. Every other stylesheet uses the semantic roles, such as `var(--text-secondary)`.

### Folders

```
src/application/
  app/              main.tsx, App.tsx, router.ts
  routes/           the pages, one file per address
  components/       what several pages share
  layouts/          the app's version of each archetype it uses, with its CSS
  data/             queryClient.ts and what reads and writes each resource
  skelett-adapter/  form.ts, theme/
  texts/            the app's own texts
```

### `skelett-adapter/theme/brand.css`

The app's look over Skelett's neutral one is its brand, as one scale of twelve steps with the palette's step meanings, in both appearances, and the text on step 9. The accent, links, the focus ring and the selection follow it, and so does the frame around the pages, the navigation and the bar: step 12 in light, step 1 in dark. So step 12 is dark enough for white text. The stylesheet is unlayered, so it wins over Skelett's tokens, and a role the brand should not have is set here too.

```css
:root {
  --brand-1: #fdfdfe;
  /* …2 to 11 */
  --brand-12: #1f2d5c;
  --brand-contrast: #ffffff;
}

:root[data-appearance='dark'] {
  --brand-1: #11131f;
  /* …2 to 12, and --brand-contrast */
}
```

### `app/main.tsx` and `app/App.tsx`

```tsx
import { initializeAppearance } from '@f-one/skelett'
import '../skelett-adapter/theme/brand.css'

initializeAppearance()
createRoot(document.getElementById('root')!).render(<App />)
```

```tsx
import { germanMessages, LocaleContext, SkelettProvider } from '@f-one/skelett'

export default function App() {
  return (
    <SkelettProvider messages={germanMessages}>
      <LocaleContext value="de-AT">
        <RouterProvider router={router} />
      </LocaleContext>
    </SkelettProvider>
  )
}
```

Skelett says its own texts in English without `messages`, and in German with `germanMessages`. Dates and numbers follow `LocaleContext`.

### `skelett-adapter/form.ts`

```ts
import { createAppForm } from '@f-one/skelett/form'
import { UnsavedChangesGuard } from '@f-one/skelett/router'

export const { useAppForm, useRecordForm, withForm, withFieldGroup } = createAppForm({
  formComponents: { UnsavedChangesGuard },
})
```

Every form of the app is built from these. A record's page uses `useRecordForm`; a short form in a dialog is a `form.Dialog`.

### `app/router.ts` and `routes/__root.tsx`

```ts
import { pageViews } from '@f-one/skelett/router'

export const router = createRouter({ routeTree, ...pageViews })
```

```tsx
import { ReloadAfterActions } from '@f-one/skelett/router'

export const Route = createRootRoute({
  component: () => (
    <ReloadAfterActions>
      <Outlet />
    </ReloadAfterActions>
  ),
})
```

`pageViews` is what every route shows while it is read, where it failed and where there is none. `ReloadAfterActions` has the routes' loaders run again once an action or a dialog's form is done, so no action says how its page is loaded.

A record's route reads it with `loadRecord`, says `gcTime: 0` and keys its page by the id of its address:

```tsx
export const Route = createFileRoute('/trucks/$truckId')({
  loader: ({ params }) => loadRecord(params.truckId, { create: newTruck, read: getTruck }),
  gcTime: 0,
  component: function TruckRoute() {
    return <TruckPage key={Route.useParams().truckId} />
  },
})
```

### `routes/sign-in.tsx` and the route the pages are under

With skelett's backend (`skelett.access`), signing in is one page and the pages' frame one layout. Both are optional: an app with its own sign-in or its own frame, such as a `Workspace`, leaves them out.

```tsx
import { SignInPage, signInSearch } from '@f-one/skelett/router'

export const Route = createFileRoute('/sign-in')({
  validateSearch: signInSearch,
  component: function SignInRoute() {
    return <SignInPage title="Reference" onSignIn={signIn} goOnTo={Route.useSearch().goOnTo} />
  },
})
```

```tsx
import { AccessProvider } from '@f-one/skelett'
import { AppShell } from '@f-one/skelett/router'

export const Route = createFileRoute('/_pages')({
  beforeLoad: async ({ location }) => {
    const session = await readSession()
    if (!session) throw redirect({ to: '/sign-in', search: { goOnTo: location.href } })
    if (session.hasFirstPassword) throw redirect({ to: '/password' })
    return { session }
  },
  component: function Pages() {
    const { session } = Route.useRouteContext()
    return (
      <AccessProvider held={session.held}>
        <AppShell
          name="Reference"
          navigation={[{ links: [{ title: 'Customers', icon: UsersIcon, to: '/customers' }] }]}
          person={session.name}
          onSignOut={signOut}
        >
          <Outlet />
        </AppShell>
      </AccessProvider>
    )
  },
})
```

`AppShell` is the navigation beside the pages, with a link left out where the person does not hold what it `requires`, and signing out at its foot. `AccessProvider` says what the person holds to `useMay`, `May` and every action's `requires`. `/password` is a `PasswordPage`, where a person whose password somebody else set chooses their own. With `skelett.accounts`, `ForgotPasswordPage` asks for a mailed link and `LinkPage` is where every such link leads: for a new password, an invitation, a sign-up and a new address to sign in with. A page the API refuses with a 403 shows as `PageNotAllowed`, through `pageViews`.

### `data/api.ts` and `data/queryClient.ts`

```ts
import { createApiFetch } from '@f-one/skelett/api'

export const apiFetch = createApiFetch({
  // The session ran out. A read leads to signing in; a save or an action is refused where the
  // person is, as its form or its action shows it, so what they entered stays.
  onUnauthorized: (url, method) => {
    if (method === 'GET') showSignIn()
  },
})
```

```ts
import { createQueries } from '@f-one/skelett/query'
import { QueryClient } from '@tanstack/query-core'

export const queryClient = new QueryClient()
export const { useObserved, useGridRows, useGridViews } = createQueries(queryClient)
```

Every API function calls `apiFetch`, which throws the `ApiError` skelett's forms and actions read. Where the session ends or another person signs in, the app clears its query client, so nobody is shown what the queries found for somebody else, and it asks once for what the API refuses, a status under 500. A new record's id is made by its page, with `newId('cust')`. A list too long to hold whole is a `RowList`: the backend filters, sorts and pages it, and `useGridRows` gives a `DataGrid` its rows. `useGridViews` keeps the grid's saved views in the backend.

### The reference app

The repository's `packages/reference` is a whole app made this way, frontend and backend: one resource with its list, its record's page, its actions, permissions and history. Its files are the pattern for each of an app's own.
