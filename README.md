# WhatsApp `wa.me` emoji shows as � (question mark) — cause & fix

> **TL;DR:** If emojis in your WhatsApp *click-to-chat* links turn into `�` (the
> black-diamond replacement character, U+FFFD), the culprit is the **`wa.me`
> redirect** — not your code. Link **directly** to `https://api.whatsapp.com/send`
> instead of `https://wa.me/...` and the emojis survive.

[עברית / Hebrew version →](README.he.md)

---

## The symptom

You build a WhatsApp click-to-chat link with a pre-filled message that contains an emoji:

```
https://wa.me/15551234567?text=Hi%20there%20%F0%9F%98%8A
```

…and in WhatsApp the emoji shows up as **�** instead of 😊.

**Tell-tale signs it's this exact bug:**

- Plain text (Latin, Hebrew, Arabic, accents…) renders **perfectly** — only **emojis** break.
- Watch the address bar: **before** WhatsApp loads, the link is fine (you can see the emoji).
  **After** the page redirects to `api.whatsapp.com`, that same spot becomes `�`.

## The real cause ⚠️

**It is *not* a bug in your code.** Your `encodeURIComponent()` output is correct.

`wa.me` does **not** open WhatsApp directly — it **redirects** to
`https://api.whatsapp.com/send`. During that server-side redirect, WhatsApp
re-decodes the `text` parameter and **fails on 4-byte UTF-8 characters**.
Emojis are 4 bytes (e.g. 😊 = `F0 9F 98 8A`), so they get replaced with
`%EF%BF%BD`, which is `�` (U+FFFD). 1–3 byte characters (English, Hebrew, etc.)
survive — which is why **only emojis break**.

**Reproducible proof:**

```
INPUT   https://wa.me/15551234567?text=test%20%F0%9F%98%8A%20end      (valid 😊)
         ↓  wa.me redirect
OUTPUT  https://api.whatsapp.com/send/?...&text=test+%EF%BF%BD+end     (became �)
```

## The fix ✅

**Link directly to `api.whatsapp.com/send`** instead of `wa.me`. The direct link
skips the corrupting redirect, works on **both mobile and desktop**, and preserves emojis.

```js
// ❌ BROKEN — the wa.me redirect mangles emojis:
const link = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

// ✅ FIXED — direct link, keeps emojis intact:
const link = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
```

Rules that still matter:

- `phone` = **digits only**, international format, no `+` and no leading `00`
  (e.g. `15551234567`, `972501234567`).
- Always `encodeURIComponent()` the text — **never** the legacy `escape()`
  (it breaks 4-byte characters).
- **Never double-encode** — encoding twice also produces `�`.

See ready-to-copy snippets in [`examples/`](examples/) (JavaScript, PHP, Python).

## Quick verification (paste into your browser console)

```js
(() => {
  const phone = '15551234567';
  const message = 'test 😊 💍';
  const link = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
  console.log('USES_API   =', link.includes('api.whatsapp.com/send')); // expect true
  console.log('NOT_WAME   =', !link.includes('wa.me'));                // expect true
  console.log('HAS_BROKEN =', link.includes('%EF%BF%BD'));            // expect false
  console.log(link);
})();
```

## How to find the bug in a codebase

1. Search for: `wa.me`, `whatsapp.com`, `?text=`, `escape(`, `encodeURI(`.
2. Replace every `wa.me/...?text=` builder with `api.whatsapp.com/send?phone=...&text=...`.
3. Make sure the text is passed through `encodeURIComponent()` **exactly once**.
4. If you have multiple link builders (send / copy / share), fix them all.

## What this is **not** (time-wasting rabbit holes)

- ❌ **Not** a source-file encoding problem — the emoji in your code/DB is fine.
- ❌ **Not** a broken/corrupted stored character (U+FFFD / lone surrogate) — the emoji is valid.
- ❌ **Not** a device/font rendering issue — the character genuinely *became* U+FFFD in the data.
- ❌ `encodeURIComponent()` is **not** the culprit — it encodes the emoji correctly (`%F0%9F…`).
  The damage happens **afterwards**, in the `wa.me` redirect.

**The golden test that isolates the cause:** if the link *your code produces*
contains `%F0%9F…` (a valid emoji) but the URL *after WhatsApp loads* contains
`%EF%BF%BD`, it's the `wa.me` bug — and switching to `api.whatsapp.com/send` fixes it.

## Related

- WhatsApp click-to-chat docs: <https://faq.whatsapp.com/5913398998672934/>

## License

[MIT](LICENSE) — use it freely.
