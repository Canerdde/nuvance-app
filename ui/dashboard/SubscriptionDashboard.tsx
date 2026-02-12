"use client";

import React, { useMemo, useState } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useSubscriptions } from '../../core/hooks/useSubscriptions';
import { useAuth } from '../../core/context/AuthProvider';
import { Subscription } from '../../core/types';
import { AddSubscriptionModal } from '@/ui/transaction/AddSubscriptionModal';

export const SubscriptionDashboard = () => {
    const { config, setContext } = useNuvanceContext();
    const { subscriptions, loading, refresh } = useSubscriptions();
    const { user } = useAuth();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);

    const formatMoney = (amount: number, currency: string = 'TRY') => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const stats = useMemo(() => {
        const activeSubs = subscriptions.filter(s => s.isActive);

        const monthlyLoad = activeSubs.reduce((acc, s) => {
            const amount = s.billingCycle === 'yearly' ? s.amount / 12 : s.amount;
            return acc + amount;
        }, 0);

        const yearlyLoad = monthlyLoad * 12;

        const projections = {
            '1y': yearlyLoad,
            '3y': yearlyLoad * 3,
            '5y': yearlyLoad * 5
        };

        const categories = activeSubs.reduce((acc, s) => {
            acc[s.category] = (acc[s.category] || 0) + (s.billingCycle === 'yearly' ? s.amount / 12 : s.amount);
            return acc;
        }, {} as Record<string, number>);

        const mostExpensive = [...activeSubs].sort((a, b) => {
            const valA = a.billingCycle === 'yearly' ? a.amount / 12 : a.amount;
            const valB = b.billingCycle === 'yearly' ? b.amount / 12 : b.amount;
            return valB - valA;
        })[0];

        const trials = subscriptions.filter(s => s.isTrial && s.isActive);

        // Simple Health Score Logic
        let score = 100;
        const streamingCount = activeSubs.filter(s => s.category === 'Streaming').length;
        if (streamingCount > 2) score -= (streamingCount - 2) * 10;
        if (monthlyLoad > 1500) score -= 15;
        if (monthlyLoad > 3000) score -= 15;
        score = Math.max(0, score);

        // Upcoming Payments (next 3 days)
        const now = new Date();
        const upcomingDays = 3;
        const upcoming = activeSubs.filter(s => {
            const nextP = new Date(s.nextPaymentDate);
            const diffTime = nextP.getTime() - now.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return diffDays >= 0 && diffDays <= upcomingDays;
        });

        // Retention Check (Using for > 6 months)
        // Since we don't have usage data, we focus on oldest ones
        const oldestSubs = [...activeSubs].filter(s => {
            if (!s.createdAt) return false;
            const created = new Date(s.createdAt);
            const monthsOld = (now.getFullYear() - created.getFullYear()) * 12 + (now.getMonth() - created.getMonth());
            return monthsOld >= 6;
        });

        return { monthlyLoad, yearlyLoad, projections, categories, mostExpensive, trials, score, upcoming, oldestSubs };
    }, [subscriptions]);

    if (!config) return null;

    return (
        <div style={{ padding: '20px', paddingBottom: '120px', maxWidth: '600px', margin: '0 auto', color: '#fff' }}>
            <AddSubscriptionModal
                isOpen={isAddModalOpen}
                onClose={() => { setIsAddModalOpen(false); setEditingSubscription(null); refresh(); }}
                editSubscription={editingSubscription}
            />

            {/* Header */}
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '40px', height: '40px', borderRadius: '14px',
                        background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '20px'
                    }}>
                        💳
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '800' }}>{config.label} Takibi</h1>
                        <p style={{ fontSize: '0.75rem', color: '#888' }}>Kaçırılan harcamaları kontrol et.</p>
                    </div>
                </div>
                <button
                    onClick={() => setContext(null)}
                    style={{ background: 'rgba(255,255,255,0.05)', border: 'none', padding: '8px 16px', borderRadius: '16px', color: '#fff', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                    ⇄ Değiştir
                </button>
            </header>

            {/* Impact Area - Total Load */}
            <div style={{
                background: '#1c1c1e', padding: '24px', borderRadius: '32px',
                border: '1px solid rgba(255,255,255,0.08)', marginBottom: '32px',
                boxShadow: '0 20px 40px -10px rgba(0,0,0,0.4)',
                position: 'relative', overflow: 'hidden'
            }}>
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <p style={{ color: '#888', fontSize: '0.8rem', fontWeight: '700', letterSpacing: '0.05em', marginBottom: '16px' }}>AYLIK ABONELİK YÜKÜ</p>
                    <h2 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#fff' }}>{formatMoney(stats.monthlyLoad)}</h2>
                    <p style={{ color: '#888', fontSize: '0.9rem', marginTop: '4px' }}>
                        Yıllık toplam: <strong>{formatMoney(stats.yearlyLoad)}</strong>
                    </p>

                    <div style={{ marginTop: '24px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <p style={{ fontSize: '0.85rem', color: '#aaa', fontStyle: 'italic' }}>
                            "Her ay ortalama {formatMoney(stats.monthlyLoad)} abonelik ödemesi yapıyorsun."
                        </p>
                    </div>
                </div>
                <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '150px', height: '150px', background: `${config.theme.primaryColor}15`, borderRadius: '50%', filter: 'blur(40px)' }} />
            </div>

            {/* WOW Feature 1 - Projections */}
            <div style={{ marginBottom: '40px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '20px' }}>Gizli Maliyet Analizi 🔭</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    {[
                        { label: '1 Yıl', value: stats.projections['1y'], color: '#fff' },
                        { label: '3 Yıl', value: stats.projections['3y'], color: '#facc15' },
                        { label: '5 Yıl', value: stats.projections['5y'], color: '#f87171' }
                    ].map(p => (
                        <div key={p.label} style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <p style={{ fontSize: '0.75rem', color: '#888', marginBottom: '8px' }}>{p.label}</p>
                            <p style={{ fontSize: '0.95rem', fontWeight: '800', color: p.color }}>{formatMoney(p.value)}</p>
                        </div>
                    ))}
                </div>
                <p style={{ fontSize: '0.75rem', color: '#666', marginTop: '12px', textAlign: 'center' }}>
                    Bu abonelikleri bu hızla devam ettirirsen 5 yılda toplam {formatMoney(stats.projections['5y'])} ödeyeceksin.
                </p>
            </div>

            {/* Insights & Health Score */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '40px' }}>
                <div style={{ background: '#1c1c1e', padding: '20px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <p style={{ fontSize: '0.75rem', color: '#888', marginBottom: '8px' }}>Sağlık Skoru</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '1.8rem', fontWeight: '900', color: stats.score > 70 ? '#4ade80' : stats.score > 40 ? '#facc15' : '#f87171' }}>{stats.score}</span>
                        <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px' }}>
                            <div style={{ width: `${stats.score}%`, height: '100%', background: stats.score > 70 ? '#4ade80' : stats.score > 40 ? '#facc15' : '#f87171', borderRadius: '3px' }} />
                        </div>
                    </div>
                    <p style={{ fontSize: '0.65rem', color: '#666', marginTop: '8px' }}>Abonelik yoğunluğun orta seviyede.</p>
                </div>
                <div style={{ background: '#1c1c1e', padding: '20px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <p style={{ fontSize: '0.75rem', color: '#888', marginBottom: '8px' }}>En Pahalı Servis</p>
                    {stats.mostExpensive ? (
                        <>
                            <p style={{ fontSize: '1rem', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{stats.mostExpensive.name}</p>
                            <p style={{ fontSize: '0.75rem', color: stats.score > 50 ? '#facc15' : '#f87171', fontWeight: '600' }}>
                                Yükün %{Math.round(((stats.mostExpensive.billingCycle === 'yearly' ? stats.mostExpensive.amount / 12 : stats.mostExpensive.amount) / stats.monthlyLoad) * 100)}'i
                            </p>
                        </>
                    ) : <p style={{ fontSize: '0.9rem', color: '#444' }}>Veri yok</p>}
                </div>
            </div>

            {/* Trial Alerts */}
            {stats.trials.length > 0 && (
                <div style={{ padding: '16px', borderRadius: '20px', background: '#facc1515', border: '1px solid #facc1530', marginBottom: '32px' }}>
                    <p style={{ color: '#facc15', fontSize: '0.85rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>⏳</span> Deneme Süreleri Bitiyor!
                    </p>
                    <div style={{ marginTop: '8px' }}>
                        {stats.trials.map(t => (
                            <p key={t.id} style={{ fontSize: '0.8rem', color: '#ddd' }}>
                                • <strong>{t.name}</strong> deneme süresi {t.trialEndDate ? new Date(t.trialEndDate).toLocaleDateString('tr-TR') : 'yakında'} bitecek.
                            </p>
                        ))}
                    </div>
                </div>
            )}

            {/* Upcoming Payments Banner */}
            {stats.upcoming.length > 0 && (
                <div style={{
                    padding: '20px', borderRadius: '24px', background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    marginBottom: '32px', boxShadow: '0 15px 30px -10px rgba(239, 68, 68, 0.4)',
                    position: 'relative', overflow: 'hidden'
                }}>
                    <div style={{ position: 'relative', zIndex: 1 }}>
                        <p style={{ color: '#fff', fontSize: '0.85rem', fontWeight: '800', marginBottom: '4px' }}>⚠️ YAKLAŞAN ÖDEMELER</p>
                        <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.8rem' }}>
                            {stats.upcoming.length} aboneliğin ödemesi 3 gün içinde yapılacak.
                        </p>
                    </div>
                    <div style={{ position: 'absolute', top: -20, right: -20, width: 80, height: 80, background: 'rgba(255,255,255,0.2)', borderRadius: '50%' }} />
                </div>
            )}

            {/* Retention Check / Usage Reminder */}
            {stats.oldestSubs.length > 0 && (
                <div style={{
                    padding: '20px', borderRadius: '24px', background: '#1c1c1e',
                    border: '1px solid #3b82f640', marginBottom: '32px',
                    display: 'flex', alignItems: 'center', gap: '16px'
                }}>
                    <div style={{ fontSize: '24px' }}>🧼</div>
                    <div style={{ flex: 1 }}>
                        <p style={{ fontSize: '0.85rem', fontWeight: '700', color: '#fff' }}>Hala kullanıyor musun?</p>
                        <p style={{ fontSize: '0.75rem', color: '#888', marginTop: '2px' }}>
                            <strong>{stats.oldestSubs[0].name}</strong> 6 aydır aktif. İncelemek ister misin?
                        </p>
                    </div>
                </div>
            )}

            {/* Subscription List */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '800' }}>Aktif Abonelikler</h3>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        style={{ color: config.theme.primaryColor, background: 'none', border: 'none', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer' }}
                    >
                        + Yeni Ekle
                    </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {loading ? <p style={{ textAlign: 'center', color: '#666' }}>Yükleniyor...</p> :
                        subscriptions.length === 0 ? <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>Henüz abonelik eklemedin.</p> :
                            subscriptions.map(s => (
                                <div
                                    key={s.id}
                                    onClick={() => { setEditingSubscription(s); setIsAddModalOpen(true); }}
                                    style={{
                                        background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '24px',
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                        border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{
                                            width: 44, height: 44, borderRadius: '14px', background: 'rgba(255,255,255,0.05)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem'
                                        }}>
                                            {s.category === 'Streaming' ? '📺' : s.category === 'Yazılım' ? '💻' : s.category === 'Oyun' ? '🎮' : s.category === 'Spor' ? '💪' : s.category === 'Eğitim' ? '📚' : '🔹'}
                                        </div>
                                        <div>
                                            <p style={{ fontWeight: '700', fontSize: '0.95rem' }}>{s.name}</p>
                                            <p style={{ fontSize: '0.75rem', color: '#666' }}>
                                                {s.billingCycle === 'monthly' ? 'Aylık' : 'Yıllık'} • {new Date(s.nextPaymentDate).toLocaleDateString('tr-TR')}
                                            </p>
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <p style={{ fontWeight: '800', fontSize: '1rem' }}>{formatMoney(s.amount, s.currency)}</p>
                                        {s.isTrial && <span style={{ fontSize: '0.65rem', background: '#facc15', color: '#000', padding: '2px 6px', borderRadius: '6px', fontWeight: '700' }}>TRIAL</span>}
                                    </div>
                                </div>
                            ))
                    }
                </div>
            </div>

            {/* Category Breakdown */}
            <div style={{ marginBottom: '40px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '16px' }}>Kategori Dağılımı</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {Object.entries(stats.categories).sort((a, b) => b[1] - a[1]).map(([cat, val]) => (
                        <div key={cat}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.85rem' }}>
                                <span style={{ color: '#aaa' }}>{cat}</span>
                                <span style={{ fontWeight: '700' }}>{formatMoney(val)}</span>
                            </div>
                            <div style={{ height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px' }}>
                                <div style={{ width: `${(val / stats.monthlyLoad) * 100}%`, height: '100%', background: config.theme.primaryColor, borderRadius: '2px' }} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* FAB */}
            <button
                onClick={() => setIsAddModalOpen(true)}
                style={{
                    position: 'fixed', bottom: '32px', right: '32px',
                    width: '64px', height: '64px', borderRadius: '50%',
                    background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                    color: '#fff', border: 'none', fontSize: '32px', cursor: 'pointer',
                    boxShadow: `0 12px 28px -4px ${config.theme.primaryColor}80, inset 0 1px 0 rgba(255,255,255,0.3)`,
                    zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
                }}
                onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
                +
            </button>
        </div>
    );
};
