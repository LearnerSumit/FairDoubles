// The four sport icons, drawn for this site.
import type { ComponentChildren } from 'preact';
import type { Sport } from '../shared/engine';

const ART: Record<Sport, ComponentChildren> = {
  Padel: (
    <>
      <g transform="rotate(38 24 24)">
      <path d="M15.500 24L22 34h4l6.500-10z" fill="#C94A1B" />
      <path d="M20.500 28L24 32.500 27.500 28z" fill="#7A2A0C" />
      <ellipse cx="24" cy="15" rx="12.500" ry="13.500" fill="#FF7A45" stroke="#C94A1B" stroke-width="2" />
      <circle cx="20" cy="7" r="0.95" fill="#7A2A0C" />
      <circle cx="24" cy="7" r="0.95" fill="#7A2A0C" />
      <circle cx="28" cy="7" r="0.95" fill="#7A2A0C" />
      <circle cx="16" cy="11" r="0.95" fill="#7A2A0C" />
      <circle cx="20" cy="11" r="0.95" fill="#7A2A0C" />
      <circle cx="24" cy="11" r="0.95" fill="#7A2A0C" />
      <circle cx="28" cy="11" r="0.95" fill="#7A2A0C" />
      <circle cx="32" cy="11" r="0.95" fill="#7A2A0C" />
      <circle cx="16" cy="15" r="0.95" fill="#7A2A0C" />
      <circle cx="20" cy="15" r="0.95" fill="#7A2A0C" />
      <circle cx="24" cy="15" r="0.95" fill="#7A2A0C" />
      <circle cx="28" cy="15" r="0.95" fill="#7A2A0C" />
      <circle cx="32" cy="15" r="0.95" fill="#7A2A0C" />
      <circle cx="16" cy="19" r="0.95" fill="#7A2A0C" />
      <circle cx="20" cy="19" r="0.95" fill="#7A2A0C" />
      <circle cx="24" cy="19" r="0.95" fill="#7A2A0C" />
      <circle cx="28" cy="19" r="0.95" fill="#7A2A0C" />
      <circle cx="32" cy="19" r="0.95" fill="#7A2A0C" />
      <circle cx="20" cy="23" r="0.95" fill="#7A2A0C" />
      <circle cx="24" cy="23" r="0.95" fill="#7A2A0C" />
      <circle cx="28" cy="23" r="0.95" fill="#7A2A0C" />
      <rect x="21.500" y="33" width="5" height="13" rx="2" fill="#8C93A8" />
      <path d="M21.500 37l5-1.500M21.500 40.500l5-1.500M21.500 44l5-1.500" stroke="#5B627A" stroke-width="0.900" />
      </g>
      <circle cx="39" cy="38" r="6" fill="#D6EA2A" stroke="#93A514" stroke-width="0.800" />
      <path d="M34.800 34.500c3 1 4 5 2.500 8.700M43.300 34c-2.800 1.300-3.200 5.300-1 8.300" stroke="#FFFFFF" stroke-width="1.200" fill="none" />
    </>
  ),
  Badminton: (
    <>
      <g transform="rotate(35 24 24)">
      <path d="M20.0 33L7.4 10.5Q10 6.5 12.6 10.5Z" fill="#F1F4FA" stroke="#8C93A8" stroke-width="0.900" stroke-linejoin="round" />
      <path d="M20.0 33L10 9" stroke="#8C93A8" stroke-width="0.700" />
      <path d="M21.3 33L11.9 7.5Q14.5 3.5 17.1 7.5Z" fill="#F1F4FA" stroke="#8C93A8" stroke-width="0.900" stroke-linejoin="round" />
      <path d="M21.3 33L14.5 6" stroke="#8C93A8" stroke-width="0.700" />
      <path d="M22.7 33L16.6 6.1Q19.2 2.0999999999999996 21.8 6.1Z" fill="#F1F4FA" stroke="#8C93A8" stroke-width="0.900" stroke-linejoin="round" />
      <path d="M22.7 33L19.2 4.6" stroke="#8C93A8" stroke-width="0.700" />
      <path d="M24.0 33L21.4 5.5Q24 1.5 26.6 5.5Z" fill="#F1F4FA" stroke="#8C93A8" stroke-width="0.900" stroke-linejoin="round" />
      <path d="M24.0 33L24 4" stroke="#8C93A8" stroke-width="0.700" />
      <path d="M25.3 33L26.2 6.1Q28.8 2.0999999999999996 31.4 6.1Z" fill="#F1F4FA" stroke="#8C93A8" stroke-width="0.900" stroke-linejoin="round" />
      <path d="M25.3 33L28.8 4.6" stroke="#8C93A8" stroke-width="0.700" />
      <path d="M26.7 33L30.9 7.5Q33.5 3.5 36.1 7.5Z" fill="#F1F4FA" stroke="#8C93A8" stroke-width="0.900" stroke-linejoin="round" />
      <path d="M26.7 33L33.5 6" stroke="#8C93A8" stroke-width="0.700" />
      <path d="M28.0 33L35.4 10.5Q38 6.5 40.6 10.5Z" fill="#F1F4FA" stroke="#8C93A8" stroke-width="0.900" stroke-linejoin="round" />
      <path d="M28.0 33L38 9" stroke="#8C93A8" stroke-width="0.700" />
      <path d="M15.300 20Q24 17 32.700 20M17.500 26Q24 23.800 30.500 26" stroke="#5B627A" stroke-width="1.100" fill="none" />
      <path d="M18.500 32.500h11v4a5.500 6.500 0 0 1-11 0z" fill="#F0C063" stroke="#B9862C" stroke-width="0.800" />
      <path d="M18.500 32.500h11v2.800h-11z" fill="#E04B3A" />
      </g>
    </>
  ),
  Pickleball: (
    <>
      <g transform="rotate(38 24 24)">
      <rect x="12" y="1.500" width="24" height="29" rx="8" fill="#22BBAA" stroke="#0E7F74" stroke-width="2" />
      <path d="M17 9h14M17 13h9" stroke="#D9FFF9" stroke-width="2" stroke-linecap="round" />
      <path d="M19 30.500h10l-2.500 4h-5z" fill="#0E7F74" />
      <rect x="21.500" y="33" width="5" height="13" rx="2" fill="#8C93A8" />
      <path d="M21.500 37l5-1.500M21.500 40.500l5-1.500M21.500 44l5-1.500" stroke="#5B627A" stroke-width="0.900" />
      </g>
      <circle cx="38.500" cy="37.500" r="7" fill="#F2DC2B" stroke="#A8940C" stroke-width="0.800" />
      <circle cx="38.5" cy="37.5" r="0.95" fill="#7A6A00" />
      <circle cx="35.2" cy="35.4" r="0.95" fill="#7A6A00" />
      <circle cx="38.5" cy="33.3" r="0.95" fill="#7A6A00" />
      <circle cx="41.8" cy="35.4" r="0.95" fill="#7A6A00" />
      <circle cx="35.2" cy="39.7" r="0.95" fill="#7A6A00" />
      <circle cx="38.5" cy="41.7" r="0.95" fill="#7A6A00" />
      <circle cx="41.8" cy="39.7" r="0.95" fill="#7A6A00" />
    </>
  ),
  Tennis: (
    <>
      <g transform="rotate(38 24 24)">
      <path d="M16 6.1V23.9M15.3 7H32.7M20 2.9V27.1M13.5 11H34.5M24 2.0V28.0M13.0 15H35.0M28 2.9V27.1M13.5 19H34.5M32 6.1V23.9M15.3 23H32.7" stroke="#8C93A8" stroke-width="0.900" />
      <path d="M16.500 25.500L22.500 34M31.500 25.500L25.500 34" stroke="#A87408" stroke-width="3.800" stroke-linecap="round" />
      <ellipse cx="24" cy="15" rx="11" ry="13" fill="none" stroke="#A87408" stroke-width="4" />
      <path d="M16.500 25.500L22.500 34M31.500 25.500L25.500 34" stroke="#FFC93C" stroke-width="2.200" stroke-linecap="round" />
      <ellipse cx="24" cy="15" rx="11" ry="13" fill="none" stroke="#FFC93C" stroke-width="2.300" />
      <rect x="21.500" y="33" width="5" height="13" rx="2" fill="#8C93A8" />
      <path d="M21.500 37l5-1.500M21.500 40.500l5-1.500M21.500 44l5-1.500" stroke="#5B627A" stroke-width="0.900" />
      </g>
      <circle cx="39" cy="38" r="6" fill="#D6EA2A" stroke="#93A514" stroke-width="0.800" />
      <path d="M34.800 34.500c3 1 4 5 2.500 8.700M43.300 34c-2.800 1.300-3.200 5.300-1 8.300" stroke="#FFFFFF" stroke-width="1.200" fill="none" />
    </>
  ),
};

export const SportIcon = ({ sport, size }: { sport: Sport; size: number }) => (
  <svg class="sport" aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none">{ART[sport]}</svg>
);

const LINE = {
  arrow: 'M4 10h12M11 5l5 5-5 5', back: 'M16 10H4M9 5l-5 5 5 5', paste: 'M7 3h6v3H7zM7 4.5H4V18h12V4.500h-3M7 10h6M7 14h4', close: 'M5 5l10 10M15 5L5 15',
  live: 'M2 4h16v12H2zM10 4v12', plan: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM10 6v4l3 2', players: 'M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c0-3 2.500-5 6-5s6 2 6 5',
  rank: 'M4 17v-5M10 17V4M16 17V9', bill: 'M5 2h10v16l-2.500-1.500L10 18l-2.500-1.500L5 18zM8 7h4M8 11h4',
};
export type LineName = keyof typeof LINE;
export const Line = ({ name, size = 20 }: { name: LineName; size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={LINE[name]} /></svg>
);
