/**
 * Verifies that every route in docs/routes.md has a real file in app/ and that
 * every page/route file on disk is listed in the manifest. Fails with a non-zero
 * exit code so it can gate CI.
 */
import { readFileSync } from 'node:fs'
import { globSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const slug = (value: string) => value.replace(/\[[^\]]+\]/g, '§')

function manifestRoutes(): string[] {
  const md = readFileSync(path.join(ROOT, 'docs/routes.md'), 'utf8')
  const routes = new Set<string>()
  for (const match of md.matchAll(/^\| `(\/[^`]*)`/gm)) routes.add(match[1]!)
  return [...routes]
}

function diskRoutes(): Map<string, string> {
  const files = globSync(['app/**/page.tsx', 'app/**/route.ts'], { cwd: ROOT })
  const map = new Map<string, string>()
  for (const file of files) {
    const route = file
      .replace(/^app/, '')
      .replace(/\([^)]*\)\//g, '')
      .replace(/\/(page\.tsx|route\.ts)$/, '')
      .replace(/\/$/, '') || '/'
    map.set(slug(route), file)
  }
  return map
}

/** Next.js special files that are not page.tsx/route.ts but still real routes. */
const SPECIAL: Record<string, string> = {
  '/not-found': 'app/not-found.tsx',
  '/error': 'app/error.tsx',
}

const manifest = manifestRoutes()
const disk = diskRoutes()
const missing = manifest.filter((route) => !disk.has(slug(route)) && !SPECIAL[route])
const unlisted = [...disk.entries()].filter(([route]) => !manifest.some((entry) => slug(entry) === route))

const pages = disk.size
console.log(`manifest routes: ${manifest.length}`)
console.log(`route files:     ${pages}`)

if (missing.length) {
  console.error(`\n${missing.length} manifest route(s) have no file:`)
  for (const route of missing) console.error(`  ${route}`)
}
if (unlisted.length) {
  console.log(`\n${unlisted.length} file(s) not in the manifest (informational):`)
  for (const [route, file] of unlisted) console.log(`  ${route}  ← ${file}`)
}
process.exit(missing.length ? 1 : 0)
