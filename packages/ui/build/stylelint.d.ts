import type { Config } from 'stylelint'

export interface SkelettStylelintOptions {
  /**
   * Folders whose stylesheets are a theme, given from where stylelint runs: they may hold
   * color literals, and the custom properties they define are known.
   */
  themeDirectories?: string[]
}

/**
 * The styling contract, as a stylelint config: every custom property must exist, and color
 * literals, --palette-* and --brand-* references stay inside Skelett's tokens and the folders
 * named as themes.
 */
export declare function skelettStylelint(options?: SkelettStylelintOptions): Config
