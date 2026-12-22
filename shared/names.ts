import { cleanName } from './engine';

const INVISIBLE = /[\u200e\u200f\u202a-\u202e\u2060-\u2069*_~]/g;
const SAID_NO = /\b(out|no|not|can't|cant|nahi|sorry)\b/i;

/** Finds player names in a pasted WhatsApp message: a numbered list, commas, or a copied chat. */
export function readNames(text: string): string[] {
  const out: string[] = [];
  const add = (raw: string) => {
    const n = cleanName(raw);
    if (n && !out.some((x) => x.toLowerCase() === n.toLowerCase())) out.push(n);
  };
  const lines = text
    .split(/\r?\n/)
    .filter((l) => !/[:?!]\s*$/.test(l))
    .flatMap((l) => (/^[\s\u200e]*\[/.test(l) ? [l] : l.split(/[,;]/)));

  for (const raw of lines) {
    let l = raw.replace(INVISIBLE, '').trim();
    const chat = l.match(/^\[[^\]]*\]\s*([^:]+):\s*(.*)$/);
    if (chat) {
      if (SAID_NO.test(chat[2]!)) continue;
      l = chat[1]!;
    }
    if (/\d\s*(am|pm)\b|\d:\d\d/i.test(l)) continue;
    if (/\s(out|no|nahi|not coming)$/i.test(l) || l.includes('\u274c')) continue;
    const guest = /\+\s*1\b/.test(l);
    l = l
      .replace(/\+\s*\d+/g, '')
      .replace(/^[^\p{L}]+/u, '')
      .replace(/\s*[-(\u2013].*$/u, '')
      .replace(/[^\p{L}\p{M}.' ]+/gu, ' ')
      .replace(/\s+(in|yes|coming|ok|haan|confirmed)\s*$/i, '')
      .trim();
    if (!l || l.split(/\s+/).length > 3) continue;
    add(l);
    if (guest) add(`${l.split(' ')[0]!.slice(0, 8)} guest`);
  }
  return out;
}
