function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const MOCK_PHOTOS = {
  drainaseTersumbat: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
      <defs>
        <linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#D7E6EE"/>
          <stop offset="100%" stop-color="#EEF3F6"/>
        </linearGradient>
      </defs>
      <rect width="640" height="420" fill="url(#sky1)"/>
      <!-- Trotoar & aspal -->
      <rect y="180" width="640" height="70" fill="#9AA8B4"/>
      <rect y="250" width="640" height="170" fill="#546270"/>
      <!-- Mulut saluran drainase -->
      <rect x="60" y="210" width="520" height="90" rx="8" fill="#2A3B47" stroke="#0B3A5B" stroke-width="4"/>
      <!-- Air keruh menggenang -->
      <ellipse cx="320" cy="305" rx="250" ry="38" fill="#7C6D4F" opacity="0.88"/>
      <ellipse cx="320" cy="300" rx="210" ry="22" fill="#9B8966" opacity="0.65"/>
      <!-- Sampah plastik menyumbat kisi-kisi -->
      <rect x="130" y="215" width="12" height="78" fill="#465A69"/>
      <rect x="210" y="215" width="12" height="78" fill="#465A69"/>
      <rect x="290" y="215" width="12" height="78" fill="#465A69"/>
      <rect x="370" y="215" width="12" height="78" fill="#465A69"/>
      <rect x="450" y="215" width="12" height="78" fill="#465A69"/>
      <path d="M110 245 Q155 210 205 245 Q235 275 180 285 Q125 280 110 245Z" fill="#E74C3C" opacity="0.9"/>
      <path d="M230 235 Q285 205 335 245 Q315 285 260 280 Z" fill="#F1C40F" opacity="0.9"/>
      <path d="M350 240 Q420 205 470 250 Q440 288 365 278 Z" fill="#3498DB" opacity="0.85"/>
      <circle cx="250" cy="268" r="14" fill="#ECF0F1"/>
      <rect x="405" y="255" width="38" height="20" rx="6" transform="rotate(-14 405 255)" fill="#2ECC71" opacity="0.85"/>
      <!-- Pohon/tiang latar -->
      <rect x="520" y="60" width="22" height="125" fill="#6F7D8C"/>
      <circle cx="110" cy="105" r="52" fill="#3E7C67" opacity="0.85"/>
      <rect x="98" y="135" width="24" height="50" fill="#6B5344"/>
      <rect x="18" y="18" width="228" height="34" rx="8" fill="#0B3A5B" opacity="0.88"/>
      <text x="32" y="40" font-family="Inter, sans-serif" font-size="14" font-weight="600" fill="#FFFFFF">SIMULASI FOTO: Saluran Tersumbat</text>
    </svg>
  `),
  sampahMenumpuk: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
      <rect width="640" height="420" fill="#E3ECF0"/>
      <rect y="230" width="640" height="190" fill="#7D8B97"/>
      <rect y="210" width="640" height="24" fill="#B2BEC8"/>
      <!-- Bak sampah penuh -->
      <rect x="95" y="155" width="130" height="95" rx="6" fill="#1A8A7E" stroke="#0B3A5B" stroke-width="4"/>
      <rect x="85" y="143" width="150" height="16" rx="4" fill="#0B3A5B"/>
      <!-- Tumpukan kantong sampah meluber -->
      <path d="M180 265 Q230 160 310 190 Q395 160 445 235 Q515 210 545 275 L165 280 Z" fill="#465A69"/>
      <ellipse cx="265" cy="245" rx="48" ry="34" fill="#2C3E50"/>
      <ellipse cx="355" cy="238" rx="52" ry="38" fill="#1E2B37"/>
      <ellipse cx="445" cy="252" rx="44" ry="30" fill="#34495E"/>
      <ellipse cx="310" cy="264" rx="42" ry="26" fill="#E67E22" opacity="0.9"/>
      <ellipse cx="405" cy="268" rx="36" ry="22" fill="#F1C40F" opacity="0.9"/>
      <rect x="490" y="238" width="44" height="32" rx="4" fill="#D35400" opacity="0.85"/>
      <!-- Rambu jalan -->
      <rect x="545" y="80" width="10" height="135" fill="#5B6B7B"/>
      <circle cx="550" cy="78" r="24" fill="#F2A900" stroke="#0B3A5B" stroke-width="3"/>
      <rect x="18" y="18" width="248" height="34" rx="8" fill="#0B3A5B" opacity="0.88"/>
      <text x="32" y="40" font-family="Inter, sans-serif" font-size="14" font-weight="600" fill="#FFFFFF">SIMULASI FOTO: Tumpukan Sampah</text>
    </svg>
  `),
  genanganJalan: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
      <rect width="640" height="420" fill="#CFE0E8"/>
      <rect y="175" width="640" height="245" fill="#637381"/>
      <!-- Bangunan pinggir jalan -->
      <rect x="30" y="65" width="150" height="115" fill="#EEF3F6" stroke="#0B3A5B" stroke-width="3"/>
      <rect x="200" y="85" width="180" height="95" fill="#DCEAE5" stroke="#0B3A5B" stroke-width="3"/>
      <rect x="410" y="55" width="190" height="125" fill="#F4F7F9" stroke="#0B3A5B" stroke-width="3"/>
      <!-- Genangan meluas di bahu jalan -->
      <path d="M20 295 Q160 250 330 278 Q500 245 620 295 L620 375 Q410 398 200 372 Q80 385 20 355 Z" fill="#5D8AA8" opacity="0.82"/>
      <path d="M90 315 Q220 295 360 312 Q470 300 545 325" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.55"/>
      <!-- Lubang drainase tertutup daun & sampah -->
      <rect x="275" y="265" width="90" height="22" rx="4" fill="#2C3E50"/>
      <circle cx="305" cy="272" r="10" fill="#8D6E63"/>
      <circle cx="332" cy="275" r="12" fill="#4CAF50"/>
      <rect x="18" y="18" width="265" height="34" rx="8" fill="#0B3A5B" opacity="0.88"/>
      <text x="32" y="40" font-family="Inter, sans-serif" font-size="14" font-weight="600" fill="#FFFFFF">SIMULASI FOTO: Genangan Bahu Jalan</text>
    </svg>
  `),
  fotoKabur: svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
      <rect width="640" height="420" fill="#9AA8B4"/>
      <rect y="200" width="640" height="220" fill="#6F7D8C"/>
      <ellipse cx="320" cy="280" rx="190" ry="60" fill="#546270" opacity="0.65"/>
      <ellipse cx="260" cy="270" rx="70" ry="30" fill="#465A69" opacity="0.5"/>
      <ellipse cx="390" cy="290" rx="80" ry="32" fill="#3B4D5B" opacity="0.5"/>
      <!-- Efek cahaya minim / kurang jelas -->
      <rect width="640" height="420" fill="#0B3A5B" opacity="0.22"/>
      <rect x="18" y="18" width="295" height="34" rx="8" fill="#0B3A5B" opacity="0.9"/>
      <text x="32" y="40" font-family="Inter, sans-serif" font-size="14" font-weight="600" fill="#FFFFFF">SIMULASI FOTO: Pencahayaan Minim</text>
    </svg>
  `),
};
