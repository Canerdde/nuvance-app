import { IAuthService, UserProfile } from './IAuthService';
import { supabase } from '../lib/supabaseClient';

export class SupabaseAuthService implements IAuthService {
    signIn(email: string, password: string): Promise<{ user: UserProfile | null; error: any }> {
        return supabase.auth.signInWithPassword({
            email,
            password
        }).then(({ data, error }) => {
            if (error || !data.user) return { user: null, error: error || 'Login failed' };
            const basicUser: UserProfile = {
                id: data.user.id,
                email: data.user.email!
            };
            return { user: basicUser, error: null };
        });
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
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session?.user) return null;

        try {
            const { data: profile, error } = await supabase
                .from('profiles')
                .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
                .eq('id', session.user.id)
                .single();

            if (error) {
                console.error("[AuthService] Profile fetch error:", error.message);
                // Return basic info on profile failure to prevent total lockout
                return { id: session.user.id, email: session.user.email! };
            }

            return {
                id: session.user.id,
                email: session.user.email!,
                fullName: profile?.full_name,
                avatarUrl: profile?.avatar_url,
                groupId: profile?.group_id,
                role: profile?.role
            };
        } catch (e) {
            console.error("[AuthService] Unexpected error in getCurrentUser:", e);
            return { id: session.user.id, email: session.user.email! };
        }
    }

    onAuthStateChange(callback: (user: UserProfile | null) => void): () => void {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (!session?.user) {
                callback(null);
                return;
            }

            // We let the provider handle the awaited profile fetch if needed,
            // but for simplicity here we emit what we can find.
            try {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
                    .eq('id', session.user.id)
                    .single();

                callback({
                    id: session.user.id,
                    email: session.user.email!,
                    fullName: profile?.full_name,
                    avatarUrl: profile?.avatar_url,
                    groupId: profile?.group_id,
                    role: profile?.role
                });
            } catch (e) {
                callback({ id: session.user.id, email: session.user.email! });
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
