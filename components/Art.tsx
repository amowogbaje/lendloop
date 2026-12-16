// Decorative scenes (aria-hidden). A street with a ladder leaning on one house and a wheelbarrow
// on the lawn: the things people lend, drawn into the place they lend them.

export function HeroScene() {
  return (
    <svg className="scene" viewBox="0 0 640 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D6EFDF" />
          <stop offset="1" stopColor="#F7FBF3" />
        </linearGradient>
        <linearGradient id="hs-lawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#49B67F" />
          <stop offset="1" stopColor="#2A8A5F" />
        </linearGradient>
      </defs>
      <rect width="640" height="520" fill="url(#hs-sky)" />
      <circle cx="505" cy="104" r="78" fill="#FFE49C" opacity=".3" />
      <circle cx="505" cy="104" r="46" fill="#FFE49C" />
      <g fill="#fff" opacity=".95">
        <ellipse cx="142" cy="98" rx="62" ry="17" />
        <ellipse cx="184" cy="84" rx="40" ry="19" />
        <ellipse cx="360" cy="58" rx="46" ry="13" />
        <ellipse cx="388" cy="48" rx="28" ry="13" />
      </g>
      <path d="M0 322c92-38 170-26 258 4s176-40 270-26c46 7 86 18 112 30v190H0Z" fill="#BFE5CB" />
      <path d="M0 356c110-26 210-6 320 10s230-16 320-6v166H0Z" fill="#8FD3A8" />

      {/* left house */}
      <rect x="34" y="262" width="178" height="124" rx="6" fill="#FFF3DA" />
      <path d="M22 268 123 188l101 80Z" fill="#0F4D3A" />
      <rect x="60" y="298" width="38" height="40" rx="4" fill="#CFE8F5" />
      <rect x="148" y="298" width="38" height="40" rx="4" fill="#CFE8F5" />
      <rect x="104" y="334" width="34" height="52" rx="4" fill="#136447" />

      {/* middle house, ladder leans on it */}
      <rect x="252" y="236" width="206" height="150" rx="6" fill="#FDE6CB" />
      <path d="M238 244 355 150l117 94Z" fill="#145A41" />
      <rect x="402" y="168" width="22" height="46" rx="3" fill="#0F4D3A" />
      <rect x="282" y="274" width="44" height="46" rx="4" fill="#CFE8F5" />
      <rect x="384" y="274" width="44" height="46" rx="4" fill="#CFE8F5" />
      <rect x="337" y="326" width="38" height="60" rx="5" fill="#1B7F5A" />
      <g stroke="#E9A93B" strokeWidth="5" strokeLinecap="round">
        <path d="M462 392 436 232M492 392 466 232" />
        <path d="M456 358h37M450 322h37M444 286h37M439 252h37" />
      </g>

      {/* right house */}
      <rect x="506" y="276" width="116" height="110" rx="6" fill="#FFF3DA" />
      <path d="M494 282 564 214l70 68Z" fill="#0F4D3A" />
      <rect x="528" y="306" width="30" height="34" rx="4" fill="#CFE8F5" />
      <rect x="574" y="324" width="30" height="62" rx="4" fill="#136447" />

      {/* lawn, trees, wheelbarrow */}
      <path d="M0 384c120-18 240 14 360 2s200-16 280-6v142H0Z" fill="url(#hs-lawn)" />
      <g>
        <rect x="236" y="338" width="8" height="48" fill="#7A5A3A" />
        <circle cx="240" cy="326" r="30" fill="#2E9E6B" />
        <circle cx="222" cy="342" r="20" fill="#35AE79" />
        <circle cx="260" cy="342" r="20" fill="#2A925F" />
      </g>
      <g transform="translate(88 432)">
        <path d="M0 0h96l-14 40H20Z" fill="#22A06B" />
        <path d="M0 0h96" stroke="#157A50" strokeWidth="6" strokeLinecap="round" />
        <path d="M96 4l60 -16M96 14l62 -6" stroke="#0F4D3A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="50" cy="52" r="17" fill="#17352B" />
        <circle cx="50" cy="52" r="7" fill="#9CB8AA" />
        <path d="M24 40 8 70M82 40l14 30" stroke="#0F4D3A" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

// Slim version for the welcome banner.
export function Skyline() {
  return (
    <svg className="skyline" viewBox="0 0 520 150" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      <path d="M0 104c80-22 150-8 230 8s190-26 290-14v52H0Z" fill="#CBEAD5" />
      <rect x="258" y="82" width="86" height="52" rx="4" fill="#FFF3DA" />
      <path d="M249 87 301 43l52 44Z" fill="#0F4D3A" />
      <rect x="270" y="100" width="16" height="16" rx="3" fill="#CFE8F5" />
      <rect x="312" y="108" width="18" height="26" rx="3" fill="#136447" />
      <rect x="360" y="92" width="66" height="42" rx="4" fill="#FDE6CB" />
      <path d="M351 97 393 62l42 35Z" fill="#145A41" />
      <rect x="372" y="104" width="14" height="14" rx="3" fill="#CFE8F5" />
      <rect x="438" y="98" width="60" height="36" rx="4" fill="#FFF3DA" />
      <path d="M429 103 468 72l39 31Z" fill="#0F4D3A" />
      <rect x="474" y="108" width="14" height="26" rx="3" fill="#136447" />
      <path d="M0 128c90-14 180 6 270 0s170-12 250-4v26H0Z" fill="#6CC796" />
      <rect x="232" y="116" width="6" height="26" fill="#7A5A3A" />
      <circle cx="235" cy="108" r="19" fill="#2E9E6B" />
      <circle cx="223" cy="118" r="12" fill="#35AE79" />
    </svg>
  );
}
