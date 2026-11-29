import React from 'react';

interface DestinationArtworkProps {
  variant: 'uk' | 'new-zealand' | 'cyprus' | 'turkey' | 'kyrgyzstan' | 'visa';
  className?: string;
}

export const DestinationArtwork: React.FC<DestinationArtworkProps> = ({
  variant,
  className = '',
}) => {
  switch (variant) {
    case 'uk':
      return (
        <svg
          viewBox="0 0 640 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-full ${className}`}
          aria-hidden="true"
        >
          <rect width="640" height="420" fill="#081730" />
          <circle cx="510" cy="96" r="54" fill="#F5C808" fillOpacity="0.14" />
          <circle cx="510" cy="96" r="28" fill="#F5C808" fillOpacity="0.9" />
          {/* Architectural Horizon & Thames Water Lines */}
          <path d="M0 326H640" stroke="#1E3A66" strokeWidth="2" />
          <path d="M40 354H280" stroke="#1E3A66" strokeWidth="1.5" strokeDasharray="6 6" />
          <path d="M340 354H600" stroke="#1E3A66" strokeWidth="1.5" strokeDasharray="6 6" />
          {/* Elizabeth Tower Silhouette */}
          <rect x="136" y="138" width="56" height="188" fill="#0F264A" stroke="#2D4F85" strokeWidth="2" />
          <polygon points="164,64 134,138 194,138" fill="#132F5B" stroke="#F5C808" strokeWidth="2" />
          <line x1="164" y1="42" x2="164" y2="64" stroke="#F5C808" strokeWidth="2.5" />
          <circle cx="164" cy="176" r="18" fill="#081730" stroke="#F5C808" strokeWidth="2.5" />
          <line x1="164" y1="176" x2="164" y2="164" stroke="#F5C808" strokeWidth="2" />
          <line x1="164" y1="176" x2="173" y2="176" stroke="#F5C808" strokeWidth="2" />
          {/* Tower Bridge Spans */}
          <rect x="268" y="176" width="38" height="150" fill="#0F264A" stroke="#2D4F85" strokeWidth="2" />
          <rect x="430" y="176" width="38" height="150" fill="#0F264A" stroke="#2D4F85" strokeWidth="2" />
          <polygon points="287,140 264,176 310,176" fill="#132F5B" stroke="#2D4F85" strokeWidth="2" />
          <polygon points="449,140 426,176 472,176" fill="#132F5B" stroke="#2D4F85" strokeWidth="2" />
          <rect x="306" y="210" width="124" height="14" fill="#132F5B" stroke="#F5C808" strokeWidth="1.5" />
          <path d="M192 276 Q230 220 268 276" stroke="#2D4F85" strokeWidth="2" fill="none" />
          <path d="M468 276 Q518 220 568 276" stroke="#2D4F85" strokeWidth="2" fill="none" />
          <text x="48" y="68" fill="#94A3B8" fontSize="13" fontWeight="600" letterSpacing="2">
            UNITED KINGDOM · LONDON &amp; MIDLANDS
          </text>
        </svg>
      );

    case 'new-zealand':
      return (
        <svg
          viewBox="0 0 640 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-full ${className}`}
          aria-hidden="true"
        >
          <rect width="640" height="420" fill="#0B1F3A" />
          {/* Southern Alps Peaks */}
          <polygon points="40,330 185,158 310,330" fill="#102C52" stroke="#2B4F82" strokeWidth="2" />
          <polygon points="210,330 370,124 530,330" fill="#143563" stroke="#36619C" strokeWidth="2" />
          <polygon points="185,158 150,200 182,192 212,206" fill="#E2E8F0" fillOpacity="0.7" />
          <polygon points="370,124 332,174 370,164 408,178" fill="#E2E8F0" fillOpacity="0.8" />
          {/* Auckland Sky Tower Silhouette */}
          <rect x="494" y="130" width="12" height="200" fill="#173D70" stroke="#F5C808" strokeWidth="1.5" />
          <rect x="480" y="156" width="40" height="18" rx="3" fill="#081730" stroke="#F5C808" strokeWidth="2" />
          <line x1="500" y1="68" x2="500" y2="130" stroke="#F5C808" strokeWidth="2.5" />
          {/* Southern Cross Stars */}
          <circle cx="116" cy="112" r="4" fill="#F5C808" />
          <circle cx="148" cy="144" r="3" fill="#F5C808" />
          <circle cx="96" cy="152" r="3" fill="#F5C808" />
          <circle cx="122" cy="186" r="4.5" fill="#F5C808" />
          <path d="M0 330H640" stroke="#2D4F85" strokeWidth="2" />
          <text x="48" y="68" fill="#94A3B8" fontSize="13" fontWeight="600" letterSpacing="2">
            NEW ZEALAND · AUCKLAND &amp; CANTERBURY
          </text>
        </svg>
      );

    case 'cyprus':
      return (
        <svg
          viewBox="0 0 640 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-full ${className}`}
          aria-hidden="true"
        >
          <rect width="640" height="420" fill="#0A1E3B" />
          {/* Mediterranean Sun */}
          <circle cx="320" cy="178" r="88" fill="#F5C808" fillOpacity="0.16" />
          <circle cx="320" cy="178" r="52" fill="#F5C808" />
          {/* Classical Colonnade & Harbor Arch */}
          <path d="M120 320V200C120 156 156 120 200 120H440C484 120 520 156 520 200V320" stroke="#2D528A" strokeWidth="2" />
          <rect x="150" y="210" width="22" height="110" fill="#13315E" stroke="#3A64A3" strokeWidth="1.5" />
          <rect x="230" y="210" width="22" height="110" fill="#13315E" stroke="#3A64A3" strokeWidth="1.5" />
          <rect x="388" y="210" width="22" height="110" fill="#13315E" stroke="#3A64A3" strokeWidth="1.5" />
          <rect x="468" y="210" width="22" height="110" fill="#13315E" stroke="#3A64A3" strokeWidth="1.5" />
          <path d="M60 320H580" stroke="#F5C808" strokeWidth="2" />
          <path d="M110 348H530" stroke="#2D528A" strokeWidth="1.5" />
          <text x="48" y="68" fill="#94A3B8" fontSize="13" fontWeight="600" letterSpacing="2">
            CYPRUS · NICOSIA &amp; KYRENIA
          </text>
        </svg>
      );

    case 'turkey':
      return (
        <svg
          viewBox="0 0 640 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-full ${className}`}
          aria-hidden="true"
        >
          <rect width="640" height="420" fill="#091A34" />
          {/* Bosphorus Suspension Bridge */}
          <rect x="130" y="138" width="14" height="182" fill="#14325E" stroke="#F5C808" strokeWidth="1.5" />
          <rect x="496" y="138" width="14" height="182" fill="#14325E" stroke="#F5C808" strokeWidth="1.5" />
          <path d="M40 260 Q137 220 320 264 Q503 220 600 260" stroke="#3A64A3" strokeWidth="2.5" fill="none" />
          <line x1="20" y1="264" x2="620" y2="264" stroke="#F5C808" strokeWidth="2" />
          {/* Historic Dome & Galata Silhouette */}
          <path d="M250 320V238C250 198 282 168 320 168C358 168 390 198 390 238V320" fill="#112B52" stroke="#3A64A3" strokeWidth="2" />
          <rect x="304" y="114" width="32" height="54" fill="#112B52" stroke="#2D528A" strokeWidth="1.5" />
          <path d="M0 320H640" stroke="#2D528A" strokeWidth="2" />
          <text x="48" y="68" fill="#94A3B8" fontSize="13" fontWeight="600" letterSpacing="2">
            TURKEY · ISTANBUL &amp; ANKARA
          </text>
        </svg>
      );

    case 'kyrgyzstan':
      return (
        <svg
          viewBox="0 0 640 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-full ${className}`}
          aria-hidden="true"
        >
          <rect width="640" height="420" fill="#081832" />
          {/* Tian Shan Mountain Range */}
          <polygon points="0,330 140,180 270,330" fill="#0F2950" stroke="#2D528A" strokeWidth="2" />
          <polygon points="180,330 330,136 470,330" fill="#133363" stroke="#3D6EB5" strokeWidth="2" />
          <polygon points="370,330 510,174 640,330" fill="#0F2950" stroke="#2D528A" strokeWidth="2" />
          {/* Medical & Academic Emblem Ring */}
          <circle cx="330" cy="238" r="44" fill="#081832" stroke="#F5C808" strokeWidth="2.5" />
          <rect x="323" y="216" width="14" height="44" rx="2" fill="#F5C808" />
          <rect x="308" y="231" width="44" height="14" rx="2" fill="#F5C808" />
          <path d="M0 330H640" stroke="#2D528A" strokeWidth="2" />
          <text x="48" y="68" fill="#94A3B8" fontSize="13" fontWeight="600" letterSpacing="2">
            KYRGYZSTAN · BISHKEK &amp; OSH
          </text>
        </svg>
      );

    case 'visa':
    default:
      return (
        <svg
          viewBox="0 0 640 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-full h-full ${className}`}
          aria-hidden="true"
        >
          <rect width="640" height="420" fill="#081730" />
          {/* Document Dossier Frame */}
          <rect x="132" y="88" width="212" height="260" rx="8" fill="#0F264A" stroke="#2D528A" strokeWidth="2" />
          <rect x="164" y="128" width="148" height="14" rx="2" fill="#F5C808" />
          <rect x="164" y="162" width="120" height="8" rx="2" fill="#3A64A3" />
          <rect x="164" y="184" width="138" height="8" rx="2" fill="#3A64A3" />
          <rect x="164" y="206" width="104" height="8" rx="2" fill="#3A64A3" />
          <rect x="164" y="246" width="148" height="64" rx="4" fill="#081730" stroke="#2D528A" strokeWidth="1.5" />
          {/* Approval Stamp Seal */}
          <circle cx="434" cy="218" r="76" fill="#0F264A" stroke="#F5C808" strokeWidth="3" strokeDasharray="8 6" />
          <circle cx="434" cy="218" r="56" fill="#081730" stroke="#F5C808" strokeWidth="2" />
          <path d="M408 218L426 236L464 198" stroke="#F5C808" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="48" y="56" fill="#94A3B8" fontSize="13" fontWeight="600" letterSpacing="2">
            ADMISSION INN · VISA VERIFICATION DESK
          </text>
        </svg>
      );
  }
};
