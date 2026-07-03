"""WhatsApp click-to-chat link - emoji-safe (Python).

The bug: https://wa.me/PHONE?text=...  corrupts emojis to U+FFFD (the black
diamond replacement character) during its redirect to api.whatsapp.com.
The fix: build the api.whatsapp.com/send link directly. Works on mobile and
desktop, keeps emojis intact.
"""

import re
from urllib.parse import quote


def normalize_phone(raw: str, default_cc: str = "1") -> str | None:
    """Digits only, international format, no '+' and no leading '00'.

    Adjust default_cc for your country.
    """
    d = re.sub(r"\D", "", raw or "")
    if not d:
        return None
    if d.startswith("00"):
        d = d[2:]
    elif d.startswith("0"):
        d = default_cc + d[1:]
    return d if len(d) >= 8 else None


def whatsapp_link(phone: str, message: str) -> str | None:
    """Build an emoji-safe WhatsApp click-to-chat URL."""
    p = normalize_phone(phone)
    if p is None:
        return None
    # api.whatsapp.com/send - NOT wa.me - so the redirect never mangles emojis.
    # quote() encodes UTF-8 correctly (safe='' so nothing is left raw).
    return f"https://api.whatsapp.com/send?phone={p}&text={quote(message, safe='')}"


if __name__ == "__main__":
    url = whatsapp_link("+1 (555) 123-4567", "Hi Dana \U0001F60A\nYou are invited! \U0001F48D")
    print(url)
    # https://api.whatsapp.com/send?phone=15551234567&text=Hi%20Dana%20%F0%9F%98%8A%0AYou%20are%20invited%21%20%F0%9F%92%8D
