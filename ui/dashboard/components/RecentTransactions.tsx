"use client";

import React from 'react';
import { Transaction, ContextConfig } from '@/core/types';

interface RecentTransactionsProps {
    transactions: Transaction[];
    loading: boolean;
    config: ContextConfig;
    formatMoney: (amount: number) => string;
    onAddClick: () => void;
}

const LIST_CONTAINER_STYLE: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
};

const TRANSACTION_ITEM_STYLE: React.CSSProperties = {
    background: 'var(--card-bg)',
    padding: '16px',
    borderRadius: 'var(--radius-md)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
};

const RecentTransactions = ({ transactions, loading, config, formatMoney, onAddClick }: RecentTransactionsProps) => {
    return (
        <div style={{ animation: 'slideUp 0.5s ease-out 0.2s backwards' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '600' }}>Son Hareketler</h3>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <a href="/transactions" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tümü</a>
                    <button
                        onClick={onAddClick}
                        style={{ fontSize: '0.8rem', color: config.theme.primaryColor, background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                        + Hızlı Ekle
                    </button>
                </div>
            </div>

            <div style={LIST_CONTAINER_STYLE}>
                {loading ? (
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Yükleniyor...</p>
                ) : transactions.length === 0 ? (
                    <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: 'var(--radius-md)', textAlign: 'center', color: 'var(--text-muted)' }}>
                        Bu ay henüz hareket yok.
                    </div>
                ) : (
                    transactions.map(t => (
                        <div key={t.id} style={TRANSACTION_ITEM_STYLE}>
                            <div>
                                <p style={{ fontWeight: '500' }}>{t.description}</p>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                    {new Date(t.date).toLocaleDateString()}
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

export default React.memo(RecentTransactions);
