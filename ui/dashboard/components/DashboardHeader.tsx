"use client";

import React from 'react';
import { ContextConfig } from '@/core/types';

interface DashboardHeaderProps {
    config: ContextConfig;
    onSetContext: (context: any) => void;
}

const DashboardHeader = ({ config, onSetContext }: DashboardHeaderProps) => {
    return (
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{config.label} Modu</h1>
                <p style={{ color: 'var(--text-muted)' }}>Nuvance Dashboard</p>
            </div>
            <button
                onClick={() => onSetContext(null)}
                style={{ fontSize: '0.8rem', padding: '8px 12px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', color: 'var(--foreground)', cursor: 'pointer' }}
            >
                Mod Değiştir
            </button>
        </header>
    );
};

export default React.memo(DashboardHeader);
