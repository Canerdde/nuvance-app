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
    const { user, loading: authLoading, isInitialized: authInitialized } = useAuth();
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
        // Only trigger if auth is initialized, we have a user, and we haven't auto-switched yet this session
        if (authInitialized && !hasAutoSwitched.current) {
            console.debug("[ContextEngine] Auth initialized. Checking for auto-switch. User Group:", user?.groupId);
            if (user?.groupId && !currentContext) {
                console.debug("[ContextEngine] Auto-switching to family context (user has group)");
                setContext('family');
            } else if (!user) {
                console.debug("[ContextEngine] User logged out, clearing context.");
                setCurrentContext(null);
                localStorage.removeItem('nuvance_context');
            }
            hasAutoSwitched.current = true;
        }
    }, [user, authInitialized, currentContext]);

    const isEngineLoading = isLoading || !authInitialized;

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

    // Apply theme on initial load if context exists
    useEffect(() => {
        if (!isLoading && currentContext) {
            const theme = CONTEXT_CONFIGS[currentContext].theme;
            document.documentElement.style.setProperty('--primary-color', theme.primaryColor);
            document.documentElement.style.setProperty('--secondary-color', theme.accentColor);
        }
    }, [currentContext, isLoading]);

    const value = {
        currentContext,
        config: currentContext ? CONTEXT_CONFIGS[currentContext] : null,
        setContext,
        isLoading: isEngineLoading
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
