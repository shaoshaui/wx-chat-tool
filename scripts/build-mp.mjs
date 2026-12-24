import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, posix } from 'node:path'
import { projectDir } from './build-assets.mjs'

const project = readJson(join(projectDir, 'project.config.json'))
const local = process.argv.includes('--development')
const mode = local ? 'development' : 'production'
const outputDir = join(projectDir, 'dist', local ? 'dev' : 'build', 'mp-weixin')
const buildDir = dirname(outputDir)
const compiler = join(projectDir, 'node_modules/@dcloudio/vite-plugin-uni/bin/uni.js')
function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function validatePages(stagingDir) {
  const manifest = readJson(join(stagingDir, 'app.json'))
  if (!manifest.pages?.length) throw new Error('微信构建未生成入口页面')
  const subpackages = manifest.subPackages ?? manifest.subpackages ?? []
  const pages = [...manifest.pages, ...subpackages.flatMap(pkg => pkg.pages.map(page => posix.join(pkg.root, page)))]
  const checkedComponents = new Set()

  for (const page of pages) {
    for (const extension of ['wxml', 'js', 'json']) {
      const relativePath = `${page}.${extension}`
      if (!existsSync(join(stagingDir, relativePath))) {
        throw new Error(`微信构建缺少页面文件 ${relativePath}`)
      }
    }

    const pageConfig = readJson(join(stagingDir, `${page}.json`))
    for (const key of ['enableShareAppMessage', 'enableShareTimeline']) {
      if (Object.hasOwn(pageConfig, key)) {
        throw new Error(`微信页面 ${page}.json 不支持 ${key}，请使用页面分享生命周期`)
      }
    }
    validateComponents(stagingDir, page, pageConfig, checkedComponents)
  }

  validateModulePaths(stagingDir, subpackages.map(pkg => pkg.root))
}

function validateComponents(stagingDir, owner, config, checked) {
  for (const specifier of Object.values(config.usingComponents ?? {})) {
    if (/^(plugin|wx):\/\//.test(specifier)) continue
    const component = specifier.startsWith('/')
      ? posix.normalize(specifier).slice(1)
      : posix.join(posix.dirname(owner), specifier)
    if (checked.has(component)) continue
    if (component.startsWith('../') || !['json', 'wxml', 'js'].every(ext => existsSync(join(stagingDir, `${component}.${ext}`)))) {
      throw new Error(`微信组件缺失：${owner} 引用了 ${specifier}`)
    }
    checked.add(component)
    validateComponents(stagingDir, component, readJson(join(stagingDir, `${component}.json`)), checked)
  }
}

function validateModulePaths(stagingDir, roots) {
  const packageRoot = file => roots.find(root => file.startsWith(`${root}/`))
  const localRequire = /\brequire\(\s*(['"])(\.{1,2}\/[^'"\r\n]+\.js)\1\s*\)/g

  function walk(dir = '') {
    for (const entry of readdirSync(join(stagingDir, dir), { withFileTypes: true })) {
      const file = posix.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(file)
        continue
      }
      if (!file.endsWith('.js')) continue

      const source = readFileSync(join(stagingDir, file), 'utf8')
      for (const [, , specifier] of source.matchAll(localRequire)) {
        const target = posix.join(posix.dirname(file), specifier)
        const targetRoot = packageRoot(target)
        if (target.startsWith('../') || !existsSync(join(stagingDir, target))) {
          throw new Error(`微信模块缺失：${file} 引用了 ${target}`)
        }
        if (targetRoot && targetRoot !== packageRoot(file)) {
          throw new Error(`微信模块不能同步跨分包引用：${file} → ${target}`)
        }
      }
    }
  }

  walk()
}

function removeStaleFiles(stagingDir, destination) {
  for (const entry of readdirSync(destination, { withFileTypes: true })) {
    if (destination === outputDir && entry.name === 'project.private.config.json') continue
    const expected = join(stagingDir, entry.name)
    const current = join(destination, entry.name)
    if (!existsSync(expected)) {
      rmSync(current, { recursive: true })
    } else if (entry.isDirectory()) {
      removeStaleFiles(expected, current)
    }
  }
}

function publishFile(source, destination, pendingFile) {
  if (existsSync(destination) && readFileSync(source).equals(readFileSync(destination))) return
  copyFileSync(source, pendingFile)
  renameSync(pendingFile, destination)
}

function publishFiles(sourceDir, destination, manifest, pendingFile, newFilesOnly = false) {
  mkdirSync(destination, { recursive: true })
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    const source = join(sourceDir, entry.name)
    const target = join(destination, entry.name)
    if (entry.isDirectory()) {
      publishFiles(source, target, manifest, pendingFile, newFilesOnly)
    } else if (source !== manifest && (!newFilesOnly || !existsSync(target))) {
      publishFile(source, target, pendingFile)
    }
  }
}

mkdirSync(buildDir, { recursive: true })
const stagingDir = mkdtempSync(join(buildDir, '.mp-weixin-'))
const pendingFile = join(buildDir, `${basename(stagingDir)}.next`)

try {
  const result = spawnSync(process.execPath, [compiler, 'build', '-p', 'mp-weixin', '--mode', mode], {
    cwd: projectDir,
    env: { ...process.env, UNI_OUTPUT_DIR: stagingDir },
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1
  } else {
    validatePages(stagingDir)
    const stagedConfig = join(stagingDir, 'project.config.json')
    const generated = readJson(stagedConfig)
    writeFileSync(stagedConfig, JSON.stringify({
      ...generated,
      appid: project.appid,
      projectname: project.projectname,
      miniprogramRoot: './',
      packOptions: project.packOptions,
      setting: { ...generated.setting, ...project.setting },
    }, null, 2) + '\n')

    // DevTools can keep the last complete package open while uni-app compiles.
    const stagedManifest = join(stagingDir, 'app.json')
    // Put newly split dependencies on disk before replacing their callers during hot reload.
    publishFiles(stagingDir, outputDir, stagedManifest, pendingFile, true)
    publishFiles(stagingDir, outputDir, stagedManifest, pendingFile)
    publishFile(stagedManifest, join(outputDir, 'app.json'), pendingFile)
    removeStaleFiles(stagingDir, outputDir)
    console.log(`微信小程序构建已校验并更新到 dist/${local ? 'dev' : 'build'}/mp-weixin`)
  }
} finally {
  rmSync(pendingFile, { force: true })
  rmSync(stagingDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 })
}
