import type { Session } from './engine';

/** What viewers receive. The edit key is never part of this. */
export interface Shared { rev: number; writer: string; session: Session }

/** What the organiser sends. `base` is the revision their copy was made from. */
export interface Save { base: number; writer: string; session: Session }

export const ID = /^[a-z2-9]{10}$/;
export const KEY = /^[A-Za-z0-9_-]{32}$/;
/** Sessions are deleted this long after the last change. */
export const KEEP_DAYS = 30;
