'use client';
import Link from 'next/link';
import { useCart, useSession, saveSession } from '@/lib/store';
export default function ShopNav() {
    const cart = useCart();
    const session = useSession();
    return <nav className="shop-nav" aria-label="Điều hướng chính"><Link className="brand" href="/menu">BrewLite</Link><div className="nav-links"><Link href="/menu">Thực đơn</Link>{(!session || session.user.role === 'CUSTOMER') && <><Link href="/cart">Giỏ hàng ({cart.reduce((n, l) => n + l.quantity, 0)})</Link>{session && <Link href="/orders">Đơn hàng</Link>}</>}{session && session.user.role !== 'CUSTOMER' && <Link href="/staff">Quầy pha chế</Link>}{session ? <><span>{session.user.name}</span><button onClick={() => saveSession(null)}>Đăng xuất</button></> : <Link href="/login">Đăng nhập</Link>}</div></nav>;
}
