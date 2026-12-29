/*
 * Writes GUIDE.md, which ships with the package for whoever builds an app on Skelett, a person
 * or an agent: how an app is set up, how a page is built, and everything the package exports,
 * each with its doc comment and its props'. Nothing in it is written twice: the setup is
 * setup.md beside this file, the rules for a page are the repository's own, from its AGENTS.md,
 * the archetypes are the text in each one's folder,
 * and the reference is the sources' doc comments. npm runs it as a release is packed.
 */
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const sources = resolve(root, 'src')
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))

/** The entries whose exports are Skelett's sources, as package.json names them. */
const entries = Object.entries(manifest.exports)
  .filter(([, target]) => typeof target === 'string' && target.startsWith('./src/public/'))
  .map(([name, target]) => ({
    name: name === '.' ? manifest.name : `${manifest.name}${name.slice(1)}`,
    file: resolve(root, target),
  }))

/** What an export is of, by the folder of src it is declared in, in the guide's order. */
const groups = [
  ['ui/archetypes/', 'Archetypes'],
  ['ui/layouts/', 'Layouts'],
  ['ui/components/', 'Components'],
  ['form', 'Forms'],
  ['router/', 'Router'],
  ['query/', 'Queries'],
  ['api/', 'API client'],
  ['ui/format/', 'Formatting'],
  ['ui/appearance/', 'Appearance'],
  ['', 'Provider and texts'],
]

const kinds = ['component', 'hook', 'function', 'value', 'type']

function program() {
  const config = ts.getParsedCommandLineOfConfigFile(
    resolve(root, 'tsconfig.app.json'),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => fail(diagnostic.messageText),
    },
  )
  return ts.createProgram({
    rootNames: entries.map((entry) => entry.file),
    options: { ...config.options, noEmit: true },
  })
}

function fail(message) {
  throw new Error(`guide: ${message}`)
}

const text = (parts) => ts.displayPartsToString(parts).trim()

/** A doc comment's lines as one paragraph each: the sources wrap them at the line's width. */
const prose = (comment) =>
  comment
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, ' ').trim())
    .join('\n\n')

const inSources = (declaration) =>
  !relative(sources, declaration.getSourceFile().fileName).startsWith('..')

/** On one line, and cut where it runs long. */
function cut(code, length) {
  const line = code.replace(/\s+/g, ' ')
  return line.length > length ? `${line.slice(0, length - 1)}…` : line
}

/** A type as its source writes it. */
const written = (node) => cut(node.getText(), 96)

/** The members of a type that Skelett declares itself, and not those of the DOM's or React's. */
function members(checker, type) {
  const all = type.isUnion()
    ? type.types.flatMap((each) => each.getProperties())
    : type.getProperties()
  const seen = new Map()
  for (const member of all) {
    const declaration = member.declarations?.[0]
    if (!declaration || !inSources(declaration) || seen.has(member.name)) continue
    const tags = member.getJsDocTags(checker)
    const standard = tags.find((tag) => tag.name === 'default')
    seen.set(member.name, {
      name: member.name,
      optional: Boolean(member.flags & ts.SymbolFlags.Optional),
      type: declaration.type
        ? written(declaration.type)
        : checker.typeToString(checker.getTypeOfSymbol(member)),
      doc: prose(text(member.getDocumentationComment(checker))),
      standard: standard && text(standard.text),
    })
  }
  return [...seen.values()]
}

function described(checker, exported) {
  const symbol =
    exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
  const declaration = symbol.declarations?.[0]
  if (!declaration) fail(`${exported.name} has no declaration`)
  const file = relative(sources, declaration.getSourceFile().fileName).replaceAll('\\', '/')
  const value = Boolean(symbol.flags & ts.SymbolFlags.Value)
  const type = value
    ? checker.getTypeOfSymbolAtLocation(symbol, declaration)
    : checker.getDeclaredTypeOfSymbol(symbol)
  const signature = value ? type.getCallSignatures()[0] : undefined
  const kind = !value
    ? 'type'
    : !signature
      ? 'value'
      : /^[A-Z]/.test(exported.name)
        ? 'component'
        : /^use[A-Z]/.test(exported.name)
          ? 'hook'
          : 'function'
  const props = kind === 'component' && signature.parameters[0]
  return {
    name: exported.name,
    kind,
    file,
    doc: prose(text(symbol.getDocumentationComment(checker))),
    // What a hook or a function takes and gives: for one without a doc comment, all there is.
    signature:
      kind === 'hook' || kind === 'function'
        ? cut(`${exported.name}${checker.signatureToString(signature, declaration)}`, 200)
        : undefined,
    examples: symbol
      .getJsDocTags(checker)
      .filter((tag) => tag.name === 'example')
      .map((tag) => text(tag.text)),
    members:
      kind === 'component'
        ? props
          ? members(checker, checker.getTypeOfSymbolAtLocation(props, declaration))
          : []
        : kind === 'type'
          ? members(checker, type)
          : [],
  }
}

function reference() {
  const built = program()
  const checker = built.getTypeChecker()
  const told = new Set()
  const out = []
  for (const entry of entries) {
    const module = checker.getSymbolAtLocation(built.getSourceFile(entry.file))
    if (!module) fail(`${entry.file} exports nothing`)
    const exports = checker.getExportsOfModule(module).map((each) => described(checker, each))
    const components = new Set(
      exports.filter((each) => each.kind === 'component').map((each) => each.name),
    )
    // A component's props are told with it, not once more as a type of their own.
    const own = exports.filter(
      (each) =>
        !(
          each.kind === 'type' &&
          each.name.endsWith('Props') &&
          components.has(each.name.slice(0, -5))
        ),
    )
    out.push(`### \`${entry.name}\``, '')
    const again = own.filter((each) => told.has(each.name)).map((each) => `\`${each.name}\``)
    if (again.length > 0) out.push(`Also exports, told above: ${again.toSorted().join(', ')}.`, '')
    const fresh = own.filter((each) => !told.has(each.name))
    for (const [folder, title] of groups) {
      const of = fresh.filter(
        (each) => groups.find(([prefix]) => each.file.startsWith(prefix))[0] === folder,
      )
      if (of.length === 0) continue
      out.push(`#### ${title}`, '')
      // What there is, at a glance: each is told below under its name.
      const named = of.filter((each) => each.kind !== 'type').map((each) => `\`${each.name}\``)
      if (named.length > 0) out.push(`${named.toSorted().join(', ')}.`, '')
      of.sort(
        (a, b) =>
          dirname(a.file).localeCompare(dirname(b.file)) ||
          kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
          a.name.localeCompare(b.name),
      )
      for (const each of of) out.push(...told_(each))
    }
    for (const each of fresh) told.add(each.name)
  }
  return out.join('\n')
}

function told_({ name, kind, doc, signature, examples, members }) {
  const out = [`##### \`${name}\`${kind === 'component' ? '' : ` (${kind})`}`, '']
  if (signature) out.push(`\`${signature}\``, '')
  if (doc) out.push(doc, '')
  for (const member of members) {
    const standard = member.standard ? ` Default: ${member.standard}.` : ''
    const said = member.doc || standard ? ` ${member.doc}${standard}`.trimEnd() : ''
    out.push(
      `- \`${member.name}${member.optional ? '?' : ''}: ${member.type}\`${said && ` —${said}`}`,
    )
  }
  if (members.length > 0) out.push('')
  for (const example of examples) out.push('```tsx', example, '```', '')
  return out
}

/** The rules for a page, as the repository's guidance states them: a bullet with what is under it. */
function rules() {
  const guidance = readFileSync(resolve(root, '../../AGENTS.md'), 'utf8').split('\n')
  return ['- layout: ', '- responsiveness contract: ']
    .flatMap((start) => {
      const from = guidance.findIndex((line) => line.startsWith(start))
      if (from < 0) fail(`AGENTS.md has no bullet "${start.trim()}"`)
      const until = guidance.findIndex((line, index) => index > from && !line.startsWith('  '))
      return guidance.slice(from, until < 0 ? undefined : until)
    })
    .join('\n')
}

/** Each archetype, as the text in its folder says it. */
function archetypes() {
  return globSync(resolve(sources, 'ui/archetypes/*/*.md'))
    .toSorted()
    .map((file) => `#### ${basename(file, '.md')}\n\n${readFileSync(file, 'utf8').trim()}`)
    .join('\n\n')
}

const guide = `# Skelett ${manifest.version}: building an app on it

This file ships with \`${manifest.name}\` and is written as a release is packed: the setup by hand, the rules for a page from the repository's guidance, and the reference from the sources' doc comments. It says what this version does. The stories show each component at work: \`npm run storybook\` in the repository's \`packages/ui\`.

## Setting up an app

${readFileSync(resolve(here, 'setup.md'), 'utf8').trim()}

## How a page is built

${rules()}

### The archetypes

The pages we believe a business app is made of. Each is advice, not a component: the app implements its own, in its layouts folder, under the archetype's name.

${archetypes()}

## Reference

Every export of the package, by entry, each under a heading of its name: search for it. A component's list is its props; \`?\` marks one that may be left out.

${reference()}
`

writeFileSync(resolve(root, 'GUIDE.md'), guide)
console.log(`GUIDE.md: ${guide.split('\n').length} lines`)
