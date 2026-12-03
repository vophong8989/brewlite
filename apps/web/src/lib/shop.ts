import { ApiError, getApiRoot, type Product } from './products';
export type Size = 'S' | 'M' | 'L';
export type Role = 'CUSTOMER' | 'STAFF' | 'MANAGER';
export type Status = 'PENDING' | 'PAID' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
export type User = {
    id: string;
    name: string;
    email: string;
    role: Role;
};
export type Session = {
    accessToken: string;
    user: User;
};
export type Topping = {
    id: string;
    name: string;
    price: number;
};
export type Detail = Product & {
    sizes: {
        code: Size;
        extraPrice: number;
    }[];
    toppings: Topping[];
};
export type CartLine = {
    id: string;
    productId: string;
    name: string;
    size: Size;
    quantity: number;
    toppings: Topping[];
    note: string;
    unitPrice: number;
};
export type Order = {
    id: string;
    status: Status;
    subtotal: number;
    discountAmount: number;
    totalAmount: number;
    createdAt: string;
    expiresAt: string;
    items: {
        id: string;
        productId: string;
        productName: string;
        size: Size;
        quantity: number;
        note: string | null;
        unitPrice: number;
        lineTotal: number;
        toppings: {
            toppingId: string;
            toppingName: string;
            price: number;
        }[];
    }[];
    payments?: {
        id: string;
        method: string;
        status: string;
        amount: number;
        failureReason: string | null;
        createdAt: string;
    }[];
};
export type PaymentBody = {
    orderId: string;
    method: 'WALLET' | 'CARD';
    simulate?: 'SUCCESS' | 'FAILED';
};
export type Attempt = {
    key: string;
    body: PaymentBody;
};
export const statusLabel: Record<Status, string> = { PENDING: 'Chờ thanh toán', PAID: 'Đã thanh toán', PREPARING: 'Đang pha chế', READY: 'Sẵn sàng nhận món', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã hủy' };
export const nextStatus: Partial<Record<Status, Status>> = { PAID: 'PREPARING', PREPARING: 'READY', READY: 'COMPLETED' };
export const isFinal = (status: Status) => status === 'COMPLETED' || status === 'CANCELLED';
export const allowSimulate = process.env.NEXT_PUBLIC_ALLOW_SIMULATE === 'true';
export function unitPrice(product: Detail, size: Size, toppingIds: string[]) {
    return product.basePrice + (product.sizes.find(s => s.code === size)?.extraPrice ?? 0) + product.toppings.filter(t => toppingIds.includes(t.id)).reduce((sum, t) => sum + t.price, 0);
}
export const cartTotal = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
export const orderPayload = (lines: CartLine[]) => ({ items: lines.map(l => ({ productId: l.productId, size: l.size, quantity: l.quantity, toppingIds: l.toppings.map(t => t.id), note: l.note })) });
export function validQuantity(value: number) { return Number.isInteger(value) && value >= 1 && value <= 20; }
export function newAttempt(body: PaymentBody): Attempt { return { key: crypto.randomUUID(), body }; }
// Only a confirmed success or recorded decline permits discarding the attempt.
export const mayClearAttempt = (status: number) => status === 200 || status === 402;
export async function api<T>(path: string, options: {
    method?: string;
    body?: unknown;
    token?: string;
    key?: string;
    signal?: AbortSignal;
} = {}): Promise<T> {
    const controller = new AbortController();
    const abort = () => controller.abort();
    options.signal?.addEventListener('abort', abort, { once: true });
    if (options.signal?.aborted)
        abort();
    const timeout = setTimeout(abort, 75000);
    try {
        const headers: Record<string, string> = {};
        if (options.token)
            headers.Authorization = `Bearer ${options.token}`;
        if (options.body !== undefined)
            headers['Content-Type'] = 'application/json';
        if (options.key)
            headers['Idempotency-Key'] = options.key;
        const response = await fetch(getApiRoot() + path, { method: options.method ?? 'GET', headers, body: options.body === undefined ? undefined : JSON.stringify(options.body), cache: 'no-store', signal: controller.signal });
        const body = await response.json().catch(() => null);
        if (!response.ok)
            throw new ApiError(response.status, body?.code, response.status >= 500 ? 'Máy chủ gặp lỗi. Vui lòng kiểm tra lại.' : typeof body?.message === 'string' ? body.message : `Yêu cầu thất bại (${response.status}).`);
        if (body === null)
            throw new ApiError(undefined, undefined, 'Không nhận được dữ liệu hợp lệ từ máy chủ.');
        return body as T;
    }
    catch (e) {
        if (e instanceof ApiError)
            throw e;
        throw new ApiError(undefined, undefined, controller.signal.aborted ? 'Yêu cầu bị hủy hoặc quá thời gian chờ.' : 'Không kết nối được máy chủ.');
    }
    finally {
        clearTimeout(timeout);
        options.signal?.removeEventListener('abort', abort);
    }
}
