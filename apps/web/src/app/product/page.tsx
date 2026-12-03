'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useLoad, message } from '@/components/ShopUi';
import { unitPrice, validQuantity, type Detail, type Size } from '@/lib/shop';
import { useCart, saveCart } from '@/lib/store';
import { formatVnd } from '@/lib/products';
function Options({ product }: {
    product: Detail;
}) {
    const cart = useCart();
    const [size, setSize] = useState<Size>(product.sizes[0]?.code ?? 'S');
    const [toppings, setToppings] = useState<string[]>([]);
    const [quantity, setQuantity] = useState(1);
    const [note, setNote] = useState('');
    const [status, setStatus] = useState('');
    const price = unitPrice(product, size, toppings);
    function add(e: React.FormEvent) { e.preventDefault(); if (!product.available || !validQuantity(quantity) || !product.sizes.some(s => s.code === size) || cart.length >= 100 || toppings.length > 20) {
        setStatus('Tùy chọn không hợp lệ hoặc giỏ hàng đã đầy.');
        return;
    } try {
        saveCart([...cart, { id: crypto.randomUUID(), productId: product.id, name: product.name, size, quantity, toppings: product.toppings.filter(t => toppings.includes(t.id)), note, unitPrice: price }]);
        setStatus('Đã thêm vào giỏ hàng.');
    }
    catch (e) {
        setStatus(message(e));
    } }
    return <form className="panel stack" onSubmit={add}><h1>{product.name}</h1><p>{product.description}</p>{!product.available && <p role="alert">Hết hàng</p>}<fieldset><legend>Kích cỡ</legend>{product.sizes.map(s => <label key={s.code}><input type="radio" name="size" checked={size === s.code} onChange={() => setSize(s.code)}/> {s.code} (+{formatVnd(s.extraPrice)})</label>)}</fieldset><fieldset><legend>Topping</legend>{product.toppings.map(t => <label key={t.id}><input type="checkbox" checked={toppings.includes(t.id)} onChange={e => setToppings(old => e.target.checked ? [...old, t.id] : old.filter(id => id !== t.id))}/> {t.name} (+{formatVnd(t.price)})</label>)}</fieldset><label>Số lượng<input type="number" min={1} max={20} required value={quantity || ''} onChange={e => setQuantity(Number(e.target.value))}/></label><label>Ghi chú<textarea maxLength={200} value={note} onChange={e => setNote(e.target.value)}/></label><p className="price">{formatVnd(price * quantity)}</p><button disabled={!product.available || !product.sizes.length || !validQuantity(quantity)}>Thêm vào giỏ</button><p role="status">{status}</p><Link href="/cart">Xem giỏ hàng</Link></form>;
}
function ProductDetail({ id }: {
    id: string;
}) { const [revision, setRevision] = useState(0); const { data, error } = useLoad<Detail>(`/products/${encodeURIComponent(id)}`, undefined, revision); return error ? <div role="alert" className="panel">{error} <button onClick={() => setRevision(n => n + 1)}>Thử lại</button></div> : data ? <Options key={data.id} product={data}/> : <p role="status">Đang tải món…</p>; }
function Content() { const id = useSearchParams().get('id'); return <main className="page-shell"><Link href="/menu">← Thực đơn</Link>{id ? <ProductDetail key={id} id={id}/> : <p>Thiếu mã sản phẩm.</p>}</main>; }
export default function Page() { return <Suspense fallback={<p>Đang tải…</p>}><Content /></Suspense>; }
