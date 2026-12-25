/**
 * Crisp, material-matched offline SVG data-URI illustrations for all 12 dairy & sweets items.
 * Guarantees zero broken images in offline PWA mode or fallback states.
 */

function toDataUri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const ITEM_SVGS: Record<string, string> = {
  milk: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F2F6FC"/><stop offset="100%" stop-color="#DCE6F5"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="248" rx="95" ry="16" fill="#0F2B5B" opacity="0.1"/>
    <path d="M160 72 H240 L248 118 L254 226 C254 240 146 240 146 226 L152 118 Z" fill="#FFFFFF" stroke="#B7C6DE" stroke-width="4"/>
    <rect x="156" y="128" width="88" height="92" rx="12" fill="#FFFDF6"/>
    <rect x="166" y="148" width="68" height="44" rx="6" fill="#0F2B5B"/>
    <text x="200" y="175" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#F2CA69">PURE MILK</text>
    <rect x="156" y="54" width="88" height="22" rx="6" fill="#C89328"/>
    <ellipse cx="200" cy="128" rx="44" ry="8" fill="#F2ECE0"/>
  </svg>`),

  cowMilk: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFFBF0"/><stop offset="100%" stop-color="#F5E9CC"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="246" rx="96" ry="15" fill="#7A540E" opacity="0.12"/>
    <path d="M142 108 H258 L244 226 C244 240 156 240 156 226 Z" fill="#D4A44C" stroke="#9C7121" stroke-width="4"/>
    <path d="M254 128 C288 128 292 178 250 186" fill="none" stroke="#9C7121" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="200" cy="108" rx="58" ry="14" fill="#FFFDF2" stroke="#9C7121" stroke-width="3"/>
    <ellipse cx="200" cy="108" rx="44" ry="8" fill="#FFF7DC"/>
    <circle cx="176" cy="106" r="6" fill="#FFFFFF" opacity="0.8"/>
    <circle cx="222" cy="110" r="5" fill="#FFFFFF" opacity="0.7"/>
  </svg>`),

  paneer: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F4F8F4"/><stop offset="100%" stop-color="#DFECE0"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="240" rx="120" ry="18" fill="#1F3B2C" opacity="0.12"/>
    <rect x="88" y="196" width="224" height="28" rx="8" fill="#D9CFC1" stroke="#B6A896" stroke-width="3"/>
    <rect x="122" y="136" width="76" height="60" rx="8" fill="#FFFFFF" stroke="#E2E6E2" stroke-width="3"/>
    <rect x="206" y="136" width="76" height="60" rx="8" fill="#FCFBF7" stroke="#E2E6E2" stroke-width="3"/>
    <rect x="164" y="84" width="76" height="58" rx="8" fill="#FFFFFF" stroke="#E2E6E2" stroke-width="3"/>
    <path d="M202 84 C202 58 228 50 236 68 C220 72 214 78 202 84 Z" fill="#2E7D4A"/>
    <path d="M198 84 C192 60 168 58 166 74 C180 76 188 79 198 84 Z" fill="#3FA060"/>
  </svg>`),

  ghee: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF7E2"/><stop offset="100%" stop-color="#F2DEB0"/></linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F5C642"/><stop offset="100%" stop-color="#C98A14"/></linearGradient>
    </defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="245" rx="95" ry="15" fill="#784C07" opacity="0.14"/>
    <rect x="140" y="96" width="120" height="140" rx="22" fill="#FFF9E8" stroke="#C89328" stroke-width="4"/>
    <rect x="148" y="122" width="104" height="106" rx="16" fill="url(#gold)"/>
    <rect x="150" y="72" width="100" height="28" rx="8" fill="#8C5B12"/>
    <rect x="158" y="152" width="84" height="44" rx="6" fill="#0F2B5B"/>
    <text x="200" y="179" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#F4CC69">DESI GHEE</text>
  </svg>`),

  dahi: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FBF2EC"/><stop offset="100%" stop-color="#EED9CB"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="244" rx="108" ry="16" fill="#6E3B23" opacity="0.14"/>
    <path d="M116 126 C100 182 128 238 200 238 C272 238 300 182 284 126 Z" fill="#B5633B" stroke="#854224" stroke-width="4"/>
    <ellipse cx="200" cy="126" rx="84" ry="22" fill="#854224"/>
    <ellipse cx="200" cy="124" rx="74" ry="16" fill="#FFFDF7"/>
    <path d="M150 122 Q200 108 250 122" fill="none" stroke="#EDE4D1" stroke-width="5" stroke-linecap="round"/>
    <path d="M118 168 Q200 182 282 168" fill="none" stroke="#F0D0B8" stroke-width="3" stroke-dasharray="8 8"/>
  </svg>`),

  mawa: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FAF6EC"/><stop offset="100%" stop-color="#EAE0CA"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="236" rx="124" ry="18" fill="#5A4520" opacity="0.12"/>
    <ellipse cx="200" cy="212" rx="122" ry="24" fill="#D4AF5A" stroke="#A6802C" stroke-width="3"/>
    <path d="M116 202 C122 140 162 96 200 96 C238 96 278 140 284 202 Z" fill="#F2E2B8" stroke="#DEC78E" stroke-width="3"/>
    <circle cx="176" cy="152" r="10" fill="#E3CE96"/><circle cx="220" cy="144" r="12" fill="#E3CE96"/>
    <circle cx="196" cy="176" r="14" fill="#E8D5A4"/><circle cx="158" cy="182" r="11" fill="#E3CE96"/>
    <circle cx="238" cy="178" r="10" fill="#E3CE96"/>
  </svg>`),

  makkhan: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFFDF5"/><stop offset="100%" stop-color="#F2EAD2"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="238" rx="115" ry="18" fill="#5B4B24" opacity="0.12"/>
    <path d="M112 166 C112 224 148 238 200 238 C252 238 288 224 288 166 Z" fill="#0F2B5B" stroke="#C89328" stroke-width="4"/>
    <path d="M126 166 C128 118 166 94 200 94 C234 94 272 118 274 166 Z" fill="#FFFDF5" stroke="#EFE6CA" stroke-width="3"/>
    <ellipse cx="200" cy="166" rx="88" ry="14" fill="none" stroke="#E5C05F" stroke-width="3"/>
    <circle cx="182" cy="128" r="8" fill="#F9F2D7"/><circle cx="218" cy="138" r="7" fill="#F9F2D7"/>
  </svg>`),

  lassi: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FDF4EB"/><stop offset="100%" stop-color="#F2DFCC"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="248" rx="76" ry="14" fill="#6E3B23" opacity="0.14"/>
    <path d="M148 82 H252 L236 238 C236 248 164 248 164 238 Z" fill="#C4744A" stroke="#8F4B28" stroke-width="4"/>
    <ellipse cx="200" cy="82" rx="52" ry="14" fill="#FFFDF6" stroke="#8F4B28" stroke-width="3"/>
    <ellipse cx="200" cy="82" rx="44" ry="9" fill="#FFF4D8"/>
    <ellipse cx="186" cy="80" rx="5" ry="2.5" fill="#70A352" transform="rotate(-18 186 80)"/>
    <ellipse cx="212" cy="83" rx="5" ry="2.5" fill="#70A352" transform="rotate(14 212 83)"/>
    <path d="M196 78 L206 72" stroke="#D9531E" stroke-width="3" stroke-linecap="round"/>
    <path d="M156 142 Q200 156 244 142" fill="none" stroke="#F4D8C1" stroke-width="3" opacity="0.8"/>
  </svg>`),

  peda: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF5DF"/><stop offset="100%" stop-color="#F2DCB0"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="236" rx="134" ry="22" fill="#8A6318" opacity="0.16"/>
    <ellipse cx="200" cy="212" rx="130" ry="28" fill="#D5AD55" stroke="#9C731D" stroke-width="4"/>
    <g>
      <ellipse cx="148" cy="186" rx="40" ry="24" fill="#E8B84E" stroke="#C18C22" stroke-width="2"/>
      <ellipse cx="148" cy="180" rx="16" ry="7" fill="#C98D1B" opacity="0.45"/>
      <circle cx="148" cy="180" r="4" fill="#4E8A3E"/>
      <ellipse cx="250" cy="186" rx="40" ry="24" fill="#E8B84E" stroke="#C18C22" stroke-width="2"/>
      <ellipse cx="250" cy="180" rx="16" ry="7" fill="#C98D1B" opacity="0.45"/>
      <circle cx="250" cy="180" r="4" fill="#C43B1B"/>
      <ellipse cx="200" cy="152" rx="44" ry="26" fill="#F0C662" stroke="#C18C22" stroke-width="2"/>
      <ellipse cx="200" cy="146" rx="18" ry="8" fill="#C98D1B" opacity="0.45"/>
      <circle cx="195" cy="145" r="4" fill="#4E8A3E"/>
      <circle cx="207" cy="146" r="3" fill="#C43B1B"/>
    </g>
  </svg>`),

  barfi: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F6F2FB"/><stop offset="100%" stop-color="#E6DCF2"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="238" rx="126" ry="18" fill="#3B255B" opacity="0.12"/>
    <polygon points="118,176 200,136 282,176 200,216" fill="#F5F0E6" stroke="#D1C7B2" stroke-width="3"/>
    <polygon points="118,176 200,216 200,236 118,196" fill="#E3DAC8"/>
    <polygon points="282,176 200,216 200,236 282,196" fill="#CFC4AE"/>
    <polygon points="138,128 200,96 262,128 200,160" fill="#FFFFFF" stroke="#D6DCE5" stroke-width="3"/>
    <polygon points="138,128 200,160 200,178 138,146" fill="#ECE5D5"/>
    <polygon points="262,128 200,160 200,178 262,146" fill="#D6CCB8"/>
    <ellipse cx="200" cy="126" rx="14" ry="5" fill="#D5A63B" opacity="0.55"/>
    <ellipse cx="200" cy="126" rx="6" ry="3" fill="#4E8A3E"/>
  </svg>`),

  rasgulla: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F2F7FA"/><stop offset="100%" stop-color="#DAE7F0"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="240" rx="118" ry="18" fill="#1C3D5A" opacity="0.12"/>
    <path d="M98 152 C102 222 142 238 200 238 C258 238 298 222 302 152 Z" fill="#C9D3DC" stroke="#8E9EAB" stroke-width="4"/>
    <ellipse cx="200" cy="152" rx="102" ry="24" fill="#EAF2F8" stroke="#8E9EAB" stroke-width="3"/>
    <circle cx="164" cy="136" r="32" fill="#FFFFFF" stroke="#E2E8ED" stroke-width="2"/>
    <circle cx="234" cy="138" r="32" fill="#FFFFFF" stroke="#E2E8ED" stroke-width="2"/>
    <circle cx="200" cy="112" r="34" fill="#FFFDF9" stroke="#E2E8ED" stroke-width="2"/>
    <path d="M196 96 L208 92" stroke="#C8461C" stroke-width="3" stroke-linecap="round"/>
  </svg>`),

  gulabJamun: toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FDF0E8"/><stop offset="100%" stop-color="#F2D4C4"/></linearGradient>
      <radialGradient id="gj" cx="35%" cy="32%" r="70%"><stop offset="0%" stop-color="#B85C32"/><stop offset="100%" stop-color="#5B2210"/></radialGradient>
    </defs>
    <rect width="400" height="300" fill="url(#bg)"/>
    <ellipse cx="200" cy="240" rx="120" ry="18" fill="#5B2210" opacity="0.16"/>
    <path d="M100 156 C106 226 144 238 200 238 C256 238 294 226 300 156 Z" fill="#D5AD55" stroke="#9C731D" stroke-width="4"/>
    <ellipse cx="200" cy="156" rx="100" ry="22" fill="#E3B258"/>
    <circle cx="164" cy="142" r="31" fill="url(#gj)"/>
    <circle cx="236" cy="142" r="31" fill="url(#gj)"/>
    <circle cx="200" cy="118" r="33" fill="url(#gj)"/>
    <ellipse cx="188" cy="104" rx="8" ry="4" fill="#FFFFFF" opacity="0.28" transform="rotate(-20 188 104)"/>
    <circle cx="200" cy="110" r="3" fill="#639E4D"/>
  </svg>`),
};
