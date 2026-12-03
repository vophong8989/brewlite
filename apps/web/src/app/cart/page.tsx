'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useRef } from 'react';
import { useCart, saveCart, useSession } from '@/lib/store';
import { api, cartTotal, orderPayload, validQuantity, type Order } from '@/lib/shop';
import { ApiError, formatVnd } from '@/lib/products';
import { handleAuth, message } from '@/components/ShopUi';
export default function Page() {
    const cart = useCart();
    const session = useSession();
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [uncertain, setUncertain] = useState(false);
    const lock = useRef(false);
    function change(id: string, quantity: number) { if (!validQuantity(quantity))
        return; try {
        saveCart(cart.map(l => l.id === id ? { ...l, quantity } : l));
    }
    catch (e) {
        setError(message(e));
    } }
    async function checkout() { if (lock.current || uncertain || !cart.length || session?.user.role !== 'CUSTOMER')
        return; lock.current = true; setBusy(true); setError(''); try {
        const order = await api<Order>('/orders', { method: 'POST', token: session.accessToken, body: orderPayload(cart) });
        try {
            saveCart([]);
        }
        catch { /* order already exists; navigate instead of resubmitting */ }
        router.push(`/order?id=${encodeURIComponent(order.id)}`);
    }
    catch (e) {
        handleAuth(e);
        const unknown = !(e instanceof ApiError) || !e.statusCode || e.statusCode >= 500;
        setUncertain(unknown);
        setError(unknown ? 'Chưa xác định đơn đã được tạo hay chưa. Kiểm tra lịch sử đơn trước khi đặt lại.' : message(e));
    }
    finally {
        lock.current = false;
        setBusy(false);
    } }
    return <main className="page-shell"><h1>Giỏ hàng</h1>{!cart.length ? <p>Giỏ hàng đang trống. <Link href="/menu">Chọn món</Link></p> : <div className="panel stack">{cart.map(l => <div className="cart-line" key={l.id}><div><strong>{l.name} · {l.size}</strong><p>{l.toppings.map(t => t.name).join(', ') || 'Không topping'}{l.note && ` · ${l.note}`}</p><span>{formatVnd(l.unitPrice)} / ly</span></div><label>Số lượng<select disabled={busy} value={l.quantity} onChange={e => change(l.id, Number(e.target.value))}>{Array.from({ length: 20 }, (_, i) => i + 1).map(n => <option key={n}>{n}</option>)}</select></label><strong>{formatVnd(l.quantity * l.unitPrice)}</strong><button disabled={busy} onClick={() => { try {
        saveCart(cart.filter(x => x.id !== l.id));
    }
    catch (e) {
        setError(message(e));
    } }}>Xóa</button></div>)}<p className="price">Tạm tính: {formatVnd(cartTotal(cart))}</p><p>Giá và tồn kho được máy chủ xác nhận khi tạo đơn.</p>{error && <p role="alert">{error}</p>}{!session ? <Link className="action-link" href="/login?next=cart">Đăng nhập để đặt đơn</Link> : session.user.role === 'CUSTOMER' ? <><button disabled={busy || uncertain} onClick={checkout}>{busy ? 'Đang tạo đơn…' : 'Đặt đơn'}</button>{uncertain && <><Link href="/orders">Kiểm tra lịch sử đơn</Link><button onClick={() => setUncertain(false)}>Tôi đã kiểm tra, cho phép đặt lại</button></>}</> : <p>Tài khoản nhân viên không được đặt đơn.</p>}</div>}</main>;
}
