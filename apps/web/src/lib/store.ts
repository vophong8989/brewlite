'use client';
import { useMemo, useSyncExternalStore } from 'react';
import type { CartLine, Session, Attempt } from './shop';
const CART = 'brewlite.cart.v1';
const SESSION = 'brewlite.session.v1';
function subscribe(listener: () => void) {
    window.addEventListener('storage', listener);
    window.addEventListener('brewlite-change', listener);
    return () => { window.removeEventListener('storage', listener); window.removeEventListener('brewlite-change', listener); };
}
function read(key: string, session = false) {
    try {
        return (session ? sessionStorage : localStorage).getItem(key) ?? '';
    }
    catch {
        return '';
    }
}
function write(key: string, value: unknown, session = false) {
    const storage = session ? sessionStorage : localStorage;
    if (value === null)
        storage.removeItem(key);
    else
        storage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event('brewlite-change'));
}
function parse<T>(raw: string, fallback: T): T { try {
    return raw ? JSON.parse(raw) as T : fallback;
}
catch {
    return fallback;
} }
function useStored<T>(key: string, fallback: T, session = false) {
    const raw = useSyncExternalStore(subscribe, () => read(key, session), () => '');
    return useMemo(() => parse(raw, fallback), [raw, fallback]);
}
const EMPTY: CartLine[] = [];
export function useCart() { return useStored<CartLine[]>(CART, EMPTY); }
export function saveCart(lines: CartLine[]) { write(CART, lines); }
export function useSession() { return useStored<Session | null>(SESSION, null, true); }
export function saveSession(session: Session | null) { write(SESSION, session, true); }
export function useAttempt(userId: string, orderId: string) { return useStored<Attempt | null>(`brewlite.payment.${userId}.${orderId}`, null); }
export function saveAttempt(userId: string, orderId: string, attempt: Attempt | null) { write(`brewlite.payment.${userId}.${orderId}`, attempt); }
