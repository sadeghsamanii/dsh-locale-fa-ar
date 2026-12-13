/**
 * build.mjs — dsh-locale-fa-ar
 *
 * دیکشنری‌های `locale/*.json` را داخل باندل کلاینت تزریق می‌کند تا پلاگین
 * بدون هیچ fetch زمان‌اجرا کار کند. فونت‌ها به‌صورت data-URL در CSS می‌آیند
 * تا نصب فقط با کپی پوشه انجام شود.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const LOCALE_DIR = path.join(HERE, 'locale')
const FONT_DIR = path.join(HERE, 'fonts')

// ── ۱) دیکشنری‌ها ───────────────────────────────────────────────────────
const dictionaries = {}
let totalKeys = 0
for (const file of fs.readdirSync(LOCALE_DIR)) {
  if (!file.endsWith('.json')) continue
  // نام: <lang>.<namespace>.json
  const match = /^([a-z]{2,8})\.(.+)\.json$/.exec(file)
  if (!match) continue
  const [, lang, namespace] = match
  const data = JSON.parse(fs.readFileSync(path.join(LOCALE_DIR, file), 'utf8'))
  if (!dictionaries[lang]) dictionaries[lang] = {}
  dictionaries[lang][namespace] = data
  totalKeys += Object.keys(data).length
}

// ── ۲) CSS با فونت‌های درون‌خطی ─────────────────────────────────────────
const fontFaces = []
if (fs.existsSync(FONT_DIR)) {
  const weights = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800 }
  for (const file of fs.readdirSync(FONT_DIR)) {
    if (!file.endsWith('.woff2')) continue
    const name = file.replace(/\.woff2$/, '')
    const weight = weights[name.replace(/^Vazirmatn-?/, '') || 'Regular'] ?? 400
    const base64 = fs.readFileSync(path.join(FONT_DIR, file)).toString('base64')
    fontFaces.push(
      `@font-face{font-family:'Vazirmatn';font-style:normal;font-weight:${weight};` +
      `font-display:swap;src:url(data:font/woff2;base64,${base64}) format('woff2')}`,
    )
  }
}

const rtlCssPath = path.join(HERE, 'locale-rtl.css')
const rtlCss = fs.existsSync(rtlCssPath) ? fs.readFileSync(rtlCssPath, 'utf8') : ''
const css = `${fontFaces.join('\n')}\n${rtlCss}`

// ── ۳) ساخت باندل کلاینت ───────────────────────────────────────────────
const template = fs.readFileSync(path.join(HERE, 'src', 'client', 'index.js'), 'utf8')
const clientBundle = template
  .replace('__DICTIONARIES__', JSON.stringify(dictionaries))
  .replace('__RTL_CSS__', JSON.stringify(css))

fs.mkdirSync(path.join(HERE, 'lib'), { recursive: true })
fs.writeFileSync(
  path.join(HERE, 'lib', 'client.js'),
  `window.__ModuleLoader__.load({id:"dsh-locale-fa-ar",factory:require=>{` +
  `var module={exports:{}};var exports=module.exports;` +
  `Object.defineProperty(exports,Symbol.toStringTag,{value:"Module"});` +
  `${esmToCjs(clientBundle)}` +
  `return module.exports;}});`,
)

// ── ۴) نیمهٔ هاست (بدون رفتار) ──────────────────────────────────────────
fs.writeFileSync(
  path.join(HERE, 'lib', 'index.js'),
  `/** dsh-locale-fa-ar — host half: no server-side behaviour needed. */\n` +
  `export const name = 'locale-fa-ar'\n` +
  `export function apply() {}\n`,
)

const langs = Object.keys(dictionaries)
const nsCount = [...new Set(langs.flatMap(l => Object.keys(dictionaries[l])))].length
console.log(
  `built lib/index.js and lib/client.js ` +
  `(${langs.join('+')}, ${nsCount} namespaces, ${totalKeys} keys, ` +
  `css ${(css.length / 1024).toFixed(0)}KB)`,
)

/**
 * تبدیل حداقلی ESM به CJS: فقط `export` ها را برمی‌دارد و به exports می‌چسباند.
 * فایل مبدأ عمداً ساده نگه داشته شده (بدون import) تا این تبدیل امن باشد.
 */
function esmToCjs(source) {
  const exported = []
  let out = source.replace(/^export\s+const\s+([A-Za-z_$][\w$]*)\s*=/gm, (_, n) => {
    exported.push([n, n])
    return `const ${n} =`
  })
  out = out.replace(/^export\s+function\s+([A-Za-z_$][\w$]*)/gm, (_, n) => {
    exported.push([n, n])
    return `function ${n}`
  })
  const tail = exported.map(([local, name]) => `exports.${name}=${local};`).join('')
  return `${out}\n${tail}`
}
