# אימוג'ים הופכים ל-� בקישורי WhatsApp (`wa.me`) — סיבה ותיקון

> **בקצרה:** אם אימוג'ים בקישורי "Click-to-Chat" של WhatsApp הופכים ל-`�`
> (תו-החלפה שחור, U+FFFD) — האשם הוא **ה-redirect של `wa.me`**, לא הקוד שלך.
> קשר **ישירות** ל-`https://api.whatsapp.com/send` במקום ל-`https://wa.me/...`
> והאימוג'ים ישרדו.

[English version →](README.md)

---

## התסמין

בונים קישור WhatsApp עם הודעה מוכנה שמכילה אימוג'י:

```
https://wa.me/972501234567?text=%D7%94%D7%99%D7%99%20%F0%9F%98%8A
```

…וב-WhatsApp האימוג'י מופיע כ-**�** במקום 😊.

**סימני היכר מובהקים:**

- הטקסט (עברית/אנגלית/ניקוד) מופיע **מצוין** — רק **האימוג'ים** נשברים.
- מסתכלים בשורת-הכתובת: **לפני** ש-WhatsApp נטען הקישור תקין (רואים את האימוג'י),
  ו**אחרי** שהדף `api.whatsapp.com` נטען — אותו מקום הופך ל-�.

## הסיבה האמיתית ⚠️

**זה לא באג בקוד שלך.** ה-`encodeURIComponent()` שלך תקין.

`wa.me` לא פותח את WhatsApp ישירות — הוא **מפנה** ל-`https://api.whatsapp.com/send`.
בהפניה הזו שרת WhatsApp מפענח מחדש את פרמטר ה-`text` ו**נכשל על תווי-UTF-8 של 4 בייטים**.
אימוג'ים = 4 בייטים (למשל 😊 = `F0 9F 98 8A`), ולכן הם מוחלפים ב-`%EF%BF%BD` שהוא `�` (U+FFFD).
תווים של 1–3 בייטים (אנגלית, עברית) שורדים — ולכן רק האימוג'ים נשברים.

**הוכחה לשחזור:**

```
קלט    https://wa.me/972501234567?text=test%20%F0%9F%98%8A%20end      (😊 תקין)
        ↓  redirect של wa.me
פלט    https://api.whatsapp.com/send/?...&text=test+%EF%BF%BD+end      (הפך ל-�)
```

## התיקון ✅

**לקשר ישירות ל-`api.whatsapp.com/send`** במקום ל-`wa.me`. הקישור הישיר עוקף את
ה-redirect ההרסני, עובד **גם במובייל וגם בדסקטופ**, ושומר על האימוג'ים.

```js
// ❌ שבור — ה-redirect של wa.me משחית אימוג'ים:
const link = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

// ✅ תקין — קישור ישיר, שומר אימוג'ים:
const link = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
```

כללים שעדיין חשובים:

- `phone` = **ספרות בלבד**, פורמט בינלאומי, בלי `+` ובלי `00` בהתחלה
  (למשל `972501234567`).
- תמיד `encodeURIComponent()` על הטקסט — **לא** `escape()` הישן (שובר 4-בייטים).
- **לא לקודד פעמיים** — גם זה שובר.

דוגמאות מוכנות-להעתקה ב-[`examples/`](examples/) (JavaScript, PHP, Python).

## אימות מהיר (להדביק ב-Console של הדפדפן)

```js
(() => {
  const phone = '972501234567';
  const message = 'בדיקה 😊 💍';
  const link = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
  console.log('USES_API   =', link.includes('api.whatsapp.com/send')); // צריך true
  console.log('NOT_WAME   =', !link.includes('wa.me'));                // צריך true
  console.log('HAS_BROKEN =', link.includes('%EF%BF%BD'));            // צריך false
  console.log(link);
})();
```

## איך לאתר את הבאג בפרויקט

1. חפש בקוד: `wa.me`, `whatsapp.com`, `?text=`, `escape(`, `encodeURI(`.
2. החלף כל בונה-קישור `wa.me/...?text=` ל-`api.whatsapp.com/send?phone=...&text=...`.
3. ודא שהטקסט עובר `encodeURIComponent()` **פעם אחת בלבד**.
4. אם יש כמה בוני-קישורים (שליחה / העתקה / שיתוף) — תקן את כולם.

## מה זה **לא** (מלכודות שמבזבזות זמן)

- ❌ זה **לא** בעיית קידוד של קובץ המקור — האימוג'י בקוד/במסד תקין.
- ❌ זה **לא** תו שבור ששמור אצלך (U+FFFD / lone-surrogate) — האימוג'י valid לגמרי.
- ❌ זה **לא** בעיית פונט/רינדור במכשיר — התו באמת הפך ל-U+FFFD בנתונים.
- ❌ `encodeURIComponent()` **לא** אשם — הוא מקודד את האימוג'י נכון (`%F0%9F…`).
  הנזק קורה **אחרי** — ב-redirect של wa.me.

**בדיקת-הזהב שמפרידה בין הסיבות:** אם הקישור ש**הקוד שלך יוצר** מכיל `%F0%9F…`
(אימוג'י תקין), אבל אחרי טעינת WhatsApp הוא מכיל `%EF%BF%BD` — זה הבאג של wa.me,
והתיקון הוא מעבר ל-`api.whatsapp.com/send`.

## רישיון

[MIT](LICENSE) — שימוש חופשי.
