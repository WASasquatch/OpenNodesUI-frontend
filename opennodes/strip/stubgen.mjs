import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SOURCE = path.resolve(process.argv[2] ?? path.join(HERE, '..', '..'))
const OUT = path.resolve(process.argv[3] ?? path.join(HERE, 'overlay'))
const ts = createRequire(path.join(SOURCE, 'package.json'))('typescript')
const manifest = JSON.parse(
  fs.readFileSync(path.join(HERE, 'manifest.json'), 'utf8')
)
const DROPPED = manifest.delete
const MAX_DEPTH = 5

const upstreamPackage = JSON.parse(
  fs.readFileSync(path.join(SOURCE, 'package.json'), 'utf8')
)
for (const name of Object.keys(manifest.dependencies ?? {})) {
  if (name.startsWith('@comfyorg/')) continue
  const installed = path.join(SOURCE, 'node_modules', name)
  const real = fs.existsSync(installed) ? fs.realpathSync(installed) : ''
  if (!real || real.includes(`${path.sep}opennodes${path.sep}shims`)) {
    console.error(
      `${name} is not installed in ${SOURCE}. The stand-ins take their types from upstream's code, so run this on an unmodified upstream tree after "pnpm install --frozen-lockfile".`
    )
    process.exit(1)
  }
}
if (!upstreamPackage.dependencies?.firebase) {
  console.error(
    `${SOURCE} is not an unmodified upstream tree: its package.json has already been stripped.`
  )
  process.exit(1)
}
const EXTENSIONS = ['.ts', '.tsx', '.vue', '.js', '.mjs', '.json']
const SKIPPED =
  /\.(test|spec|stories)\.|\/__tests__\/|\/__mocks__\/|\/storybook\/|\.d\.ts$|\/node_modules\/|\/dist(-types)?\//
const F = ts.TypeFlags

const posix = (p) => p.split(path.sep).join('/')
const abs = (rel) => path.join(SOURCE, rel)
const KEPT = new Set(manifest.keep ?? [])
const isDropped = (rel) =>
  !KEPT.has(rel) && DROPPED.some((d) => rel === d || rel.startsWith(d + '/'))
const isFile = (rel) => {
  try {
    return fs.statSync(abs(rel)).isFile()
  } catch {
    return false
  }
}

const packages = new Map()
for (const dir of fs.readdirSync(abs('packages'))) {
  const file = abs(`packages/${dir}/package.json`)
  if (!fs.existsSync(file)) continue
  const json = JSON.parse(fs.readFileSync(file, 'utf8'))
  packages.set(json.name, { dir: `packages/${dir}`, json })
}

function pickCondition(entry) {
  if (typeof entry === 'string') return entry
  if (!entry) return undefined
  for (const condition of ['import', 'default', 'require'])
    if (entry[condition]) return pickCondition(entry[condition])
  const other = Object.entries(entry).find(([key]) => key !== 'types')
  return other ? pickCondition(other[1]) : undefined
}

function packageTarget(pkg, sub) {
  const exported = pkg.json.exports
  if (!exported) return sub === '.' ? (pkg.json.module ?? pkg.json.main) : sub
  const keyed =
    typeof exported === 'object' &&
    Object.keys(exported).some((key) => key.startsWith('.'))
  if (!keyed) return sub === '.' ? pickCondition(exported) : undefined
  if (exported[sub] !== undefined) return pickCondition(exported[sub])
  for (const [key, value] of Object.entries(exported)) {
    if (!key.includes('*')) continue
    const [before, after] = key.split('*')
    if (!sub.startsWith(before) || !sub.endsWith(after)) continue
    const middle = sub.slice(before.length, sub.length - after.length)
    const target = pickCondition(value)
    return target?.replaceAll('*', middle)
  }
  return undefined
}

function resolveFile(base) {
  if (isFile(base)) return base
  for (const extension of EXTENSIONS)
    if (isFile(base + extension)) return base + extension
  for (const extension of EXTENSIONS)
    if (isFile(`${base}/index${extension}`)) return `${base}/index${extension}`
  return undefined
}

function resolveSpecifier(specifier, fromRel) {
  const spec = specifier.replace(/\?.*$/, '')
  if (spec.startsWith('@/')) return resolveFile('src/' + spec.slice(2))
  if (spec.startsWith('.'))
    return resolveFile(
      path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec))
    )
  for (const [name, pkg] of packages) {
    if (spec !== name && !spec.startsWith(name + '/')) continue
    const sub = spec === name ? '.' : '.' + spec.slice(name.length)
    const target = packageTarget(pkg, sub)
    if (!target) return `${pkg.dir}/${sub}`
    const rel = path.posix.normalize(path.posix.join(pkg.dir, target))
    return resolveFile(rel) ?? rel
  }
  return undefined
}

function walk(rel, found) {
  for (const entry of fs.readdirSync(abs(rel), { withFileTypes: true })) {
    const child = `${rel}/${entry.name}`
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') walk(child, found)
    } else if (
      /\.(ts|tsx|vue|js|mjs)$/.test(entry.name) &&
      !SKIPPED.test('/' + child)
    ) {
      found.push(child)
    }
  }
}

function scriptOf(rel) {
  const text = fs.readFileSync(abs(rel), 'utf8')
  if (!rel.endsWith('.vue')) return text
  return [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1])
    .join('\n')
}

const seam = new Map()

function entryFor(target) {
  if (!seam.has(target))
    seam.set(target, {
      values: new Set(),
      types: new Set(),
      all: false,
      files: new Set()
    })
  return seam.get(target)
}

function scan(rel, existingOnly = false) {
  const source = ts.createSourceFile(
    rel,
    scriptOf(rel),
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TSX
  )
  const record = (specifier, fill) => {
    const target = resolveSpecifier(specifier, rel)
    if (!target || !isDropped(target)) return
    if (existingOnly && !seam.has(target)) return
    const entry = entryFor(target)
    entry.files.add(rel)
    fill(entry)
  }
  const visit = (node) => {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      record(node.moduleSpecifier.text, (entry) => {
        const clause = node.importClause
        if (!clause) return
        const typeOnly =
          clause.isTypeOnly ||
          clause.phaseModifier === ts.SyntaxKind.TypeKeyword
        if (clause.name) (typeOnly ? entry.types : entry.values).add('default')
        const bindings = clause.namedBindings
        if (!bindings) return
        if (ts.isNamespaceImport(bindings)) {
          if (!typeOnly) entry.all = true
          return
        }
        for (const element of bindings.elements) {
          const name = (element.propertyName ?? element.name).text
          ;(typeOnly || element.isTypeOnly ? entry.types : entry.values).add(
            name
          )
        }
      })
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      record(node.moduleSpecifier.text, (entry) => {
        if (!node.exportClause || ts.isNamespaceExport(node.exportClause)) {
          if (!node.isTypeOnly) entry.all = true
          return
        }
        for (const element of node.exportClause.elements) {
          const name = (element.propertyName ?? element.name).text
          ;(node.isTypeOnly || element.isTypeOnly
            ? entry.types
            : entry.values
          ).add(name)
        }
      })
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length &&
      ts.isStringLiteralLike(node.arguments[0])
    ) {
      record(node.arguments[0].text, (entry) => {
        entry.all = true
      })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

const kept = []
walk('src', kept)
for (const { dir } of packages.values())
  if (fs.existsSync(abs(`${dir}/src`))) walk(`${dir}/src`, kept)
for (const rel of kept) if (!isDropped(rel)) scan(rel)

const TESTS = /\.(test|spec)\.(ts|tsx)$|\/__tests__\//
function walkTests(rel, found) {
  for (const entry of fs.readdirSync(abs(rel), { withFileTypes: true })) {
    const child = `${rel}/${entry.name}`
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') walkTests(child, found)
    } else if (/\.(ts|tsx)$/.test(entry.name) && TESTS.test('/' + child)) {
      found.push(child)
    }
  }
}
function subjectDropped(rel) {
  const dir = path.posix.dirname(rel.replace(/\/__tests__\/[^/]+$/, '/x'))
  const stem = path.posix.basename(rel).split('.')[0]
  const subject = resolveFile(`${dir}/${stem}`)
  return !!subject && isDropped(subject)
}
const tests = []
walkTests('src', tests)
for (const { dir } of packages.values())
  if (fs.existsSync(abs(`${dir}/src`))) walkTests(`${dir}/src`, tests)
for (const rel of tests) if (!isDropped(rel) && !subjectDropped(rel)) scan(rel, true)

const configFile = ts.readConfigFile(abs('tsconfig.json'), ts.sys.readFile)
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, SOURCE)
const typed = [...seam.keys()].filter(
  (rel) => /\.(ts|tsx|js|mjs)$/.test(rel) && isFile(rel)
)
const program = ts.createProgram(typed.map(abs), {
  ...parsed.options,
  types: [],
  noEmit: true,
  incremental: false,
  composite: false,
  tsBuildInfoFile: undefined
})
const checker = program.getTypeChecker()

const review = []
let uses
let pinned = {}

const key = (name) =>
  /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name)
const wrapped = (expression) =>
  expression.startsWith('{') ? `(${expression})` : expression

function fromLibrary(type) {
  const declarations = type.symbol?.declarations ?? []
  return (
    declarations.length > 0 &&
    declarations.every((declaration) => {
      const file = declaration.getSourceFile()
      return (
        file.fileName.includes('/node_modules/') ||
        program.isSourceFileDefaultLibrary(file)
      )
    })
  )
}

function promised(type) {
  if (type.symbol?.name !== 'Promise') return undefined
  return checker.getTypeArguments(type)[0]
}

function callable(type) {
  if (type.getCallSignatures().length) return true
  return !!(type.flags & F.Union) && type.types.every(
    (member) => member.getCallSignatures().length || member.flags & (F.Undefined | F.Null | F.Void)
  ) && type.types.some((member) => member.getCallSignatures().length)
}

function parameterList(signature, name) {
  const parameters = signature.getParameters()
  const parts = []
  for (let index = 0; index < parameters.length; index++) {
    const parameter = parameters[index]
    const declaration = parameter.valueDeclaration
    if (declaration && ts.isParameter(declaration) && declaration.dotDotDotToken) break
    const type = checker.getTypeOfSymbol(parameter)
    parts.push(`${name}${index}?: ${callable(type) ? '(...a: any[]) => any' : 'any'}`)
  }
  parts.push(`...${name}Rest: any[]`)
  return parts.join(', ')
}

function genFunction(signature, depth, stack) {
  const result = checker.getReturnTypeOfSignature(signature)
  const inner = promised(result)
  const target = inner ?? result
  const prefix = inner ? 'async ' : ''
  const value = target.flags & F.TypeParameter ? '' : gen(target, depth + 1, stack)
  const union = !!(target.flags & F.Union) && target.types.some((member) => member.flags & F.Object)
  const shape = value.startsWith('{') && !union ? '' : value.startsWith('[]') ? 'any[]' : 'any'
  const returns = shape ? (inner ? `Promise<${shape}>` : shape) : ''
  const annotated = returns ? `: ${returns}` : ''
  if (target.flags & F.TypeParameter) {
    const parameters = signature.getParameters()
    const head = (index, typed) =>
      [...Array.from({ length: index }, (_, at) => `_a${at}: any`), `_a${index}: ${typed}`, '..._aRest: any[]'].join(', ')
    for (let index = 0; index < parameters.length; index++) {
      const type = checker.getTypeOfSymbol(parameters[index])
      if (type === target)
        return `${prefix}<T,>(${head(index, 'T')}): ${inner ? 'Promise<Awaited<T>>' : 'T'} => _a${index}`
      const call = type.getCallSignatures()[0]
      if (!call) continue
      const returned = checker.getReturnTypeOfSignature(call)
      if (returned === target || promised(returned) === target)
        return inner
          ? `async <T,>(${head(index, '() => T')}): Promise<Awaited<T>> => await _a${index}()`
          : `<T,>(${head(index, '() => T')}): T => _a${index}()`
    }
    return `${prefix}(${parameterList(signature, '_a')}): ${inner ? 'Promise<any>' : 'any'} => undefined`
  }
  return `${prefix}(${parameterList(signature, '_a')})${annotated} => ${wrapped(value)}`
}

function valueType(type) {
  const parts = type.flags & F.Union ? type.types : [type]
  const texts = parts.map((part) =>
    part.flags & (F.StringLiteral | F.NumberLiteral | F.BooleanLiteral | F.Null | F.Undefined)
      ? checker.typeToString(part)
      : part.flags & (F.Boolean | F.Number | F.String)
        ? checker.typeToString(part)
        : undefined
  )
  if (texts.every(Boolean)) {
    const unique = [...new Set(texts)]
    return unique.length === 2 && unique.includes('true') && unique.includes('false') ? 'boolean' : unique.join(' | ')
  }
  return 'any'
}

function unref(type) {
  const name = type.symbol?.name
  if (['Ref', 'ShallowRef', 'WritableComputedRef', 'ComputedRef', 'ModelRef'].includes(name)) {
    const first = checker.getTypeArguments(type)[0]
    if (first) return first
  }
  return type
}

function genObject(type, depth, stack) {
  const alias = type.aliasSymbol?.name
  const aliasArguments = type.aliasTypeArguments ?? []
  const passthrough = [
    'Readonly',
    'DeepReadonly',
    'Partial',
    'Required',
    'UnwrapRef',
    'UnwrapNestedRefs',
    'Reactive',
    'ShallowReactive',
    'NonNullable'
  ]
  if (passthrough.includes(alias) && aliasArguments[0])
    return gen(aliasArguments[0], depth, stack)
  const signatures = type.getCallSignatures()
  if (signatures.length) return genFunction(signatures[0], depth, stack)
  if (checker.isArrayType(type) || checker.isTupleType(type)) return '[] as any[]'
  const name = type.symbol?.name
  const reference = type.objectFlags & ts.ObjectFlags.Reference
  const first = reference ? checker.getTypeArguments(type)[0] : undefined
  const of = (argument) => (argument ? gen(argument, depth + 1, stack) : 'undefined')
  if (name === 'Promise') return `Promise.resolve(${of(first)})`
  if (['Ref', 'ShallowRef', 'WritableComputedRef', 'ModelRef'].includes(name)) {
    uses.add('ref')
    const inner = of(first)
    return `ref<${inner.startsWith('[') ? 'any[]' : first ? valueType(first) : 'any'}>(${inner})`
  }
  if (name === 'ComputedRef') {
    uses.add('computed')
    const inner = of(first)
    return `computed<${inner.startsWith('[') ? 'any[]' : first ? valueType(first) : 'any'}>(() => ${wrapped(inner)})`
  }
  if (['Map', 'ReadonlyMap', 'WeakMap'].includes(name)) return 'new Map()'
  if (['Set', 'ReadonlySet', 'WeakSet'].includes(name)) return 'new Set()'
  if (name === 'Date') return 'new Date(0)'
  if (name === 'RegExp') return "new RegExp('')"
  if (type.objectFlags & ts.ObjectFlags.ClassOrInterface || reference) {
    if (fromLibrary(type)) return 'undefined'
  }
  if (stack.includes(type) || depth >= MAX_DEPTH) return '{}'
  const properties = checker
    .getPropertiesOfType(type)
    .filter(
      (property) =>
        !property.name.startsWith('__@') &&
        !(property.flags & ts.SymbolFlags.Prototype)
    )
  if (properties.length > 120) return '{}'
  const next = [...stack, type]
  const members = properties.map((property) => {
    const value = property.flags & ts.SymbolFlags.Optional
      ? 'undefined'
      : gen(checker.getTypeOfSymbol(property), depth + 1, next)
    const plain = !/^(async )?(<T,>)?\(|^\{ |^\[|^(ref|computed)</.test(value)
    return `${key(property.name)}: ${plain ? `${value} as any` : value}`
  })
  return `{ ${members.join(', ')} }`
}

function gen(type, depth = 0, stack = []) {
  const flags = type.flags
  if (flags & (F.Any | F.Unknown | F.Void | F.Undefined | F.Never))
    return 'undefined'
  if (flags & F.Null) return 'null'
  if (flags & F.BooleanLiteral)
    return checker.typeToString(type) === 'true' ? 'true' : 'false'
  if (flags & F.Boolean) return 'false'
  if (flags & F.StringLiteral) return JSON.stringify(type.value)
  if (flags & F.NumberLiteral) return String(type.value)
  if (flags & (F.String | F.TemplateLiteral | F.StringMapping)) return "''"
  if (flags & F.Number) return '0'
  if (flags & (F.BigInt | F.BigIntLiteral)) return '0n'
  if (flags & (F.ESSymbol | F.UniqueESSymbol)) return 'Symbol()'
  if (flags & F.Union) {
    const members = type.types
    if (members.some((member) => member.flags & (F.Undefined | F.Void)))
      return 'undefined'
    if (members.some((member) => member.flags & F.Null)) return 'null'
    if (members.some((member) => member.flags & F.BooleanLiteral))
      return 'false'
    return gen(members[0], depth, stack)
  }
  if (flags & F.TypeParameter) return 'undefined'
  if (flags & (F.Object | F.Intersection)) return genObject(type, depth, stack)
  return 'undefined'
}

function unwrap(node) {
  let current = node
  while (current) {
    if (ts.isParenthesizedExpression(current)) current = current.expression
    else if (ts.isSatisfiesExpression(current)) current = current.expression
    else if (
      ts.isAsExpression(current) &&
      current.type.getText() !== 'const'
    )
      current = current.expression
    else break
  }
  return current
}

function isPure(node) {
  if (!node) return false
  if (
    ts.isStringLiteral(node) ||
    ts.isNoSubstitutionTemplateLiteral(node) ||
    ts.isNumericLiteral(node) ||
    ts.isBigIntLiteral(node) ||
    node.kind === ts.SyntaxKind.TrueKeyword ||
    node.kind === ts.SyntaxKind.FalseKeyword ||
    node.kind === ts.SyntaxKind.NullKeyword
  )
    return true
  if (ts.isPrefixUnaryExpression(node)) return isPure(node.operand)
  if (ts.isParenthesizedExpression(node)) return isPure(node.expression)
  if (ts.isAsExpression(node))
    return node.type.getText() === 'const' && isPure(node.expression)
  if (ts.isArrayLiteralExpression(node)) return node.elements.every(isPure)
  if (ts.isObjectLiteralExpression(node))
    return node.properties.every(
      (property) =>
        ts.isPropertyAssignment(property) &&
        !ts.isComputedPropertyName(property.name) &&
        isPure(property.initializer)
    )
  return false
}

function storeStub(name, symbol, declaration, call) {
  uses.add('defineStore')
  const type = checker.getTypeOfSymbolAtLocation(symbol, declaration)
  const signature = type.getCallSignatures()[0]
  const members = []
  const initial = new Map()
  const collect = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      /^(ref|shallowRef)$/.test(node.initializer.expression.getText())
    ) {
      const argument = unwrap(node.initializer.arguments[0])
      if (isPure(argument)) initial.set(node.name.text, argument.getText())
    }
    if (ts.isPropertyAssignment(node) && isPure(unwrap(node.initializer)))
      if (!initial.has(node.name.getText()))
        initial.set(node.name.getText(), unwrap(node.initializer).getText())
    ts.forEachChild(node, collect)
  }
  if (call.arguments[1]) collect(call.arguments[1])
  if (signature) {
    const store = checker.getReturnTypeOfSignature(signature)
    for (const property of checker.getPropertiesOfType(store)) {
      if (/^[$_]/.test(property.name)) continue
      const member = checker.getTypeOfSymbol(property)
      const calls = member.getCallSignatures()
      if (calls.length) {
        const value =
          pinned[`${name}.${property.name}`] ?? genFunction(calls[0], 1, [])
        members.push(`${key(property.name)}: ${value}`)
      } else {
        uses.add('ref')
        const value =
          pinned[`${name}.${property.name}`] ??
          initial.get(property.name) ??
          gen(member, 1, [])
        const typed = String(value).startsWith('[') ? 'any[]' : valueType(unref(member))
        members.push(`${key(property.name)}: ref<${typed}>(${value})`)
      }
    }
  }
  const id = call.arguments[0].getText()
  return `export const ${name} = defineStore(${id}, () => ({ ${members.join(', ')} }))`
}

function classStub(name, declaration) {
  const parent = declaration.heritageClauses
    ?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)
    ?.types[0]?.expression.getText()
  if (parent && /Error$/.test(parent))
    return `export class ${name} extends Error {\n  [key: string]: any\n  constructor(...args: any[]) {\n    super(typeof args[0] === 'string' ? args[0] : '')\n    this.name = ${JSON.stringify(name)}\n  }\n}`
  return `export class ${name} {\n  [key: string]: any\n  constructor(..._args: any[]) {}\n}`
}

function valueStub(name, symbol, rel) {
  const target =
    symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol
  const declaration = target.valueDeclaration ?? target.declarations?.[0]
  if (!declaration) return undefined
  const local = name === 'default' ? '_default' : name
  const exported = (expression) =>
    name === 'default'
      ? `const _default: any = ${expression}\nexport default _default`
      : /^(async )?(<T,>)?\((?!\{)|^\{ /.test(expression)
        ? `export const ${name} = ${expression}`
        : `export const ${name}: any = ${expression}`
  if (pinned[name] !== undefined) return exported(pinned[name])
  if (ts.isEnumDeclaration(declaration)) {
    const members = declaration.members.map((member) => {
      const value = checker.getConstantValue(member)
      return `  ${member.name.getText()} = ${JSON.stringify(value)}`
    })
    return `export enum ${local} {\n${members.join(',\n')}\n}`
  }
  if (ts.isClassDeclaration(declaration)) return classStub(local, declaration)
  if (ts.isVariableDeclaration(declaration)) {
    const initializer = unwrap(declaration.initializer)
    if (isPure(initializer)) return exported(initializer.getText())
    if (
      initializer &&
      ts.isCallExpression(initializer) &&
      initializer.expression.getText() === 'Symbol' &&
      initializer.arguments.every(isPure)
    )
      return exported(initializer.getText())
    if (
      initializer &&
      ts.isCallExpression(initializer) &&
      initializer.expression.getText() === 'defineStore' &&
      name !== 'default'
    )
      return storeStub(name, target, declaration, initializer)
  }
  const type = checker.getTypeOfSymbolAtLocation(target, declaration)
  const expression = gen(type)
  const result = type.getCallSignatures()[0]
    ? checker.getReturnTypeOfSignature(type.getCallSignatures()[0])
    : undefined
  if (result && result.flags & (F.String | F.Number))
    review.push(`${rel}: ${name} returns ${checker.typeToString(result)}`)
  if (expression === 'undefined') review.push(`${rel}: ${name} is undefined`)
  return exported(expression)
}

function literalText(type) {
  const flags = type.flags
  if (flags & (F.StringLiteral | F.NumberLiteral | F.BooleanLiteral | F.String | F.Number | F.Boolean | F.Null | F.Undefined))
    return checker.typeToString(type)
  return undefined
}

function typeStub(symbol) {
  if (!symbol) return 'any'
  const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  if (!(target.flags & (ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Interface))) return 'any'
  if (target.declarations?.some((declaration) => declaration.typeParameters?.length)) return 'any'
  const type = checker.getDeclaredTypeOfSymbol(target)
  if (type.flags & F.Union) {
    const parts = type.types.map(literalText)
    if (parts.every(Boolean)) return [...new Set(parts)].join(' | ')
    return 'any'
  }
  const single = literalText(type)
  if (single) return single
  if (!(type.flags & F.Object) || type.getCallSignatures().length) return 'any'
  const properties = checker.getPropertiesOfType(type).filter((property) => !property.name.startsWith('__@'))
  if (!properties.length) return 'any'
  return `{ ${properties.map((property) => `${key(property.name)}?: any`).join('; ')}; [key: string]: any }`
}

function moduleStub(rel, entry) {
  uses = new Set()
  pinned = manifest.values?.[rel] ?? {}
  const source = program.getSourceFile(abs(rel))
  const moduleSymbol = source && checker.getSymbolAtLocation(source)
  const exportsOf = moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []
  const isValue = (symbol) => {
    const target =
      symbol.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(symbol)
        : symbol
    return Boolean(target.flags & ts.SymbolFlags.Value)
  }
  const wanted = new Set(entry.values)
  if (entry.all)
    for (const symbol of exportsOf) if (isValue(symbol)) wanted.add(symbol.name)
  const lines = []
  const emitted = new Set()
  for (const name of [...wanted].sort()) {
    const symbol = exportsOf.find((candidate) => candidate.name === name)
    if (!symbol) {
      review.push(`${rel}: ${name} is not exported upstream`)
      continue
    }
    const stub = valueStub(name, symbol, rel)
    if (!stub) continue
    lines.push(stub)
    if (/^export (enum|class) /.test(stub)) emitted.add(name)
  }
  for (const name of [...entry.types].sort())
    if (!emitted.has(name) && name !== 'default') {
      const symbol = exportsOf.find((candidate) => candidate.name === name)
      lines.push(`export type ${name} = ${pinned[`type ${name}`] ?? typeStub(symbol)}`)
    }
  const imports = []
  const vue = ['computed', 'ref'].filter((name) => uses.has(name))
  if (vue.length) imports.push(`import { ${vue.join(', ')} } from 'vue'`)
  if (uses.has('defineStore')) imports.push("import { defineStore } from 'pinia'")
  if (!lines.length) lines.push('export {}')
  return [...imports, ...(imports.length ? [''] : []), ...lines, ''].join('\n')
}

function componentStub(rel) {
  const name = path.basename(rel, '.vue')
  const template = fs
    .readFileSync(abs(rel), 'utf8')
    .match(/<template>\s*(<!--[\s\S]*?-->\s*)*<([A-Za-z-]+)/)
  const render =
    template?.[2] === 'slot'
      ? 'render() {\n    return (this as any).$slots.default?.()\n  }'
      : 'render: () => null'
  return `<script lang="ts">\nexport default {\n  name: ${JSON.stringify(name)},\n  inheritAttrs: false,\n  ${render}\n}\n</script>\n`
}

fs.rmSync(OUT, { recursive: true, force: true })
const report = []
for (const rel of [...seam.keys()].sort()) {
  const entry = seam.get(rel)
  let content
  if (rel.endsWith('.vue')) {
    content = componentStub(rel)
    const named = [...entry.values].filter((name) => name !== 'default')
    if (named.length) review.push(`${rel}: named exports ${named.join(', ')}`)
  } else if (!isFile(rel)) {
    review.push(`${rel}: not a file upstream`)
    continue
  } else {
    content = moduleStub(rel, entry)
  }
  const target = path.join(OUT, rel)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content)
  report.push(
    `${rel} | ${[...entry.values].sort().join(', ')}${entry.all ? ' (all)' : ''} | ${entry.files.size} importers: ${[...entry.files].sort().slice(0, 4).join(' ')}`
  )
}
const mockImports = new Set()
for (const rel of tests) {
  if (isDropped(rel)) continue
  for (const match of fs.readFileSync(abs(rel), 'utf8').matchAll(/['"]([^'"]*__mocks__[^'"]*)['"]/g)) {
    const target = resolveSpecifier(match[1], rel)
    if (target) mockImports.add(target)
  }
}
let mocks = 0
for (const rel of [...seam.keys()].sort()) {
  if (rel.endsWith('.vue') || Object.keys(manifest.values?.[rel] ?? {}).length) continue
  const target = path.join(OUT, rel)
  if (!fs.existsSync(target)) continue
  const mockRel = `${path.posix.dirname(rel)}/__mocks__/${path.posix.basename(rel)}`
  if (!isFile(mockRel) || mockImports.has(mockRel)) continue
  const stub = fs.readFileSync(target, 'utf8')
  const names = [...stub.matchAll(/^export (?:const|let|function|async function|class) (\w+)/gm)].map((match) => match[1])
  const hasDefault = /^export default /m.test(stub)
  if (!names.length && !hasDefault) continue
  const specifier = `../${path.posix.basename(rel).replace(/\.[^.]+$/, '')}`
  const lines = [
    "import { vi } from 'vitest'",
    '',
    `const standIn = await vi.importActual<typeof import('${specifier}')>('${specifier}')`,
    '',
    'const wrap = <T>(value: T): T =>',
    '  typeof value === \'function\' ? (vi.fn(value as (...args: any[]) => any) as T) : value',
    '',
    ...names.map((name) => `export const ${name} = wrap(standIn.${name})`),
    ...(hasDefault ? ['export default wrap(standIn.default)'] : []),
    ''
  ]
  fs.mkdirSync(path.join(OUT, path.posix.dirname(mockRel)), { recursive: true })
  fs.writeFileSync(path.join(OUT, mockRel), lines.join('\n'))
  mocks++
}

for (const pkg of packages.values()) {
  if (!DROPPED.includes(pkg.dir)) continue
  if (![...seam.keys()].some((rel) => rel.startsWith(pkg.dir + '/'))) continue
  const stub = {
    name: pkg.json.name,
    version: pkg.json.version,
    private: true,
    type: 'module',
    exports: pkg.json.exports
  }
  fs.writeFileSync(
    path.join(OUT, pkg.dir, 'package.json'),
    JSON.stringify(stub, null, 2) + '\n'
  )
  for (const name of fs.readdirSync(abs(pkg.dir)))
    if (/^tsconfig.*\.json$/.test(name))
      fs.copyFileSync(abs(`${pkg.dir}/${name}`), path.join(OUT, pkg.dir, name))
}

fs.writeFileSync(
  path.join(HERE, 'seam.txt'),
  [...report, '', 'Review:', ...review.sort(), ''].join('\n')
)
console.log(`stubs ${report.length}  mocks ${mocks}  review ${review.length}  kept files ${kept.filter((rel) => !isDropped(rel)).length}`)
