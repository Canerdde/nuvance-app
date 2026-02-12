"use client";

import React from 'react';
import { ContextConfig } from '@/core/types';

interface FABProps {
    config: ContextConfig;
    onClick: () => void;
}

const FAB = ({ config, onClick }: FABProps) => {
    return (
        <button
            onClick={onClick}
            style={{
                position: 'fixed', bottom: '24px', right: '24px',
                width: '56px', height: '56px', borderRadius: '50%',
                background: config.theme.primaryColor,
                color: '#fff', border: 'none',
                fontSize: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 100
            }}
        >
            +
        </button>
    );
};

export default React.memo(FAB);
