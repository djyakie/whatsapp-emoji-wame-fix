<?php
// WhatsApp click-to-chat link — emoji-safe (PHP)
//
// The bug: https://wa.me/PHONE?text=...  corrupts emojis to � during its
// redirect to api.whatsapp.com. The fix: build the api.whatsapp.com/send link
// directly. Works on mobile and desktop, keeps emojis intact.
//
// NOTE: make sure your PHP source file is saved as UTF-8 (no BOM) so emoji
// literals in your strings are stored correctly.

/**
 * Normalize a phone number to WhatsApp's international format: digits only,
 * no '+' and no leading '00'. Adjust $defaultCC for your country.
 */
function normalize_phone(string $raw, string $defaultCC = '1'): ?string {
    $d = preg_replace('/\D/', '', $raw);      // digits only
    if ($d === '') return null;
    if (str_starts_with($d, '00'))      $d = substr($d, 2);
    elseif (str_starts_with($d, '0'))   $d = $defaultCC . substr($d, 1);
    return strlen($d) >= 8 ? $d : null;
}

/**
 * Build an emoji-safe WhatsApp click-to-chat URL.
 */
function whatsapp_link(string $phone, string $message): ?string {
    $p = normalize_phone($phone);
    if ($p === null) return null;
    // ✅ api.whatsapp.com/send — NOT wa.me — so the redirect never mangles emojis.
    // rawurlencode() encodes UTF-8 correctly (spaces -> %20).
    return "https://api.whatsapp.com/send?phone={$p}&text=" . rawurlencode($message);
}

// --- demo ---
$url = whatsapp_link('+1 (555) 123-4567', "Hi Dana 😊\nYou are invited! 💍");
echo $url, PHP_EOL;
// https://api.whatsapp.com/send?phone=15551234567&text=Hi%20Dana%20%F0%9F%98%8A%0AYou%20are%20invited%21%20%F0%9F%92%8D
