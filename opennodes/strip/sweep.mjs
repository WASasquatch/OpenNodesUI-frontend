import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const TEST = /(\.(test|spec)\.[cm]?[jt]sx?$)|(\.stories\.[cm]?[jt]sx?$)|(^|\/)(__tests__|__mocks__|__fixtures__)\//
const SOURCE = /\.([cm]?[jt]sx?|vue)$/
const EXTENSIONS = ['', '.ts', '.tsx', '.mts', '.js', '.mjs', '.vue', '.json', '/index.ts', '/index.js', '/index.vue']
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'opennodes', 'storybook-static', 'coverage'])

function walk(root, rel, out) {
  const dir = path.join(root, rel)
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const child = rel ? `${rel}/${entry.name}` : entry.name
    if (entry.isDirectory()) walk(root, child, out)
    else out.push(child)
  }
  return out
}

function specifiers(text) {
  const found = new Set()
  const patterns = [
    /\bimport\s+(?:type\s+)?(?:[^'"`;]*?\sfrom\s+)?['"]([^'"]+)['"]/g,
    /\bexport\s+(?:type\s+)?[^'"`;]*?\sfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\bvi\.(?:mock|doMock|importActual|importMock)\(\s*['"]([^'"]+)['"]/g,
    /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g
  ]
  for (const pattern of patterns)
    for (const match of text.matchAll(pattern)) found.add(match[1])
  return [...found]
}

function packageNames(root, base, deleted) {
  const names = new Map()
  for (const rel of deleted) {
    if (!/^packages\/[^/]+$/.test(rel)) continue
    const shown = spawnSync('git', ['show', `${base}:${rel}/package.json`], { cwd: root, encoding: 'utf8' })
    if (shown.status !== 0) continue
    try {
      names.set(JSON.parse(shown.stdout).name, rel)
    } catch {}
  }
  return names
}

function exists(root, rel) {
  return EXTENSIONS.some((ext) => {
    const file = path.join(root, rel + ext)
    return fs.existsSync(file) && fs.statSync(file).isFile()
  })
}

export function sweepTests(root, manifest, base) {
  const deleted = manifest.delete.map((rel) => rel.replace(/\/$/, ''))
  const removedDeps = Object.entries(manifest.dependencies ?? {})
    .filter(([, local]) => local === null)
    .map(([name]) => name)
  const packages = packageNames(root, base, deleted)
  const files = ['src', 'packages', 'browser_tests', '__mocks__', 'scripts', 'tools']
    .flatMap((top) => walk(root, top, []))
    .filter((rel) => SOURCE.test(rel) && (TEST.test(rel) || rel.startsWith('src/storybook/mocks/')
      || /^(scripts|browser_tests)\//.test(rel)))
  const dead = (rel, spec) => {
    if (removedDeps.some((name) => spec === name || spec.startsWith(`${name}/`))) return true
    for (const [name, dir] of packages) {
      if (spec !== name && !spec.startsWith(`${name}/`)) continue
      return !exists(root, path.posix.join(dir, spec.slice(name.length).replace(/^\//, '') || 'src/index'))
        && !exists(root, path.posix.join(dir, 'src', spec.slice(name.length).replace(/^\//, '')))
    }
    let target
    if (spec.startsWith('@/')) target = `src/${spec.slice(2)}`
    else if (spec.startsWith('.')) target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec))
    else return false
    target = target.replace(/\?.*$/, '')
    return !exists(root, target)
  }
  const inDeleted = (rel) => deleted.some((dir) => rel === dir || rel.startsWith(`${dir}/`))
  const resolve = (rel, spec) => {
    let target
    if (spec.startsWith('@/')) target = `src/${spec.slice(2)}`
    else if (spec.startsWith('.')) target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec))
    else return undefined
    target = target.replace(/\?.*$/, '')
    for (const ext of EXTENSIONS) {
      const file = path.join(root, target + ext)
      if (fs.existsSync(file) && fs.statSync(file).isFile()) return target + ext
    }
    return target
  }
  const subjectGone = (rel) => {
    const dir = path.posix.dirname(rel.replace(/\/__tests__\/[^/]+$/, '/x'))
    const stem = path.posix.basename(rel).split('.')[0]
    const subject = resolve(rel, `./${path.posix.relative(path.posix.dirname(rel), `${dir}/${stem}`)}`)
    return !!subject && inDeleted(subject)
  }
  const strip = path.join(root, 'opennodes', 'strip')
  const ours = (rel) => ['overlay', 'overrides'].some((tree) => fs.existsSync(path.join(strip, tree, rel)))
  let removed = 0
  let pass = files.filter((rel) => fs.existsSync(path.join(root, rel)) && !ours(rel))
  for (;;) {
    let changed = 0
    for (const rel of pass) {
      if (!fs.existsSync(path.join(root, rel))) continue
      const mockOfRemoved = rel.startsWith('__mocks__/')
        && removedDeps.some((name) => rel.slice('__mocks__/'.length).startsWith(name))
      const text = fs.readFileSync(path.join(root, rel), 'utf8')
      const specs = specifiers(text)
      const mockSupport = rel.startsWith('src/storybook/mocks/')
        && specs.some((spec) => { const target = resolve(rel, spec); return !!target && inDeleted(target) })
      if (mockOfRemoved || mockSupport || subjectGone(rel) || specs.some((spec) => dead(rel, spec))) {
        fs.rmSync(path.join(root, rel))
        removed++
        changed++
      }
    }
    if (!changed) break
    pass = pass.filter((rel) => fs.existsSync(path.join(root, rel)))
  }
  console.log(`swept    ${removed} tests, stories and mocks of removed features`)
}

function keptSources(root, manifest) {
  const deleted = manifest.delete.map((rel) => rel.replace(/\/$/, ''))
  return ['src', 'packages']
    .flatMap((top) => walk(root, top, []))
    .filter((rel) => SOURCE.test(rel) && !TEST.test(rel) && !rel.startsWith('src/storybook/')
      && !rel.startsWith('src/locales/')
      && !deleted.some((dir) => rel === dir || rel.startsWith(`${dir}/`)))
    .map((rel) => fs.readFileSync(path.join(root, rel), 'utf8'))
    .join('\n')
}

function leafPaths(value, prefix, out) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) leafPaths(child, prefix ? `${prefix}.${key}` : key, out)
  } else out.push([prefix, value])
  return out
}

function dropPath(json, parts) {
  const holder = parts.slice(0, -1).reduce((value, part) => value?.[part], json)
  if (!holder || !(parts[parts.length - 1] in holder)) return false
  delete holder[parts[parts.length - 1]]
  for (let depth = parts.length - 1; depth > 0; depth--) {
    const parent = parts.slice(0, depth - 1).reduce((value, part) => value?.[part], json)
    const key = parts[depth - 1]
    if (parent && parent[key] && typeof parent[key] === 'object' && !Object.keys(parent[key]).length) delete parent[key]
    else break
  }
  return true
}

export function pruneLocales(root, manifest, here) {
  const rule = manifest.locales
  if (!rule) return
  const words = new RegExp(rule.words, 'i')
  const listed = rule.nodes ? path.join(here, rule.nodes) : ''
  const apiNodes = new Set(
    listed && fs.existsSync(listed) ? fs.readFileSync(listed, 'utf8').split(/\s+/).filter(Boolean) : []
  )
  const kept = keptSources(root, manifest)
  const mentioned = (token) => kept.includes(token)
  const localesDir = path.join(root, manifest.names?.locales ?? 'src/locales')
  const english = path.join(localesDir, 'en')
  const drops = new Map()
  for (const file of fs.readdirSync(english).filter((name) => name.endsWith('.json'))) {
    const json = JSON.parse(fs.readFileSync(path.join(english, file), 'utf8'))
    const paths = []
    if (file === 'main.json') {
      for (const group of Object.keys(json)) {
        if (rule.keep?.includes(group)) continue
        const used = [`'${group}.`, `"${group}.`, `\`${group}.`, `'${group}'`, `"${group}"`].some(mentioned)
        if (!used && words.test(JSON.stringify(json[group]))) {
          paths.push([group])
          continue
        }
        const dynamic = [`\`${group}.\${`, `'${group}.' +`, `"${group}." +`, `\`${group}.`].some((token) =>
          token === `\`${group}.` ? new RegExp(`\`${group}\\.[\\w.]*\\$\\{`).test(kept) : mentioned(token))
        for (const [leaf, text] of leafPaths(json[group], group, [])) {
          if (typeof text !== 'string' || !words.test(text)) continue
          const name = leaf.split('.').pop()
          const literal = [`'${leaf}'`, `"${leaf}"`, `\`${leaf}\``].some(mentioned)
          const loose = new RegExp(`\\b${name.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')}\\b`).test(kept)
          if (!literal && (!dynamic || !loose) && !mentioned(leaf)) paths.push(leaf.split('.'))
        }
      }
    } else {
      for (const key of Object.keys(json)) {
        const id = key.replaceAll('_', '.')
        const loose = key.replace(/^Comfy_/, '')
        if (file === 'nodeDefs.json') {
          if (apiNodes.has(key)) paths.push([key])
          continue
        }
        if (!words.test(JSON.stringify(json[key]))) continue
        if (!mentioned(id) && !mentioned(key) && !mentioned(loose)) paths.push([key])
      }
    }
    if (paths.length) drops.set(file, paths)
  }
  let removed = 0
  for (const locale of fs.readdirSync(localesDir, { withFileTypes: true })) {
    if (!locale.isDirectory()) continue
    for (const [file, paths] of drops) {
      const target = path.join(localesDir, locale.name, file)
      if (!fs.existsSync(target)) continue
      const text = fs.readFileSync(target, 'utf8')
      const json = JSON.parse(text)
      let touched = false
      for (const parts of paths) if (dropPath(json, parts)) { touched = true; removed++ }
      if (touched) fs.writeFileSync(target, JSON.stringify(json, null, 2) + (text.endsWith('\n') ? '\n' : ''))
    }
  }
  const english_count = [...drops.values()].reduce((sum, paths) => sum + paths.length, 0)
  console.log(`pruned   ${english_count} locale keys of removed features, ${removed} across every locale`)
}
