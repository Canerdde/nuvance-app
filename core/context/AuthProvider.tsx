"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { IAuthService, UserProfile } from '../services/IAuthService';
import { SupabaseAuthService } from '../services/SupabaseAuthService';

interface AuthStateContextType {
    user: UserProfile | null;
    loading: boolean;
    isInitialized: boolean;
}

interface AuthActionsContextType {
    signIn: (email: string, pass: string) => Promise<any>;
    signUp: (email: string, pass: string) => Promise<any>;
    signOut: () => Promise<void>;
    refresh: () => Promise<void>;
    updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthStateContext = createContext<AuthStateContextType | undefined>(undefined);
const AuthActionsContext = createContext<AuthActionsContextType | undefined>(undefined);

// Singleton service instance
const authService = new SupabaseAuthService();

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [isInitialized, setIsInitialized] = useState(false);

    const refresh = useCallback(async () => {
        setLoading(true);
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
        setLoading(false);
    }, []);

    useEffect(() => {
        // Check active session
        const initAuth = async () => {
            const currentUser = await authService.getCurrentUser();
            setUser(currentUser);
            setLoading(false);
            setIsInitialized(true);
        };
        initAuth();

        // Subscribe to changes
        const unsubscribe = authService.onAuthStateChange((u) => {
            setUser(u);
            setLoading(false);
        });

        return () => {
            unsubscribe();
        };
    }, []);

    const signIn = useCallback(async (email: string, pass: string) => {
        return authService.signIn(email, pass);
    }, []);

    const signUp = useCallback(async (email: string, pass: string) => {
        return authService.signUp(email, pass);
    }, []);

    const signOut = useCallback(async () => {
        return authService.signOut();
    }, []);

    const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
        await authService.updateProfile(updates);
        await refresh();
    }, [refresh]);

    const stateValue = useMemo(() => ({ user, loading, isInitialized }), [user, loading, isInitialized]);
    const actionsValue = useMemo(() => ({ signIn, signUp, signOut, refresh, updateProfile }), [signIn, signUp, signOut, refresh, updateProfile]);

    return (
        <AuthStateContext.Provider value={stateValue}>
            <AuthActionsContext.Provider value={actionsValue}>
                {children}
            </AuthActionsContext.Provider>
        </AuthStateContext.Provider>
    );
};

export const useAuth = () => {
    const state = useContext(AuthStateContext);
    const actions = useContext(AuthActionsContext);
    if (!state || !actions) throw new Error("useAuth must be used within AuthProvider");
    return { ...state, ...actions };
};

export const useAuthState = () => {
    const context = useContext(AuthStateContext);
    if (!context) throw new Error("useAuthState must be used within AuthProvider");
    return context;
};

export const useAuthActions = () => {
    const context = useContext(AuthActionsContext);
    if (!context) throw new Error("useAuthActions must be used within AuthProvider");
    return context;
};
