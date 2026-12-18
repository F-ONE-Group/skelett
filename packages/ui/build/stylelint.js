import { readdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import unknownCustomProperties from 'stylelint-value-no-unknown-custom-properties'

const cssFiles = (directory) =>
  readdirSync(directory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => `${directory}/${file}`)

const tokenFiles = cssFiles(fileURLToPath(new URL('../src/ui/tokens', import.meta.url)))

// Base UI sets variables such as --transform-origin at runtime; its *CssVars files name them all.
const baseUiDirectory = dirname(fileURLToPath(import.meta.resolve('@base-ui/react/package.json')))
const baseUiVariables = Object.fromEntries(
  readdirSync(baseUiDirectory, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('CssVars.d.ts'))
    .flatMap((file) => readFileSync(`${baseUiDirectory}/${file}`, 'utf8').match(/--[\w-]+/g) ?? [])
    .map((name) => [name, 'initial']),
)

/**
 * The styling contract, as a stylelint config: every custom property must exist, and color
 * literals, --palette-* and --brand-* references stay inside Skelett's tokens and the folders
 * named as themes, given from where stylelint runs.
 */
export function skelettStylelint({ themeDirectories = [] } = {}) {
  return {
    plugins: [unknownCustomProperties],
    rules: {
      'csstools/value-no-unknown-custom-properties': [
        true,
        {
          importFrom: [
            ...tokenFiles,
            ...themeDirectories.flatMap(cssFiles),
            { customProperties: baseUiVariables },
          ],
        },
      ],
      'color-no-hex': true,
      'function-disallowed-list': [
        'rgb',
        'rgba',
        'hsl',
        'hsla',
        'hwb',
        'lab',
        'lch',
        'oklab',
        'oklch',
        'color',
        'color-mix',
      ],
      'declaration-property-value-disallowed-list': [
        {
          '/.*/': ['/var\\(\\s*--(palette|brand)-/'],
          // visible shows through whatever hides what holds it, such as a tab out of sight.
          visibility: ['visible'],
        },
        {
          message: (property) =>
            property === 'visibility'
              ? 'Use visibility: inherit to show again: visible shows through a holder that is hidden, such as a workspace tab out of sight.'
              : 'Use semantic color roles; --palette-* and --brand-* are internal to themes.',
        },
      ],
    },
    overrides: [
      {
        files: themeDirectories.map((directory) => `${directory}/**/*.css`),
        rules: {
          'color-no-hex': null,
          'function-disallowed-list': null,
          'declaration-property-value-disallowed-list': null,
        },
      },
    ],
  }
}
