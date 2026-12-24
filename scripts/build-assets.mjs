import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const projectDir = fileURLToPath(new URL('../', import.meta.url))
export function publishStaticAssets() {
  // Public frontend repository intentionally excludes private image assets.
}
