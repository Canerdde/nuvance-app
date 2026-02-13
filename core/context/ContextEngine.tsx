"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { UserContext, ContextConfig } from '../types';
import { CONTEXT_CONFIGS } from '../config/contexts';
import { useAuth } from './AuthProvider';

interface ContextEngineState {
    currentContext: UserContext | null;
    config: ContextConfig | null;
    setContext: (context: UserContext | null) => void;
    isLoading: boolean;
}

const ContextEngineContext = createContext<ContextEngineState | undefined>(undefined);

export function ContextEngineProvider({ children }: { children: ReactNode }) {
    const { profile, isInitialized: authInitialized } = useAuth();
    const [currentContext, setCurrentContext] = useState<UserContext | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const hasAutoSwitched = useRef(false);

    useEffect(() => {
        // 1. Initial Load from Local Storage (Sync with Auth)
        const saved = localStorage.getItem('nuvance_context');
        if (saved && CONTEXT_CONFIGS[saved as UserContext]) {
            setCurrentContext(saved as UserContext);
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        // 2. Intelligent Auto-Switching
        // Only trigger if auth is initialized, we have a profile, and we haven't auto-switched yet this session
        if (authInitialized && !hasAutoSwitched.current) {
            // We only switch if we have a profile with a groupId
            if (profile?.groupId && !currentContext) {
                setContext('family');
            }
            hasAutoSwitched.current = true;
        }
    }, [profile, authInitialized, currentContext]);

    // Apply theme on initial load if context exists
    useEffect(() => {
        if (authInitialized && currentContext) {
            const theme = CONTEXT_CONFIGS[currentContext].theme;
            document.documentElement.style.setProperty('--primary-color', theme.primaryColor);
            document.documentElement.style.setProperty('--secondary-color', theme.accentColor);
        }
    }, [currentContext, authInitialized]);

    // ABSOLUTE GUARD: Do not render anything until initialized
    if (!authInitialized) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
                <div style={{ color: '#fff', fontSize: '1rem', opacity: 0.5 }}>Yükleniyor...</div>
            </div>
        );
    }

    const setContext = (context: UserContext | null) => {
        console.debug("[ContextEngine] Setting context to:", context);
        setCurrentContext(context);
        if (context) {
            localStorage.setItem('nuvance_context', context);
            // Update CSS Variables
            const theme = CONTEXT_CONFIGS[context].theme;
            document.documentElement.style.setProperty('--primary-color', theme.primaryColor);
            document.documentElement.style.setProperty('--secondary-color', theme.accentColor);
        } else {
            localStorage.removeItem('nuvance_context');
            document.documentElement.style.removeProperty('--primary-color');
            document.documentElement.style.removeProperty('--secondary-color');
        }
    };

    const value = {
        currentContext,
        config: currentContext ? CONTEXT_CONFIGS[currentContext] : null,
        setContext,
        isLoading: false // Initialization is now handled by the absolute guard above
    };

    return (
        <ContextEngineContext.Provider value={value}>
            {children}
        </ContextEngineContext.Provider>
    );
}

export function useNuvanceContext() {
    const context = useContext(ContextEngineContext);
    if (context === undefined) {
        throw new Error('useNuvanceContext must be used within a ContextEngineProvider');
    }
    return context;
}

export function generateContextConfig(context: UserContext): ContextConfig {
    return CONTEXT_CONFIGS[context];
}
