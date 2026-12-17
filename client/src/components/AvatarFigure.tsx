import type { AvatarId } from '@/lib/types';

interface AvatarFigureProps {
  avatar: AvatarId;
  /** false -> animasi dijeda (idle / istirahat). */
  active?: boolean;
  className?: string;
  title?: string;
}

const INK = '#EAE4D9';
const MUTED = '#8E877D';
const ACCENT = '#C88A55';

function Hair({ avatar }: { avatar: AvatarId }) {
  switch (avatar) {
    case 'reading':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="21" r="4.2" fill="#22201D" />
          <path d="M39 36 C39 27 44 25 50 25 C56 25 61 27 61 36" />
          <path d="M41 33 C45 30 55 30 59 33" strokeOpacity="0.65" />
        </g>
      );
    case 'writing':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M38 44 C37 28 43 24 50 24 C57 24 63 28 62 44" />
          <path d="M38 44 L36.5 53 M62 44 L63.5 53" strokeOpacity="0.7" />
        </g>
      );
    case 'coffee':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M39 36 C37 31 40 25 45 25 C47 22 53 22 55 25 C60 25 63 31 61 36" />
        </g>
      );
    case 'design':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M38.5 34 C38.5 25 44 22 50 22 C56 22 61.5 25 61.5 34 Z" fill="#2A2723" />
          <path d="M37.5 34 L62.5 34" stroke={ACCENT} />
          <circle cx="50" cy="20.5" r="1.6" stroke={ACCENT} />
        </g>
      );
    default:
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M39 35 C39 26 44 24 50 24 C56 24 61 26 61 35" />
          <path d="M40 31 C45 29 55 29 60 31" strokeOpacity="0.55" />
        </g>
      );
  }
}

function Prop({ avatar }: { avatar: AvatarId }) {
  switch (avatar) {
    case 'typing':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Minimalist laptop back */}
          <rect x="33" y="61" width="34" height="19" rx="2.5" fill="#1A1917" />
          <circle cx="50" cy="70.5" r="1.4" fill={ACCENT} stroke="none" />
          {/* Hands gently typing */}
          <circle className="av-type-l" cx="29" cy="78" r="2.6" fill="#22201D" />
          <circle className="av-type-r" cx="71" cy="78" r="2.6" fill="#22201D" />
        </g>
      );
    case 'reading':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Open book */}
          <path d="M50 63 L33 59.5 L33 77 L50 80 L67 77 L67 59.5 Z" fill="#1A1917" />
          <path d="M50 63 L50 80" />
          <path d="M37 64.5 L46 66.2 M37 69 L46 70.7 M54 66.2 L63 64.5 M54 70.7 L63 69" stroke={MUTED} strokeWidth="1.1" />
          <path className="av-page" d="M50 63 L65 60 L65 76.5 L50 79.5 Z" fill="#22201D" stroke={ACCENT} strokeWidth="1.1" />
          <circle cx="32" cy="72" r="2.5" fill="#22201D" />
          <circle cx="68" cy="72" r="2.5" fill="#22201D" />
        </g>
      );
    case 'writing':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Notebook sheet */}
          <path d="M34 73 L66 71.5 L67.5 80 L32.5 80.5 Z" fill="#1A1917" />
          <path d="M38 76 L58 75" stroke={MUTED} strokeWidth="1.1" />
          <circle cx="37" cy="78" r="2.5" fill="#22201D" />
          <g className="av-write">
            <path d="M53 76 L60 66" stroke={ACCENT} strokeWidth="1.6" />
            <circle cx="53" cy="76.5" r="2.5" fill="#22201D" />
          </g>
        </g>
      );
    case 'music':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Small closed journal */}
          <rect x="38" y="74" width="24" height="6" rx="1.5" fill="#1A1917" />
          <circle cx="37" cy="77.5" r="2.5" fill="#22201D" />
          <circle cx="63" cy="77.5" r="2.5" fill="#22201D" />
          {/* Minimalist thin-stroke musical eighth note (no emoji) */}
          <g className="av-note" stroke={ACCENT} strokeWidth="1.3">
            <path d="M71 33 L71 25 L76 23.5 L76 31" />
            <circle cx="69.5" cy="33" r="1.4" />
            <circle cx="74.5" cy="31" r="1.4" />
          </g>
        </g>
      );
    case 'coffee':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="36" cy="78" r="2.5" fill="#22201D" />
          {/* Ceramic mug + whisper steam */}
          <path className="av-steam" d="M60 61 C59 58.5 61.5 56.5 60 54" stroke={ACCENT} strokeWidth="1.2" />
          <path className="av-steam av-steam-2" d="M64.5 61 C63.5 58.5 66 56.5 64.5 54" stroke={MUTED} strokeWidth="1.2" />
          <rect x="57" y="65" width="11" height="13" rx="2" fill="#1A1917" />
          <path d="M68 68.5 C71.5 68.5 71.5 74 68 74" />
          <circle cx="57" cy="76.5" r="2.5" fill="#22201D" />
        </g>
      );
    case 'design':
      return (
        <g stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Drawing tablet */}
          <path d="M33 72 L67 70.5 L68.5 80 L31.5 80.5 Z" fill="#1A1917" />
          <path d="M39 76.5 C44 73.5 49 77.5 55 74.5" stroke={ACCENT} strokeWidth="1.2" />
          <circle cx="36" cy="78" r="2.5" fill="#22201D" />
          <g className="av-draw">
            <path d="M55 76 L62 66.5" stroke={INK} strokeWidth="1.5" />
            <circle cx="55" cy="76.5" r="2.5" fill="#22201D" />
          </g>
        </g>
      );
  }
}

/**
 * Avatar SVG monokrom/duotone minimalis (#EAE4D9 garis tipis di atas lingkaran lembut #22201D).
 */
export default function AvatarFigure({ avatar, active = true, className = '', title }: AvatarFigureProps) {
  const lookingDown = avatar === 'reading' || avatar === 'writing' || avatar === 'design';
  const eyeY = lookingDown ? 40 : 38.5;

  return (
    <div className={`av ${active ? '' : 'av-paused'} ${className}`}>
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label={title ?? avatar}
        className="h-full w-full overflow-visible"
      >
        {title ? <title>{title}</title> : null}

        {/* Soft warm circular backdrop */}
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="#22201D"
          stroke="rgba(235, 228, 216, 0.09)"
          strokeWidth="1"
        />

        <g className="av-breathe">
          {/* Shoulders / silhouette */}
          <path
            d="M27 80 C27 60 36 52 50 52 C64 52 73 60 73 80"
            fill="#1A1917"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Head */}
          <g className={avatar === 'music' ? 'av-bob' : undefined}>
            <circle cx="50" cy="37" r="11.5" fill="#22201D" stroke={INK} strokeWidth="1.5" />
            <Hair avatar={avatar} />

            {/* Quiet eyes */}
            <circle cx="46" cy={eyeY} r="1.05" fill={INK} />
            <circle cx="54" cy={eyeY} r="1.05" fill={INK} />

            {/* Minimalist glasses for typing */}
            {avatar === 'typing' && (
              <g fill="none" stroke={MUTED} strokeWidth="1.1">
                <circle cx="46" cy="38.5" r="3" />
                <circle cx="54" cy="38.5" r="3" />
                <path d="M49 38.5 L51 38.5" />
              </g>
            )}

            {/* Minimalist headphones for music */}
            {avatar === 'music' && (
              <g fill="none" stroke={ACCENT} strokeWidth="1.5" strokeLinecap="round">
                <path d="M37 37 C37 22 63 22 63 37" />
                <rect x="34.5" y="34.5" width="4" height="7.5" rx="2" fill="#22201D" />
                <rect x="61.5" y="34.5" width="4" height="7.5" rx="2" fill="#22201D" />
              </g>
            )}
          </g>
        </g>

        {/* Hairline desk surface */}
        <line x1="16" y1="80" x2="84" y2="80" stroke="rgba(235, 228, 216, 0.2)" strokeWidth="1.2" strokeLinecap="round" />

        <Prop avatar={avatar} />
      </svg>
    </div>
  );
}
