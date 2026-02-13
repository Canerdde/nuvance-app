"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { IAuthService, UserProfile } from '../services/IAuthService';
import { SupabaseAuthService } from '../services/SupabaseAuthService';

interface AuthActionsContextType {
    signIn: (email: string, pass: string) => Promise<any>;
    signUp: (email: string, pass: string) => Promise<any>;
    signOut: () => Promise<void>;
    refresh: () => Promise<void>;
    updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

interface AuthStateContextType {
    user: UserProfile | null;
    profile: UserProfile | null;
    isInitialized: boolean;
}

const AuthStateContext = createContext<AuthStateContextType | undefined>(undefined);
const AuthActionsContext = createContext<AuthActionsContextType | undefined>(undefined);

// Singleton service instance
const authService = new SupabaseAuthService();

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);

    const refresh = useCallback(async () => {
        // Force a re-fetch of the profile if session exists
        const currentUser = await authService.getCurrentUser();
        if (currentUser) {
            setUser(currentUser);
            setProfile(currentUser);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const initAuth = async () => {
            try {
                // 1. Get Session
                const basicUser = await authService.getSessionUser();

                if (!basicUser) {
                    if (isMounted) {
                        setUser(null);
                        setProfile(null);
                        setIsInitialized(true);
                    }
                    return;
                }

                if (isMounted) setUser(basicUser);

                // 2. Await Profile
                try {
                    const fullProfile = await authService.getCurrentUser();
                    if (isMounted) setProfile(fullProfile);
                } catch (profileError) {
                    console.error("[Auth] Deterministic Profile Fetch Failed:", profileError);
                    if (isMounted) setProfile(null);
                }

                // 3. Mark Initialized
                if (isMounted) setIsInitialized(true);

            } catch (err) {
                console.error("[Auth] Deterministic Initialization exploded:", err);
                if (isMounted) {
                    setUser(null);
                    setProfile(null);
                    setIsInitialized(true);
                }
            }
        };

        initAuth();

        // Subscribe to changes
        const unsubscribe = authService.onAuthStateChange((u) => {
            if (isMounted) {
                // When auth state changes, we might get basic or full info
                // If it's a logout (u === null), clear everything
                if (!u) {
                    setUser(null);
                    setProfile(null);
                    setIsInitialized(true);
                } else {
                    // It's a login or profile update
                    setUser(u);
                    setProfile(u);
                    setIsInitialized(true);
                }
            }
        });

        return () => {
            isMounted = false;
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

    const stateValue = useMemo(() => ({ user, profile, isInitialized }), [user, profile, isInitialized]);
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
