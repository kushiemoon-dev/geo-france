// The project has no @types/node: declare the one call the contrast test needs.
declare module 'node:fs' {
  export function readFileSync(path: URL, encoding: 'utf8'): string
}
