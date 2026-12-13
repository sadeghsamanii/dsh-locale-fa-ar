# dsh-locale-fa-ar

Adds **Persian** and **Arabic** to [DeepSeek Harness](https://github.com/deepseek-ai) —
complete UI translations, right-to-left layout, and the Vazirmatn font.

English | [Persian](README.fa.md)

DSH ships eight languages (English, Chinese, Japanese, Spanish, French, German, Russian,
Brazilian Portuguese). Neither Persian nor Arabic is one of them. This plugin adds both
through DSH's official locale API — no patched bundles, nothing that `npm install` can undo.

## What it does

| | |
|---|---|
| **Translations** | 2,698 UI strings × 2 languages across **49 namespaces** |
| **Coverage** | chat · settings · workspace · plugin manager · deliverables · subagents · jobs · forge · liveshare · stats · trajectory · and 38 more |
| **Direction** | Sets `dir="rtl"` while Persian or Arabic is active, restores `ltr` otherwise |
| **Font** | Vazirmatn, 5 weights (400/500/600/700/800) bundled as inline `woff2` — works offline |
| **Scope** | Only affects RTL languages; English/Chinese/etc. users see no change |

## Requirements

| | |
|---|---|
| **DSH** | `0.2.x` — needs the `locale` client service (`@deepseek-ai/dsh-client-locale`) |
| **Node.js** | 18 or newer |
| **Dependencies** | none — the plugin has zero npm dependencies |

## Install

From the repository root:

```bash
./install.sh --only dsh-locale-fa-ar
```

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1 -Only dsh-locale-fa-ar
```

Then **restart DSH** (host halves load at startup).

### Manual install

```bash
# 1) copy
cp -a packages/dsh-locale-fa-ar ~/.dsh/plugins/

# 2) link
ln -s ~/.dsh/plugins/dsh-locale-fa-ar ~/.dsh/profiles/web/node_modules/dsh-locale-fa-ar

# 3) register — add before "# reload-marker:" in cordis.patch.yml
# - id: locale-fa-ar
# name: dsh-locale-fa-ar
```

On Windows the profile folder is usually `desktop` rather than `web`.

## Usage

1. Restart DSH.
2. Open **Settings → General → Language**.
3. Pick **Persian** or **Arabic**.

The switch is immediate: copy changes, `<html lang>` updates, and the layout flips to RTL.
Your choice is stored as `locale.preference` in `cordis.patch.yml`, so it survives restarts.

## Configuration

| Variable | Meaning |
|---|---|
| `DSH_HOME` | DSH data directory (default `~/.dsh`) |
| `DSH_PROFILE` | profile folder used for `cordis.patch.yml` |

The plugin reads no other configuration. To change wording, edit
`locale/<lang>.<namespace>.json` and run `node build.mjs`.

## Troubleshooting

**The language does not appear in the list.**
The host half did not load. Check that the `- insert:` block exists in
`cordis.patch.yml` before `# reload-marker:`, then restart DSH.

**Persian is selected but the text is still English.**
A dictionary failed to register. Open the browser console; the plugin registers each
namespace as its own effect, so a single failure is logged with its namespace name.

**Layout is RTL but the font looks wrong.**
The bundled font is inline in the stylesheet. If a corporate policy blocks `data:` fonts,
place the `woff2` files on your own server and point `@font-face` at them in
`locale-rtl.css`, then rebuild.

**Some strings stay English.**
Strings added by a DSH release after this plugin was built have no translation yet.
They fall back to English by design. Rebuilding against the new DSH and adding the keys
fixes it.

## Notes and limitations

- Translations target DSH `0.2.2-rc.5`. Newer releases may add keys that fall back to English.
- Arabic uses Modern Standard Arabic and keeps ASCII digits.
- Placeholders such as `{count}` and product names are preserved verbatim.
- The font is [Vazirmatn](https://github.com/rastikerdar/vazirmatn), licensed under the SIL Open Font License 1.1.

## Build

```bash
node build.mjs
```

This reads `locale/*.json` and `fonts/*.woff2`, then writes `lib/client.js` with the
dictionaries and font data inlined. `lib/` is committed so users need no build step.

## License

[MIT](LICENSE) · Vazirmatn font: SIL OFL 1.1
