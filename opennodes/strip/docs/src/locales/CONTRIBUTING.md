# Contributing Translations to OpenNodes UI

## Where translations come from

Translations come from the upstream [ComfyUI frontend](https://github.com/Comfy-Org/ComfyUI_frontend) with each sync. The strip then changes them in two ways:

- The `names` rules in `opennodes/strip/manifest.json` rename ComfyUI to OpenNodes UI in every locale, apart from the keys they list under `keep`, which state facts about ComfyUI.
- `opennodes/strip/sweep.mjs` removes the text of removed features.

A change to a kept string goes upstream to ComfyUI_frontend and arrives here with the next sync. Wording specific to this fork goes in the manifest's `names` rules. A hand edit to a locale file is lost at the next sync.

## Generating translations

`pnpm locale` and `pnpm locale:check` do not run in this fork. Both call `scripts/i18n/update-locales.ts`, which imports `@comfyorg/ci`; the strip deletes `tools/ci`, and the sweep then removes the script.

Upstream's pipeline records the English sources it last translated in `src/locales/.source-manifest.json`, by git blob hash. The fork keeps that file as upstream writes it. oxfmt ignores `src/locales/**/*.json`, so the recorded hashes stay valid.

## Adding a language

A new language is best added upstream, so it arrives with translations on the next sync. The configuration it needs:

### 1. `scripts/i18n/config.ts`

Add the language to the `outputLocales` array. `name` is the English name of the language the translation model is asked to write, and the optional `guidance` string carries language-specific instructions (tone, script, glossary):

```typescript
outputLocales: [
  // ... existing locales
  {
    code: 'zh-TW',
    name: 'Traditional Chinese (Taiwan)',
    guidance: chineseTraditionalGuidance
  }
]
```

### 2. `src/locales/localeConfig.ts`

Add the language to the shared runtime locale definition. This feeds the settings dropdown, supported-locale resolution, and lazy locale loading:

```typescript
'zh-TW': { text: '繁體中文', loaders: loadersFor('zh-TW') }
```

### 3. Test

```bash
pnpm typecheck
pnpm dev
```

- [ ] Language appears in Settings > Locale dropdown
- [ ] Can select the new language without errors
- [ ] Partial translations display correctly
- [ ] UI falls back to English for untranslated strings
- [ ] No console errors when switching languages

## File Structure

Each language has 4 translation files in `src/locales/[language-code]/`:

- `main.json` - Main UI text
- `commands.json` - Command descriptions
- `settings.json` - Settings panel
- `nodeDefs.json` - Node definitions

### What `en/nodeDefs.json` is (and is not)

It is **not** the source of English node text. The backend is: `/object_info` ships each node's `display_name` and `description`, and those are the English strings users see.

`en/nodeDefs.json` is a point-in-time snapshot of that backend text, serving two purposes:

1. **An extraction basis** for the translation pipeline, which translates it into the other locales.
2. **An offline fallback** for nodes the connected backend does not describe.

`resolveNodeDefText` in `src/i18n.ts` prefers, in order, a custom node's `/api/i18n` translation, then the live backend value, then this snapshot. In English it returns the backend value uncompiled, because English is source text rather than a translation.

Because the snapshot lags whatever nodes are actually installed, a missing entry here is normal and is not a bug to fix by hand-editing the file.

## Regional Variants

For regional variants (like zh-TW for Taiwan), use:

- **Language-region codes**: `zh-TW`, `pt-BR`, `en-US`
- **Specific terminology**: Add region-specific context to the reference string
- **Native display names**: Use the local language name in the dropdown

## Common Issues

### TypeScript errors on imports

Check that the language code matches exactly in `scripts/i18n/config.ts`, `src/locales/localeConfig.ts` and the folder name.

### Language not appearing in dropdown

Check that the language code in `src/locales/localeConfig.ts` matches the folder name exactly.
