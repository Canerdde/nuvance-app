export type TransactionType = 'income' | 'expense' | 'debt' | 'receivable';

export type UserContext = 'personal' | 'debt' | 'student' | 'family' | 'wedding' | 'subscription';

export interface Transaction {
    id: string;
    userId: string;
    groupId?: string; // For Family/Shared scenarios
    amount: number;
    type: TransactionType;
    categoryId: string;
    context: UserContext;
    date: string; // ISO 8601
    description: string;
    meta?: {
        isRecurring?: boolean;
        dueDate?: string; // For Debt/Receivable
        isCompleted?: boolean; // For Debt/Receivable
        recurrenceInterval?: 'monthly' | 'yearly';
        relatedPerson?: string; // For Debt/Receivable
        currency?: string; // 'TRY', 'USD', 'EUR'
    }
}

export interface ContextConfig {
    id: UserContext;
    label: string;
    icon?: string;
    theme: {
        primaryColor: string;
        accentColor: string;
    };
    labels: {
        income: string; // e.g. "Harçlık" or "Ödeme"
        expense: string;
        balance: string;
    };
    features: {
        hasBudgetLimit: boolean;
        hasRecurring: boolean;
    }
}

export type SubscriptionCategory = 'Streaming' | 'Yazılım' | 'Oyun' | 'Spor' | 'Eğitim' | 'Diğer';
export type BillingCycle = 'monthly' | 'yearly';

export type GoalCategory = 'Düğün' | 'Ev' | 'Tatil' | 'Araç' | 'Teknoloji' | 'Eğitim' | 'Hedef';
export type GoalType = 'saving' | 'project';
export type GoalPriority = 'low' | 'medium' | 'high';

export interface Goal {
    id: string;
    userId: string;
    title: string;
    type: GoalType;
    category: GoalCategory;
    targetAmount: number;
    currentAmount: number;
    monthlyPlan?: number;
    targetDate?: string;
    isCompleted: boolean;
    imageUrl?: string;
    priority: GoalPriority;
    createdAt?: string;
}

export interface GoalContribution {
    id: string;
    goalId: string;
    amount: number;
    note?: string;
    date: string;
}

export interface GoalExpense {
    id: string;
    goalId: string;
    title: string;
    plannedAmount: number;
    actualAmount: number;
}
export interface Subscription {
    id: string;
    userId: string;
    name: string;
    amount: number;
    currency: string;
    billingCycle: BillingCycle;
    nextPaymentDate: string;
    category: SubscriptionCategory;
    isActive: boolean;
    isTrial: boolean;
    trialEndDate?: string;
    autoRenew: boolean;
    lastPriceUpdateDate?: string;
    oldAmount?: number;
    createdAt?: string;
}
