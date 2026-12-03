'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type Session, type User } from '@/lib/shop';
import { saveSession } from '@/lib/store';
import { message } from '@/components/ShopUi';
export default function AuthForm({ register = false, returnToCart = false }: {
    register?: boolean;
    returnToCart?: boolean;
}) {
    const router = useRouter();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const lock = useRef(false);
    async function submit(e: React.FormEvent) { e.preventDefault(); if (lock.current)
        return; if (new TextEncoder().encode(password).length > 72 || (register && (!name.trim() || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)))) {
        setError('Kiểm tra tên và mật khẩu (tối đa 72 byte; đăng ký cần ít nhất 8 ký tự, có chữ và số).');
        return;
    } lock.current = true; setBusy(true); setError(''); try {
        if (register) {
            await api<User>('/auth/register', { method: 'POST', body: { name: name.trim(), email, password } });
            router.push(returnToCart ? '/login?next=cart' : '/login');
        }
        else {
            const session = await api<Session>('/auth/login', { method: 'POST', body: { email, password } });
            saveSession(session);
            router.push(session.user.role === 'CUSTOMER' ? returnToCart ? '/cart' : '/menu' : '/staff');
        }
    }
    catch (e) {
        setError(message(e));
    }
    finally {
        lock.current = false;
        setBusy(false);
    } }
    return <form className="panel stack auth-form" onSubmit={submit}><h1>{register ? 'Đăng ký' : 'Đăng nhập'}</h1>{register && <label>Họ tên<input required maxLength={50} autoComplete="name" value={name} onChange={e => setName(e.target.value)}/></label>}<label>Email<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/></label><label>Mật khẩu<input required type="password" minLength={register ? 8 : 1} autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)}/></label>{error && <p role="alert">{error}</p>}<button disabled={busy}>{busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}</button><Link href={`${register ? '/login' : '/register'}${returnToCart ? '?next=cart' : ''}`}>{register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}</Link></form>;
}
