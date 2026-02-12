import { TransactionList } from "@/ui/transaction/TransactionList";
import Link from "next/link";

export default function TransactionsPage() {
    return (
        <main style={{ paddingBottom: '40px' }}>
            <div style={{ padding: '20px 20px 0' }}>
                <Link href="/" style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>← Geri Dön</Link>
            </div>
            <TransactionList />
        </main>
    );
}
