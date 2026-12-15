import type { Plugin } from 'vite'

/**
 * What an app's build needs to compile Skelett: its sources go through the app's own pipeline
 * and the React Compiler they are written for, every stylesheet of the app and of Skelett can
 * use the @custom-media breakpoints without importing them, and the saved appearance is applied
 * before first paint.
 */
export declare function skelett(): Plugin[]
