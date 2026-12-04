import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { pruneLocales, sweepTests } from './sweep.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const manifest = JSON.parse(
  fs.readFileSync(path.join(HERE, 'manifest.json'), 'utf8')
)

function git(...args) {
  return spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' })
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

function upstreamBase() {
  const result = git('merge-base', 'HEAD', manifest.upstream)
  if (result.status !== 0)
    fail(`cannot find the upstream base: ${result.stderr.trim()}`)
  return result.stdout.trim()
}

function deletePaths(base) {
  let deleted = 0
  const kept = new Map()
  for (const rel of manifest.keep ?? []) {
    const shown = git('show', `${base}:${rel}`)
    if (shown.status !== 0) fail(`keep list: ${rel} is not in upstream at ${base.slice(0, 9)}.`)
    kept.set(rel, shown.stdout)
  }
  for (const rel of manifest.delete) {
    if (git('cat-file', '-e', `${base}:${rel}`).status !== 0)
      fail(
        `delete list: ${rel} is not in upstream at ${base.slice(0, 9)}. Upstream moved or removed it.`
      )
    const target = path.join(ROOT, rel)
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true })
      deleted++
    }
  }
  for (const [rel, text] of kept) {
    fs.mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true })
    fs.writeFileSync(path.join(ROOT, rel), text)
  }
  console.log(`deleted  ${deleted} of ${manifest.delete.length} paths, kept ${kept.size}`)
}

function copyTree(name) {
  const from = path.join(HERE, name)
  if (!fs.existsSync(from)) return
  let count = 0
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const source = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(source)
        continue
      }
      const target = path.join(ROOT, path.relative(from, source))
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.copyFileSync(source, target)
      count++
    }
  }
  walk(from)
  console.log(`copied   ${count} files from ${name}/`)
}

function dropDependencies() {
  const edits = manifest.dependencies ?? {}
  const files = ['package.json']
  const packagesDir = path.join(ROOT, 'packages')
  for (const name of fs.readdirSync(packagesDir))
    if (fs.existsSync(path.join(packagesDir, name, 'package.json')))
      files.push(`packages/${name}/package.json`)
  for (const rel of files) {
    const file = path.join(ROOT, rel)
    const json = JSON.parse(fs.readFileSync(file, 'utf8'))
    const removed = []
    for (const field of [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies'
    ]) {
      for (const name of Object.keys(json[field] ?? {})) {
        if (!(name in edits)) continue
        const local = edits[name]
        if (local) {
          const target = path.relative(
            path.dirname(file),
            path.join(ROOT, local)
          )
          json[field][name] = `link:${target.split(path.sep).join('/')}`
        } else {
          delete json[field][name]
        }
        removed.push(local ? `${name} (local)` : name)
      }
    }
    if (!removed.length) continue
    fs.writeFileSync(file, JSON.stringify(json, null, 2) + '\n')
    console.log(`dropped  ${rel}: ${removed.join(', ')}`)
  }
}

function dropReferences() {
  const removed = manifest.delete.filter(
    (rel) =>
      /^packages\/[^/]+$/.test(rel) &&
      !fs.existsSync(path.join(ROOT, rel, 'package.json'))
  )
  const files = ['tsconfig.packages.json']
  for (const name of fs.readdirSync(path.join(ROOT, 'packages'))) {
    const dir = path.join(ROOT, 'packages', name)
    if (!fs.statSync(dir).isDirectory()) continue
    for (const file of fs.readdirSync(dir))
      if (/^tsconfig.*\.json$/.test(file)) files.push(`packages/${name}/${file}`)
  }
  for (const rel of files) {
    const file = path.join(ROOT, rel)
    let json
    try {
      json = JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch {
      continue
    }
    if (!Array.isArray(json.references)) continue
    const kept = json.references.filter((reference) => {
      const target = path.posix.normalize(
        path.posix.join(path.posix.dirname(rel), reference.path)
      )
      return !removed.some((dir) => target.startsWith(dir + '/'))
    })
    if (kept.length === json.references.length) continue
    console.log(
      `dropped  ${rel}: ${json.references.length - kept.length} references`
    )
    json.references = kept
    fs.writeFileSync(file, JSON.stringify(json, null, 2) + '\n')
  }
}

function renameInLocales() {
  const names = manifest.names
  if (!names) return
  const root = path.join(ROOT, names.locales)
  let changed = 0
  for (const rule of names.rules.filter((one) => one.everywhere)) {
    const pattern = new RegExp(rule.everywhere, 'g')
    for (const locale of fs.readdirSync(root, { withFileTypes: true })) {
      if (!locale.isDirectory()) continue
      const dir = path.join(root, locale.name)
      for (const name of fs.readdirSync(dir).filter((file) => file.endsWith('.json'))) {
        const file = path.join(dir, name)
        const text = fs.readFileSync(file, 'utf8')
        const json = JSON.parse(text)
        const kept = new Set((rule.keep?.[name] ?? []).map((key) => key.join('\u0000')))
        let touched = false
        const walk = (holder, trail) => {
          for (const [key, value] of Object.entries(holder)) {
            const here = [...trail, key]
            if (value && typeof value === 'object') walk(value, here)
            else if (typeof value === 'string' && !kept.has(here.join('\u0000'))) {
              const next = value.replace(pattern, rule.to)
              if (next !== value) {
                holder[key] = next
                touched = true
                changed++
              }
            }
          }
        }
        walk(json, [])
        if (touched)
          fs.writeFileSync(file, JSON.stringify(json, null, 2) + (text.endsWith('\n') ? '\n' : ''))
      }
    }
  }
  const files = new Set(
    names.rules.filter((rule) => rule.keys).flatMap((rule) => Object.keys(rule.keys))
  )
  for (const locale of fs.readdirSync(root, { withFileTypes: true })) {
    if (!locale.isDirectory()) continue
    for (const name of files) {
      const file = path.join(root, locale.name, name)
      if (!fs.existsSync(file)) continue
      const text = fs.readFileSync(file, 'utf8')
      const json = JSON.parse(text)
      let touched = false
      for (const rule of names.rules) {
        for (const key of rule.keys?.[name] ?? []) {
          const last = key[key.length - 1]
          const holder = key
            .slice(0, -1)
            .reduce((value, part) => value?.[part], json)
          const held = holder?.[last]
          if (typeof held !== 'string') continue
          const next =
            rule.set ?? held.replaceAll(rule.from, rule.to)
          if (next === held) continue
          holder[last] = next
          touched = true
          changed++
        }
      }
      if (touched)
        fs.writeFileSync(
          file,
          JSON.stringify(json, null, 2) + (text.endsWith('\n') ? '\n' : '')
        )
    }
  }
  console.log(`renamed  ${changed} locale strings`)
}

function applyPieces() {
  if (process.env.OPENNODES_SKIP_PIECES) return
  for (const name of manifest.pieces ?? []) {
    const patch = path.join(HERE, 'pieces', name)
    if (git('apply', '--check', patch).status === 0) {
      const result = git('apply', patch)
      if (result.status !== 0) fail(`${name}: ${result.stderr.trim()}`)
      console.log(`applied  ${name}`)
    } else if (git('apply', '--reverse', '--check', patch).status === 0) {
      console.log(`present  ${name}`)
    } else {
      const reason = git('apply', '--check', patch).stderr.trim()
      fail(`${name} does not apply. A hook moved upstream.\n${reason}`)
    }
  }
}

const base = upstreamBase()
deletePaths(base)
copyTree('overlay')
copyTree('overrides')
copyTree('brand')
copyTree('docs')
dropDependencies()
dropReferences()
renameInLocales()
applyPieces()
sweepTests(ROOT, manifest, base)
if (!process.env.OPENNODES_SKIP_PIECES) pruneLocales(ROOT, manifest, HERE)
