"use client";

import React, { useState, useMemo } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useTransactions } from '../../core/hooks/useTransactions';
import { AddTransactionModal } from '../transaction/AddTransactionModal';
import { Transaction } from '../../core/types';

export const DebtDashboard = () => {
    const { config, setContext } = useNuvanceContext();
    const { transactions, loading, refresh } = useTransactions();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [filter, setFilter] = useState<'all' | 'receivable' | 'debt'>('all');

    if (!config) return null;

    const formatMoney = (amount: number, currency: string = 'TRY') => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // --- Stats Calculation ---
    const stats = useMemo(() => {
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        return transactions.reduce((acc, t) => {
            if (t.meta?.isCompleted) return acc;

            const dueDate = t.meta?.dueDate ? new Date(t.meta.dueDate) : null;
            if (dueDate) dueDate.setHours(0, 0, 0, 0);

            const isReceivable = (t.type === 'receivable' || (t.context === 'debt' && t.type === 'income'));
            if (isReceivable) {
                acc.totalReceivable += t.amount;
            } else if (t.type === 'debt' || (t.context === 'debt' && t.type === 'expense')) {
                acc.totalDebt += t.amount;
            }

            if (dueDate) {
                const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                if (diffDays === 0) {
                    acc.todayCount++;
                } else if (diffDays > 0 && diffDays <= 2) {
                    acc.approachingCount++;
                }
            }

            return acc;
        }, { totalReceivable: 0, totalDebt: 0, approachingCount: 0, todayCount: 0 });
    }, [transactions]);

    const filteredTransactions = transactions.filter(t => {
        if (filter === 'all') return true;
        if (filter === 'receivable') return t.type === 'receivable' || (t.context === 'debt' && t.type === 'income');
        if (filter === 'debt') return t.type === 'debt' || (t.context === 'debt' && t.type === 'expense');
        return true;
    }).sort((a, b) => {
        // Show incomplete first, then by date
        if (!!a.meta?.isCompleted !== !!b.meta?.isCompleted) {
            return a.meta?.isCompleted ? 1 : -1;
        }
        return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    const getStatusInfo = (t: Transaction) => {
        if (t.meta?.isCompleted) return { label: 'Tamamlandı', color: '#4ade80', bg: '#4ade8015' };

        const dueDate = t.meta?.dueDate ? new Date(t.meta.dueDate) : null;
        if (!dueDate) return { label: 'Bekliyor', color: '#888', bg: 'rgba(255,255,255,0.05)' };

        const now = new Date();
        now.setHours(0, 0, 0, 0);
        dueDate.setHours(0, 0, 0, 0);

        const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const isReceivable = t.type === 'receivable' || (t.context === 'debt' && t.type === 'income');
        const action = isReceivable ? 'alınacak' : 'ödenecek';

        if (diffDays < 0) {
            const absDays = Math.abs(diffDays);
            return {
                label: `${absDays} gündür gecikmiş`,
                color: '#f87171',
                bg: '#f8717115'
            };
        }

        if (diffDays === 0) {
            return {
                label: `Bugün ${action}`,
                color: '#facc15',
                bg: '#facc1515'
            };
        }

        if (diffDays <= 2) {
            return {
                label: `${diffDays} gün sonra ${action}`,
                color: '#facc15',
                bg: '#facc1515'
            };
        }

        return { label: 'Bekliyor', color: '#888', bg: 'rgba(255,255,255,0.05)' };
    };

    return (
        <div style={{ padding: '20px', paddingBottom: '100px', maxWidth: '600px', margin: '0 auto' }}>
            <AddTransactionModal
                isOpen={isAddModalOpen}
                onClose={() => { setIsAddModalOpen(false); setEditingTransaction(null); refresh(); }}
                editTransaction={editingTransaction}
            />

            {/* Header */}
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '40px', height: '40px', borderRadius: '14px',
                        background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '20px', fontWeight: 'bold', color: '#fff'
                    }}>
                        🤝
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{config.label}</h1>
                        <p style={{ fontSize: '0.8rem', color: '#888' }}>Para İlişkileri Takibi</p>
                    </div>
                </div>

                <button
                    onClick={() => setContext(null as any)}
                    style={{
                        background: 'rgba(255,255,255,0.05)', border: 'none',
                        padding: '8px 16px', borderRadius: '16px',
                        color: '#fff', fontSize: '0.85rem', fontWeight: '500',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                    }}
                >
                    ⇄ Değiştir
                </button>
            </header>

            {/* Top Summary Card */}
            <div style={{
                background: '#1c1c1e', padding: '24px', borderRadius: '28px',
                border: '1px solid rgba(255,255,255,0.05)', marginBottom: '32px',
                display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px'
            }}>
                <div style={{ gridColumn: 'span 2', textAlign: 'center', paddingBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <p style={{ color: '#888', fontSize: '0.9rem', marginBottom: '4px' }}>Toplam Net Durum</p>
                    <h2 style={{ fontSize: '2.5rem', fontWeight: '800', color: (stats.totalReceivable - stats.totalDebt) >= 0 ? '#4ade80' : '#f87171' }}>
                        {formatMoney(stats.totalReceivable - stats.totalDebt)}
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: (stats.totalReceivable - stats.totalDebt) >= 0 ? '#4ade80cc' : '#f87171cc', marginTop: '4px', fontWeight: '500' }}>
                        {(stats.totalReceivable - stats.totalDebt) > 0 ? 'Alacakların borçlarından fazla (Alacaklı durumdasın)' :
                            (stats.totalReceivable - stats.totalDebt) < 0 ? 'Borçların alacaklarından fazla (Dikkatli olmalısın)' :
                                'Tüm hesapların dengede.'}
                    </p>
                </div>
                <div>
                    <p style={{ color: '#888', fontSize: '0.8rem', marginBottom: '4px' }}>Alacaklarım</p>
                    <p style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#4ade80' }}>{formatMoney(stats.totalReceivable)}</p>
                </div>
                <div>
                    <p style={{ color: '#888', fontSize: '0.8rem', marginBottom: '4px' }}>Borçlarım</p>
                    <p style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#f87171' }}>{formatMoney(stats.totalDebt)}</p>
                </div>

                <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    {stats.todayCount > 0 && (
                        <div style={{ background: '#facc1525', padding: '12px 16px', borderRadius: '16px', border: '1px solid #facc1540', display: 'flex', alignItems: 'center', gap: '10px', animation: 'pulse 2s infinite' }}>
                            <span style={{ fontSize: '1.2rem' }}>📅</span>
                            <p style={{ margin: 0, fontSize: '0.85rem', color: '#facc15', fontWeight: '700' }}>
                                Bugün vadesi gelen {stats.todayCount} kayıt var!
                            </p>
                        </div>
                    )}

                    {stats.todayCount === 0 && (
                        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '8px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '0.9rem' }}>✨</span>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: '#888' }}>
                                Bugün vadesi olan bir ödeme veya alacak yok.
                            </p>
                        </div>
                    )}

                    {stats.approachingCount > 0 && (
                        <div style={{ background: '#facc1515', padding: '12px 16px', borderRadius: '16px', border: '1px solid #facc1520', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '1.1rem' }}>⏰</span>
                            <p style={{ margin: 0, fontSize: '0.85rem', color: '#facc15cc', fontWeight: '600' }}>
                                Yaklaşan {stats.approachingCount} ödeme / tahsilat var.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Filters */}
            <div className="no-scrollbar" style={{ display: 'flex', gap: '10px', marginBottom: '24px', overflowX: 'auto', paddingBottom: '4px' }}>
                {(['all', 'receivable', 'debt'] as const).map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        style={{
                            padding: '10px 18px', borderRadius: '16px', border: 'none',
                            background: filter === f ? config.theme.primaryColor : 'rgba(255,255,255,0.05)',
                            color: filter === f ? '#fff' : '#888',
                            fontWeight: '600', fontSize: '0.85rem', whiteSpace: 'nowrap',
                            cursor: 'pointer', transition: 'all 0.2s'
                        }}
                    >
                        {f === 'all' ? 'Tümü' : f === 'receivable' ? 'Alacaklar' : 'Borçlar'}
                    </button>
                ))}
            </div>

            {/* List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {loading ? <p style={{ textAlign: 'center', color: '#666' }}>Yükleniyor...</p> :
                    filteredTransactions.length === 0 ? (
                        <div style={{
                            textAlign: 'center',
                            padding: '48px 20px',
                            background: 'rgba(255,255,255,0.02)',
                            borderRadius: '32px',
                            border: '1px dashed rgba(255,255,255,0.1)'
                        }}>
                            <span style={{ fontSize: '3rem', display: 'block', marginBottom: '16px' }}>🤝</span>
                            <h3 style={{ color: '#fff', fontSize: '1.1rem', marginBottom: '8px' }}>Pırıl pırıl bir sayfa!</h3>
                            <p style={{ color: '#888', fontSize: '0.9rem', lineHeight: '1.5' }}>
                                Şimdilik aktif bir borç ya da alacağın görünmüyor.<br />
                                Yeni bir kayıt eklemek için alttaki "+" butonunu kullanabilirsin.
                            </p>
                        </div>
                    ) :
                        filteredTransactions.map(t => {
                            const isReceivable = t.type === 'receivable' || (t.context === 'debt' && t.type === 'income');
                            const status = getStatusInfo(t);

                            return (
                                <div
                                    key={t.id}
                                    onClick={() => { setEditingTransaction(t); setIsAddModalOpen(true); }}
                                    style={{
                                        background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '24px',
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                        cursor: 'pointer', border: '1px solid rgba(255,255,255,0.02)',
                                        opacity: t.meta?.isCompleted ? 0.6 : 1
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                        <div style={{
                                            width: 48, height: 48, borderRadius: 16, background: isReceivable ? '#4ade8015' : '#f8717115',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem'
                                        }}>
                                            {isReceivable ? '📥' : '📤'}
                                        </div>
                                        <div>
                                            <p style={{ fontWeight: '600', fontSize: '1rem', color: '#fff' }}>
                                                {t.meta?.relatedPerson || t.description || (isReceivable ? 'Alacak' : 'Borç')}
                                            </p>
                                            <p style={{ fontSize: '0.8rem', color: '#666' }}>
                                                {t.description && t.meta?.relatedPerson ? t.description + ' • ' : ''}
                                                {t.meta?.dueDate ? new Date(t.meta.dueDate).toLocaleDateString('tr-TR') : 'Tarih yok'}
                                            </p>
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <p style={{
                                            fontWeight: '800', fontSize: '1.1rem',
                                            color: isReceivable ? '#4ade80' : '#f87171',
                                            marginBottom: '4px'
                                        }}>
                                            {formatMoney(t.amount, t.meta?.currency || 'TRY')}
                                        </p>
                                        <div style={{
                                            display: 'inline-block', padding: '4px 10px', borderRadius: '8px',
                                            background: status.bg, color: status.color,
                                            fontSize: '0.7rem', fontWeight: 'bold', textTransform: 'uppercase'
                                        }}>
                                            {status.label}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
            </div>

            {/* FAB */}
            <button
                onClick={() => setIsAddModalOpen(true)}
                style={{
                    position: 'fixed', bottom: '32px', right: '32px',
                    width: '64px', height: '64px', borderRadius: '50%',
                    background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                    color: '#fff', border: 'none',
                    fontSize: '32px',
                    boxShadow: `0 12px 28px -4px ${config.theme.primaryColor}80, inset 0 1px 0 rgba(255,255,255,0.3)`,
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 100, transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
                }}
                onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
                +
            </button>

            <style jsx>{`
                @keyframes pulse {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.02); }
                    100% { transform: scale(1); }
                }
            `}</style>
            <style jsx>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};
