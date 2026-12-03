'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Gate, OrderInfo, handleAuth, message } from '@/components/ShopUi';
import { api, allowSimulate, isFinal, newAttempt, mayClearAttempt, type Order, type PaymentBody, type Session } from '@/lib/shop';
import { useAttempt, saveAttempt } from '@/lib/store';
import { ApiError } from '@/lib/products';
function Payment({ order, session, refresh }: {
    order: Order;
    session: Session;
    refresh: () => void;
}) {
    const attempt = useAttempt(session.user.id, order.id);
    const [method, setMethod] = useState<PaymentBody['method']>('WALLET');
    const [simulate, setSimulate] = useState<'SUCCESS' | 'FAILED'>('SUCCESS');
    const [busy, setBusy] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    const [error, setError] = useState('');
    const lock = useRef(false);
    async function pay() { if (lock.current || confirmed)
        return; lock.current = true; setBusy(true); setError(''); try {
        const body: PaymentBody = { orderId: order.id, method, ...(allowSimulate ? { simulate } : {}) };
        const current = attempt ?? newAttempt(body);
        saveAttempt(session.user.id, order.id, current);
        await api('/payments', { method: 'POST', token: session.accessToken, body: current.body, key: current.key });
        setConfirmed(true);
        saveAttempt(session.user.id, order.id, null);
        refresh();
    }
    catch (e) {
        handleAuth(e);
        if (e instanceof ApiError && mayClearAttempt(e.statusCode ?? 0)) {
            saveAttempt(session.user.id, order.id, null);
            setError('Thanh toán thất bại. Bạn có thể thử lại bằng giao dịch mới.');
        }
        else {
            setError(`${message(e)} Nếu chưa rõ kết quả, hãy kiểm tra trạng thái hoặc gửi lại đúng giao dịch trước đó.`);
        }
        refresh();
    }
    finally {
        lock.current = false;
        setBusy(false);
    } }
    return <section className="panel stack"><h2>Thanh toán mô phỏng</h2><p>Không trừ tiền thật. Không nhập thông tin thẻ hoặc ví thật.</p>{attempt ? <p role="status">Có giao dịch chưa xác nhận: {attempt.body.method === 'WALLET' ? 'Ví' : 'Thẻ'}{attempt.body.simulate && ` · ${attempt.body.simulate}`}. Gửi lại sẽ sử dụng nguyên khóa và nội dung cũ.</p> : <><label>Phương thức<select value={method} onChange={e => setMethod(e.target.value as PaymentBody['method'])}><option value="WALLET">Ví điện tử</option><option value="CARD">Thẻ</option></select></label>{allowSimulate && <label>Kết quả demo<select value={simulate} onChange={e => setSimulate(e.target.value as 'SUCCESS' | 'FAILED')}><option value="SUCCESS">Thành công</option><option value="FAILED">Thất bại</option></select></label>}</>}{error && <p role="alert">{error}</p>}<button disabled={busy || confirmed} onClick={pay}>{confirmed ? 'Đã thanh toán, đang cập nhật đơn…' : busy ? 'Đang xử lý…' : attempt ? 'Gửi lại giao dịch trước' : 'Thanh toán'}</button></section>;
}
function Tracking({ id, session }: {
    id: string;
    session: Session;
}) {
    const [order, setOrder] = useState<Order>();
    const [error, setError] = useState('');
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        let active = true;
        const ctrl = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        async function load() { try {
            const result = await api<Order>(`/orders/${encodeURIComponent(id)}`, { token: session.accessToken, signal: ctrl.signal });
            if (!active)
                return;
            setOrder(result);
            setError('');
            if (!isFinal(result.status))
                timer = setTimeout(load, 5000);
        }
        catch (e) {
            if (!active)
                return;
            setError(message(e));
            handleAuth(e);
            if (!(e instanceof ApiError) || ![400, 401, 403, 404].includes(e.statusCode ?? 0))
                timer = setTimeout(load, 5000);
        } }
        void load();
        return () => { active = false; ctrl.abort(); clearTimeout(timer); };
    }, [id, session.accessToken, revision]);
    const refresh = () => setRevision(n => n + 1);
    return <>{error && <p role="alert">{error}</p>}<button onClick={refresh}>Làm mới trạng thái</button>{!order ? !error && <p role="status">Đang tải đơn hàng…</p> : <><article className="panel"><OrderInfo order={order}/>{order.status === 'READY' && <p className="ready" role="status">Đồ uống đã sẵn sàng. Vui lòng đến quầy nhận món!</p>}{order.payments && order.payments.length > 0 && <><h2>Giao dịch</h2><ul>{order.payments.map(p => <li key={p.id}>{p.method} · {p.status}</li>)}</ul></>}</article>{!error && order.status === 'PENDING' && <Payment order={order} session={session} refresh={refresh}/>}</>}</>;
}
function Content() { const id = useSearchParams().get('id'); return <main className="page-shell"><Link href="/orders">← Lịch sử đơn</Link><h1>Chi tiết đơn hàng</h1>{id ? <Gate roles={['CUSTOMER']}>{s => <Tracking key={`${s.accessToken}:${id}`} id={id} session={s}/>}</Gate> : <p>Thiếu mã đơn.</p>}</main>; }
export default function Page() { return <Suspense fallback={<p>Đang tải…</p>}><Content /></Suspense>; }
