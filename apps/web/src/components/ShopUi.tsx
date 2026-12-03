'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, type Order, type Role, statusLabel, type Session } from '@/lib/shop';
import { useSession, saveSession } from '@/lib/store';
import { ApiError, formatVnd } from '@/lib/products';
export const message = (e: unknown) => e instanceof Error ? e.message : 'Có lỗi xảy ra.';
export function handleAuth(e: unknown) { if (e instanceof ApiError && e.statusCode === 401)
    saveSession(null); }
export function useLoad<T>(path: string, token?: string, revision = 0) {
    const [data, setData] = useState<T>();
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        const ctrl = new AbortController();
        api<T>(path, { token, signal: ctrl.signal }).then(value => { if (active) {
            setData(value);
            setError('');
        } }).catch(e => { if (active) {
            setError(message(e));
            if (token)
                handleAuth(e);
        } });
        return () => { active = false; ctrl.abort(); };
    }, [path, token, revision]);
    return { data, error };
}
export function Gate({ roles, children }: {
    roles: Role[];
    children: (session: Session) => React.ReactNode;
}) {
    const session = useSession();
    if (!session)
        return <div className="panel"><p>Vui lòng đăng nhập để tiếp tục.</p><Link href="/login" className="action-link">Đăng nhập</Link></div>;
    if (!roles.includes(session.user.role))
        return <div className="panel" role="alert">Tài khoản không có quyền truy cập trang này.</div>;
    return children(session);
}
export function OrderInfo({ order }: {
    order: Order;
}) {
    return <><p className="order-id">Mã đơn: {order.id}</p><p><strong>{statusLabel[order.status]}</strong> · {new Date(order.createdAt).toLocaleString('vi-VN')}</p><ul className="order-items">{order.items.map(i => <li key={i.id}>{i.productName} · {i.size} × {i.quantity} — {formatVnd(i.lineTotal)}{i.toppings.length > 0 && <small>Thêm: {i.toppings.map(t => t.toppingName).join(', ')}</small>}{i.note && <small>Ghi chú: {i.note}</small>}</li>)}</ul><p>Tổng đơn: <strong>{formatVnd(order.totalAmount)}</strong></p></>;
}
