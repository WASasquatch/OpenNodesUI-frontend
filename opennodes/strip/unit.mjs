import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const BASELINE = path.join(HERE, 'test-baseline.txt')
const mode = process.argv[2] || ''
const result = path.join(process.env.UNIT_RESULT_DIR || os.tmpdir(), 'opennodes-vitest.json')

const prefix = ROOT + path.sep

function vitest(outputFile, files = []) {
  if (fs.existsSync(outputFile)) fs.rmSync(outputFile)
  const run = spawnSync(
    'pnpm',
    ['exec', 'vitest', 'run', ...files, '--reporter=json', `--outputFile=${outputFile}`],
    {
      cwd: ROOT,
      stdio: ['ignore', 'ignore', 'inherit'],
      shell: process.platform === 'win32',
      env: { ...process.env, NODE_OPTIONS: process.env.NODE_OPTIONS || '--max-old-space-size=16384' }
    }
  )
  if (!fs.existsSync(outputFile)) {
    console.error(`vitest wrote no report (exit ${run.status})`)
    process.exit(1)
  }
  return JSON.parse(fs.readFileSync(outputFile, 'utf8'))
}

function failures(report) {
  const failing = new Set()
  for (const file of report.testResults) {
    const rel = file.name.replace(prefix, '').split(path.sep).join('/')
    const failed = file.assertionResults.filter((test) => test.status === 'failed')
    if (file.status !== 'passed' && !failed.length) failing.add(`${rel} :: (file)`)
    for (const test of failed) failing.add(`${rel} :: ${test.fullName}`)
  }
  return failing
}

const report = vitest(result)
const failing = failures(report)
console.log(`tests ${report.numTotalTests}, passed ${report.numPassedTests}, failed ${report.numFailedTests}`)

if (mode === 'record') {
  fs.writeFileSync(BASELINE, [...failing].sort().join('\n') + '\n')
  console.log(`recorded ${failing.size} known failures in opennodes/strip/test-baseline.txt`)
  process.exit(0)
}

const known = new Set(
  fs.existsSync(BASELINE) ? fs.readFileSync(BASELINE, 'utf8').split('\n').filter(Boolean) : []
)
let fresh = [...failing].filter((id) => !known.has(id)).sort()
if (fresh.length) {
  const files = [...new Set(fresh.map((id) => id.split(' :: ')[0]))]
  const again = failures(vitest(result.replace(/\.json$/, '-again.json'), files))
  for (const id of fresh.filter((one) => !again.has(one))) {
    console.log(`flaky  ${id}`)
    failing.delete(id)
  }
  fresh = fresh.filter((id) => again.has(id))
}
const fixed = [...known].filter((id) => !failing.has(id)).sort()
for (const id of fresh) console.log(`NEW FAIL  ${id}`)
for (const id of fixed) console.log(`now passes  ${id}`)
console.log(`${failing.size} failing, ${known.size} known, ${fresh.length} new`)
process.exit(fresh.length ? 1 : 0)
