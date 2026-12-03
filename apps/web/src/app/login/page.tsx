'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AuthForm from '@/components/AuthForm';
function Content() { const next = useSearchParams().get('next'); return <main className="page-shell"><AuthForm register={false} returnToCart={next === 'cart'}/></main>; }
export default function Page() { return <Suspense fallback={<p>Đang tải…</p>}><Content /></Suspense>; }
