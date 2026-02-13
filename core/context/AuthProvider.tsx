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
    authMode: 'guest' | 'cloud';
}

const AuthStateContext = createContext<AuthStateContextType | undefined>(undefined);
const AuthActionsContext = createContext<AuthActionsContextType | undefined>(undefined);

// Singleton service instance
const authService = new SupabaseAuthService();

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);
    const [authMode, setAuthMode] = useState<'guest' | 'cloud'>('guest');

    const refresh = useCallback(async () => {
        if (authMode === 'guest') return;
        // Force a re-fetch of the profile if session exists
        const currentUser = await authService.getCurrentUser();
        if (currentUser) {
            setUser(currentUser);
            setProfile(currentUser);
        }
    }, [authMode]);

    useEffect(() => {
        let isMounted = true;

        const initAuth = async () => {
            try {
                // 1. Get Session (Fastest path to UI)
                const basicUser = await authService.getSessionUser();

                if (isMounted) {
                    if (!basicUser) {
                        setAuthMode('guest');
                        setUser(null);
                        setProfile(null);
                    } else {
                        setAuthMode('cloud');
                        setUser(basicUser);

                        // Background: Fetch Profile (Does not block UI)
                        authService.getCurrentUser()
                            .then(fullProfile => {
                                if (isMounted && fullProfile) {
                                    setProfile(fullProfile);
                                }
                            })
                            .catch(err => {
                                console.error("[Auth] Background Profile Fetch Failed:", err);
                                if (isMounted) setProfile(null);
                            });
                    }
                    setIsInitialized(true);
                }

            } catch (err) {
                console.error("[Auth] Initialization error:", err);
                if (isMounted) {
                    setAuthMode('guest');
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
                // When auth state changes, update user immediately
                setUser(u);
                setAuthMode(u ? 'cloud' : 'guest');
                setIsInitialized(true);

                if (!u) {
                    setProfile(null);
                } else {
                    // Refresh profile in background if we just got a user
                    authService.getCurrentUser()
                        .then(p => isMounted && setProfile(p))
                        .catch(() => isMounted && setProfile(null));
                }
            }
        });

        return () => {
            isMounted = false;
            unsubscribe();
        };
    }, []);

    // 4. HARD GUARANTEE: Never stay in loading state longer than 2 seconds
    useEffect(() => {
        if (!isInitialized) {
            const fallback = setTimeout(() => {
                console.warn("[Auth] Initialization safety timeout reached. Forcing isInitialized(true).");
                setIsInitialized(true);
            }, 2000);
            return () => clearTimeout(fallback);
        }
    }, [isInitialized]);

    const signIn = useCallback(async (email: string, pass: string) => {
        const res = await authService.signIn(email, pass);
        if (res.user) {
            setAuthMode('cloud');
        }
        return res;
    }, []);

    const signUp = useCallback(async (email: string, pass: string) => {
        const res = await authService.signUp(email, pass);
        if (res.user) {
            setAuthMode('cloud');
        }
        return res;
    }, []);

    const signOut = useCallback(async () => {
        await authService.signOut();
        setAuthMode('guest');
    }, []);

    const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
        if (authMode === 'guest') return;
        await authService.updateProfile(updates);
        // Background refresh only
        authService.getCurrentUser().then(p => p && setProfile(p));
    }, [authMode]);

    const stateValue = useMemo(() => ({ user, profile, isInitialized, authMode }), [user, profile, isInitialized, authMode]);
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
