export interface UserProfile {
    id: string;
    email: string;
    fullName?: string;
    avatarUrl?: string;
    groupId?: string | null;
    role?: string | null;
    notificationsEnabled?: boolean;
}

export interface IAuthService {
    signIn(email: string, password: string): Promise<{ user: UserProfile | null; error: any }>;
    signUp(email: string, password: string): Promise<{ user: UserProfile | null; error: any }>;
    signOut(): Promise<void>;
    updateProfile(updates: Partial<UserProfile>): Promise<void>;
    getSessionUser(): Promise<UserProfile | null>;
    getCurrentUser(): Promise<UserProfile | null>;
    onAuthStateChange(callback: (user: UserProfile | null) => void): () => void;
}
