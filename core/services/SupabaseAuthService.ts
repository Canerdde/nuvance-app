import { IAuthService, UserProfile } from './IAuthService';
import { supabase } from '../lib/supabaseClient';

export class SupabaseAuthService implements IAuthService {
    async signIn(email: string, password: string): Promise<{ user: UserProfile | null; error: any }> {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error || !data.user) return { user: null, error: error || 'Login failed' };

        if (error || !data.user) return { user: null, error: error || 'Login failed' };

        // FIRE-AND-FORGET: Profile details are handled by onAuthStateChange subscription
        // but we return the basic user immediately to unlock the UI
        const basicUser: UserProfile = {
            id: data.user.id,
            email: data.user.email!
        };

        console.debug("[AuthService] SignIn success (session established):", basicUser.id);
        return { user: basicUser, error: null };
    }

    async signUp(email: string, password: string): Promise<{ user: UserProfile | null; error: any }> {
        const { data, error } = await supabase.auth.signUp({
            email,
            password
        });

        if (error) return { user: null, error };

        // For MVP we assume auto-signin or check email confirmation
        return {
            user: data.user ? {
                id: data.user.id,
                email: data.user.email!
            } : null,
            error: null
        };
    }

    async signOut(): Promise<void> {
        await supabase.auth.signOut();
    }

    async getSessionUser(): Promise<UserProfile | null> {
        console.debug("[AuthService] Performing fast session check...");
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return null;
        return {
            id: session.user.id,
            email: session.user.email!
        };
    }

    async getCurrentUser(): Promise<UserProfile | null> {
        console.debug("[AuthService] Getting current session...");
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
            console.error("[AuthService] GetSession Error:", sessionError);
            return null;
        }

        if (!session?.user) {
            console.debug("[AuthService] No active session found.");
            return null;
        }

        console.debug("[AuthService] Session found for:", session.user.id, "Fetching profile...");

        try {
            let { data: profile, error } = await supabase
                .from('profiles')
                .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
                .eq('id', session.user.id)
                .single();

            // Profile logic with error handling - return basic user even if profile fails
            const isNotFoundError = error && (error.code === 'PGRST116' || (error as any).status === 406 || error.message?.includes('JSON object'));

            if (isNotFoundError) {
                console.debug("[AuthService] Profile not found, creating default...");
                const { data: newProfile, error: insertError } = await supabase
                    .from('profiles')
                    .insert({ id: session.user.id })
                    .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
                    .single();

                if (!insertError) profile = newProfile;
                else console.error("[AuthService] Profile creation failed:", insertError);
            } else if (error) {
                console.error("[AuthService] Profile fetch error:", error.message);
            }

            const user = {
                id: session.user.id,
                email: session.user.email!,
                fullName: profile?.full_name,
                avatarUrl: profile?.avatar_url,
                groupId: profile?.group_id,
                role: profile?.role
            };
            console.debug("[AuthService] Current user resolved:", user.id);
            return user;
        } catch (e) {
            console.error("[AuthService] Unexpected error in getCurrentUser profile fetch:", e);
            // Non-blocking fallback: Return user from session even if DB check explodes
            return {
                id: session.user.id,
                email: session.user.email!
            };
        }
    }

    onAuthStateChange(callback: (user: UserProfile | null) => void): () => void {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.debug(`[AuthService] onAuthStateChange event: ${event}`, session?.user?.id || 'no-user');

            if (session?.user) {
                // 1. IMMEDIATE EMIT: Give the app the session user right away to unlock the UI
                const basicUser: UserProfile = {
                    id: session.user.id,
                    email: session.user.email!
                };
                callback(basicUser);

                // 2. BACKGROUND FETCH: Get profile details without blocking
                try {
                    const { data: profile, error: profileError } = await supabase
                        .from('profiles')
                        .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
                        .eq('id', session.user.id)
                        .single();

                    if (profileError) {
                        console.error("[AuthService] Background Profile Fetch Error:", profileError.message);
                        // Even on error, we already called back with basicUser, so the app is unlocked.
                        return;
                    }

                    // 3. SECONDARY EMIT: Provide enriched data when available
                    callback({
                        id: session.user.id,
                        email: session.user.email!,
                        fullName: profile?.full_name,
                        avatarUrl: profile?.avatar_url,
                        groupId: profile?.group_id,
                        role: profile?.role,
                        notificationsEnabled: profile?.notifications_enabled
                    });
                } catch (e) {
                    console.error("[AuthService] Background AuthChange Exception:", e);
                }
            } else {
                callback(null);
            }
        });

        return () => subscription.unsubscribe();
    }
    async updateProfile(updates: Partial<UserProfile>): Promise<void> {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const dbUpdates: any = {};
        if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName;
        if (updates.avatarUrl !== undefined) dbUpdates.avatar_url = updates.avatarUrl;
        if (updates.groupId !== undefined) dbUpdates.group_id = updates.groupId;
        if (updates.role !== undefined) dbUpdates.role = updates.role;
        if (updates.notificationsEnabled !== undefined) dbUpdates.notifications_enabled = updates.notificationsEnabled;

        const { error } = await supabase
            .from('profiles')
            .update(dbUpdates)
            .eq('id', session.user.id);

        if (error) throw error;
    }
}
