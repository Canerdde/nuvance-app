"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '../../../core/context/AuthProvider';
import { SupabaseGroupService } from '../../../core/services/SupabaseGroupService';
import { useNuvanceContext } from '../../../core/context/ContextEngine';

const groupService = new SupabaseGroupService();

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function JoinGroupPage({ params }: { params: { token: string } }) {
    const router = useRouter();
    const { user, loading: authLoading, refresh: refreshUser } = useAuth();
    const { setContext } = useNuvanceContext();
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');
    const [fullName, setFullName] = useState('');
    const [role, setRole] = useState('Üye');
    const [groupName, setGroupName] = useState('');
    const token = params.token as string;

    // Phase 1: Proactive Validation on Mount
    useEffect(() => {
        const validate = async () => {
            if (!token) return;
            setStatus('loading');
            try {
                const invite = await groupService.validateInvite(token);
                setGroupName(invite.group?.name || 'Yeni Aile');
                setStatus('idle');
            } catch (err: any) {
                setStatus('error');
                setMessage(err.message || "Davet linki geçersiz.");
            }
        };
        validate();
    }, [token]);

    // Initial Auth Redirect
    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            sessionStorage.setItem('pending_invite_token', token);
            router.push('/login');
        }
    }, [user, authLoading, token, router]);

    const handleJoin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !fullName) return;

        setStatus('loading');
        setMessage('Aileye katılınıyor...');

        try {
            await groupService.consumeInvite(token, user.id, fullName, role);
            await refreshUser();
            setContext('family');
            setStatus('success');
            setMessage('Aileye başarıyla katıldınız! Dashboard\'a yönlendiriliyorsunuz...');
            setTimeout(() => router.push('/'), 2000);
        } catch (error: any) {
            setStatus('error');
            setMessage(error.message || "Katılım sırasında bir hata oluştu.");
        }
    };

    if (authLoading || !user) return null;

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{ background: '#1c1c1e', padding: '40px', borderRadius: '32px', border: '1px solid rgba(255,255,255,0.05)', maxWidth: '400px', width: '100%', textAlign: 'center' }}>
                {status === 'idle' ? (
                    <>
                        <span style={{ fontSize: '3rem', display: 'block' }}>🏠</span>
                        <h2 style={{ marginTop: '20px', fontWeight: '800' }}>
                            {groupName ? `${groupName} Ailesine Davetlisin!` : 'Nuvance Ailesine Davetlisin!'}
                        </h2>
                        <p style={{ color: '#888', marginTop: '12px', lineHeight: '1.5', marginBottom: '24px' }}>
                            Uygulama yüklüyse doğrudan açabilir veya web üzerinden devam edebilirsin.
                        </p>

                        <div style={{ marginBottom: '32px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <a
                                href={`nuvance://join/${token}`}
                                style={{
                                    display: 'block', padding: '16px', borderRadius: '16px',
                                    background: '#fff', color: '#000', fontWeight: '800',
                                    textDecoration: 'none', textAlign: 'center'
                                }}
                            >
                                📱 Nuvance Uygulamasında Aç
                            </a>
                            <p style={{ fontSize: '0.8rem', color: '#666' }}>
                                Uygulama yok mu? Formu doldurarak buradan katıl:
                            </p>
                        </div>

                        <form onSubmit={handleJoin} style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#888', marginBottom: '8px', display: 'block', marginLeft: '4px' }}>Adın / Takma Adın</label>
                                <input
                                    required
                                    placeholder="Örn: Ayşe, Ahmet (Oğul)"
                                    value={fullName}
                                    onChange={e => setFullName(e.target.value)}
                                    style={{ width: '100%', padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: '0.85rem', color: '#888', marginBottom: '8px', display: 'block', marginLeft: '4px' }}>Ailedeki Rolün</label>
                                <select
                                    value={role}
                                    onChange={e => setRole(e.target.value)}
                                    style={{ width: '100%', padding: '14px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', outline: 'none' }}
                                >
                                    <option value="Anne" style={{ background: '#1c1c1e' }}>Anne</option>
                                    <option value="Baba" style={{ background: '#1c1c1e' }}>Baba</option>
                                    <option value="Çocuk" style={{ background: '#1c1c1e' }}>Çocuk</option>
                                    <option value="Diğer" style={{ background: '#1c1c1e' }}>Diğer</option>
                                </select>
                            </div>

                            <button
                                type="submit"
                                style={{
                                    marginTop: '8px', width: '100%', padding: '16px', borderRadius: '16px',
                                    background: '#facc15', color: '#000', border: 'none',
                                    fontWeight: '800', cursor: 'pointer', fontSize: '1rem'
                                }}
                            >
                                Aileye Katıl
                            </button>
                        </form>
                    </>
                ) : (
                    <>
                        {status === 'loading' && <span style={{ fontSize: '3rem', display: 'block', animation: 'spin 2s linear infinite' }}>⏳</span>}
                        {status === 'success' && <span style={{ fontSize: '3rem', display: 'block' }}>🎉</span>}
                        {status === 'error' && <span style={{ fontSize: '3rem', display: 'block' }}>❌</span>}

                        <h2 style={{ marginTop: '20px', fontWeight: '800' }}>
                            {status === 'loading' ? 'Lütfen Bekleyin' : status === 'success' ? 'Hoş Geldiniz!' : 'Hata Oluştu'}
                        </h2>
                        <p style={{ color: '#888', marginTop: '12px', lineHeight: '1.5' }}>{message}</p>

                        {status === 'error' && (
                            <button
                                onClick={() => router.push('/')}
                                style={{ marginTop: '24px', padding: '12px 24px', borderRadius: '12px', background: '#333', color: '#fff', border: 'none', cursor: 'pointer' }}
                            >
                                Dashboard'a Dön
                            </button>
                        )}
                    </>
                )}
            </div>
            <style jsx>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
}
