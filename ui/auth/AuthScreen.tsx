"use client";

import React, { useState } from 'react';
import { useAuth } from '../../core/context/AuthProvider';
import { generateContextConfig } from '../../core/context/ContextEngine';
import { useRouter } from 'next/navigation';

interface AuthScreenProps {
    welcomeMessage?: string;
    subMessage?: string;
    onLoginSuccess?: () => void;
}

export const AuthScreen = ({ welcomeMessage, subMessage, onLoginSuccess }: AuthScreenProps) => {
    const { signIn, signUp, refresh } = useAuth();
    const router = useRouter();
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Use default theme for auth screen
    const theme = generateContextConfig('personal').theme;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const res = isLogin
                ? await signIn(email, password)
                : await signUp(email, password);

            if (res.error) {
                setError(res.error.message || "Bir hata oluştu.");
            } else if (res.data?.session) {
                // SUCCESS PATH: Immediate deterministic navigation
                // We don't wait for profile or onAuthStateChange event
                console.debug("[AuthScreen] Login successful, navigating immediately.");

                if (onLoginSuccess) {
                    onLoginSuccess();
                }

                router.replace('/');
            }
        } catch (err: any) {
            setError(err.message || "Bir hata oluştu.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--background)',
            padding: '20px'
        }}>
            <div className="glass-panel" style={{
                width: '100%',
                maxWidth: '400px',
                padding: '40px',
                borderRadius: '24px',
                textAlign: 'center'
            }}>
                <h2 style={{ fontSize: '2rem', fontWeight: '900', marginBottom: '8px' }}>Nuvance</h2>
                <p style={{ color: '#888', fontSize: '0.9rem' }}>Finansal dengenizi keşfedin.</p>
                <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
                    {welcomeMessage || (isLogin ? 'Hesabınıza giriş yapın' : 'Yeni hesap oluşturun')}
                </p>
                {subMessage && <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '-24px', marginBottom: '32px' }}>{subMessage}</p>}

                {error && (
                    <div style={{
                        background: 'rgba(239, 68, 68, 0.2)',
                        color: '#ef4444',
                        padding: '12px',
                        borderRadius: '12px',
                        marginBottom: '20px',
                        fontSize: '0.9rem'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <input
                        type="email"
                        placeholder="E-posta"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                        style={{
                            width: '100%', padding: '16px', borderRadius: '12px',
                            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                            color: '#fff', outline: 'none'
                        }}
                    />
                    <input
                        type="password"
                        placeholder="Şifre"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                        style={{
                            width: '100%', padding: '16px', borderRadius: '12px',
                            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                            color: '#fff', outline: 'none'
                        }}
                    />

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%', padding: '16px', borderRadius: '12px',
                            background: theme.primaryColor, border: 'none',
                            color: '#fff', fontWeight: 'bold', cursor: 'pointer',
                            opacity: loading ? 0.7 : 1,
                            marginTop: '8px'
                        }}
                    >
                        {loading ? 'İşleniyor...' : (isLogin ? 'Giriş Yap' : 'Kayıt Ol')}
                    </button>

                    {!loading && isLogin && (
                        <button
                            type="button"
                            onClick={() => {
                                if (onLoginSuccess) onLoginSuccess();
                                router.replace('/');
                            }}
                            style={{
                                width: '100%', padding: '16px', borderRadius: '12px',
                                background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
                                color: 'var(--text-muted)', fontWeight: 'bold', cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            Hesapsız Devam Et
                        </button>
                    )}
                </form>

                <div style={{ marginTop: '24px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    {isLogin ? "Hesabınız yok mu? " : "Zaten hesabınız var mı? "}
                    <button
                        onClick={() => setIsLogin(!isLogin)}
                        style={{ background: 'none', border: 'none', color: theme.accentColor, cursor: 'pointer', fontWeight: 'bold' }}
                    >
                        {isLogin ? 'Kayıt Olun' : 'Giriş Yapın'}
                    </button>
                </div>
            </div>
        </div>
    );
};
