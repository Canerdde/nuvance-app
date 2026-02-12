import { supabase } from '../lib/supabaseClient';

export class SupabaseGroupService {
    async createGroup(name: string, ownerId: string, adminName?: string) {
        // Create the group
        const { data: group, error: groupError } = await supabase
            .from('groups')
            .insert({ name, owner_id: ownerId })
            .select()
            .single();

        if (groupError) throw groupError;

        // Automatically update/create owner's profile to belong to this group as ADMIN
        const profileUpdate: any = { id: ownerId, group_id: group.id, role: 'admin' };
        if (adminName) profileUpdate.full_name = adminName;

        const { error: profileError } = await supabase
            .from('profiles')
            .upsert(profileUpdate, { onConflict: 'id' });

        if (profileError) throw profileError;

        return group;
    }

    async getGroupDetails(groupId: string) {
        const { data, error } = await supabase
            .from('groups')
            .select('id, name')
            .eq('id', groupId)
            .single();
        if (error) throw error;
        return data;
    }

    async getMembers(groupId: string) {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url, group_id, role')
            .eq('group_id', groupId);

        if (error) throw error;
        return data;
    }

    async createInvite(groupId: string) {
        const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        const { data, error } = await supabase
            .from('group_invites')
            .insert({ group_id: groupId, token, is_used: false })
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    async validateInvite(token: string) {
        console.log(`[InviteService] Validating token: ${token}`);

        const { data: invite, error } = await supabase
            .from('group_invites')
            .select(`
                *,
                group:groups(id, name)
            `)
            .eq('token', token)
            .eq('is_used', false)
            .single();

        if (error || !invite) {
            console.error(`[InviteService] Validation failed for ${token}:`, error?.message || 'Token not found or used');
            throw new Error("Geçersiz veya kullanılmış davet linki.");
        }

        console.log(`[InviteService] Token valid. Group ID: ${invite.group_id}`);
        return invite;
    }

    async consumeInvite(token: string, userId: string, fullName: string, role: string) {
        console.log(`[InviteService] Consuming token: ${token} for User: ${userId}`);

        // 1. Initial Validation (Security context)
        const { data: invite, error: inviteError } = await supabase
            .from('group_invites')
            .select('*')
            .eq('token', token)
            .eq('is_used', false)
            .single();

        if (inviteError || !invite) {
            throw new Error("Davet linki artık geçerli değil.");
        }

        // 2. Profile checks (Idempotency / Ownership)
        const { data: profile, error: profileGetError } = await supabase
            .from('profiles')
            .select('group_id, id')
            .eq('id', userId)
            .single();

        if (profileGetError) throw profileGetError;

        if (profile.group_id === invite.group_id) {
            throw new Error("Zaten bu ailenin bir üyesisiniz.");
        }

        if (profile.group_id) {
            throw new Error("Zaten başka bir aileye üyesiniz.");
        }

        // 3. Atomically update Profile and consume Token in a sequence
        // Note: Real DB transactions would be better, but we follow the atomic UPDATE pattern for the token

        // 3.1 Update User Profile
        const { error: profileError } = await supabase
            .from('profiles')
            .update({
                group_id: invite.group_id,
                full_name: fullName,
                role: role
            })
            .eq('id', userId);

        if (profileError) throw profileError;

        // 3.2 Atomic Token Consumption
        // This ensures if multiple sessions try to consume the same token, only one wins
        const { data: consumed, error: markUsedError } = await supabase
            .from('group_invites')
            .update({ is_used: true })
            .eq('token', token)
            .eq('is_used', false)
            .select()
            .single();

        if (markUsedError || !consumed) {
            console.error(`[InviteService] Token consumption race condition or error:`, markUsedError?.message);
            // Revert profile update if token consumption fails (rudimentary rollback)
            await supabase.from('profiles').update({ group_id: null }).eq('id', userId);
            throw new Error("Davet linki başka bir işlem tarafından tüketildi.");
        }

        console.log(`[InviteService] Successfully joined group: ${invite.group_id}`);
        return invite.group_id;
    }

    // Deprecated wrapper for backward compatibility if needed, but we should update callers
    async joinGroupWithToken(token: string, userId: string, fullName: string, role: string) {
        return this.consumeInvite(token, userId, fullName, role);
    }

    async cancelInvite(inviteId: string) {
        const { error } = await supabase
            .from('group_invites')
            .delete()
            .eq('id', inviteId);
        if (error) throw error;
    }

    async updateGroupName(groupId: string, newName: string) {
        const { error } = await supabase
            .from('groups')
            .update({ name: newName })
            .eq('id', groupId);
        if (error) throw error;
    }
}
