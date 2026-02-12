"use client";

import React from 'react';
import { ContextConfig } from '@/core/types';

interface SummaryCardsProps {
    config: ContextConfig;
    balance: number;
    loading: boolean;
    formatMoney: (amount: number) => string;
}

const CARD_ANIMATION_STYLE: React.CSSProperties = {
    borderRadius: 'var(--radius-lg)',
    padding: '24px',
    color: '#fff',
    marginBottom: '24px',
    boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)',
    position: 'relative',
    overflow: 'hidden',
    animation: 'slideUp 0.5s ease-out'
};

const CIRCLE_STYLE: React.CSSProperties = {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 100,
    height: 100,
    background: 'rgba(255,255,255,0.2)',
    borderRadius: '50%'
};

const STAT_GRID_STYLE: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
    marginBottom: '32px',
    animation: 'slideUp 0.5s ease-out 0.1s backwards'
};

const PANEL_STYLE: React.CSSProperties = {
    padding: '20px',
    borderRadius: 'var(--radius-md)'
};

const SummaryCards = ({ config, balance, loading, formatMoney }: SummaryCardsProps) => {
    return (
        <>
            <div style={{
                ...CARD_ANIMATION_STYLE,
                background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
            }}>
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <p style={{ opacity: 0.8, marginBottom: '4px' }}>{config.labels.balance}</p>
                    <h2 style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                        {loading ? '...' : formatMoney(balance)}
                    </h2>
                </div>
                <div style={CIRCLE_STYLE} />
            </div>

            <div style={STAT_GRID_STYLE}>
                <div className="glass-panel" style={PANEL_STYLE}>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{config.labels.income}</p>
                    <p style={{ fontSize: '1.2rem', fontWeight: '600', color: '#10b981' }}>—</p>
                </div>
                <div className="glass-panel" style={PANEL_STYLE}>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{config.labels.expense}</p>
                    <p style={{ fontSize: '1.2rem', fontWeight: '600', color: '#ef4444' }}>—</p>
                </div>
            </div>
        </>
    );
};

export default React.memo(SummaryCards);
