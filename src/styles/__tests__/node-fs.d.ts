// The project has no @types/node: declare the calls the tests need.
declare module 'node:fs' {
  export function readFileSync(path: URL, encoding: 'utf8'): string
  export function existsSync(path: URL): boolean
}
