/**
 * dsh-locale-fa-ar — client half.
 *
 * زبان فارسی و عربی را به DSH اضافه می‌کند: تعریف زبان، دیکشنری هر namespace،
 * و راست‌به‌چپ + فونت وزیر وقتی یکی از این دو زبان فعال است.
 *
 * 🔴 چرا این‌جا و نه پچ کردن باندل DSH؟ پچ کردن فایل‌های داخل `node_modules`
 *    با هر `npm install` پاک می‌شود و برای انتشار عمومی قابل نگهداری نیست.
 *    API رسمی locale برای همین ساخته شده: `addLanguage` + `register`.
 */
export const name = 'locale-fa-ar'

/** @type {string[]} */
export const inject = ['locale']

/** زبان‌هایی که این بسته اضافه می‌کند. */
const LANGUAGES = [
  { id: 'fa', label: 'فارسی', fallback: 'en' },
  { id: 'ar', label: 'العربية', fallback: 'en' },
]

/** زبان‌هایی که باید راست‌به‌چپ نمایش داده شوند. */
const RTL_LANGUAGES = new Set(['fa', 'ar'])

/** شناسهٔ عنصر style تا دوباره تزریق نشود. */
const STYLE_ID = 'dsh-locale-fa-ar-style'

/**
 * CSS راست‌به‌چپ + فونت. فقط وقتی `html[dir="rtl"]` باشد اثر می‌کند،
 * پس روی کاربران انگلیسی/چینی هیچ اثری ندارد.
 */
const CSS = `__RTL_CSS__`

/**
 * دیکشنری‌ها: { fa: { namespace: { key: value } }, ar: { … } }
 * build.mjs این مقدار را از پوشهٔ locale تزریق می‌کند.
 */
const DICTIONARIES = __DICTIONARIES__

/** خواندن زبان فعال از سرویس locale، با تحمل نسخه‌های مختلف. */
function activeLocale(locale) {
  try {
    const snapshot = locale?.getSnapshot?.() ?? locale?.getLocale?.()
    if (snapshot && typeof snapshot.active === 'string') return snapshot.active
  } catch {
    /* سرویس در دسترس نیست */
  }
  try {
    const tag = document?.documentElement?.lang
    if (tag) return String(tag).toLowerCase()
  } catch {
    /* بدون DOM */
  }
  return null
}

/** تزریق CSS و تنظیم dir بر اساس زبان فعال. */
function syncDirection(locale) {
  if (typeof document === 'undefined') return
  const active = activeLocale(locale)
  const isRtl = active !== null && RTL_LANGUAGES.has(String(active).split('-')[0].toLowerCase())
  const root = document.documentElement
  if (!root) return

  if (isRtl) {
    if (root.getAttribute('dir') !== 'rtl') root.setAttribute('dir', 'rtl')
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.setAttribute('data-plugin', 'dsh-locale-fa-ar')
      style.textContent = CSS
      document.head.append(style)
    }
  } else {
    if (root.getAttribute('dir') === 'rtl') root.setAttribute('dir', 'ltr')
    document.getElementById(STYLE_ID)?.remove?.()
  }
}

export function apply(ctx) {
  // ۱) تعریف زبان‌ها
  for (const language of LANGUAGES) {
    ctx.effect(
      () => ctx.locale.addLanguage(language),
      `locale-fa-ar: language ${language.id}`,
    )
  }

  // ۲) ثبت دیکشنری هر namespace برای هر زبان
  for (const [lang, namespaces] of Object.entries(DICTIONARIES)) {
    for (const [namespace, dictionary] of Object.entries(namespaces)) {
      if (!dictionary || Object.keys(dictionary).length === 0) continue
      ctx.effect(
        () => ctx.locale.register(namespace, lang, dictionary),
        `locale-fa-ar: ${lang}/${namespace}`,
      )
    }
  }

  // ۳) راست‌به‌چپ + فونت
  ctx.effect(() => {
    syncDirection(ctx.locale)
    let unsubscribe = null
    try {
      // سرویس locale معمولاً subscribe می‌دهد؛ اگر نداد، به رویداد تکیه می‌کنیم.
      if (typeof ctx.locale?.subscribe === 'function') {
        unsubscribe = ctx.locale.subscribe(() => syncDirection(ctx.locale))
      } else if (typeof ctx.on === 'function') {
        ctx.on('locale/change', () => syncDirection(ctx.locale))
      }
    } catch {
      /* بدون اشتراک، فقط وضعیت فعلی اعمال می‌شود */
    }
    // گارد نهایی: اگر سرویس اشتراک نداشت، با MutationObserver روی lang عکس‌العمل نشان بده.
    let observer = null
    if (unsubscribe === null && typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      observer = new MutationObserver(() => syncDirection(ctx.locale))
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] })
    }
    return () => {
      unsubscribe?.()
      observer?.disconnect()
    }
  }, 'locale-fa-ar: direction')
}
