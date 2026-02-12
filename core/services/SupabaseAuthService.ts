import { IAuthService, UserProfile } from './IAuthService';
import { supabase } from '../lib/supabaseClient';

export class SupabaseAuthService implements IAuthService {
    async signIn(email: string, password: string): Promise<{ user: UserProfile | null; error: any }> {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) return { user: null, error };

        const { data: profile } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
            .eq('id', data.user.id)
            .single();

        return {
            user: data.user ? {
                id: data.user.id,
                email: data.user.email!,
                fullName: profile?.full_name,
                avatarUrl: profile?.avatar_url,
                groupId: profile?.group_id,
                role: profile?.role,
                notificationsEnabled: profile?.notifications_enabled
            } : null,
            error: null
        };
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

    async getCurrentUser(): Promise<UserProfile | null> {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return null;

        let { data: profile, error } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
            .eq('id', session.user.id)
            .single();

        // If profile doesn't exist (406 or PGRST116), try to create it
        const isNotFoundError = error && (error.code === 'PGRST116' || (error as any).status === 406 || error.message?.includes('JSON object'));

        if (isNotFoundError) {
            const { data: newProfile, error: insertError } = await supabase
                .from('profiles')
                .insert({ id: session.user.id })
                .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
                .single();

            if (!insertError) {
                profile = newProfile;
            } else {
                console.error("Profile auto-creation error:", insertError);
            }
        } else if (error) {
            console.error("Profile fetch error in getCurrentUser:", error);
        }

        return {
            id: session.user.id,
            email: session.user.email!,
            fullName: profile?.full_name,
            avatarUrl: profile?.avatar_url,
            groupId: profile?.group_id,
            role: profile?.role
        };
    }

    onAuthStateChange(callback: (user: UserProfile | null) => void): () => void {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
            if (session?.user) {
                // Fetch profile to get full details including groupId
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('id, full_name, avatar_url, group_id, role, notifications_enabled')
                    .eq('id', session.user.id)
                    .single();

                if (profileError) {
                    console.error("Profile fetch error in onAuthStateChange:", profileError);
                }

                callback({
                    id: session.user.id,
                    email: session.user.email!,
                    fullName: profile?.full_name,
                    avatarUrl: profile?.avatar_url,
                    groupId: profile?.group_id,
                    role: profile?.role,
                    notificationsEnabled: profile?.notifications_enabled
                });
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
