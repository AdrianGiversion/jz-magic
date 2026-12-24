/**
 * Hand-crafted holographic die-cut sticker SVG illustrations
 * Faithfully honoring the 6 real monster stickers + Crowned Ink-Blot from the original drawing.
 */

const uidPrefix = () => `stk_${Math.random().toString(36).slice(2, 7)}`;

function stickerFrame(id, label, bgDefs, artContent, extraOverlay = '', mood = 'battle') {
  const p = uidPrefix();
  const safeLabel = label.toUpperCase();
  const happySparkles = mood === 'befriended' || mood === 'happy' ? `
    <g class="stk-sparkles" fill="#FFE875" stroke="#1F1D24" stroke-width="1.4">
      <path d="M24 24 L26 18 L28 24 L34 26 L28 28 L26 34 L24 28 L18 26 Z"/>
      <path d="M132 30 L133.5 25 L135 30 L140 31.5 L135 33 L133.5 38 L132 33 L127 31.5 Z"/>
      <circle cx="128" cy="118" r="3" fill="#FF92B4"/>
    </g>
  ` : '';

  const hurtStars = mood === 'hurt' ? `
    <g fill="#FFE066" stroke="#1F1D24" stroke-width="1.5">
      <polygon points="34,36 37,43 44,43 38,47 40,54 34,50 28,54 30,47 24,43 31,43"/>
      <polygon points="124,34 126,39 131,39 127,42 128,47 124,44 120,47 121,42 117,39 122,39"/>
    </g>
  ` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" class="sticker-svg sticker-${id} mood-${mood}" role="img" aria-label="${safeLabel}">
  <defs>
    <linearGradient id="${p}_foil" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F7FAFC"/>
      <stop offset="22%" stop-color="#C8F2FF"/>
      <stop offset="48%" stop-color="#FFE6F3"/>
      <stop offset="74%" stop-color="#FFF5C2"/>
      <stop offset="100%" stop-color="#DCE4F5"/>
    </linearGradient>
    <linearGradient id="${p}_sheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55"/>
      <stop offset="35%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="65%" stop-color="#A5F3FC" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#F9A8D4" stop-opacity="0.32"/>
    </linearGradient>
    <clipPath id="${p}_clip">
      <circle cx="80" cy="80" r="64"/>
    </clipPath>
    <path id="${p}_arc" d="M 24,96 A 60,60 0 0,0 136,96"/>
    ${bgDefs(p)}
  </defs>

  <!-- Die-cut glossy sticker backing -->
  <circle cx="80" cy="80" r="74" fill="url(#${p}_foil)" stroke="#1F1D24" stroke-width="3.2"/>
  <circle cx="80" cy="80" r="67" fill="#FFFFFF" stroke="#B8C2D4" stroke-width="1.6"/>

  <!-- Clipped inner scene -->
  <g clip-path="url(#${p}_clip)">
    ${artContent(p, mood)}
  </g>

  <!-- Overlapping character silhouette details outside inner circle -->
  ${extraOverlay}

  <!-- Metallic rim & holographic sheen -->
  <circle cx="80" cy="80" r="64" fill="none" stroke="#1F1D24" stroke-width="3.2"/>
  <circle cx="80" cy="80" r="64" fill="url(#${p}_sheen)" pointer-events="none"/>

  <!-- Classic yellow-on-black curved sticker nameplate -->
  <path d="M 25,112 A 64,64 0 0,0 135,112" fill="none" stroke="#18171F" stroke-width="17" stroke-linecap="round"/>
  <path d="M 25,112 A 64,64 0 0,0 135,112" fill="none" stroke="#F8D84E" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
  <text fill="#FFE45E" font-family="'Fredoka', 'Arial Black', sans-serif" font-weight="800" font-size="${safeLabel.length > 10 ? 11.2 : 12.6}" letter-spacing="1.2">
    <textPath href="#${p}_arc" startOffset="50%" text-anchor="middle">${safeLabel}</textPath>
  </text>

  ${happySparkles}
  ${hurtStars}
</svg>`;
}

export function renderStickerSVG(id, mood = 'battle') {
  switch (id) {
    case 'armored_knight':
      return stickerFrame(
        id,
        'ARMORED KNIGHT',
        (p) => `
          <radialGradient id="${p}_bg" cx="50%" cy="35%" r="70%">
            <stop offset="0%" stop-color="#8A6AC8"/>
            <stop offset="65%" stop-color="#4A3478"/>
            <stop offset="100%" stop-color="#271A46"/>
          </radialGradient>
          <linearGradient id="${p}_steel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#B9CBE6"/>
            <stop offset="50%" stop-color="#5A6E94"/>
            <stop offset="100%" stop-color="#2F3B57"/>
          </linearGradient>
        `,
        (p, m) => `
          <rect x="10" y="10" width="140" height="140" fill="url(#${p}_bg)"/>
          <!-- Starry violet sky & rocky platform -->
          <circle cx="34" cy="36" r="2.2" fill="#E9D8FF"/>
          <circle cx="122" cy="40" r="2.6" fill="#FFE680"/>
          <circle cx="110" cy="28" r="1.6" fill="#FFFFFF"/>
          <path d="M12 114 Q50 100 84 108 T150 112 L150 150 L12 150 Z" fill="#322354" stroke="#1F1D24" stroke-width="2.5"/>
          <!-- Chunky boots & legs -->
          <rect x="52" y="96" width="18" height="24" rx="5" fill="#E6ECF5" stroke="#1F1D24" stroke-width="3"/>
          <rect x="90" y="96" width="18" height="24" rx="5" fill="#E6ECF5" stroke="#1F1D24" stroke-width="3"/>
          <path d="M48 112 H72 V124 H46 Z" fill="url(#${p}_steel)" stroke="#1F1D24" stroke-width="3"/>
          <path d="M88 112 H114 L112 124 H88 Z" fill="url(#${p}_steel)" stroke="#1F1D24" stroke-width="3"/>
          <!-- Heavy shoulder pauldrons & chestplate -->
          <ellipse cx="44" cy="68" rx="18" ry="15" fill="url(#${p}_steel)" stroke="#1F1D24" stroke-width="3.2"/>
          <ellipse cx="116" cy="68" rx="18" ry="15" fill="url(#${p}_steel)" stroke="#1F1D24" stroke-width="3.2"/>
          <rect x="52" y="58" width="56" height="44" rx="12" fill="url(#${p}_steel)" stroke="#1F1D24" stroke-width="3.2"/>
          <!-- Belt & Emblem -->
          <rect x="54" y="88" width="52" height="10" fill="#2A2438" stroke="#1F1D24" stroke-width="2.4"/>
          <rect x="72" y="85" width="16" height="15" rx="3" fill="#F2C94C" stroke="#1F1D24" stroke-width="2.4"/>
          <path d="M80 65 L86 74 L80 83 L74 74 Z" fill="#9BD3FF" stroke="#1F1D24" stroke-width="2"/>
          <!-- Giant iron gauntlets -->
          <circle cx="34" cy="88" r="14" fill="#D4DFEE" stroke="#1F1D24" stroke-width="3.2"/>
          <path d="M26 85 H42 M28 91 H40" stroke="#1F1D24" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="126" cy="84" r="14" fill="#D4DFEE" stroke="#1F1D24" stroke-width="3.2"/>
          <path d="M118 81 H134 M120 87 H132" stroke="#1F1D24" stroke-width="2.2" stroke-linecap="round"/>
          <!-- Helmeted skull head -->
          <path d="M56 46 C56 26 104 26 104 46 L101 64 C94 70 66 70 59 64 Z" fill="#3B496B" stroke="#1F1D24" stroke-width="3.2"/>
          <ellipse cx="80" cy="49" rx="19" ry="16" fill="#F2EFE9" stroke="#1F1D24" stroke-width="2.8"/>
          <!-- Eyes -->
          ${m === 'befriended' || m === 'happy'
            ? `<path d="M68 47 Q73 41 78 47" fill="none" stroke="#1F1D24" stroke-width="3" stroke-linecap="round"/>
               <path d="M82 47 Q87 41 92 47" fill="none" stroke="#1F1D24" stroke-width="3" stroke-linecap="round"/>
               <circle cx="66" cy="53" r="3.2" fill="#FF8FA3" opacity="0.8"/>
               <circle cx="94" cy="53" r="3.2" fill="#FF8FA3" opacity="0.8"/>`
            : `<ellipse cx="72" cy="47" rx="5.2" ry="5.8" fill="#1F1D24"/>
               <ellipse cx="88" cy="47" rx="5.2" ry="5.8" fill="#1F1D24"/>
               <circle cx="73" cy="46" r="2.2" fill="#FFE066"/>
               <circle cx="87" cy="46" r="2.2" fill="#FFE066"/>`
          }
          <!-- Grinning skull jaw -->
          <rect x="69" y="56" width="22" height="7" rx="3" fill="#1F1D24"/>
          <line x1="74" y1="56" x2="74" y2="63" stroke="#F2EFE9" stroke-width="2"/>
          <line x1="80" y1="56" x2="80" y2="63" stroke="#F2EFE9" stroke-width="2"/>
          <line x1="86" y1="56" x2="86" y2="63" stroke="#F2EFE9" stroke-width="2"/>
        `,
        '',
        mood
      );

    case 'magos':
      return stickerFrame(
        id,
        'MAGOS',
        (p) => `
          <radialGradient id="${p}_bg" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stop-color="#FFE082"/>
            <stop offset="55%" stop-color="#F26B2E"/>
            <stop offset="100%" stop-color="#7B1926"/>
          </radialGradient>
          <linearGradient id="${p}_skin" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#E53935"/>
            <stop offset="100%" stop-color="#9B1B1B"/>
          </linearGradient>
        `,
        (p, m) => `
          <rect x="10" y="10" width="140" height="140" fill="url(#${p}_bg)"/>
          <!-- Flame wisps -->
          <path d="M22 125 Q30 78 52 94 Q66 48 84 82 Q104 44 118 90 Q138 72 142 125 Z" fill="#FFAB40" opacity="0.55"/>
          <!-- Broad muscular shoulders & body -->
          <path d="M36 74 Q46 54 80 56 Q114 54 124 74 L132 104 L112 110 L106 88 L104 124 L56 124 L54 88 L48 110 L28 104 Z" fill="url(#${p}_skin)" stroke="#1F1D24" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Silver wrist bracers -->
          <rect x="27" y="88" width="17" height="11" rx="3" transform="rotate(14 35 93)" fill="#B8C6D9" stroke="#1F1D24" stroke-width="2.6"/>
          <rect x="116" y="88" width="17" height="11" rx="3" transform="rotate(-14 124 93)" fill="#B8C6D9" stroke="#1F1D24" stroke-width="2.6"/>
          <!-- Chest muscle lines & flame medallion -->
          <path d="M62 76 Q80 86 98 76" fill="none" stroke="#6E1111" stroke-width="3" stroke-linecap="round"/>
          <polygon points="80,88 87,100 80,108 73,100" fill="#FFE066" stroke="#1F1D24" stroke-width="2.2"/>
          <!-- Curved golden horns -->
          <path d="M58 46 Q38 40 36 22 Q48 28 60 36 Z" fill="#FFD166" stroke="#1F1D24" stroke-width="3"/>
          <path d="M102 46 Q122 40 124 22 Q112 28 100 36 Z" fill="#FFD166" stroke="#1F1D24" stroke-width="3"/>
          <!-- Spiky dark mane -->
          <path d="M64 34 L72 22 L80 31 L88 21 L96 34 Z" fill="#2A1A20" stroke="#1F1D24" stroke-width="2.5"/>
          <!-- Demon head -->
          <ellipse cx="80" cy="52" rx="22" ry="20" fill="url(#${p}_skin)" stroke="#1F1D24" stroke-width="3.2"/>
          <!-- Expressive eyes -->
          ${m === 'befriended' || m === 'happy'
            ? `<path d="M66 49 Q71 42 76 49" fill="none" stroke="#FFF4D2" stroke-width="3.2" stroke-linecap="round"/>
               <path d="M84 49 Q89 42 94 49" fill="none" stroke="#FFF4D2" stroke-width="3.2" stroke-linecap="round"/>
               <path d="M68 60 Q80 69 92 60" fill="none" stroke="#FFF4D2" stroke-width="3" stroke-linecap="round"/>`
            : `<path d="M64 44 L76 48 L66 52 Z" fill="#FFF176" stroke="#1F1D24" stroke-width="1.8"/>
               <path d="M96 44 L84 48 L94 52 Z" fill="#FFF176" stroke="#1F1D24" stroke-width="1.8"/>
               <path d="M67 59 Q80 68 93 59 Q80 63 67 59 Z" fill="#FFFFFF" stroke="#1F1D24" stroke-width="2"/>`
          }
          <!-- Cute golden nose ring -->
          <circle cx="80" cy="56" r="3.4" fill="none" stroke="#FFD166" stroke-width="2.4"/>
        `,
        '',
        mood
      );

    case 'cerek':
      return stickerFrame(
        id,
        'CEREK',
        (p) => `
          <linearGradient id="${p}_bg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#3E6B99"/>
            <stop offset="58%" stop-color="#76B08E"/>
            <stop offset="100%" stop-color="#357A3B"/>
          </linearGradient>
          <linearGradient id="${p}_ogre" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#84D44E"/>
            <stop offset="100%" stop-color="#3F8F29"/>
          </linearGradient>
        `,
        (p, m) => `
          <rect x="10" y="10" width="140" height="140" fill="url(#${p}_bg)"/>
          <!-- Mossy green meadow hills -->
          <path d="M12 104 Q48 88 86 102 T150 98 L150 150 L12 150 Z" fill="#46963B" stroke="#1F1D24" stroke-width="2.4"/>
          <!-- Giant wooden club raised overhead -->
          <path d="M40 30 C64 20 96 18 112 28 C117 34 114 42 104 44 C82 46 56 44 40 39 Z" fill="#9A5B2C" stroke="#1F1D24" stroke-width="3.2"/>
          <circle cx="96" cy="30" r="2.6" fill="#593215"/>
          <circle cx="78" cy="34" r="2.2" fill="#593215"/>
          <path d="M98 22 L102 15 L106 23" fill="#D4DFEE" stroke="#1F1D24" stroke-width="2"/>
          <!-- Sturdy ogre legs & dark shorts -->
          <rect x="54" y="100" width="17" height="24" rx="5" fill="url(#${p}_ogre)" stroke="#1F1D24" stroke-width="3"/>
          <rect x="88" y="100" width="17" height="24" rx="5" fill="url(#${p}_ogre)" stroke="#1F1D24" stroke-width="3"/>
          <path d="M52 88 H108 L106 108 H84 L80 99 L76 108 H54 Z" fill="#23222B" stroke="#1F1D24" stroke-width="3"/>
          <!-- Burly green torso & arms -->
          <path d="M46 42 Q32 52 44 74 L54 90 H106 L116 86 Q128 74 116 60 L102 58 L54 58 Z" fill="url(#${p}_ogre)" stroke="#1F1D24" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Hand gripping club -->
          <circle cx="44" cy="39" r="10" fill="#7AD044" stroke="#1F1D24" stroke-width="3"/>
          <!-- Other fist -->
          <circle cx="116" cy="84" r="11" fill="#7AD044" stroke="#1F1D24" stroke-width="3"/>
          <!-- Ogre head with pointed ears -->
          <path d="M58 56 L48 52 L56 62 Z" fill="#7AD044" stroke="#1F1D24" stroke-width="2.5"/>
          <path d="M102 56 L112 52 L104 62 Z" fill="#7AD044" stroke="#1F1D24" stroke-width="2.5"/>
          <ellipse cx="80" cy="58" rx="20" ry="18" fill="url(#${p}_ogre)" stroke="#1F1D24" stroke-width="3.2"/>
          ${m === 'befriended' || m === 'happy'
            ? `<path d="M68 54 Q73 48 78 54" fill="none" stroke="#1F1D24" stroke-width="3" stroke-linecap="round"/>
               <path d="M82 54 Q87 48 92 54" fill="none" stroke="#1F1D24" stroke-width="3" stroke-linecap="round"/>
               <path d="M68 65 Q80 73 92 65" fill="none" stroke="#1F1D24" stroke-width="2.8" stroke-linecap="round"/>
               <circle cx="64" cy="61" r="3.4" fill="#FF9EB5" opacity="0.8"/>
               <circle cx="96" cy="61" r="3.4" fill="#FF9EB5" opacity="0.8"/>`
            : `<circle cx="72" cy="54" r="3.8" fill="#1F1D24"/>
               <circle cx="88" cy="54" r="3.8" fill="#1F1D24"/>
               <circle cx="73" cy="53" r="1.4" fill="#FFFFFF"/>
               <circle cx="89" cy="53" r="1.4" fill="#FFFFFF"/>
               <path d="M66 47 L77 50 M94 47 L83 50" stroke="#1F1D24" stroke-width="2.8" stroke-linecap="round"/>
               <path d="M70 66 Q80 62 90 66" fill="none" stroke="#1F1D24" stroke-width="2.8" stroke-linecap="round"/>
               <polygon points="73,66 75,60 77,66" fill="#FFFFFF" stroke="#1F1D24" stroke-width="1.3"/>
               <polygon points="83,66 85,60 87,66" fill="#FFFFFF" stroke="#1F1D24" stroke-width="1.3"/>`
          }
        `,
        '',
        mood
      );

    case 'colossan':
      return stickerFrame(
        id,
        'COLOSSAN',
        (p) => `
          <radialGradient id="${p}_bg" cx="50%" cy="35%" r="72%">
            <stop offset="0%" stop-color="#8FE3FF"/>
            <stop offset="55%" stop-color="#1E7AC7"/>
            <stop offset="100%" stop-color="#0E346E"/>
          </radialGradient>
          <linearGradient id="${p}_ice" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#C6F4FF"/>
            <stop offset="50%" stop-color="#48B2E8"/>
            <stop offset="100%" stop-color="#1B64A6"/>
          </linearGradient>
        `,
        (p, m) => `
          <rect x="10" y="10" width="140" height="140" fill="url(#${p}_bg)"/>
          <!-- Frost crystals in background -->
          <polygon points="28,118 38,88 48,118" fill="#9EE8FF" opacity="0.45"/>
          <polygon points="116,118 128,82 140,118" fill="#9EE8FF" opacity="0.45"/>
          <!-- Massive crystal legs & dark shorts -->
          <rect x="52" y="96" width="20" height="26" rx="4" fill="url(#${p}_ice)" stroke="#1F1D24" stroke-width="3"/>
          <rect x="88" y="96" width="20" height="26" rx="4" fill="url(#${p}_ice)" stroke="#1F1D24" stroke-width="3"/>
          <rect x="52" y="84" width="56" height="18" rx="4" fill="#232B3A" stroke="#1F1D24" stroke-width="3"/>
          <!-- Broad icy block shoulders & arms -->
          <path d="M24 56 L48 44 L112 44 L136 56 L132 96 L112 96 L108 66 L106 86 L54 86 L52 66 L48 96 L28 96 Z" fill="url(#${p}_ice)" stroke="#1F1D24" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Dark iron arm bands -->
          <rect x="27" y="72" width="21" height="11" rx="2" fill="#232B3A" stroke="#1F1D24" stroke-width="2.5"/>
          <rect x="112" y="72" width="21" height="11" rx="2" fill="#232B3A" stroke="#1F1D24" stroke-width="2.5"/>
          <!-- Glowing crystal core -->
          <polygon points="80,58 92,69 80,80 68,69" fill="#E3FBFF" stroke="#1F1D24" stroke-width="2.4"/>
          <!-- Blocky titan head -->
          <path d="M62 28 L80 22 L98 28 L96 52 L64 52 Z" fill="url(#${p}_ice)" stroke="#1F1D24" stroke-width="3.2" stroke-linejoin="round"/>
          ${m === 'befriended' || m === 'happy'
            ? `<path d="M69 39 Q73 34 77 39" fill="none" stroke="#1F1D24" stroke-width="2.8" stroke-linecap="round"/>
               <path d="M83 39 Q87 34 91 39" fill="none" stroke="#1F1D24" stroke-width="2.8" stroke-linecap="round"/>
               <path d="M72 46 Q80 51 88 46" fill="none" stroke="#1F1D24" stroke-width="2.5" stroke-linecap="round"/>`
            : `<rect x="68" y="36" width="9" height="6" rx="2" fill="#E6FFFF" stroke="#1F1D24" stroke-width="2"/>
               <rect x="83" y="36" width="9" height="6" rx="2" fill="#E6FFFF" stroke="#1F1D24" stroke-width="2"/>
               <line x1="72" y1="47" x2="88" y2="47" stroke="#1F1D24" stroke-width="2.6" stroke-linecap="round"/>`
          }
        `,
        '',
        mood
      );

    case 'noctissa':
      return stickerFrame(
        id,
        'NOCTISSA',
        (p) => `
          <radialGradient id="${p}_moon" cx="50%" cy="46%" r="60%">
            <stop offset="0%" stop-color="#FFF49E"/>
            <stop offset="68%" stop-color="#F6CA38"/>
            <stop offset="100%" stop-color="#D99B1C"/>
          </radialGradient>
          <linearGradient id="${p}_wing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#5E2D8C"/>
            <stop offset="100%" stop-color="#271242"/>
          </linearGradient>
        `,
        (p, m) => `
          <rect x="10" y="10" width="140" height="140" fill="#2A1B4D"/>
          <!-- Giant Golden Full Moon matching the real sticker! -->
          <circle cx="80" cy="78" r="56" fill="url(#${p}_moon)" stroke="#1F1D24" stroke-width="2.5"/>
          <circle cx="56" cy="54" r="8" fill="#E8B923" opacity="0.45"/>
          <circle cx="106" cy="94" r="11" fill="#E8B923" opacity="0.4"/>
          <!-- Scalloped dark purple bat wings -->
          <path d="M72 72 C48 44 20 50 14 78 C24 76 30 82 32 92 C42 84 50 88 54 96 C62 88 68 86 74 84 Z" fill="url(#${p}_wing)" stroke="#1F1D24" stroke-width="3"/>
          <path d="M88 72 C112 44 140 50 146 78 C136 76 130 82 128 92 C118 84 110 88 106 96 C98 88 92 86 86 84 Z" fill="url(#${p}_wing)" stroke="#1F1D24" stroke-width="3"/>
          <!-- Cute moon-sprite body in rose-violet -->
          <path d="M72 96 L70 118 H78 L80 104 L82 118 H90 L88 96 Z" fill="#C964B8" stroke="#1F1D24" stroke-width="2.6"/>
          <path d="M68 72 Q80 68 92 72 L90 98 H70 Z" fill="#E284D4" stroke="#1F1D24" stroke-width="2.8"/>
          <path d="M71 76 L80 84 L89 76 L86 90 H74 Z" fill="#4B2573" stroke="#1F1D24" stroke-width="2"/>
          <!-- Outstretched arms -->
          <path d="M70 76 L48 70" stroke="#E284D4" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M70 76 L48 70" stroke="#1F1D24" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <path d="M90 76 L112 70" stroke="#E284D4" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M90 76 L112 70" stroke="#1F1D24" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <!-- Flowing dark hair & head -->
          <path d="M58 54 C56 30 104 30 102 54 L106 72 C98 74 94 70 92 66 L68 66 C66 70 62 74 54 72 Z" fill="#2A1C3E" stroke="#1F1D24" stroke-width="3"/>
          <ellipse cx="80" cy="54" rx="16" ry="15" fill="#EA9AE0" stroke="#1F1D24" stroke-width="2.8"/>
          <!-- Hair bangs -->
          <path d="M64 49 Q72 40 80 47 Q88 40 96 49 Q88 36 80 37 Q72 36 64 49 Z" fill="#2A1C3E"/>
          <!-- Eyes -->
          ${m === 'befriended' || m === 'happy'
            ? `<path d="M70 55 Q74 50 78 55" fill="none" stroke="#1F1D24" stroke-width="2.6" stroke-linecap="round"/>
               <path d="M82 55 Q86 50 90 55" fill="none" stroke="#1F1D24" stroke-width="2.6" stroke-linecap="round"/>
               <path d="M75 62 Q80 66 85 62" fill="none" stroke="#1F1D24" stroke-width="2.4" stroke-linecap="round"/>`
            : `<circle cx="74" cy="54" r="3.4" fill="#1F1D24"/>
               <circle cx="86" cy="54" r="3.4" fill="#1F1D24"/>
               <circle cx="75" cy="53" r="1.4" fill="#FFF176"/>
               <circle cx="87" cy="53" r="1.4" fill="#FFF176"/>
               <path d="M75 62 Q80 65 85 62" fill="none" stroke="#1F1D24" stroke-width="2.2" stroke-linecap="round"/>`
          }
        `,
        `<!-- Die-cut bat wing tips peeking past the circular rim -->
         <path d="M18 66 C8 58 6 70 15 76" fill="#46206E" stroke="#1F1D24" stroke-width="2.8"/>
         <path d="M142 66 C152 58 154 70 145 76" fill="#46206E" stroke="#1F1D24" stroke-width="2.8"/>`,
        mood
      );

    case 'grimlord':
      return stickerFrame(
        id,
        'GRIMLORD',
        (p) => `
          <radialGradient id="${p}_bg" cx="50%" cy="40%" r="72%">
            <stop offset="0%" stop-color="#6A7EA8"/>
            <stop offset="55%" stop-color="#2A355C"/>
            <stop offset="100%" stop-color="#14182C"/>
          </radialGradient>
        `,
        (p, m) => `
          <rect x="10" y="10" width="140" height="140" fill="url(#${p}_bg)"/>
          <!-- Swirling stardust mist -->
          <circle cx="118" cy="40" r="3" fill="#B8D4FF" opacity="0.7"/>
          <circle cx="128" cy="58" r="2" fill="#FFE082" opacity="0.8"/>
          <circle cx="34" cy="108" r="2.5" fill="#B8D4FF" opacity="0.6"/>
          <!-- Dark midnight hooded robe -->
          <path d="M40 124 L52 68 C54 32 106 32 108 68 L122 124 Z" fill="#1D2240" stroke="#1F1D24" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Rib-cage scarf / cloak lapels -->
          <path d="M64 76 L80 96 L96 76" fill="none" stroke="#7B8FC4" stroke-width="4" stroke-linecap="round"/>
          <path d="M70 86 H90 M73 94 H87" stroke="#E8E4DC" stroke-width="3" stroke-linecap="round"/>
          <!-- Deep hood -->
          <path d="M54 58 C54 22 106 22 106 58 C100 66 60 66 54 58 Z" fill="#121629" stroke="#1F1D24" stroke-width="3"/>
          <!-- Cute expressive skull face -->
          <ellipse cx="80" cy="52" rx="17" ry="15" fill="#F4F0E8" stroke="#1F1D24" stroke-width="2.6"/>
          ${m === 'befriended' || m === 'happy'
            ? `<path d="M69 50 Q74 44 78 50" fill="none" stroke="#E04F5F" stroke-width="3" stroke-linecap="round"/>
               <path d="M82 50 Q86 44 91 50" fill="none" stroke="#E04F5F" stroke-width="3" stroke-linecap="round"/>
               <path d="M71 60 Q80 66 89 60" fill="none" stroke="#1F1D24" stroke-width="2.6" stroke-linecap="round"/>`
            : `<ellipse cx="73" cy="50" rx="4.6" ry="5" fill="#781C2E"/>
               <ellipse cx="87" cy="50" rx="4.6" ry="5" fill="#781C2E"/>
               <circle cx="73" cy="50" r="2" fill="#FF8A80"/>
               <circle cx="87" cy="50" r="2" fill="#FF8A80"/>
               <path d="M72 60 H88" stroke="#1F1D24" stroke-width="2.4" stroke-linecap="round"/>
               <line x1="76" y1="58" x2="76" y2="62" stroke="#1F1D24" stroke-width="1.8"/>
               <line x1="80" y1="58" x2="80" y2="62" stroke="#1F1D24" stroke-width="1.8"/>
               <line x1="84" y1="58" x2="84" y2="62" stroke="#1F1D24" stroke-width="1.8"/>`
          }
          <!-- Bone staff topped with tiny cheerful skull (matching top sticker!) -->
          <line x1="34" y1="42" x2="66" y2="96" stroke="#ECE6D8" stroke-width="6.5" stroke-linecap="round"/>
          <line x1="34" y1="42" x2="66" y2="96" stroke="#1F1D24" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="32" cy="40" r="11" fill="#F4F0E8" stroke="#1F1D24" stroke-width="2.8"/>
          <circle cx="29" cy="39" r="2.2" fill="#1F1D24"/>
          <circle cx="36" cy="39" r="2.2" fill="#1F1D24"/>
          <path d="M29 45 H36" stroke="#1F1D24" stroke-width="1.8" stroke-linecap="round"/>
        `,
        '',
        mood
      );

    case 'ink_crown':
    default:
      return stickerFrame(
        'ink_crown',
        'INK CROWN',
        (p) => `
          <radialGradient id="${p}_bg" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stop-color="#FFF7DC"/>
            <stop offset="65%" stop-color="#FFD1DC"/>
            <stop offset="100%" stop-color="#E86F8C"/>
          </radialGradient>
        `,
        (p, m) => `
          <rect x="10" y="10" width="140" height="140" fill="url(#${p}_bg)"/>
          <!-- Rainbow marker burst rays -->
          <g stroke="#F0B429" stroke-width="3" stroke-linecap="round" opacity="0.55">
            <line x1="80" y1="22" x2="80" y2="128"/>
            <line x1="26" y1="76" x2="134" y2="76"/>
            <line x1="42" y1="38" x2="118" y2="114"/>
            <line x1="118" y1="38" x2="42" y2="114"/>
          </g>
          <!-- Mischievous scribbled ink cloud from bottom-left of the original drawing! -->
          <path d="M44 82 C34 64 52 50 70 56 C78 44 102 48 106 64 C124 66 126 92 108 100 C98 112 64 114 54 102 C38 102 36 88 44 82 Z" fill="#1F1D24" stroke="#1F1D24" stroke-width="3"/>
          <path d="M52 72 Q68 62 84 74 T106 86 M58 92 Q78 80 96 96" fill="none" stroke="#444052" stroke-width="2.4" stroke-linecap="round"/>
          <!-- Iconic 3-pointed golden crown! -->
          <polygon points="56,54 52,30 68,42 80,24 92,42 108,30 104,54" fill="#FFD166" stroke="#1F1D24" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="80" cy="44" r="3.5" fill="#E86F8C"/>
          <!-- Big adorable eyes -->
          <circle cx="68" cy="78" r="6.5" fill="#FFFFFF"/>
          <circle cx="92" cy="78" r="6.5" fill="#FFFFFF"/>
          <circle cx="70" cy="78" r="3.2" fill="#1F1D24"/>
          <circle cx="90" cy="78" r="3.2" fill="#1F1D24"/>
          <circle cx="71" cy="76" r="1.3" fill="#FFFFFF"/>
          <circle cx="91" cy="76" r="1.3" fill="#FFFFFF"/>
          <path d="M72 91 Q80 98 88 91" fill="none" stroke="#FFE066" stroke-width="3" stroke-linecap="round"/>
        `,
        '',
        mood
      );
  }
}

/**
 * Helper to convert an SVG string into an Image object for Canvas rendering (Studio & Battle effects).
 */
const stickerImgCache = new Map();

export function getStickerImage(id, mood = 'battle') {
  const key = `${id}_${mood}`;
  if (stickerImgCache.has(key)) return stickerImgCache.get(key);
  const svg = renderStickerSVG(id, mood);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  stickerImgCache.set(key, img);
  return img;
}
