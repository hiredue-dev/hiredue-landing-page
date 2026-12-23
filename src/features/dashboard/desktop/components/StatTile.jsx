"use client";

// Headline number + label, used for the summary row on the Jobs and Job Posts
// pages. Shared so the two rows can't drift apart.
import AnimatedNumber from './AnimatedNumber.jsx';

// Named tints rather than raw hex at each call site, so a new tile picks from
// the same set instead of inventing a colour.
const TILE_TINTS = {
  blue: { accent: 'var(--hd-blue-600)', bg: 'var(--hd-blue-50)' },
  amber: { accent: 'var(--hd-yellow-600)', bg: 'var(--hd-yellow-100)' },
  green: { accent: 'var(--hd-green-600)', bg: 'var(--hd-green-100)' },
  purple: { accent: 'var(--hd-purple-600)', bg: 'var(--hd-purple-100)' },
};

const StatTile = ({ icon: Icon, label, value, tint = 'blue' }) => {
  const { accent, bg } = TILE_TINTS[tint] || TILE_TINTS.blue;

  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        alignItems: 'center',
        gap: '0.875rem',
        padding: '1.125rem 1.25rem',
        backgroundColor: 'var(--hd-white)',
        border: '0.07325rem solid var(--hd-gray-200)',
        borderRadius: 'var(--radius-lg)',
      }}
    >
      <div
        style={{
          width: '2.75rem',
          height: '2.75rem',
          flexShrink: 0,
          borderRadius: 'var(--radius-lg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg,
          color: accent,
        }}
      >
        {Icon && <Icon size={22} />}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--hd-slate-900)', lineHeight: 1.1 }}>
          <AnimatedNumber value={value} />
        </div>
        <div
          style={{
            fontSize: '0.82rem',
            color: 'var(--hd-slate-500)',
            fontWeight: 500,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </div>
      </div>
    </div>
  );
};

export default StatTile;
