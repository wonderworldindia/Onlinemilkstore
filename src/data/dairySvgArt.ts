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
      `<defs>` +
      `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient>` +
      `<radialGradient id="spot" cx="50%" cy="38%" r="58%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.72"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="table" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.58"/><stop offset="100%" stop-color="${shadow}" stop-opacity="0.08"/></linearGradient>` +
      `<linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.45"/><stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.05"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9BA8BD"/><stop offset="28%" stop-color="#EEF2F8"/><stop offset="55%" stop-color="#C8D3E4"/><stop offset="82%" stop-color="#F7F9FC"/><stop offset="100%" stop-color="#7B8BA3"/></linearGradient>` +
      `<linearGradient id="tinGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#94A3B8"/><stop offset="26%" stop-color="#F1F5F9"/><stop offset="58%" stop-color="#CBD5E1"/><stop offset="85%" stop-color="#F8FAFC"/><stop offset="100%" stop-color="#64748B"/></linearGradient>` +
      `</defs>` +
      `<rect width="400" height="300" fill="url(#bg)"/>` +
      `<rect width="400" height="300" fill="url(#spot)"/>` +
      `<rect x="0" y="216" width="400" height="84" fill="url(#table)"/>` +
      `<line x1="0" y1="216" x2="400" y2="216" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1.5"/>` +
      `<ellipse cx="200" cy="246" rx="118" ry="15" fill="${shadow}" opacity="0.16"/>` +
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
    '#EEF5FF',
    '#CFE2FB',
    '#0E3473',
    `<path d="M122 64 H238 L250 226 C250 240 110 240 110 226 Z" fill="#FFFFFF" stroke="#8EB4E6" stroke-width="3"/>` +
      `<path d="M122 64 H238 L250 226 C250 240 110 240 110 226 Z" fill="url(#shine)"/>` +
      `<rect x="118" y="54" width="124" height="16" rx="5" fill="#1D4EA0"/>` +
      `<path d="M126 108 H234 L240 186 H120 Z" fill="#1D4EA0"/>` +
      `<path d="M122 162 Q180 144 238 162 V186 H120 Z" fill="#2563EB"/>` +
      `<text x="180" y="138" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="800" fill="#FFFFFF" letter-spacing="1">TONED</text>` +
      `<text x="180" y="176" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="#DBEAFE">3% FAT · FRESH</text>` +
      `<circle cx="144" cy="90" r="3" fill="#93C5FD" opacity="0.9"/><circle cx="218" cy="204" r="3.5" fill="#93C5FD" opacity="0.8"/>` +
      `<path d="M262 126 H322 L314 236 C314 244 270 244 270 236 Z" fill="#EFF6FF" stroke="#93B7E8" stroke-width="2.5" opacity="0.95"/>` +
      `<path d="M266 154 H318 L313 234 C313 240 271 240 271 234 Z" fill="#FFFFFF"/>` +
      `<ellipse cx="292" cy="154" rx="26" ry="6" fill="#F8FAFC" stroke="#DCE7F7" stroke-width="1.5"/>` +
      `<ellipse cx="292" cy="126" rx="30" ry="6.5" fill="none" stroke="#93B7E8" stroke-width="2"/>`
  ),

  doubleTonedMilk: stage(
    '#ECFAFF',
    '#C7EBF7',
    '#0B4E6E',
    `<path d="M132 56 H228 L238 228 C238 242 122 242 122 228 Z" fill="#FFFFFF" stroke="#7CC4DC" stroke-width="3"/>` +
      `<path d="M132 56 H228 L238 228 C238 242 122 242 122 228 Z" fill="url(#shine)"/>` +
      `<rect x="128" y="48" width="104" height="14" rx="4" fill="#0E7490"/>` +
      `<path d="M134 106 H226 L230 184 H130 Z" fill="#0891B2"/>` +
      `<path d="M130 158 Q180 140 230 158 V184 H130 Z" fill="#0E7490"/>` +
      `<text x="180" y="132" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="800" fill="#FFFFFF" letter-spacing="0.5">DOUBLE TONED</text>` +
      `<text x="180" y="172" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="700" fill="#CFFAFE">1.5% LIGHT FIT</text>` +
      `<path d="M256 106 H308 L302 238 C302 244 262 244 262 238 Z" fill="#ECFEFF" stroke="#7DC4DA" stroke-width="2.5"/>` +
      `<path d="M259 138 H305 L301 236 C301 240 263 240 263 236 Z" fill="#FFFFFF"/>` +
      `<ellipse cx="282" cy="138" rx="23" ry="5" fill="#F0FDFF" stroke="#CBEBF3" stroke-width="1.5"/>` +
      `<path d="M276 92 C294 74 318 78 312 96 C296 98 286 96 276 92 Z" fill="#10B981" opacity="0.9"/>`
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
    '#FFF5E0',
    '#F4D5A3',
    '#8A4D0D',
    `<path d="M174 60 H226 L232 106 L246 138 V226 C246 242 154 242 154 226 V138 L168 106 Z" fill="#F8CA64" stroke="#B7791F" stroke-width="3.5"/>` +
      `<path d="M174 60 H226 L232 106 L246 138 V226 C246 242 154 242 154 226 V138 L168 106 Z" fill="url(#shine)"/>` +
      `<rect x="169" y="44" width="62" height="19" rx="6" fill="#5B2B9E" stroke="#3D1A6E" stroke-width="2"/>` +
      `<rect x="163" y="148" width="74" height="50" rx="8" fill="#FFFDF7" stroke="#E2B964" stroke-width="1.5"/>` +
      `<text x="200" y="169" text-anchor="middle" font-family="sans-serif" font-size="9.5" font-weight="800" fill="#5B2B9E" letter-spacing="0.4">KESAR BADAM</text>` +
      `<text x="200" y="183" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="600" fill="#92400E">CHILLED MILK</text>` +
      `<circle cx="176" cy="118" r="2.8" fill="#FFFFFF" opacity="0.85"/><circle cx="226" cy="134" r="2.2" fill="#FFFFFF" opacity="0.8"/>` +
      `<ellipse cx="116" cy="232" rx="14" ry="8" fill="#C98A4B" stroke="#8C5320" stroke-width="1.5" transform="rotate(-18 116 232)"/>` +
      `<ellipse cx="284" cy="230" rx="10" ry="6" fill="#68A347" transform="rotate(20 284 230)"/>` +
      `<path d="M266 236 L278 228" stroke="#DC2626" stroke-width="2.5" stroke-linecap="round"/>`
  ),

  // 2. CURD, BUTTERMILK & LASSI (6 items)
  curdPouch: stage(
    '#EFF6FD',
    '#D4E5F8',
    '#1D3587',
    `<path d="M104 72 H224 L234 226 C234 238 94 238 94 226 Z" fill="#FFFFFF" stroke="#90B0E0" stroke-width="3.5"/>` +
      `<path d="M104 72 H224 L234 226 C234 238 94 238 94 226 Z" fill="url(#shine)"/>` +
      `<rect x="100" y="64" width="128" height="14" rx="4" fill="#1D3587"/>` +
      `<rect x="112" y="114" width="104" height="62" rx="9" fill="#1D3587"/>` +
      `<path d="M112 152 Q164 138 216 152 V176 H112 Z" fill="#2563EB"/>` +
      `<text x="164" y="142" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="800" fill="#FFFFFF">FRESH CURD</text>` +
      `<text x="164" y="166" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="700" fill="#DCE8FF">THICK &amp; CREAMY</text>` +
      `<path d="M214 192 C218 232 252 242 286 242 C320 242 338 224 342 192 Z" fill="#E8EEF8" stroke="#859AC2" stroke-width="3"/>` +
      `<ellipse cx="278" cy="192" rx="64" ry="14" fill="#FFFDF8" stroke="#D1DBE8" stroke-width="2"/>` +
      `<path d="M238 190 Q278 176 318 190" fill="none" stroke="#EFE6D5" stroke-width="5" stroke-linecap="round"/>`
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
    '#F1F8FD',
    '#D4E8F5',
    '#205478',
    `<path d="M148 68 H252 L238 234 C238 246 162 246 162 234 Z" fill="#FFFFFF" stroke="#8FB7D4" stroke-width="3.5"/>` +
      `<path d="M148 68 H252 L238 234 C238 246 162 246 162 234 Z" fill="url(#shine)"/>` +
      `<ellipse cx="200" cy="82" rx="48" ry="11" fill="#F4F9FD" stroke="#D4E5F2" stroke-width="2"/>` +
      `<circle cx="182" cy="82" r="4" fill="#FFFFFF" stroke="#DCE8F2"/><circle cx="212" cy="80" r="5" fill="#FFFFFF" stroke="#DCE8F2"/><circle cx="198" cy="85" r="3" fill="#FFFFFF"/>` +
      `<rect x="164" y="138" width="72" height="44" rx="7" fill="#1D4EA0"/>` +
      `<text x="200" y="159" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="800" fill="#FFFFFF">CHAACH</text>` +
      `<text x="200" y="173" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="600" fill="#DBEAFE">CHILLED PLAIN</text>` +
      `<circle cx="164" cy="112" r="2.2" fill="#BAE6FD"/><circle cx="236" cy="198" r="2.8" fill="#BAE6FD"/>`
  ),

  masalaChaas: stage(
    '#F0FAF2',
    '#CDEBD1',
    '#1F5732',
    `<path d="M146 70 H254 L240 234 C240 246 160 246 160 234 Z" fill="#FAFBF2" stroke="#82B88C" stroke-width="3.5"/>` +
      `<path d="M146 70 H254 L240 234 C240 246 160 246 160 234 Z" fill="url(#shine)"/>` +
      `<ellipse cx="200" cy="82" rx="50" ry="11" fill="#FFFFFF" stroke="#D8E5D4" stroke-width="2"/>` +
      `<path d="M188 80 Q200 50 226 66 Q210 82 188 80 Z" fill="#15803D"/>` +
      `<path d="M196 76 Q178 58 172 72 Q184 82 196 76 Z" fill="#22C55E"/>` +
      `<circle cx="176" cy="108" r="2.5" fill="#78350F"/><circle cx="218" cy="124" r="2.2" fill="#15803D"/><circle cx="192" cy="150" r="2.5" fill="#78350F"/><circle cx="222" cy="84" r="2" fill="#78350F"/>` +
      `<rect x="160" y="172" width="80" height="36" rx="7" fill="#15803D"/>` +
      `<text x="200" y="190" text-anchor="middle" font-family="sans-serif" font-size="9.5" font-weight="800" fill="#FFFFFF">MASALA CHAAS</text>` +
      `<text x="200" y="202" text-anchor="middle" font-family="sans-serif" font-size="7.5" font-weight="600" fill="#DCFCE7">JEERA · PUDINA</text>`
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
    '#FFF8E4',
    '#F7DEA2',
    '#8F5A12',
    `<ellipse cx="200" cy="218" rx="136" ry="22" fill="#FFFFFF" stroke="#D1D8E6" stroke-width="3"/>` +
      `<polygon points="104,194 200,152 296,194 200,236" fill="#D98E14" stroke="#9A6008" stroke-width="2.5"/>` +
      `<polygon points="104,174 200,132 296,174 200,216" fill="#EAA823" stroke="#B4720E" stroke-width="2.5"/>` +
      `<polygon points="104,154 200,112 296,154 200,196" fill="#F6C142" stroke="#B4720E" stroke-width="2.5"/>` +
      `<polygon points="104,134 200,92 296,134 200,176" fill="#FDE073" stroke="#C18215" stroke-width="2.5"/>` +
      `<polygon points="104,134 200,92 246,112 150,154" fill="#FFFFFF" opacity="0.22"/>`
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
    '#F4F0FC',
    '#DDD4F5',
    '#4C2A85',
    `<path d="M124 118 H276 L262 220 C262 236 138 236 138 220 Z" fill="#FFFFFF" stroke="#B3A5DC" stroke-width="3.5"/>` +
      `<path d="M124 118 H276 L262 220 C262 236 138 236 138 220 Z" fill="url(#shine)"/>` +
      `<rect x="114" y="92" width="172" height="28" rx="11" fill="#5B2B9E" stroke="#3B1A6B" stroke-width="2.5"/>` +
      `<rect x="128" y="96" width="144" height="6" rx="3" fill="#A78BFA" opacity="0.5"/>` +
      `<rect x="144" y="144" width="112" height="52" rx="9" fill="#FCD34D" stroke="#D97706" stroke-width="2"/>` +
      `<text x="200" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="800" fill="#4C2A85">CHEESE SPREAD</text>` +
      `<text x="200" y="184" text-anchor="middle" font-family="sans-serif" font-size="8.5" font-weight="700" fill="#78350F">SMOOTH &amp; CREAMY</text>`
  ),

  freshCream: stage(
    '#F0F4FC',
    '#D5E0F5',
    '#1D3587',
    `<rect x="114" y="66" width="100" height="168" rx="10" fill="#FFFFFF" stroke="#9BB0DB" stroke-width="3.5"/>` +
      `<rect x="114" y="66" width="100" height="168" rx="10" fill="url(#shine)"/>` +
      `<rect x="114" y="66" width="100" height="46" rx="8" fill="#1D3587"/>` +
      `<text x="164" y="88" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="800" fill="#FDE68A">FRESH CREAM</text>` +
      `<text x="164" y="102" text-anchor="middle" font-family="sans-serif" font-size="8" font-weight="600" fill="#DBEAFE">25% RICH FAT</text>` +
      `<path d="M136 168 Q164 134 192 168" fill="#FFFBEB" stroke="#E5E7EB" stroke-width="2"/>` +
      `<path d="M224 194 C228 232 260 242 292 242 C324 242 340 222 342 194 Z" fill="#E8EEF8" stroke="#859AC2" stroke-width="3"/>` +
      `<ellipse cx="283" cy="194" rx="59" ry="13" fill="#FFFDF6" stroke="#D5DCE8" stroke-width="2"/>` +
      `<path d="M248 192 Q283 178 318 192" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>`
  ),

  freshMalai: stage(
    '#FFFDF6',
    '#F2E9CF',
    '#6E5C2E',
    `<path d="M98 148 C104 222 142 242 200 242 C258 242 296 222 302 148 Z" fill="url(#steel)" stroke="#6E7F99" stroke-width="3.5"/>` +
      `<ellipse cx="200" cy="148" rx="102" ry="26" fill="#FFF8E1" stroke="#D6C69C" stroke-width="3"/>` +
      `<path d="M122 148 Q164 114 206 144 Q242 120 278 148" fill="#FFFFFF" opacity="0.92"/>` +
      `<path d="M132 148 Q174 128 214 148 Q244 134 268 148" fill="none" stroke="#EFE4C4" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="192" cy="134" r="3" fill="#D97706" opacity="0.5"/><circle cx="216" cy="138" r="2.5" fill="#D97706" opacity="0.4"/>`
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
    '#F3F6FC',
    '#DAE2F4',
    '#1D3587',
    `<path d="M120 160 C124 106 162 84 200 84 C238 84 276 106 280 160 Z" fill="#FFFDF5" stroke="#E8DEC0" stroke-width="3"/>` +
      `<path d="M148 134 Q182 102 220 118" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>` +
      `<path d="M106 158 C108 222 146 242 200 242 C254 242 292 222 294 158 Z" fill="#1D3587" stroke="#C8921F" stroke-width="4"/>` +
      `<ellipse cx="200" cy="158" rx="94" ry="15" fill="none" stroke="#F8D882" stroke-width="3"/>` +
      `<rect x="136" y="182" width="128" height="28" rx="6" fill="#0F2563" opacity="0.55"/>` +
      `<text x="200" y="200" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="800" fill="#FDE68A" letter-spacing="1">WHITE MAKKHAN</text>`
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
    '#F3F5FC',
    '#DAE2F5',
    '#1D3587',
    `<path d="M124 66 H248 L260 226 C260 240 112 240 112 226 Z" fill="#FFFFFF" stroke="#A6B7DB" stroke-width="3.5"/>` +
      `<path d="M124 66 H248 L260 226 C260 240 112 240 112 226 Z" fill="url(#shine)"/>` +
      `<rect x="122" y="62" width="128" height="40" rx="7" fill="#5B2B9E"/>` +
      `<text x="186" y="86" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="800" fill="#FDE68A">MILK POWDER</text>` +
      `<circle cx="186" cy="168" r="36" fill="#F7F4EA" stroke="#DFD7C2" stroke-width="3"/>` +
      `<path d="M236 226 L286 196 L312 214 L262 240 Z" fill="url(#steel)" stroke="#64748B" stroke-width="2.5"/>` +
      `<ellipse cx="294" cy="206" rx="20" ry="11" fill="#FFFDF5" stroke="#DDD6C3" stroke-width="2"/>`
  ),

  condensedMilk: stage(
    '#FFF4DC',
    '#F2D48E',
    '#7A4F0B',
    `<rect x="128" y="76" width="132" height="160" rx="14" fill="url(#tinGrad)" stroke="#64748B" stroke-width="3.5"/>` +
      `<ellipse cx="194" cy="76" rx="66" ry="15" fill="#FFF7DC" stroke="#64748B" stroke-width="3"/>` +
      `<ellipse cx="194" cy="76" rx="54" ry="10" fill="#F3D999"/>` +
      `<rect x="128" y="108" width="132" height="94" fill="#1D3587"/>` +
      `<rect x="128" y="108" width="132" height="5" fill="#C8921F"/>` +
      `<rect x="128" y="197" width="132" height="5" fill="#C8921F"/>` +
      `<text x="194" y="150" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="800" fill="#FDE68A">CONDENSED</text>` +
      `<text x="194" y="172" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="700" fill="#FFFFFF">SWEET MILK</text>` +
      `<path d="M236 74 Q256 76 254 114 Q252 134 246 146 Q240 132 238 112 Q238 88 228 82 Z" fill="#FFF5C4" stroke="#E2B95F" stroke-width="2"/>`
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
