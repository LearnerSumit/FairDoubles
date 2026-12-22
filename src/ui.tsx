import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { type Player, type Sport } from '../shared/engine';
import { Line, type LineName } from './icons';
import { undo, useOrganiser } from './store';

const TINTS = ['#FFC9A9', '#BFE4FF', '#FFE588', '#B8F0CF', '#FFCFE3', '#DCD0FF', '#C5F3F0', '#FFD9C2', '#E2F3A6', '#D3DEFF'];
export const tint = (id: number) => TINTS[id % TINTS.length]!;

const parts = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
/** Up to two letters for an avatar, safe for every script. */
export function initials(name: string): string {
  const letters = (w: string) => (parts ? [...parts.segment(w)].map((x) => x.segment) : Array.from(w));
  const words = name.split(' ').filter(Boolean);
  if (/[^\u0000-\u024f]/.test(name)) return letters(name)[0] ?? '';
  return (words.length > 1 ? words.slice(0, 2).map((w) => letters(w)[0]).join('') : letters(name).slice(0, 2).join('')).toUpperCase();
}

export const Face = ({ id, name, size, you }: { id: number; name: string; size: number; you?: boolean }) => (
  <span class={`face${you ? ' you' : ''}`} aria-hidden="true" style={{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * (you ? 0.3 : 0.34))}px`, background: you ? undefined : tint(id) }}>
    {you ? 'You' : initials(name)}
  </span>
);

export const Token = ({ p, size, you }: { p: Pick<Player, 'id' | 'name'>; size: number; you?: boolean }) => (
  <span class="token"><Face id={p.id} name={p.name} size={size} you={you} /><span class="name">{p.name}</span></span>
);

export const Round = ({ label, sign, onClick, disabled, tone = '' }: { label: string; sign: '+' | '−'; onClick: () => void; disabled?: boolean; tone?: string }) => (
  <button type="button" class={`round ${tone}`} aria-label={label} disabled={disabled} onClick={onClick}>{sign}</button>
);

export const Head = ({ title, children }: { title: string; children?: ComponentChildren }) => (
  <header class="head"><h1>{title}</h1>{children && <p>{children}</p>}</header>
);

/** A panel that slides up from the bottom. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={ref} class="over" aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div class="over-in">{children}</div>
    </dialog>
  );
}

export type Screen = 'setup' | 'plan' | 'live' | 'players' | 'rank' | 'bill' | 'share';
export const go = (s: Screen) => { location.hash = s === 'setup' ? '' : s; };

const TABS: [Exclude<Screen, 'setup' | 'share'>, string][] = [['live', 'Matches'], ['plan', 'Plan'], ['players', 'Players'], ['rank', 'Ranking'], ['bill', 'Bill']];

export const Note = () => {
  const { note, undo: back } = useOrganiser();
  return (
    <div role="status" class="notes">
      {(note || back) && <div class="note"><span>{note}</span>{back && <button type="button" onClick={undo}>Undo</button>}</div>}
    </div>
  );
};

/** The part that stays at the bottom of the phone: message, main button, tabs. */
export function Bottom({ screen, children }: { screen: Screen; children?: ComponentChildren }) {
  const { session } = useOrganiser();
  return (
    <div class="bottom">
      <Note />
      {children}
      {session.round > 0 && (
        <nav aria-label="Main">
          {TABS.map(([id, name]) => (
            <a key={id} href={`#${id}`} aria-current={screen === id ? 'page' : undefined}><Line name={id as LineName} />{name}</a>
          ))}
        </nav>
      )}
    </div>
  );
}

const COLORS: Record<Sport, [string, string]> = { Padel: ['#2450E8', '#1A3AB3'], Badminton: ['#0E7A54', '#0A5A3D'], Pickleball: ['#6B3FD4', '#4F2CA8'], Tennis: ['#BF451D', '#963312'] };

/** Paints the whole page in the sport's court colour. */
export function usePaint(sport: Sport): void {
  useEffect(() => {
    const [court, apron] = COLORS[sport];
    document.documentElement.style.setProperty('--court', court);
    document.documentElement.style.setProperty('--apron', apron);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', apron);
  }, [sport]);
}

export const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
