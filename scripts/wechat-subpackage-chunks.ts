import { posix } from 'node:path'
import { parseSubpackagesRootOnce } from '@dcloudio/uni-cli-shared'
import type { Plugin } from 'vite'
import type { OutputChunk } from 'rollup'

// Uni-app puts these third-party libraries in common/vendor.js even when only a tool uses them.
const toolLibraries = new Set(['lunar-typescript', 'relationship.js', 'qrcode'])

export function wechatSubpackageChunks(): Plugin {
  let roots: string[] = []
  const packageRoot = (file: string) => roots.find(root => file.startsWith(root + '/')) ?? ''
  return {
    name: 'gold:wechat-subpackage-chunks',
    apply: () => process.env.UNI_PLATFORM === 'mp-weixin' && !process.env.UNI_SUBPACKAGE,
    configResolved() {
      roots = parseSubpackagesRootOnce(process.env.UNI_INPUT_DIR!, 'mp-weixin')
    },
    outputOptions(options) {
      const original = options.manualChunks
      if (typeof original !== 'function') return
      options.manualChunks = (id, info) => {
        const pkg = id.replace(/\\/g, '/').match(/\/node_modules\/([^/]+)\//)?.[1]
        if (pkg === 'fflate') return 'packages/office/local'
        if (pkg === 'gifenc') return 'packages/office/gifenc'
        if (pkg && toolLibraries.has(pkg)) return `common/deps/${pkg}`

        // The album helper uses the same privacy flow as the app and its subpackages.
        const chunk = original(id, info)
        return chunk === 'utils/image-save' ? 'utils/privacy' : chunk
      }
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const chunks = new Map(Object.values(bundle).filter((file): file is OutputChunk => file.type === 'chunk').map(file => [file.fileName, file]))
        const owners = new Map<string, Set<string>>()
        const dependencies = new Map([...chunks].map(([file, chunk]) => [file, [...chunk.code.matchAll(relativeRequire)].map(match => posix.join(posix.dirname(file), match[2]))]))

        function visit(file: string, root: string) {
          const chunk = chunks.get(file)
          if (!chunk || owners.get(file)?.has(root)) return
          const roots = owners.get(file) ?? new Set<string>()
          roots.add(root)
          owners.set(file, roots)
          for (const target of dependencies.get(file)!) visit(target, root)
        }

        for (const chunk of chunks.values()) {
          const root = packageRoot(chunk.fileName)
          if (root || chunk.isEntry || chunk.isDynamicEntry) visit(chunk.fileName, root)
        }

        const relocated = new Set([...owners]
          .filter(([file, roots]) => !packageRoot(file) && !roots.has(''))
          .map(([file]) => file))
        if (!relocated.size) return
        const outputPath = (file: string, root: string) => relocated.has(file) ? `${root}/${file}` : file

        // A regular subpackage can synchronously require its own files or files in the main package.
        // Give each consumer its own copy of dependencies shared only by subpackages.
        for (const [file, chunk] of chunks) {
          if (relocated.has(file)) delete bundle[file]
          const roots = relocated.has(file) ? owners.get(file)! : [packageRoot(file)]
          for (const root of roots) {
            const destination = outputPath(file, root)
            const targets = dependencies.get(file)!
            if (destination === file && !targets.some(target => relocated.has(target))) continue
            const paths = new Map(targets.map(target => [relativeImport(file, target), relativeImport(destination, outputPath(target, root))]))
            const code = chunk.code.replace(relativeRequire, (call, _quote, target: string) => {
              const path = paths.get(target)
              return path && path !== target ? `require(${JSON.stringify(path)})` : call
            })
            bundle[destination] = {
              ...chunk,
              fileName: destination,
              imports: chunk.imports.map(target => outputPath(target, root)),
              dynamicImports: chunk.dynamicImports.map(target => outputPath(target, root)),
              code,
            }
          }
        }
      },
    },
  }
}

const relativeRequire = /\brequire\(\s*(['"])(\.{1,2}\/[^'"\r\n]+)\1\s*\)/g

function relativeImport(from: string, to: string) {
  const result = posix.relative(posix.dirname(from), to)
  return result.startsWith('.') ? result : './' + result
}
