import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const manifest = JSON.parse(
  fs.readFileSync(path.join(HERE, 'manifest.json'), 'utf8')
)
const problems = []

function listFiles(dir, found = []) {
  if (!fs.existsSync(dir)) return found
  if (fs.statSync(dir).isFile()) {
    found.push(dir)
    return found
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist-types') continue
    const child = path.join(dir, entry.name)
    if (entry.isDirectory()) listFiles(child, found)
    else found.push(child)
  }
  return found
}

function relative(file) {
  return path.relative(ROOT, file).split(path.sep).join('/')
}

function checkDeleted() {
  const allowed = new Set()
  for (const tree of ['overlay', 'overrides', 'brand', 'docs'])
    for (const file of listFiles(path.join(HERE, tree)))
      allowed.add(
        path.relative(path.join(HERE, tree), file).split(path.sep).join('/')
      )
  const kept = new Set(manifest.keep ?? [])
  for (const rel of kept)
    if (!fs.existsSync(path.join(ROOT, rel))) problems.push(`kept file is missing: ${rel}`)
  let stubs = 0
  for (const rel of manifest.delete) {
    for (const file of listFiles(path.join(ROOT, rel))) {
      if (kept.has(relative(file))) continue
      if (allowed.has(relative(file))) stubs++
      else problems.push(`deleted path holds an upstream file: ${relative(file)}`)
    }
  }
  console.log(`deleted  ${manifest.delete.length} paths, ${stubs} stand-ins`)
}

function checkReplaced() {
  let count = 0
  for (const tree of ['brand', 'docs']) {
    const from = path.join(HERE, tree)
    for (const file of listFiles(from)) {
      const rel = path.relative(from, file).split(path.sep).join('/')
      const target = path.join(ROOT, rel)
      count++
      if (
        !fs.existsSync(target) ||
        !fs.readFileSync(target).equals(fs.readFileSync(file))
      )
        problems.push(`replaced file differs from ${tree}/: ${rel}`)
    }
  }
  console.log(`replaced  ${count} files`)
}

function checkNames() {
  const names = manifest.names
  if (!names) return
  let count = 0
  for (const rule of names.rules) {
    if (rule.everywhere) {
      const pattern = new RegExp(rule.everywhere)
      const dir = path.join(ROOT, names.locales, 'en')
      for (const name of fs.readdirSync(dir).filter((file) => file.endsWith('.json'))) {
        const kept = new Set((rule.keep?.[name] ?? []).map((key) => key.join('\u0000')))
        const walk = (value, trail) => {
          if (value && typeof value === 'object') {
            for (const [key, child] of Object.entries(value)) walk(child, [...trail, key])
          } else if (typeof value === 'string' && pattern.test(value) && !kept.has(trail.join('\u0000'))) {
            problems.push(`locale string still names ${rule.from}: ${name} ${trail.join('.')}`)
          }
        }
        walk(JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')), [])
      }
      continue
    }
    for (const [name, keys] of Object.entries(rule.keys)) {
      const file = path.join(ROOT, names.locales, 'en', name)
      const json = JSON.parse(fs.readFileSync(file, 'utf8'))
      for (const key of keys) {
        const held = key.reduce((value, part) => value?.[part], json)
        count++
        if (typeof held !== 'string')
          problems.push(`locale key is gone upstream: ${name} ${key.join('.')}`)
        else if (rule.set !== undefined ? held !== rule.set : held.includes(rule.from))
          problems.push(`locale string was not renamed: ${name} ${key.join('.')}`)
      }
    }
  }
  console.log(`names  ${count} locale strings`)
}

function checkDependencies() {
  const files = ['package.json']
  for (const name of fs.readdirSync(path.join(ROOT, 'packages')))
    if (fs.existsSync(path.join(ROOT, 'packages', name, 'package.json')))
      files.push(`packages/${name}/package.json`)
  for (const rel of files) {
    const json = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies'])
      for (const [name, spec] of Object.entries(json[field] ?? {})) {
        if (!(name in manifest.dependencies)) continue
        if (!manifest.dependencies[name] || !String(spec).startsWith('link:'))
          problems.push(`${rel} still depends on ${name}`)
      }
  }
  console.log(`dependencies  ${Object.keys(manifest.dependencies).length} edits hold`)
}

function checkPieces() {
  for (const name of manifest.pieces) {
    const patch = path.join(HERE, 'pieces', name)
    const reversed = spawnSync(
      'git',
      ['apply', '--reverse', '--check', patch],
      { cwd: ROOT }
    )
    if (reversed.status !== 0) problems.push(`piece is not applied: ${name}`)
  }
  console.log(`pieces  ${manifest.pieces.length}`)
}

function checkBundle() {
  const dist = path.join(ROOT, 'dist')
  if (!fs.existsSync(dist)) {
    console.log('bundle  no dist folder, skipped')
    return
  }
  const hosts = new RegExp(manifest.bundle.hosts, 'g')
  const files = listFiles(dist).filter((file) =>
    /\.(js|mjs|css|html|json)$/.test(file)
  )
  const counts = new Map()
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    const name = path.basename(file)
    for (const chunk of manifest.bundle.chunks)
      if (name.includes(chunk)) problems.push(`bundle has chunk ${name}`)
    for (const match of text.matchAll(hosts))
      problems.push(`bundle names ${match[0]} in ${name}`)
    for (const word of manifest.bundle.words) {
      const hits = text.split(word).length - 1
      if (hits) problems.push(`bundle says "${word}" ${hits} times in ${name}`)
    }
    for (const word of manifest.bundle.remaining) {
      const hits = text.split(word).length - 1
      if (hits) counts.set(word, (counts.get(word) ?? 0) + hits)
    }
  }
  console.log(`bundle  ${files.length} files`)
  for (const [word, hits] of counts) console.log(`remaining  "${word}" ${hits}`)
}

checkDeleted()
checkReplaced()
checkNames()
checkDependencies()
checkPieces()
checkBundle()
for (const problem of [...new Set(problems)]) console.log(`FAIL  ${problem}`)
if (problems.length) process.exit(1)
console.log('ok')
