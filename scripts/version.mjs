/** Browsers keep files for ten minutes. A new address for each version stops a new page from using old files. */
export const withVersion = (text, version) => text.replace(/(["'])((?:\.\/)?[\w-]+\.(?:js|css|json|svg))\1/g, `$1$2?v=${version}$1`);
