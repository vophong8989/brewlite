'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Gate, OrderInfo, useLoad } from '@/components/ShopUi';
import type { Order, Session } from '@/lib/shop';
function History({ session }: {
    session: Session;
}) { const [revision, setRevision] = useState(0); const { data, error } = useLoad<Order[]>('/orders', session.accessToken, revision); return <><button onClick={() => setRevision(n => n + 1)}>Làm mới</button>{error ? <p role="alert">{error}</p> : !data ? <p role="status">Đang tải đơn hàng…</p> : !data.length ? <p>Chưa có đơn hàng. <Link href="/menu">Chọn món</Link></p> : <div className="stack">{data.map(o => <article className="panel" key={o.id}><OrderInfo order={o}/><Link className="action-link" href={`/order?id=${encodeURIComponent(o.id)}`}>Chi tiết và theo dõi</Link></article>)}</div>}</>; }
export default function Page() { return <main className="page-shell"><h1>Lịch sử đơn hàng</h1><Gate roles={['CUSTOMER']}>{s => <History key={s.accessToken} session={s}/>}</Gate></main>; }
