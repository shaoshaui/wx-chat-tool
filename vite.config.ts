import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import { wechatSubpackageChunks } from './scripts/wechat-subpackage-chunks'

const sourcePreview: Plugin = {
  name: 'source-preview',
  enforce: 'pre',
  config() {
    throw new Error('此仓库仅供源码阅读，请通过官网体验工具。')
  },
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_GOLD_')
  const proxy: Record<string, ProxyOptions> = {}
  for (const [prefix, value] of [
    ['/_gold-dev/api', env.VITE_GOLD_API_URL],
    ['/_gold-dev/service', env.VITE_GOLD_SERVICE_URL],
    ['/_gold-dev/assets', env.VITE_GOLD_ASSET_ORIGIN],
  ]) {
    if (!value || !/^https?:\/\//.test(value)) continue
    const url = new URL(value)
    proxy[prefix] = {
      target: url.origin, changeOrigin: true,
      rewrite: path => url.pathname.replace(/\/+$/, '') + path.slice(prefix.length),
    }
  }
  return {
    plugins: [
      sourcePreview,
      (typeof uni === 'function' ? uni : (uni as { default: typeof uni }).default)(),
      wechatSubpackageChunks(),
    ],
    server: { proxy },
    resolve: {
      alias: [{ find: /^pdf-lib$/, replacement: fileURLToPath(new URL('./node_modules/pdf-lib/dist/pdf-lib.esm.min.js', import.meta.url)) }],
    },
    build: { target: 'es2019' },
  }
})
