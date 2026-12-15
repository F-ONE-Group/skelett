// Plain JavaScript without DOM types: an app's build runs this in Node, from node_modules, where
// Node strips no types. The appearance module hands both on to the browser's code.

export const appearanceStorageKey = 'skelett.appearance'

/**
 * Inline classic script that applies the saved appearance before first paint, matching
 * initializeAppearance(). Place it in <head> ahead of the application bundle.
 */
export const appearanceScript = `(function(){var s;try{s=localStorage.getItem(${JSON.stringify(appearanceStorageKey)})}catch(e){}document.documentElement.dataset.appearance=s==='light'||s==='dark'?s:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()`
