import { copyFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { projectDir, publishStaticAssets } from './build-assets.mjs'

const compiler = join(projectDir, 'node_modules/@dcloudio/vite-plugin-uni/bin/uni.js')
const outputDir = join(projectDir, 'dist/build/h5')
const result = spawnSync(process.execPath, [compiler, 'build', '-p', 'h5', '--mode', 'production'], {
  cwd: projectDir,
  env: { ...process.env, UNI_OUTPUT_DIR: outputDir },
  stdio: 'inherit',
})
if (result.error) throw result.error
if (result.status !== 0) process.exitCode = result.status ?? 1
else publishStaticAssets(outputDir)
