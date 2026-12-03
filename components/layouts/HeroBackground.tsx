"use client";

import React from "react";

export function HeroBackground(): React.ReactElement {
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 810"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: "100%", height: "100%", position: "absolute", inset: 0 }}
      >
        <defs>
          {/* Sky - ITS Blue Theme */}
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#003F88" />
            <stop offset="35%" stopColor="#005BAC" />
            <stop offset="65%" stopColor="#4FA3FF" />
            <stop offset="100%" stopColor="#E8F0FE" />
          </linearGradient>

          <radialGradient id="sunGlow" cx="80%" cy="10%" r="35%">
            <stop offset="0%" stopColor="#FFE08A" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#FFF4C0" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFF4C0" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="whiteOverlay" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="30%" stopColor="#ffffff" stopOpacity="0.80" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="75%" stopColor="#ffffff" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="fogBottom" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8F0FE" stopOpacity="0" />
            <stop offset="60%" stopColor="#E8F0FE" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#E8F0FE" stopOpacity="0.8" />
          </linearGradient>

          {/* Building Gradients */}
          <linearGradient id="bldgMain" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8EEF4" />
            <stop offset="40%" stopColor="#D5DDE5" />
            <stop offset="100%" stopColor="#B0BCC8" />
          </linearGradient>
          <linearGradient id="bldgSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9BA8B5" />
            <stop offset="100%" stopColor="#7A8794" />
          </linearGradient>
          <linearGradient id="bldgDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7A8794" />
            <stop offset="100%" stopColor="#5A6774" />
          </linearGradient>

          {/* ITS Glass */}
          <linearGradient id="glassBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#003F88" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#005BAC" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#4FA3FF" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="glassReflect" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          {/* Road */}
          <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6B7280" />
            <stop offset="100%" stopColor="#4B5563" />
          </linearGradient>

          {/* Bus ITS */}
          <linearGradient id="busBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#003F88" />
            <stop offset="50%" stopColor="#005BAC" />
            <stop offset="100%" stopColor="#002B5E" />
          </linearGradient>
          <linearGradient id="busStripe" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#C9A84C" />
            <stop offset="50%" stopColor="#F5D76E" />
            <stop offset="100%" stopColor="#C9A84C" />
          </linearGradient>
          <linearGradient id="busGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A8D8F0" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#4FA3FF" stopOpacity="0.7" />
          </linearGradient>

          {/* Filters */}
          <filter id="blur1"><feGaussianBlur stdDeviation="1.5" /></filter>
          <filter id="blur2"><feGaussianBlur stdDeviation="3" /></filter>
          <filter id="softBlur"><feGaussianBlur stdDeviation="0.8" /></filter>
          <filter id="shadow"><feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="#000" floodOpacity="0.15" /></filter>
          <filter id="shadowLight"><feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#000" floodOpacity="0.1" /></filter>
        </defs>

        {/* Sky */}
        <rect width="1440" height="810" fill="url(#sky)" />
        <rect width="1440" height="810" fill="url(#sunGlow)" />

        {/* Clouds */}
        <g opacity="0.12" fill="#FFFFFF">
          <ellipse cx="150" cy="90" rx="140" ry="35" />
          <ellipse cx="200" cy="78" rx="90" ry="28" />
          <ellipse cx="100" cy="102" rx="70" ry="22" />
          <ellipse cx="750" cy="60" rx="170" ry="40" />
          <ellipse cx="820" cy="45" rx="110" ry="30" />
          <ellipse cx="680" cy="75" rx="80" ry="25" />
          <ellipse cx="1150" cy="110" rx="120" ry="30" />
          <ellipse cx="1210" cy="98" rx="80" ry="24" />
        </g>

        {/* Background Trees */}
        <g filter="url(#blur2)" opacity="0.25">
          <ellipse cx="180" cy="530" rx="130" ry="85" fill="#1A4A1A" />
          <ellipse cx="330" cy="510" rx="110" ry="75" fill="#2A5A2A" />
          <ellipse cx="580" cy="520" rx="140" ry="90" fill="#1A4A1A" />
          <ellipse cx="730" cy="500" rx="100" ry="65" fill="#2A5A2A" />
          <ellipse cx="880" cy="510" rx="120" ry="80" fill="#1A4A1A" />
          <ellipse cx="1080" cy="500" rx="110" ry="70" fill="#2A5A2A" />
          <ellipse cx="1280" cy="515" rx="130" ry="85" fill="#1A4A1A" />
        </g>

        {/* ============================================
            GEDUNG REKTORAT ITS - REALISTIC DESIGN
        ============================================ */}
        <g opacity="0.97" filter="url(#shadow)">
          {/* Main Tower */}
          <rect x="740" y="50" width="360" height="640" fill="url(#bldgMain)" rx="2" />
          
          {/* Side Wings */}
          <rect x="700" y="120" width="40" height="570" fill="url(#bldgSide)" rx="2" />
          <rect x="1100" y="120" width="40" height="570" fill="url(#bldgSide)" rx="2" />
          
          {/* Atap Melengkung - Ciri khas ITS */}
          <path d="M740 50 Q920 10 1100 50 L1100 70 L740 70 Z" fill="#003F88" />
          <path d="M740 70 Q920 30 1100 70 L1100 75 L740 75 Z" fill="#C9A84C" opacity="0.5" />
          
          {/* Menara Puncak */}
          <rect x="905" y="20" width="30" height="35" fill="#003F88" rx="2" />
          <rect x="910" y="10" width="20" height="15" fill="#002B5E" rx="1" />
          <polygon points="920,0 910,12 930,12" fill="#C9A84C" />
          <circle cx="920" cy="8" r="5" fill="#F5D76E" />
          <circle cx="920" cy="8" r="2" fill="#FFFFFF" />

          {/* Top Accent */}
          <rect x="740" y="50" width="360" height="18" fill="#003F88" rx="2" />
          <rect x="740" y="68" width="360" height="4" fill="#C9A84C" opacity="0.6" />

          {/* Floor Lines */}
          {[130, 210, 290, 370, 450, 530, 610].map((y) => (
            <line
              key={`fl-${y}`}
              x1="700" y1={y} x2="1140" y2={y}
              stroke="#9BA8B5" strokeWidth="1.2" opacity="0.35"
            />
          ))}

          {/* Vertical Columns */}
          {[820, 900, 980].map((x) => (
            <line
              key={`vc-${x}`}
              x1={x} y1="90" x2={x} y2="690"
              stroke="#9BA8B5" strokeWidth="1" opacity="0.25"
            />
          ))}

          {/* Glass Panels with ITS Blue */}
          {[100, 180, 260, 340, 420, 500, 580].map((y, floorIdx) =>
            [770, 850, 930, 1010].map((x, bayIdx) => (
              <g key={`glass-${floorIdx}-${bayIdx}`}>
                <rect
                  x={x} y={y} width={65} height={58}
                  fill="url(#glassBlue)" rx="2"
                  opacity={0.85 - floorIdx * 0.035}
                />
                <rect
                  x={x} y={y} width={65} height={58}
                  fill="url(#glassReflect)" rx="2" opacity="0.3"
                />
                <line
                  x1={x + 8} y1={y + 29} x2={x + 57} y2={y + 29}
                  stroke="#ffffff" strokeWidth="0.5" opacity="0.15"
                />
                <line
                  x1={x + 32} y1={y + 8} x2={x + 32} y2={y + 50}
                  stroke="#ffffff" strokeWidth="0.5" opacity="0.15"
                />
              </g>
            ))
          )}

          {/* ITS LOGO */}
          <rect x="810" y="570" width="220" height="90" rx="8" fill="#003F88" opacity="0.95" />
          <rect x="815" y="575" width="210" height="80" rx="6" fill="#002B5E" />
          <text x="920" y="608" textAnchor="middle" fill="#FFFFFF" fontSize="32" fontWeight="bold" fontFamily="Arial, sans-serif" letterSpacing="3">
            ITS
          </text>
          <text x="920" y="632" textAnchor="middle" fill="#C9A84C" fontSize="12" fontWeight="bold" fontFamily="Arial, sans-serif" letterSpacing="2">
            SEPULUH NOPEMBER
          </text>
          <text x="920" y="648" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontFamily="Arial, sans-serif" opacity="0.4" letterSpacing="1">
            SURABAYA
          </text>

          {/* Main Entrance */}
          <rect x="840" y="630" width="160" height="60" rx="4" fill="#001833" />
          <rect x="860" y="650" width="120" height="40" rx="3" fill="#003F88" />
          <rect x="890" y="658" width="60" height="32" rx="2" fill="#005BAC" opacity="0.4" />
          <rect x="885" y="650" width="70" height="4" fill="#C9A84C" opacity="0.7" />
          <rect x="895" y="660" width="20" height="28" rx="1" fill="#4FA3FF" opacity="0.3" />
          <rect x="925" y="660" width="20" height="28" rx="1" fill="#4FA3FF" opacity="0.3" />
          <rect x="840" y="630" width="8" height="60" fill="#7A8794" />
          <rect x="992" y="630" width="8" height="60" fill="#7A8794" />

          {/* Plaza */}
          <rect x="700" y="690" width="440" height="120" fill="#C8D0CC" />
          <rect x="700" y="690" width="440" height="10" fill="#A0A8A4" />
          
          {[730, 790, 850, 910, 970, 1030, 1090].map((x) => (
            <line
              key={`tile-v-${x}`}
              x1={x} y1="700" x2={x} y2="810"
              stroke="#B0B8B4" strokeWidth="1" opacity="0.35"
            />
          ))}
          {[730, 770, 810].map((y) => (
            <line
              key={`tile-h-${y}`}
              x1="700" y1={y} x2="1140" y2={y}
              stroke="#B0B8B4" strokeWidth="1" opacity="0.25"
            />
          ))}
        </g>

        {/* BMA Building */}
        <g opacity="0.94" filter="url(#shadowLight)">
          <rect x="1120" y="170" width="280" height="520" fill="url(#bldgMain)" rx="3" />
          <rect x="1120" y="170" width="30" height="520" fill="url(#bldgSide)" rx="2" />
          <rect x="1370" y="170" width="30" height="520" fill="url(#bldgSide)" rx="2" />
          <rect x="1120" y="170" width="280" height="18" fill="#003F88" rx="2" />
          <rect x="1120" y="188" width="280" height="3" fill="#C9A84C" opacity="0.5" />

          <rect x="1155" y="590" width="210" height="75" rx="6" fill="#003F88" opacity="0.9" />
          <rect x="1160" y="595" width="200" height="65" rx="4" fill="#002B5E" />
          <text x="1260" y="622" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="bold" fontFamily="Arial, sans-serif" letterSpacing="3">
            BMA
          </text>
          <text x="1260" y="642" textAnchor="middle" fill="#C9A84C" fontSize="9" fontFamily="Arial, sans-serif" letterSpacing="1">
            BIRO MANAJEMEN ASET
          </text>

          {[210, 290, 370, 450, 530].map((y, floorIdx) =>
            [1155, 1235, 1315].map((x, bayIdx) => (
              <rect
                key={`bma-glass-${floorIdx}-${bayIdx}`}
                x={x} y={y} width={65} height={55}
                fill="url(#glassBlue)" rx="2"
                opacity={0.8 - floorIdx * 0.035}
              />
            ))
          )}

          <rect x="1205" y="630" width="110" height="60" rx="4" fill="#001833" />
          <rect x="1220" y="645" width="80" height="45" rx="3" fill="#003F88" />
          <rect x="1245" y="655" width="30" height="35" rx="2" fill="#005BAC" opacity="0.4" />
          <rect x="1240" y="647" width="40" height="3" fill="#C9A84C" opacity="0.6" />
        </g>

        {/* Admin Building */}
        <g opacity="0.92" filter="url(#shadowLight)">
          <rect x="280" y="250" width="360" height="440" fill="url(#bldgMain)" rx="3" />
          <rect x="280" y="250" width="35" height="440" fill="url(#bldgSide)" rx="2" />
          <rect x="605" y="250" width="35" height="440" fill="url(#bldgSide)" rx="2" />
          <rect x="280" y="250" width="360" height="14" fill="#003F88" rx="2" />

          {[280, 360, 440, 520, 600].map((y, floorIdx) =>
            [320, 410, 500].map((x, bayIdx) => (
              <rect
                key={`adm-glass-${floorIdx}-${bayIdx}`}
                x={x} y={y} width={75} height={60}
                fill="url(#glassBlue)" rx="2"
                opacity={0.8 - floorIdx * 0.035}
              />
            ))
          )}

          <rect x="400" y="635" width="100" height="55" rx="3" fill="#001833" />
          <rect x="420" y="650" width="60" height="40" rx="2" fill="#003F88" />
        </g>

        {/* Trees */}
        <g filter="url(#softBlur)">
          {/* Left cluster */}
          <rect x="260" y="650" width="16" height="80" fill="#5A4A2A" />
          <ellipse cx="268" cy="620" rx="50" ry="55" fill="#2A5A2A" />
          <ellipse cx="268" cy="605" rx="38" ry="42" fill="#3A6A3A" />
          <ellipse cx="268" cy="595" rx="25" ry="30" fill="#4A7A4A" opacity="0.6" />
          
          <rect x="240" y="670" width="12" height="60" fill="#5A4A2A" />
          <ellipse cx="246" cy="650" rx="32" ry="38" fill="#1A4A1A" />

          {/* Center cluster */}
          <rect x="640" y="660" width="14" height="70" fill="#5A4A2A" />
          <ellipse cx="647" cy="635" rx="38" ry="42" fill="#3A6A3A" />
          <ellipse cx="647" cy="625" rx="28" ry="32" fill="#4A7A4A" />

          <rect x="665" y="670" width="10" height="60" fill="#5A4A2A" />
          <ellipse cx="670" cy="650" rx="28" ry="32" fill="#2A5A2A" />

          {/* Right cluster */}
          <rect x="1390" y="640" width="14" height="70" fill="#5A4A2A" />
          <ellipse cx="1397" cy="615" rx="42" ry="48" fill="#2A5A2A" />
          <ellipse cx="1397" cy="600" rx="32" ry="36" fill="#3A6A3A" />

          <rect x="1410" y="650" width="12" height="60" fill="#5A4A2A" />
          <ellipse cx="1416" cy="630" rx="32" ry="38" fill="#1A4A1A" />
          
          {/* Palm trees in front of rectorate */}
          <rect x="770" y="680" width="6" height="40" fill="#6B5B3A" />
          <ellipse cx="773" cy="675" rx="18" ry="22" fill="#2A5A2A" opacity="0.8" />
          <rect x="1110" y="680" width="6" height="40" fill="#6B5B3A" />
          <ellipse cx="1113" cy="675" rx="18" ry="22" fill="#2A5A2A" opacity="0.8" />
        </g>

        {/* Road */}
        <rect x="180" y="720" width="1120" height="90" fill="url(#road)" />
        <rect x="180" y="720" width="1120" height="6" fill="#8A9298" />
        
        <line
          x1="180" y1="765" x2="1300" y2="765"
          stroke="#C9A84C" strokeWidth="4" opacity="0.5" strokeDasharray="50,25"
        />

        {/* Zebra Crossing */}
        {[650, 665, 680, 695, 710, 725, 740, 755].map((x) => (
          <rect
            key={`zebra-${x}`}
            x={x} y="725" width="8" height="42"
            fill="#FFFFFF" opacity="0.85"
          />
        ))}

        {/* Street Lamps */}
        <g opacity="0.8">
          <rect x="620" y="720" width="4" height="30" fill="#555" />
          <ellipse cx="622" cy="718" rx="12" ry="4" fill="#C9A84C" opacity="0.6" />
          <circle cx="622" cy="716" r="4" fill="#F5D76E" opacity="0.5" />
          
          <rect x="780" y="720" width="4" height="30" fill="#555" />
          <ellipse cx="782" cy="718" rx="12" ry="4" fill="#C9A84C" opacity="0.6" />
          <circle cx="782" cy="716" r="4" fill="#F5D76E" opacity="0.5" />
        </g>

        {/* ============================================
            BUS ITS
        ============================================ */}
        
        <ellipse cx="450" cy="795" rx="300" ry="14" fill="#001830" opacity="0.25" />

        <g transform="translate(40, 560)">
          {/* Rear Section */}
          <rect x="470" y="130" width="28" height="55" rx="4" fill="#001833" />
          <rect x="473" y="135" width="8" height="12" rx="2" fill="#C9A84C" opacity="0.85" />
          <rect x="473" y="155" width="8" height="12" rx="2" fill="#EF4444" opacity="0.85" />
          <path d="M458 185 Q490 175 515 180 L515 210 Q490 205 458 210 Z" fill="#001833" />

          {/* Main Body */}
          <rect x="40" y="90" width="450" height="145" rx="14" fill="url(#busBody)" />

          {/* Gold Stripe */}
          <rect x="40" y="138" width="450" height="14" fill="url(#busStripe)" opacity="0.95" />
          <rect x="40" y="152" width="450" height="2" fill="#FFFFFF" opacity="0.2" />
          <rect x="40" y="160" width="450" height="2" fill="#FFFFFF" opacity="0.1" />

          {/* ITS Text */}
          <text x="260" y="195" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="bold" fontFamily="Arial, sans-serif" opacity="0.98" letterSpacing="3">
            ITS
          </text>
          <text x="260" y="213" textAnchor="middle" fill="#F5D76E" fontSize="12" fontWeight="bold" fontFamily="Arial, sans-serif" opacity="0.95" letterSpacing="1">
            SEPULUH NOPEMBER
          </text>

          {/* Roof */}
          <path
            d="M80 90 L380 90 Q415 90 428 78 L398 38 Q368 14 300 12 L180 12 Q120 14 88 38 L48 78 Q48 90 80 90 Z"
            fill="#002B5E"
          />

          {/* AC Units */}
          <rect x="120" y="8" width="80" height="14" rx="3" fill="#003F88" opacity="0.85" />
          <rect x="250" y="8" width="70" height="14" rx="3" fill="#003F88" opacity="0.85" />
          <rect x="100" y="4" width="250" height="3" rx="1.5" fill="#001833" opacity="0.4" />

          {/* Windows */}
          {[
            { x: 55, w: 72 },
            { x: 137, w: 72 },
            { x: 219, w: 72 },
            { x: 301, w: 72 },
            { x: 383, w: 55 },
          ].map(({ x, w }, i) => (
            <g key={`win-${i}`}>
              <rect x={x} y="40" width={w} height="58" rx="5" fill="url(#busGlass)" />
              <rect x={x} y="40" width={w} height="58" rx="5" fill="url(#glassReflect)" opacity="0.35" />
              <rect x={x + 6} y="44" width={w - 12} height="7" rx="2.5" fill="#FFFFFF" opacity="0.2" />
              <line
                x1={x + w / 2} y1="40" x2={x + w / 2} y2="98"
                stroke="#FFFFFF" strokeWidth="0.5" opacity="0.15"
              />
            </g>
          ))}

          {/* Windshield */}
          <path d="M34 85 L56 38 L52 34 L28 80 Z" fill="url(#busGlass)" opacity="0.98" />
          <path d="M28 80 L52 34 L56 38 L34 85 Z" fill="url(#glassReflect)" opacity="0.5" />
          <rect x="44" y="34" width="6" height="52" rx="2" fill="#001833" />
          <line x1="36" y1="82" x2="52" y2="58" stroke="#555" strokeWidth="1.5" opacity="0.5" />
          <line x1="46" y1="82" x2="58" y2="58" stroke="#555" strokeWidth="1.5" opacity="0.5" />

          {/* Door */}
          <rect x="205" y="88" width="60" height="65" rx="4" fill="#002B5E" />
          <rect x="211" y="94" width="22" height="55" rx="3" fill="#003F88" opacity="0.8" />
          <rect x="237" y="94" width="22" height="55" rx="3" fill="#003F88" opacity="0.8" />
          <rect x="209" y="118" width="5" height="18" rx="2" fill="#C9A84C" opacity="0.9" />
          <rect x="256" y="118" width="5" height="18" rx="2" fill="#C9A84C" opacity="0.9" />

          {/* Body Panel Lines */}
          {[125, 205, 285, 365].map((x) => (
            <line
              key={`panel-${x}`}
              x1={x} y1="90" x2={x} y2="235"
              stroke="#001833" strokeWidth="1.5" opacity="0.25"
            />
          ))}

          {/* Underbody */}
          <rect x="45" y="233" width="440" height="16" rx="4" fill="#001833" />

          {/* Front Bumper */}
          <path d="M20 190 Q12 195 12 225 L40 225 L40 190 Z" fill="#001833" />
          <rect x="12" y="225" width="30" height="10" rx="3" fill="#001833" />
          
          {/* Front Grille */}
          <rect x="16" y="195" width="22" height="22" rx="3" fill="#0A1A2A" />
          {[200, 208, 216].map((y) => (
            <line key={`grill-${y}`} x1="16" y1={y} x2="38" y2={y} stroke="#003F88" strokeWidth="2" />
          ))}

          {/* Headlights */}
          <rect x="18" y="165" width="24" height="24" rx="4" fill="#D4EAF8" opacity="0.98" />
          <rect x="18" y="165" width="24" height="24" rx="4" fill="url(#glassReflect)" opacity="0.5" />
          <circle cx="30" cy="177" r="8" fill="#FFFFFF" opacity="0.5" />
          <circle cx="30" cy="177" r="3.5" fill="#FFFFFF" opacity="0.9" />
          
          {/* Turn Signals */}
          <rect x="20" y="192" width="14" height="8" rx="2" fill="#C9A84C" opacity="0.95" />
          <rect x="20" y="204" width="14" height="8" rx="2" fill="#EF4444" opacity="0.9" />

          {/* Side Mirrors */}
          <rect x="22" y="64" width="22" height="16" rx="3" fill="#001833" />
          <rect x="24" y="66" width="18" height="12" rx="2.5" fill="#4FA3FF" opacity="0.8" />

          {/* Wheels */}
          {[88, 435].map((cx, idx) => (
            <g key={`wheel-${idx}`}>
              <circle cx={cx} cy="252" r="44" fill="#0A0A0A" />
              <circle cx={cx} cy="252" r="36" fill="#1A1A1A" />
              <circle cx={cx} cy="252" r="26" fill="#333333" opacity="0.5" />
              <circle cx={cx} cy="252" r="14" fill="#555555" opacity="0.6" />
              <circle cx={cx} cy="252" r="7" fill="#777777" opacity="0.7" />
              <line x1={cx} y1="224" x2={cx} y2="280" stroke="#666" strokeWidth="3.5" opacity="0.6" />
              <line x1={cx - 26} y1="252" x2={cx + 26} y2="252" stroke="#666" strokeWidth="3.5" opacity="0.6" />
              <line x1={cx - 18} y1={252 - 18} x2={cx + 18} y2={252 + 18} stroke="#666" strokeWidth="2.5" opacity="0.5" />
              <line x1={cx + 18} y1={252 - 18} x2={cx - 18} y2={252 + 18} stroke="#666" strokeWidth="2.5" opacity="0.5" />
              <circle cx={cx - 7} cy={252 - 7} r="7" fill="#999" opacity="0.12" />
            </g>
          ))}

          {/* Exhaust Pipe */}
          <rect x="448" y="242" width="24" height="8" rx="3" fill="#444" />
          <ellipse cx="472" cy="246" rx="7" ry="4.5" fill="#555" />
        </g>

        {/* White Overlay */}
        <rect width="1440" height="810" fill="url(#whiteOverlay)" />

        {/* Bottom Fog */}
        <rect x="0" y="620" width="1440" height="190" fill="url(#fogBottom)" />

        {/* ITS Blue Accent */}
        <rect x="0" y="806" width="1440" height="4" fill="#003F88" opacity="0.9" />
      </svg>
    </div>
  );
}

export default HeroBackground;