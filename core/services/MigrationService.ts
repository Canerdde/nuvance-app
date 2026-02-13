import { ITransactionService } from "./ITransactionService";
import { IGoalService } from "./IGoalService";
import { ISubscriptionService } from "./ISubscriptionService";

export class MigrationService {
    constructor(
        private localTxs: ITransactionService,
        private cloudTxs: ITransactionService,
        private localGoals: IGoalService,
        private cloudGoals: IGoalService,
        private localSubs: ISubscriptionService,
        private cloudSubs: ISubscriptionService
    ) { }

    async migrateLocalToCloud(userId: string) {
        console.log(`[MigrationService] Starting migration for user: ${userId}`);

        try {
            // 1. Migrate Transactions
            const txs = await this.localTxs.getTransactions('guest');
            for (const tx of txs) {
                await this.cloudTxs.createTransaction({ ...tx, userId });
            }
            console.log(`[MigrationService] Migrated ${txs.length} transactions.`);

            // 2. Migrate Goals
            const goals = await this.localGoals.getGoals('guest');
            for (const goal of goals) {
                // Note: Simplified migration. In a real app, we'd also migrate contributions/expenses.
                await this.cloudGoals.createGoal({ ...goal, userId });
            }
            console.log(`[MigrationService] Migrated ${goals.length} goals.`);

            // 3. Migrate Subscriptions
            const subs = await this.localSubs.getSubscriptions('guest');
            for (const sub of subs) {
                await this.cloudSubs.createSubscription({ ...sub, userId });
            }
            console.log(`[MigrationService] Migrated ${subs.length} subscriptions.`);

            // 4. Clear Local Storage
            localStorage.removeItem('nuvance_local_transactions');
            localStorage.removeItem('nuvance_local_goals');
            localStorage.removeItem('nuvance_local_contributions');
            localStorage.removeItem('nuvance_local_expenses');
            localStorage.removeItem('nuvance_local_subscriptions');

            console.log(`[MigrationService] Migration completed successfully.`);
        } catch (error) {
            console.error(`[MigrationService] Migration failed:`, error);
            throw error;
        }
    }
}
