import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { loadEnv } from 'vite'
import { projectDir } from './build-assets.mjs'

const platform = process.argv[2]
if (platform !== 'h5' && platform !== 'mp-weixin') {
  console.error('用法: node scripts/dev-prod.mjs h5|mp-weixin')
  process.exit(1)
}

const env = loadEnv('production', projectDir, 'VITE_GOLD_')
console.log(`本地运行线上环境 ${platform} → ${env.VITE_GOLD_API_URL || '未配置 API'}`)

const compiler = join(projectDir, 'node_modules/@dcloudio/vite-plugin-uni/bin/uni.js')
const child = spawn(process.execPath, [compiler, '-p', platform, '--mode', 'production'], {
  cwd: projectDir,
  stdio: 'inherit',
  env: { ...process.env, VITE_GOLD_STATIC_PREVIEW_ORIGIN: env.VITE_GOLD_API_URL || '' },
})
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code ?? 1)
})
