'use client';
import { useRef, useState } from 'react';
import { Gate, OrderInfo, useLoad, handleAuth, message } from '@/components/ShopUi';
import { api, nextStatus, statusLabel, type Order, type Session } from '@/lib/shop';
function Queue({ session }: {
    session: Session;
}) {
    const [revision, setRevision] = useState(0);
    const { data, error } = useLoad<Order[]>('/staff/orders', session.accessToken, revision);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const lock = useRef(false);
    async function update(order: Order) { const status = nextStatus[order.status]; if (!status || lock.current)
        return; lock.current = true; setBusy(true); setNotice(''); try {
        await api(`/staff/orders/${encodeURIComponent(order.id)}/status`, { method: 'PATCH', token: session.accessToken, body: { status } });
        setNotice('Đã cập nhật đơn hàng.');
    }
    catch (e) {
        handleAuth(e);
        setNotice(message(e));
    }
    finally {
        setRevision(n => n + 1);
        lock.current = false;
        setBusy(false);
    } }
    return <><button disabled={busy} onClick={() => setRevision(n => n + 1)}>Làm mới hàng đợi</button>{notice && <p role="status">{notice}</p>}{error ? <p role="alert">{error}</p> : !data ? <p role="status">Đang tải đơn hàng…</p> : !data.length ? <p>Không có đơn cần xử lý.</p> : <div className="stack">{data.map(o => { const next = nextStatus[o.status]; return <article className="panel" key={o.id}><OrderInfo order={o}/>{next && <button disabled={busy} onClick={() => update(o)}>{statusLabel[next]}</button>}</article>; })}</div>}</>;
}
export default function Page() { return <main className="page-shell"><h1>Quầy pha chế</h1><Gate roles={['STAFF', 'MANAGER']}>{s => <Queue key={s.accessToken} session={s}/>}</Gate></main>; }
