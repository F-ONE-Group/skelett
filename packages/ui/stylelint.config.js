import { skelettStylelint } from './build/stylelint.js'

// Skelett's own tokens are where its color literals are.
export default skelettStylelint({ themeDirectories: ['src/ui/tokens'] })
