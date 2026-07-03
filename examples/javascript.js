// WhatsApp click-to-chat link — emoji-safe (JavaScript / Node / browser)
//
// The bug: https://wa.me/PHONE?text=...  corrupts emojis to � during its
// redirect to api.whatsapp.com. The fix: build the api.whatsapp.com/send link
// directly. Works on mobile and desktop, keeps emojis intact.

/**
 * Normalize a phone number to WhatsApp's international format: digits only,
 * no '+' and no leading '00'. Adjust the default country code for your needs.
 * @param {string} raw
 * @param {string} [defaultCC='1'] default country code when a local number is given
 * @returns {string|null} e.g. "15551234567", or null if unusable
 */
function normalizePhone(raw, defaultCC = '1') {
  if (!raw) return null;
  let d = String(raw).replace(/\D/g, '');   // strip everything but digits
  if (!d) return null;
  if (d.startsWith('00')) d = d.slice(2);    // 00XX... -> XX...
  else if (d.startsWith('0')) d = defaultCC + d.slice(1); // local 0... -> CC...
  return d.length >= 8 ? d : null;
}

/**
 * Build an emoji-safe WhatsApp click-to-chat URL.
 * @param {string} phone raw phone number
 * @param {string} message message text (may contain emojis, newlines, etc.)
 * @returns {string|null}
 */
function whatsappLink(phone, message) {
  const p = normalizePhone(phone);
  if (!p) return null;
  // ✅ api.whatsapp.com/send — NOT wa.me — so the redirect never mangles emojis.
  return `https://api.whatsapp.com/send?phone=${p}&text=${encodeURIComponent(message)}`;
}

// --- demo ---
const url = whatsappLink('+1 (555) 123-4567', 'Hi Dana 😊\nYou are invited! 💍');
console.log(url);
// https://api.whatsapp.com/send?phone=15551234567&text=Hi%20Dana%20%F0%9F%98%8A%0AYou%20are%20invited!%20%F0%9F%92%8D

// In a browser you would then: window.open(url, '_blank');

// CommonJS export (optional)
if (typeof module !== 'undefined') module.exports = { whatsappLink, normalizePhone };
