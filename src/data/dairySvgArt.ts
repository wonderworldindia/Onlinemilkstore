/**
 * 30 bespoke, material-accurate offline SVG studio renders — one dedicated visual
 * for every single dairy item container (foil pouch, glass bottle, steel jug, clay matka,
 * tall lassi glass, malai cubes, cheese cubes, slices, mozzarella shreds, spread tub,
 * cream carton, fresh malai bowl, golden ghee jar, butter block, white butter bowl,
 * brass khoya thaal, milk powder pouch, condensed milk tin, shrikhand bowl, rasgulla tin,
 * peda/milk cake platter, ice cream tub).
 */

function uri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function stage(bg1: string, bg2: string, shadow: string, inner: string): string {
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">` +
      `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>` +
      `<rect width="400" height="300" fill="url(#bg)"/>` +
      `<ellipse cx="200" cy="248" rx="112" ry="16" fill="${shadow}" opacity="0.14"/>` +
      inner +
      `</svg>`
  );
}

export const DAIRY_SVGS: Record<string, string> = {
  // 1. MILK (6 items)
  fullCreamMilk: stage(
    '#F5F0FF',
    '#E0E6FA',
    '#1D3587',
    `<path d="M136 62 H264 L276 226 C276 238 124 238 124 226 Z" fill="#FFFFFF" stroke="#B7C4E6" stroke-width="4"/>` +
      `<rect x="132" y="54" width="136" height="18" rx="5" fill="#C8921F"/>` +
      `<rect x="148" y="102" width="104" height="78" rx="10" fill="#1D3587"/>` +
      `<path d="M148 152 Q200 132 252 152 V170 Q252 180 242 180 H158 Q148 180 148 170 Z" fill="#5B2B9E"/>` +
      `<text x="200" y="132" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#F8D882">FULL CREAM</text>` +
      `<text x="200" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="600" fill="#FFFFFF">6% FAT · FRESH</text>`
  ),

  tonedMilk: stage(
    '#EFF6FF',
    '#D6E6FB',
    '#0E3473',
    `<path d="M140 62 H260 L272 226 C272 238 128 238 128 226 Z" fill="#FFFFFF" stroke="#9FC0EA" stroke-width="4"/>` +
      `<rect x="136" y="54" width="128" height="18" rx="5" fill="#1D4EA0"/>` +
      `<rect x="150" y="104" width="100" height="76" rx="10" fill="#1D4EA0"/>` +
      `<text x="200" y="136" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">TONED</text>` +
      `<text x="200" y="159" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="600" fill="#CFE2FF">3% FAT MILK</text>`
  ),

  doubleTonedMilk: stage(
    '#F0FAFF',
    '#D8EEF9',
    '#0B4E6E',
    `<path d="M148 56 H252 L262 228 C262 240 138 240 138 228 Z" fill="#FFFFFF" stroke="#96CCE3" stroke-width="4"/>` +
      `<rect x="144" y="48" width="112" height="16" rx="5" fill="#0E7490"/>` +
      `<rect x="156" y="106" width="88" height="72" rx="10" fill="#0E7490"/>` +
      `<text x="200" y="136" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">DOUBLE TONED</text>` +
      `<text x="200" y="157" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="600" fill="#CFFAFE">1.5% LIGHT</text>`
  ),

  cowMilk: stage(
    '#FFFBF0',
    '#F5E8C7',
    '#8A5E10',
    `<path d="M168 58 H232 L236 106 L252 138 V224 C252 240 148 240 148 224 V138 L164 106 Z" fill="#FFFDF5" stroke="#C8921F" stroke-width="4"/>` +
      `<rect x="164" y="44" width="72" height="18" rx="6" fill="#C8921F"/>` +
      `<rect x="156" y="144" width="88" height="58" rx="8" fill="#5B2B9E"/>` +
      `<text x="200" y="170" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#F8D882">DESI COW</text>` +
      `<text x="200" y="188" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="600" fill="#FFFFFF">A2 PURE</text>`
  ),

  buffaloMilk: stage(
    '#F1F4FA',
    '#D9E2F2',
    '#1D3587',
    `<path d="M148 86 H252 L240 228 C240 240 160 240 160 228 Z" fill="#D2DAE6" stroke="#7A8AA3" stroke-width="4"/>` +
      `<path d="M248 110 C286 112 288 168 244 176" fill="none" stroke="#7A8AA3" stroke-width="9" stroke-linecap="round"/>` +
      `<ellipse cx="200" cy="86" rx="52" ry="12" fill="#FFFFFF" stroke="#7A8AA3" stroke-width="3"/>` +
      `<rect x="162" y="128" width="76" height="46" rx="6" fill="#1D3587"/>` +
      `<text x="200" y="150" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#F8D882">BUFFALO</text>` +
      `<text x="200" y="165" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#FFFFFF">FARM FRESH</text>`
  ),

  flavouredMilk: stage(
    '#FFF6E5',
    '#F5DEC1',
    '#8A4D0D',
    `<path d="M174 62 H226 L232 108 L244 138 V224 C244 238 156 238 156 224 V138 L168 108 Z" fill="#F7C96B" stroke="#C8871E" stroke-width="4"/>` +
      `<rect x="170" y="48" width="60" height="18" rx="6" fill="#5B2B9E"/>` +
      `<rect x="164" y="148" width="72" height="50" rx="8" fill="#FFFFFF"/>` +
      `<text x="200" y="170" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="#5B2B9E">KESAR BADAM</text>` +
      `<circle cx="186" cy="186" r="3" fill="#B91C1C"/><circle cx="200" cy="186" r="3" fill="#4E8A3E"/><circle cx="214" cy="186" r="3" fill="#C8871E"/>`
  ),

  // 2. CURD, BUTTERMILK & LASSI (6 items)
  curdPouch: stage(
    '#F2F7FD',
    '#DDE9F8',
    '#1D3587',
    `<path d="M114 78 H234 L242 224 C242 234 106 234 106 224 Z" fill="#FFFFFF" stroke="#A6BAE0" stroke-width="4"/>` +
      `<rect x="122" y="114" width="104" height="60" rx="8" fill="#1D3587"/>` +
      `<text x="174" y="143" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">FRESH CURD</text>` +
      `<text x="174" y="160" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#DCE8FF">THICK &amp; CREAMY</text>` +
      `<path d="M210 198 C214 234 252 240 282 240 C312 240 326 222 328 198 Z" fill="#E8ECF5" stroke="#8FA1C2" stroke-width="3"/>` +
      `<ellipse cx="269" cy="198" rx="59" ry="12" fill="#FFFDF8" stroke="#D5DCE8" stroke-width="2"/>`
  ),

  matkaCurd: stage(
    '#FBF2EC',
    '#EED7C5',
    '#6E3B23',
    `<path d="M116 122 C100 184 128 238 200 238 C272 238 300 184 284 122 Z" fill="#B86239" stroke="#803D1F" stroke-width="4"/>` +
      `<ellipse cx="200" cy="122" rx="84" ry="22" fill="#803D1F"/>` +
      `<ellipse cx="200" cy="120" rx="74" ry="15" fill="#FFFDF7"/>` +
      `<path d="M150 119 Q200 106 250 119" fill="none" stroke="#EBE0CA" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M122 172 Q200 188 278 172" fill="none" stroke="#F0CFB8" stroke-width="3" stroke-dasharray="8 7"/>`
  ),

  plainChaach: stage(
    '#F3F9FD',
    '#DCECF6',
    '#205478',
    `<path d="M152 72 H248 L236 234 C236 244 164 244 164 234 Z" fill="#FFFFFF" stroke="#9EBED6" stroke-width="4"/>` +
      `<ellipse cx="200" cy="84" rx="46" ry="10" fill="#F2F7FB"/>` +
      `<ellipse cx="186" cy="84" rx="10" ry="3" fill="#DDEAF3"/>` +
      `<ellipse cx="215" cy="86" rx="8" ry="2.5" fill="#DDEAF3"/>` +
      `<rect x="166" y="138" width="68" height="40" rx="6" fill="#1D4EA0"/>` +
      `<text x="200" y="162" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">CHAACH</text>`
  ),

  masalaChaas: stage(
    '#F2FAF4',
    '#D9EEDC',
    '#235733',
    `<path d="M150 74 H250 L238 234 C238 244 162 244 162 234 Z" fill="#FAFBF4" stroke="#96BD9D" stroke-width="4"/>` +
      `<ellipse cx="200" cy="86" rx="46" ry="10" fill="#FFFFFF"/>` +
      `<path d="M188 84 Q200 60 218 72 Q204 82 188 84 Z" fill="#2F855A"/>` +
      `<circle cx="178" cy="112" r="2.5" fill="#6E4720"/><circle cx="214" cy="128" r="2" fill="#2F855A"/><circle cx="192" cy="154" r="2.5" fill="#6E4720"/>` +
      `<rect x="164" y="176" width="72" height="32" rx="6" fill="#2F855A"/>` +
      `<text x="200" y="196" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="#FFFFFF">MASALA CHAAS</text>`
  ),

  sweetLassi: stage(
    '#FDF5EB',
    '#F3DFC9',
    '#7D4924',
    `<path d="M148 80 H252 L236 236 C236 246 164 246 164 236 Z" fill="#C4744A" stroke="#8A4726" stroke-width="4"/>` +
      `<ellipse cx="200" cy="80" rx="52" ry="14" fill="#FFFDF6" stroke="#8A4726" stroke-width="3"/>` +
      `<ellipse cx="200" cy="78" rx="44" ry="9" fill="#FFF4D8"/>` +
      `<ellipse cx="186" cy="77" rx="5" ry="2.5" fill="#5D9A43" transform="rotate(-16 186 77)"/>` +
      `<ellipse cx="216" cy="79" rx="5" ry="2.5" fill="#5D9A43" transform="rotate(14 216 79)"/>` +
      `<path d="M198 76 L208 66" stroke="#D1451B" stroke-width="3" stroke-linecap="round"/>`
  ),

  mangoRoseLassi: stage(
    '#FFF3EC',
    '#F8DCE2',
    '#8A2C52',
    `<path d="M126 84 H196 L186 232 C186 240 136 240 136 232 Z" fill="#F8B93D" stroke="#C88212" stroke-width="3"/>` +
      `<ellipse cx="161" cy="84" rx="35" ry="9" fill="#FFE8A6"/>` +
      `<path d="M208 92 H278 L268 232 C268 240 218 240 218 232 Z" fill="#F29DB4" stroke="#B85374" stroke-width="3"/>` +
      `<ellipse cx="243" cy="92" rx="35" ry="9" fill="#FCE0E8"/>` +
      `<circle cx="161" cy="83" r="4" fill="#4E8A3E"/><circle cx="243" cy="91" r="4" fill="#BE185D"/>`
  ),

  // 3. PANEER, CHEESE & CREAM (7 items)
  malaiPaneer: stage(
    '#F4F8F4',
    '#DFECE0',
    '#1F3B2C',
    `<rect x="88" y="198" width="224" height="24" rx="8" fill="#D5CBBF" stroke="#AE9F8D" stroke-width="3"/>` +
      `<rect x="122" y="138" width="76" height="60" rx="8" fill="#FFFFFF" stroke="#DCE2DC" stroke-width="3"/>` +
      `<rect x="206" y="138" width="76" height="60" rx="8" fill="#FCFBF7" stroke="#DCE2DC" stroke-width="3"/>` +
      `<rect x="164" y="84" width="76" height="58" rx="8" fill="#FFFFFF" stroke="#DCE2DC" stroke-width="3"/>` +
      `<path d="M202 84 C202 58 228 50 236 68 C220 72 214 78 202 84 Z" fill="#2E7D4A"/>`
  ),

  cheeseCubes: stage(
    '#FFFBEB',
    '#FBEBC0',
    '#8A6112',
    `<rect x="108" y="160" width="60" height="56" rx="8" fill="#F6C445" stroke="#C8921F" stroke-width="3"/>` +
      `<rect x="174" y="160" width="60" height="56" rx="8" fill="#FAD262" stroke="#C8921F" stroke-width="3"/>` +
      `<rect x="240" y="160" width="60" height="56" rx="8" fill="#F6C445" stroke="#C8921F" stroke-width="3"/>` +
      `<rect x="142" y="102" width="60" height="56" rx="8" fill="#FDE07E" stroke="#C8921F" stroke-width="3"/>` +
      `<rect x="208" y="102" width="60" height="56" rx="8" fill="#FAD262" stroke="#C8921F" stroke-width="3"/>` +
      `<circle cx="164" cy="128" r="5" fill="#E3A520"/><circle cx="242" cy="188" r="6" fill="#E3A520"/>`
  ),

  cheeseSlices: stage(
    '#FFF8E6',
    '#F8E4B5',
    '#8F5A12',
    `<polygon points="104,192 204,148 304,192 204,236" fill="#E8A225" stroke="#B77510" stroke-width="3"/>` +
      `<polygon points="104,174 204,130 304,174 204,218" fill="#F2B83A" stroke="#B77510" stroke-width="3"/>` +
      `<polygon points="104,156 204,112 304,156 204,200" fill="#F8CA52" stroke="#B77510" stroke-width="3"/>` +
      `<polygon points="104,138 204,94 304,138 204,182" fill="#FCD972" stroke="#B77510" stroke-width="3"/>`
  ),

  mozzarella: stage(
    '#F5F7FC',
    '#DFE6F5',
    '#1D3587',
    `<rect x="98" y="114" width="126" height="104" rx="22" fill="#FFFDF5" stroke="#CFD8E8" stroke-width="4"/>` +
      `<path d="M230 198 Q260 158 292 198 M244 214 Q276 172 308 214 M222 222 Q256 188 286 222" fill="none" stroke="#FFF9E6" stroke-width="11" stroke-linecap="round"/>` +
      `<path d="M230 198 Q260 158 292 198 M244 214 Q276 172 308 214" fill="none" stroke="#D3D9E6" stroke-width="2" stroke-linecap="round"/>`
  ),

  cheeseSpread: stage(
    '#F4F1FC',
    '#E3DCF5',
    '#4C2A85',
    `<path d="M126 118 H274 L262 216 C262 232 138 232 138 216 Z" fill="#FFFFFF" stroke="#B9AEDB" stroke-width="4"/>` +
      `<rect x="116" y="96" width="168" height="24" rx="10" fill="#5B2B9E"/>` +
      `<rect x="148" y="142" width="104" height="48" rx="8" fill="#F8D264"/>` +
      `<text x="200" y="170" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#4C2A85">CHEESE SPREAD</text>`
  ),

  freshCream: stage(
    '#F2F4FC',
    '#DEE5F6',
    '#1D3587',
    `<rect x="122" y="70" width="96" height="162" rx="10" fill="#FFFFFF" stroke="#B1BFE0" stroke-width="4"/>` +
      `<rect x="122" y="70" width="96" height="42" rx="8" fill="#1D3587"/>` +
      `<text x="170" y="96" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#F8D882">FRESH CREAM</text>` +
      `<path d="M226 196 C230 232 264 238 292 238 C320 238 332 220 334 196 Z" fill="#E6ECF8" stroke="#9AAAD0" stroke-width="3"/>` +
      `<ellipse cx="280" cy="196" rx="54" ry="12" fill="#FFFDF6"/>`
  ),

  freshMalai: stage(
    '#FFFDF6',
    '#F4EEDB',
    '#6E5C2E',
    `<path d="M104 148 C108 220 144 238 200 238 C256 238 292 220 296 148 Z" fill="#C8D3E4" stroke="#7F91AB" stroke-width="4"/>` +
      `<ellipse cx="200" cy="148" rx="96" ry="24" fill="#FFF8E1" stroke="#DFD2AE" stroke-width="3"/>` +
      `<path d="M132 146 Q172 128 212 148 Q244 134 268 148" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>`
  ),

  // 4. GHEE & BUTTER (4 items)
  desiGhee: stage(
    '#FFF7E2',
    '#F2DCA8',
    '#784C07',
    `<defs><linearGradient id="gheeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F7C948"/><stop offset="100%" stop-color="#C98A14"/></linearGradient></defs>` +
      `<rect x="138" y="96" width="124" height="140" rx="22" fill="#FFF9E8" stroke="#C8921F" stroke-width="4"/>` +
      `<rect x="146" y="122" width="108" height="106" rx="16" fill="url(#gheeG)"/>` +
      `<rect x="148" y="70" width="104" height="28" rx="8" fill="#5B2B9E"/>` +
      `<rect x="158" y="152" width="84" height="44" rx="6" fill="#1D3587"/>` +
      `<text x="200" y="179" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#F8D882">DESI GHEE</text>`
  ),

  cowGhee: stage(
    '#FFF5D8',
    '#EDD08A',
    '#784A04',
    `<rect x="146" y="92" width="108" height="144" rx="28" fill="#F5B82E" stroke="#A66D0B" stroke-width="4"/>` +
      `<rect x="156" y="64" width="88" height="28" rx="8" fill="#C8921F"/>` +
      `<rect x="160" y="140" width="80" height="52" rx="8" fill="#FFFDF4" stroke="#C8921F" stroke-width="2"/>` +
      `<text x="200" y="164" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#7A5409">PURE COW</text>` +
      `<text x="200" y="180" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="#5B2B9E">A2 GHEE</text>`
  ),

  saltedButter: stage(
    '#FFF9E6',
    '#F5E4AE',
    '#7A5E14',
    `<ellipse cx="200" cy="214" rx="130" ry="20" fill="#FFFFFF" stroke="#CFD6E3" stroke-width="3"/>` +
      `<rect x="116" y="142" width="168" height="68" rx="8" fill="#F7D463" stroke="#D1A126" stroke-width="3"/>` +
      `<path d="M116 142 H186 L166 210 H116 Z" fill="#FFFFFF" stroke="#D5DCE6" stroke-width="2"/>` +
      `<text x="234" y="180" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#7A5409">SALTED</text>`
  ),

  whiteButter: stage(
    '#F4F6FC',
    '#E0E6F5',
    '#1D3587',
    `<path d="M112 162 C112 222 148 238 200 238 C252 238 288 222 288 162 Z" fill="#1D3587" stroke="#C8921F" stroke-width="4"/>` +
      `<path d="M126 162 C128 114 166 90 200 90 C234 90 272 114 274 162 Z" fill="#FFFDF5" stroke="#ECE3C6" stroke-width="3"/>` +
      `<ellipse cx="200" cy="162" rx="88" ry="13" fill="none" stroke="#E5C05F" stroke-width="3"/>`
  ),

  // 5. KHOYA, MILK POWDER & SWEETS (7 items)
  khoyaMawa: stage(
    '#FAF5E8',
    '#ECE0C4',
    '#6B5120',
    `<ellipse cx="200" cy="212" rx="124" ry="24" fill="#D4AF5A" stroke="#9C731D" stroke-width="3"/>` +
      `<path d="M116 202 C122 138 162 94 200 94 C238 94 278 138 284 202 Z" fill="#F2E1B4" stroke="#DEC688" stroke-width="3"/>` +
      `<circle cx="176" cy="150" r="10" fill="#E3CE96"/><circle cx="222" cy="144" r="12" fill="#E3CE96"/><circle cx="198" cy="176" r="14" fill="#E8D5A4"/>`
  ),

  milkPowder: stage(
    '#F4F7FC',
    '#DFE8F7',
    '#1D3587',
    `<path d="M132 68 H268 L278 222 C278 236 122 236 122 222 Z" fill="#FFFFFF" stroke="#AEBEE0" stroke-width="4"/>` +
      `<rect x="132" y="68" width="136" height="36" rx="6" fill="#5B2B9E"/>` +
      `<text x="200" y="91" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#F8D882">MILK POWDER</text>` +
      `<circle cx="200" cy="166" r="34" fill="#F4F1E8" stroke="#DDD6C3" stroke-width="3"/>`
  ),

  condensedMilk: stage(
    '#FFF4DC',
    '#F2D99C',
    '#7A4F0B',
    `<rect x="136" y="76" width="128" height="156" rx="14" fill="#E2E8F0" stroke="#94A3B8" stroke-width="4"/>` +
      `<ellipse cx="200" cy="76" rx="64" ry="14" fill="#F8FAFC" stroke="#94A3B8" stroke-width="3"/>` +
      `<rect x="136" y="106" width="128" height="92" fill="#1D3587"/>` +
      `<text x="200" y="146" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#F8D882">CONDENSED</text>` +
      `<text x="200" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="600" fill="#FFFFFF">SWEET MILK</text>`
  ),

  shrikhand: stage(
    '#FFF6DF',
    '#F3DEB0',
    '#8A5E14',
    `<path d="M108 150 C112 222 146 238 200 238 C254 238 288 222 292 150 Z" fill="#FFFFFF" stroke="#CFC7B6" stroke-width="4"/>` +
      `<ellipse cx="200" cy="150" rx="92" ry="22" fill="#F9D56E" stroke="#DFB445" stroke-width="3"/>` +
      `<circle cx="176" cy="146" r="4" fill="#4E8A3E"/><circle cx="222" cy="152" r="4" fill="#4E8A3E"/><path d="M192 146 L208 142" stroke="#C43B1B" stroke-width="3" stroke-linecap="round"/>`
  ),

  rasgullaTin: stage(
    '#F8EEF0',
    '#ECD4D8',
    '#6E2130',
    `<rect x="108" y="92" width="102" height="136" rx="10" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/>` +
      `<rect x="108" y="122" width="102" height="72" fill="#5B2B9E"/>` +
      `<text x="159" y="156" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#F8D882">SYRUP TIN</text>` +
      `<circle cx="258" cy="186" r="24" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>` +
      `<circle cx="292" cy="196" r="24" fill="#7D2F16"/>` +
      `<circle cx="272" cy="212" r="22" fill="#FFFDF8" stroke="#CBD5E1" stroke-width="2"/>`
  ),

  pedaPlatter: stage(
    '#FFF5DF',
    '#F2DCB0',
    '#8A6318',
    `<ellipse cx="200" cy="212" rx="132" ry="26" fill="#D5AD55" stroke="#9C731D" stroke-width="4"/>` +
      `<ellipse cx="148" cy="186" rx="40" ry="22" fill="#E8B84E" stroke="#C18C22" stroke-width="2"/>` +
      `<ellipse cx="250" cy="186" rx="40" ry="22" fill="#E8B84E" stroke="#C18C22" stroke-width="2"/>` +
      `<ellipse cx="200" cy="150" rx="44" ry="24" fill="#F2CA66" stroke="#C18C22" stroke-width="2"/>` +
      `<circle cx="196" cy="144" r="4" fill="#4E8A3E"/><circle cx="208" cy="146" r="3" fill="#C43B1B"/>`
  ),

  iceCreamTub: stage(
    '#F4F0FC',
    '#E2DCF5',
    '#4A2880',
    `<path d="M126 118 H274 L262 222 C262 238 138 238 138 222 Z" fill="#FFFFFF" stroke="#B7ACD9" stroke-width="4"/>` +
      `<ellipse cx="200" cy="118" rx="74" ry="18" fill="#FFF2CA" stroke="#C8921F" stroke-width="3"/>` +
      `<path d="M158 118 Q200 100 242 118" fill="none" stroke="#E5C062" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="182" cy="114" r="3" fill="#4E8A3E"/><circle cx="218" cy="116" r="3" fill="#4E8A3E"/>` +
      `<rect x="148" y="154" width="104" height="44" rx="8" fill="#5B2B9E"/>` +
      `<text x="200" y="180" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#F8D882">MALAI KULFI</text>`
  ),
};
