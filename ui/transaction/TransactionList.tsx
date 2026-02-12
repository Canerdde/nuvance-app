"use client";

import React from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useTransactions } from '../../core/hooks/useTransactions';

export const TransactionList = () => {
    const { config } = useNuvanceContext();
    const { transactions, loading } = useTransactions();

    if (!config) return null;

    const formatMoney = (amount: number) => {
        return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
    };

    return (
        <div style={{ padding: '20px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '24px' }}>Tüm Hareketler</h1>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {loading ? (
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Yükleniyor...</p>
                ) : transactions.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>
                        Henüz işlem yok.
                    </div>
                ) : (
                    transactions.map(t => (
                        <div key={t.id} style={{
                            background: 'var(--card-bg)', padding: '16px', borderRadius: 'var(--radius-md)',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                        }}>
                            <div>
                                <p style={{ fontWeight: '500' }}>{t.description}</p>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                    {new Date(t.date).toLocaleDateString()} &middot; {config.labels[t.type as keyof typeof config.labels] || t.type}
                                    {config.id === 'family' && t.userId !== 'demo-user' && (
                                        <span style={{ marginLeft: '8px', background: '#eab308', color: '#000', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold' }}>
                                            Eş
                                        </span>
                                    )}
                                </p>
                            </div>
                            <span style={{
                                fontWeight: 'bold',
                                color: t.type === 'income' ? '#10b981' : '#ef4444'
                            }}>
                                {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount)}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
