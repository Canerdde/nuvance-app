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

    async joinGroupWithToken(token: string, userId: string, fullName: string, role: string) {
        // 1. Verify token
        const { data: invite, error: inviteError } = await supabase
            .from('group_invites')
            .select('*')
            .eq('token', token)
            .eq('is_used', false)
            .single();

        if (inviteError || !invite) throw new Error("Geçersiz veya kullanılmış davet linki.");

        // 1.5 Security: Check if user already has a group OR is the owner of this group
        const { data: profile, error: profileGetError } = await supabase
            .from('profiles')
            .select('group_id, role')
            .eq('id', userId)
            .single();

        if (profileGetError) throw profileGetError;

        if (profile.group_id === invite.group_id) {
            throw new Error("Zaten bu ailenin bir üyesisiniz.");
        }

        if (profile.group_id) {
            throw new Error("Zaten başka bir aileye üyesiniz. Önce mevcut ailenizden ayrılın.");
        }

        // 2. Update profile
        const { error: profileError } = await supabase
            .from('profiles')
            .update({
                group_id: invite.group_id,
                full_name: fullName,
                role: role
            })
            .eq('id', userId);

        if (profileError) throw profileError;

        // 3. Mark token as used
        const { error: markUsedError } = await supabase
            .from('group_invites')
            .update({ is_used: true })
            .eq('id', invite.id);

        if (markUsedError) console.error("Token kullanıldı olarak işaretlenemedi:", markUsedError);

        return invite.group_id;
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
