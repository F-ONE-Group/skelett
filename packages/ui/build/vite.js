import postcssGlobalData from '@csstools/postcss-global-data'
import babel from '@rolldown/plugin-babel'
import { reactCompilerPreset } from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import postcssCustomMedia from 'postcss-custom-media'
import { appearanceScript } from './appearanceScript.js'

// The order of Skelett's cascade layers, as src/public/base.css declares it.
const layerOrder = '@layer base, vendor, tokens, components;'

const sources = fileURLToPath(new URL('../src/', import.meta.url)).replaceAll('\\', '/')
const breakpoints = `${sources}ui/tokens/breakpoints.css`

/*
 * What Skelett's sources import from other packages. Skelett is not pre-bundled, so Vite does
 * not look into it for them before the first page asks: named here, they are ready by then, and
 * no page reloads for one found late. A new import of a package in src goes on this list.
 */
const dependencies = [
  '@base-ui/react/alert-dialog',
  '@base-ui/react/button',
  '@base-ui/react/collapsible',
  '@base-ui/react/combobox',
  '@base-ui/react/context-menu',
  '@base-ui/react/dialog',
  '@base-ui/react/drawer',
  '@base-ui/react/input',
  '@base-ui/react/menu',
  '@base-ui/react/merge-props',
  '@base-ui/react/popover',
  '@base-ui/react/radio',
  '@base-ui/react/radio-group',
  '@base-ui/react/scroll-area',
  '@base-ui/react/select',
  '@base-ui/react/separator',
  '@base-ui/react/switch',
  '@base-ui/react/tabs',
  '@base-ui/react/toast',
  '@base-ui/react/toggle',
  '@base-ui/react/toggle-group',
  '@base-ui/react/tooltip',
  '@base-ui/react/use-render',
  '@tanstack/react-form',
  'leaflet',
]

// What only an app that takes that entry has installed, the queries' and the router's: named
// where it is there for Skelett to import.
const fromHere = createRequire(import.meta.url)
const optionalDependencies = ['@tanstack/query-core', '@tanstack/react-router'].filter(
  (dependency) => {
    try {
      fromHere.resolve(dependency)
      return true
    } catch {
      return false
    }
  },
)

// Skelett's sources, wherever the package is: Vite names a file with forward slashes, and Babel,
// which is handed the same pattern, with the machine's own. A dev server names a .ts file of a
// package with a query after it, its version.
const ownSources = new RegExp(
  `^${sources.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('/', '[/\\\\]')}.*\\.tsx?(?:$|\\?)`,
)

/**
 * What an app's build needs to compile Skelett: its sources go through the app's own pipeline
 * and the React Compiler they are written for, every stylesheet of the app and of Skelett can
 * use the @custom-media breakpoints without importing them, and the saved appearance is applied
 * before first paint.
 */
export function skelett() {
  return [
    {
      name: 'skelett',
      config: () => ({
        // One copy of what Skelett shares with the app, also where Skelett is a linked checkout
        // with packages of its own beside it.
        resolve: {
          dedupe: [
            'react',
            'react-dom',
            '@tanstack/query-core',
            '@tanstack/react-form',
            '@tanstack/react-router',
          ],
        },
        optimizeDeps: {
          exclude: ['@f-one/skelett'],
          include: [...dependencies, ...optionalDependencies].map(
            (dependency) => `@f-one/skelett > ${dependency}`,
          ),
        },
        css: {
          postcss: {
            plugins: [postcssGlobalData({ files: [breakpoints] }), postcssCustomMedia()],
          },
        },
      }),
      transformIndexHtml(_html, { path }) {
        // Ahead of every stylesheet, on every page: which one loads first depends on how the
        // bundler splits them, and the first to name a layer would otherwise set the order.
        const layers = { tag: 'style', children: layerOrder, injectTo: 'head-prepend' }
        if (path !== '/index.html') return [layers]
        return [layers, { tag: 'script', children: appearanceScript, injectTo: 'head' }]
      },
    },
    // Skelett's own sources alone, which an app's compiler leaves out as a package's. The
    // compiler too passes by what is under node_modules, unless it is told what its sources are.
    babel({
      include: [ownSources],
      exclude: [],
      presets: [reactCompilerPreset({ sources: () => true })],
    }),
  ]
}
