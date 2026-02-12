"use client";

import React, { useState, useMemo, useCallback } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useTransactions } from '../../core/hooks/useTransactions';
import { AddTransactionModal } from '../transaction/AddTransactionModal';
import { Transaction } from '../../core/types';

import { CATEGORY_LABELS } from '../../core/constants/categories';

// --- Standalone Memoized Components ---
const MovementItem = React.memo(({ t, formatMoney, onClick }: {
    t: Transaction,
    formatMoney: (a: number, c?: string) => string,
    onClick: () => void
}) => {
    const catLabel = CATEGORY_LABELS[t.categoryId] || 'Diğer';
    const catIcon = t.categoryId === 'salary' ? '💰' :
        t.categoryId === 'freelance' ? '💻' :
            t.categoryId === 'investment' ? '📈' :
                t.categoryId === 'food' ? '🍔' :
                    t.categoryId === 'transport' ? '🚕' :
                        t.categoryId === 'shopping' ? '🛍️' :
                            t.categoryId === 'bills' ? '📄' :
                                t.categoryId === 'entertainment' ? '🍿' : '🔹';

    return (
        <div
            onClick={onClick}
            style={STYLES.movementItem}
        >
            <div style={STYLES.flexAlignCenterGap12}>
                <div style={STYLES.categoryIconBox}>
                    {catIcon}
                </div>
                <div>
                    <p style={STYLES.txDescription}>{t.description || catLabel}</p>
                    <p style={STYLES.txMeta}>
                        {catLabel} • {new Date(t.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                    </p>
                </div>
            </div>
            <span style={{
                ...STYLES.txAmount,
                color: t.type === 'income' ? '#4ade80' : '#f87171'
            }}>
                {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount, t.meta?.currency || 'TRY')}
            </span>
        </div>
    );
});

const MiniLineChart = React.memo(({ data, dailyAvg, maxExpenseDay }: {
    data: { day: number, value: number }[],
    dailyAvg: number,
    maxExpenseDay?: { day: number, amount: number }
}) => {
    if (data.length === 0) return null;
    const width = 500;
    const height = 150;
    const padding = 20;

    const values = data.map(d => d.value);
    const min = Math.min(0, ...values);
    const max = Math.max(10, ...values);
    const range = max - min || 1;

    const getX = (i: number) => (i / (data.length - 1)) * (width - padding * 2) + padding;
    const getY = (val: number) => height - ((val - min) / range) * (height - padding * 2) - padding;

    const points = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');
    const fillPoints = `${getX(0)},${height} ` + points + ` ${getX(data.length - 1)},${height}`;

    const lastValue = data[data.length - 1].value;
    const isPositive = lastValue >= 0;
    const themeColor = isPositive ? '#4ade80' : '#f87171';

    return (
        <div style={STYLES.chartContainer}>
            <div style={STYLES.flexSpaceBetweenAlignCenterMb16}>
                <div>
                    <h3 style={STYLES.chartTitle}>Bu Ay Nakit Akışı</h3>
                    <p style={STYLES.chartSub}>Günlük kümülatif değişim (TL)</p>
                </div>
                <span style={{ ...STYLES.chartValue, color: themeColor }}>
                    {isPositive ? '+' : ''}{lastValue.toLocaleString()} ₺
                </span>
            </div>

            <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
                <line x1={padding} y1={getY(0)} x2={width - padding} y2={getY(0)} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
                <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={themeColor} stopOpacity="0.2" />
                        <stop offset="100%" stopColor={themeColor} stopOpacity="0" />
                    </linearGradient>
                </defs>
                <polygon points={fillPoints} fill="url(#chartGradient)" />
                <polyline
                    fill="none"
                    stroke={themeColor}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={points}
                    style={{ filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.3))' }}
                />
            </svg>

            {/* Mini Insights */}
            <div style={STYLES.chartInsights}>
                <div style={STYLES.insightItem}>
                    <p style={STYLES.insightLabel}>GÜNLÜK ORT. GİDER</p>
                    <p style={STYLES.insightValue}>{dailyAvg.toLocaleString('tr-TR')} ₺</p>
                </div>
                <div style={STYLES.insightItem}>
                    <p style={STYLES.insightLabel}>ZİRVE HARCAMA</p>
                    <p style={STYLES.insightValue}>
                        {maxExpenseDay ? `${maxExpenseDay.day}. Gün (${maxExpenseDay.amount.toLocaleString()} ₺)` : '-'}
                    </p>
                </div>
            </div>
        </div>
    );
});

// --- Performance Optimized Styles ---
const STYLES = {
    container: { padding: '20px', paddingBottom: '120px', maxWidth: '600px', margin: '0 auto' } as React.CSSProperties,
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' } as React.CSSProperties,
    flexAlignCenterGap12: { display: 'flex', alignItems: 'center', gap: '12px' } as React.CSSProperties,
    headerIcon: (c: string, a: string) => ({
        width: '40px', height: '40px', borderRadius: '14px',
        background: `linear-gradient(135deg, ${c}, ${a})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px'
    }) as React.CSSProperties,
    headerTitle: { fontSize: '1.2rem', fontWeight: '800' } as React.CSSProperties,
    headerSub: { fontSize: '0.8rem', color: '#666' } as React.CSSProperties,
    changeBtn: { background: 'rgba(255,255,255,0.05)', border: 'none', padding: '8px 16px', borderRadius: '16px', color: '#fff', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' } as React.CSSProperties,
    balanceCard: { background: 'rgba(255,255,255,0.03)', padding: '32px', borderRadius: '32px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '32px', textAlign: 'center' as const, position: 'relative' as const, overflow: 'hidden' as const } as React.CSSProperties,
    balanceLabel: { color: '#888', fontSize: '0.8rem', fontWeight: '800', letterSpacing: '0.05em', marginBottom: '8px' } as React.CSSProperties,
    mainBalance: { fontSize: '3rem', fontWeight: '900', color: '#fff', letterSpacing: '-0.02em' } as React.CSSProperties,
    secondaryBalances: { display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '16px' } as React.CSSProperties,
    secondaryBalanceItem: { background: '#2c2c2e', padding: '8px 16px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '6px' } as React.CSSProperties,
    chartContainer: { background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '32px' } as React.CSSProperties,
    flexSpaceBetweenAlignCenterMb16: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' } as React.CSSProperties,
    chartTitle: { fontSize: '0.9rem', fontWeight: '800', color: '#fff' } as React.CSSProperties,
    chartSub: { fontSize: '0.7rem', color: '#666' } as React.CSSProperties,
    chartValue: { fontSize: '0.8rem', fontWeight: 'bold' } as React.CSSProperties,
    chartInsights: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '16px' } as React.CSSProperties,
    insightItem: { background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '12px' } as React.CSSProperties,
    insightLabel: { fontSize: '10px', color: '#666', marginBottom: '4px', textTransform: 'uppercase' as const } as React.CSSProperties,
    insightValue: { fontSize: '0.9rem', color: '#fff', fontWeight: 'bold' } as React.CSSProperties,
    tabNav: { display: 'flex', background: 'rgba(255,255,255,0.1)', padding: '4px', borderRadius: '12px', marginBottom: '24px' } as React.CSSProperties,
    movementItem: { background: 'var(--card-bg)', padding: '16px', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' } as React.CSSProperties,
    categoryIconBox: { width: 44, height: 44, borderRadius: 14, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' } as React.CSSProperties,
    txDescription: { fontWeight: '600', fontSize: '0.95rem' } as React.CSSProperties,
    txMeta: { fontSize: '0.8rem', color: '#666' } as React.CSSProperties,
    txAmount: { fontWeight: 'bold', fontSize: '1rem' } as React.CSSProperties,
    fab: (p: string, a: string) => ({
        position: 'fixed', bottom: '32px', right: '32px',
        width: '64px', height: '64px', borderRadius: '50%',
        background: `linear-gradient(135deg, ${p}, ${a})`,
        color: '#fff', border: 'none', fontSize: '32px',
        boxShadow: `0 12px 28px -4px ${p}80, inset 0 1px 0 rgba(255,255,255,0.3)`,
        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 100, transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
    }) as React.CSSProperties,
};

export const PersonalDashboard = () => {
    const { config, setContext } = useNuvanceContext();
    const { balance, transactions, loading, refresh } = useTransactions();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'movements' | 'month' | 'year'>('movements');
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

    if (!config) return null;

    const formatMoney = useCallback((amount: number, currency: string = 'TRY') => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }, []);

    // --- Smart Stats Calculation ---
    const stats = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const initialStats = {
            byCurrency: {
                'TRY': { monthIncome: 0, monthExpense: 0, yearIncome: 0, yearExpense: 0 },
                'USD': { monthIncome: 0, monthExpense: 0, yearIncome: 0, yearExpense: 0 },
                'EUR': { monthIncome: 0, monthExpense: 0, yearIncome: 0, yearExpense: 0 }
            } as Record<string, { monthIncome: number; monthExpense: number; yearIncome: number; yearExpense: number; }>,
            yearCategoryMap: {} as Record<string, number>
        };

        return transactions.reduce((acc, t) => {
            const date = new Date(t.date);
            const isThisMonth = date.getMonth() === currentMonth && date.getFullYear() === currentYear;
            const isThisYear = date.getFullYear() === currentYear;
            const cur = t.meta?.currency || 'TRY';

            if (!acc.byCurrency[cur]) {
                acc.byCurrency[cur] = { monthIncome: 0, monthExpense: 0, yearIncome: 0, yearExpense: 0 };
            }

            if (isThisMonth) {
                if (t.type === 'income') acc.byCurrency[cur].monthIncome += t.amount;
                if (t.type === 'expense') acc.byCurrency[cur].monthExpense += t.amount;
            }
            if (isThisYear) {
                if (t.type === 'income') acc.byCurrency[cur].yearIncome += t.amount;
                if (t.type === 'expense') acc.byCurrency[cur].yearExpense += t.amount;

                // Category breakdown
                if (t.type === 'expense' && cur === 'TRY') {
                    acc.yearCategoryMap[t.categoryId] = (acc.yearCategoryMap[t.categoryId] || 0) + t.amount;
                }
            }
            return acc;
        }, initialStats);
    }, [transactions]);

    // Derived Balance per Currency 
    const balances = useMemo(() => {
        const bals: Record<string, number> = { 'TRY': 0, 'USD': 0, 'EUR': 0 };
        transactions.forEach(t => {
            const cur = t.meta?.currency || 'TRY';
            if (!bals[cur]) bals[cur] = 0;
            if (t.type === 'income') bals[cur] += t.amount;
            else if (t.type === 'expense') bals[cur] -= t.amount;
        });
        return bals;
    }, [transactions]);

    // --- Analytical Calculations ---
    const analytics = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const dayOfMonth = now.getDate();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

        const dailyFlowRaw = new Array(daysInMonth).fill(0);
        const dailyExpenses = new Array(daysInMonth).fill(0);

        transactions.forEach(t => {
            const date = new Date(t.date);
            if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
                const day = date.getDate() - 1;
                const cur = t.meta?.currency || 'TRY';
                if (cur !== 'TRY') return;

                if (t.type === 'income') dailyFlowRaw[day] += t.amount;
                else {
                    dailyFlowRaw[day] -= t.amount;
                    dailyExpenses[day] += t.amount;
                }
            }
        });

        // Cumulative Flow
        const cashFlow = [];
        let total = 0;
        for (let i = 0; i < daysInMonth; i++) {
            total += dailyFlowRaw[i];
            cashFlow.push({ day: i + 1, value: total });
        }

        // Peak Expense Day
        let maxExp = 0;
        let peakDay = 0;
        dailyExpenses.forEach((exp, idx) => {
            if (exp > maxExp) {
                maxExp = exp;
                peakDay = idx + 1;
            }
        });

        return {
            cashFlow,
            peakExpense: maxExp > 0 ? { day: peakDay, amount: maxExp } : undefined,
            daysPassed: dayOfMonth,
            daysRemaining: daysInMonth - dayOfMonth
        };
    }, [transactions]);

    const forecast = useMemo(() => {
        const s = stats.byCurrency['TRY'];
        if (!s || s.monthIncome === 0) return null;

        // Grace Period: Don't panic/forecast with too little data
        if (analytics.daysPassed < 5 && s.monthExpense < (s.monthIncome * 0.2)) {
            return { isEarly: true };
        }

        const avgDailyExpense = s.monthExpense / analytics.daysPassed;
        const predictedRemainingExpense = avgDailyExpense * analytics.daysRemaining;
        const predictedNet = (s.monthIncome - s.monthExpense) - predictedRemainingExpense;

        return {
            predictedNet,
            isHealthy: predictedNet > (s.monthIncome * 0.1),
            isCritical: predictedNet < 0,
            avgDaily: avgDailyExpense,
            isEarly: false
        };
    }, [stats, analytics]);

    // Smart Banner Logic
    const smartBanner = useMemo(() => {
        if (loading) return null;
        const s = stats.byCurrency['TRY'];
        if (!s) return null;
        if (s.monthExpense > s.monthIncome && s.monthIncome > 0) {
            return "⚠️ Bu ay giderlerin gelirini aştı.";
        }
        if (s.monthIncome > 0 && s.monthExpense < s.monthIncome * 0.5) {
            return "🎉 Bu ay tasarruf potansiyeli yüksek!";
        }
        return `📅 Bu ay toplam ${formatMoney(s.monthExpense, 'TRY')} harcadın.`;
    }, [loading, stats, formatMoney]);

    return (
        <div style={{ padding: '20px', paddingBottom: '100px', maxWidth: '600px', margin: '0 auto' }}>
            <AddTransactionModal
                isOpen={isAddModalOpen}
                onClose={() => { setIsAddModalOpen(false); setEditingTransaction(null); refresh(); }}
                editTransaction={editingTransaction}
            />

            {/* Header */}
            <header style={STYLES.header}>
                <div style={STYLES.flexAlignCenterGap12}>
                    <div style={STYLES.headerIcon(config.theme.primaryColor, config.theme.accentColor)}>
                        {config.icon}
                    </div>
                    <div>
                        <h1 style={STYLES.headerTitle}>{config.label} Özeti</h1>
                        <p style={STYLES.headerSub}>Harmono Proaktif Asistan</p>
                    </div>
                </div>
                <button
                    onClick={() => setContext(null)}
                    style={STYLES.changeBtn}
                >
                    ⇄ Değiştir
                </button>
            </header>

            {/* Balance Card Section */}
            <div style={STYLES.balanceCard}>
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <p style={STYLES.balanceLabel}>{config.labels.balance.toUpperCase()}</p>
                    <h2 style={STYLES.mainBalance}>
                        {loading ? '...' : formatMoney(balances['TRY'])}
                    </h2>
                </div>

                {/* Secondary Currencies */}
                {(balances['USD'] !== 0 || balances['EUR'] !== 0) && (
                    <div style={STYLES.secondaryBalances}>
                        {balances['USD'] !== 0 && (
                            <div style={STYLES.secondaryBalanceItem}>
                                <span style={{ fontSize: '1.2rem' }}>🇺🇸</span>
                                <span style={{ color: '#fff', fontWeight: '600' }}>{formatMoney(balances['USD'], 'USD')}</span>
                            </div>
                        )}
                        {balances['EUR'] !== 0 && (
                            <div style={STYLES.secondaryBalanceItem}>
                                <span style={{ fontSize: '1.2rem' }}>🇪🇺</span>
                                <span style={{ color: '#fff', fontWeight: '600' }}>{formatMoney(balances['EUR'], 'EUR')}</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Forecast Predictive Banner */}
            {forecast && (
                <div style={{
                    background: forecast.isCritical ? 'rgba(248, 113, 113, 0.1)' : (forecast.isHealthy ? 'rgba(74, 222, 128, 0.1)' : 'rgba(250, 204, 21, 0.1)'),
                    padding: '16px', borderRadius: '20px', marginBottom: '32px',
                    border: `1px solid ${forecast.isCritical ? '#f8717130' : (forecast.isHealthy ? '#4ade8030' : '#facc1530')}`,
                    display: 'flex', alignItems: 'center', gap: '12px',
                    animation: 'fadeIn 0.7s ease-out'
                }}>
                    <span style={{ fontSize: '1.2rem' }}>{forecast.isCritical ? '🚨' : (forecast.isHealthy ? '🔮' : '⚖️')}</span>
                    <div>
                        <p style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#fff', marginBottom: '2px' }}>Ay Sonu Tahmini</p>
                        <p style={{ fontSize: '0.75rem', color: '#ccc', lineHeight: '1.4' }}>
                            {forecast.isEarly
                                ? "Ayın henüz başındayız. Sağlıklı bir tahmin için birkaç gün daha veri gerekiyor."
                                : forecast.isCritical
                                    ? `Harcama hızın bütçeni zorluyor. Ay sonu yaklaşık ${formatMoney(Math.abs(forecast.predictedNet))} açık oluşabilir.`
                                    : forecast.isHealthy
                                        ? `Harika! Bu hızla ay sonunu yaklaşık ${formatMoney(forecast.predictedNet)} net bakiye ile kapatacaksın.`
                                        : "Ay sonu dengeli bir kapanış öngörülüyor. Stratejini koru!"}
                        </p>
                    </div>
                </div>
            )}

            {/* Cash Flow Analysis Section */}
            <MiniLineChart
                data={analytics.cashFlow}
                dailyAvg={forecast?.avgDaily || 0}
                maxExpenseDay={analytics.peakExpense}
            />

            {/* Tab Navigation */}
            <div style={STYLES.tabNav}>
                {(['movements', 'month', 'year'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                            flex: 1, padding: '10px', borderRadius: '8px', border: 'none',
                            background: activeTab === tab ? 'var(--card-bg)' : 'transparent',
                            color: activeTab === tab ? '#fff' : 'var(--text-muted)',
                            fontWeight: activeTab === tab ? '600' : 'normal',
                            cursor: 'pointer', transition: 'all 0.2s'
                        }}
                    >
                        {tab === 'movements' ? 'Hareketler' : tab === 'month' ? 'Ay Özeti' : (tab === 'year' ? 'Grafik' : '')}
                    </button>
                ))}
            </div>

            {/* Views */}
            <div style={{ minHeight: '300px' }}>
                {/* MOVEMENTS TAB */}
                {activeTab === 'movements' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.3s' }}>
                        {loading ? <p style={{ textAlign: 'center', color: '#666' }}>Yükleniyor...</p> :
                            transactions.length === 0 ? <p style={{ textAlign: 'center', color: '#666' }}>Henüz hareket yok.</p> :
                                transactions.map(t => (
                                    <MovementItem
                                        key={t.id}
                                        t={t}
                                        formatMoney={formatMoney}
                                        onClick={() => { setEditingTransaction(t); setIsAddModalOpen(true); }}
                                    />
                                ))}
                    </div>
                )}

                {/* MONTH SUMMARY TAB */}
                {activeTab === 'month' && (
                    <div style={{ animation: 'fadeIn 0.3s' }}>
                        {['TRY', 'USD', 'EUR'].map(cur => {
                            const s = stats.byCurrency[cur];
                            if (!s || (s.monthIncome === 0 && s.monthExpense === 0)) return null;
                            return (
                                <div key={cur} className="summary-card" style={{ marginBottom: '16px', background: '#1c1c1e', padding: '24px', borderRadius: '24px' }}>
                                    <h4 style={{ marginBottom: '16px', color: '#888', borderBottom: '1px solid #333', paddingBottom: '8px' }}>
                                        {cur === 'TRY' ? '₺ TL' : cur === 'USD' ? '$ Dolar' : '€ Euro'} Özeti
                                    </h4>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                        <span>Gelir</span>
                                        <span style={{ color: '#4ade80' }}>+{formatMoney(s.monthIncome, cur)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                        <span>Gider</span>
                                        <span style={{ color: '#f87171' }}>-{formatMoney(s.monthExpense, cur)}</span>
                                    </div>
                                    <div style={{ height: '1px', background: '#333', margin: '16px 0' }} />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                                        <span>Net</span>
                                        <span>{formatMoney(s.monthIncome - s.monthExpense, cur)}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* KISA HAREKETLERIM TAB (formerly YEAR SUMMARY) */}
                {activeTab === 'year' && (
                    <div style={{ animation: 'fadeIn 0.3s' }}>
                        {/* Text Summaries */}
                        <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {['TRY', 'USD', 'EUR'].map(cur => {
                                const s = stats.byCurrency[cur];
                                if (!s || (s.monthIncome === 0 && s.monthExpense === 0)) return null;

                                const net = s.monthIncome - s.monthExpense;
                                const currencySymbol = cur === 'TRY' ? '₺' : cur === 'USD' ? '$' : '€';
                                const flag = cur === 'TRY' ? '🇹🇷' : cur === 'USD' ? '🇺🇸' : '🇪🇺';

                                return (
                                    <div key={cur} style={{ fontSize: '0.95rem', lineHeight: '1.6', color: '#bbb' }}>
                                        <span style={{ fontSize: '1.1rem', marginRight: '6px' }}>{flag}</span>
                                        Bu ay toplam <span style={{ color: '#fff', fontWeight: 'bold' }}>{currencySymbol}{s.monthExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> harcadın.
                                        Eline <span style={{ color: net >= 0 ? '#4ade80' : '#f87171', fontWeight: 'bold' }}>{currencySymbol}{Math.abs(net).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> kaldı.
                                    </div>
                                );
                            })}
                        </div>

                        {/* Simple Charts */}
                        <div style={{ marginTop: '12px' }}>
                            <h4 style={{ color: '#888', fontSize: '0.85rem', fontWeight: '600', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Gelir / Gider Dengesi</h4>

                            {['TRY', 'USD', 'EUR'].map(cur => {
                                const s = stats.byCurrency[cur];
                                if (!s || (s.monthIncome === 0 && s.monthExpense === 0)) return null;

                                const maxVal = Math.max(s.monthIncome, s.monthExpense) || 1;
                                const incomePercent = (s.monthIncome / maxVal) * 100;
                                const expensePercent = (s.monthExpense / maxVal) * 100;

                                return (
                                    <div key={cur + '-chart'} style={{ marginBottom: '20px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', color: '#ccc' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span>{cur === 'TRY' ? '🇹🇷' : cur === 'USD' ? '🇺🇸' : '🇪🇺'}</span>
                                                <span style={{ fontWeight: '600' }}>{cur}</span>
                                            </div>
                                        </div>

                                        {/* Income Bar */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                                            <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                                                <div style={{ width: `${incomePercent}%`, background: '#10b981', height: '100%', borderRadius: '4px', transition: 'width 1s ease-out' }} />
                                            </div>
                                            <span style={{ fontSize: '0.8rem', color: '#10b981', width: '60px', textAlign: 'right' }}>Gelir</span>
                                        </div>

                                        {/* Expense Bar */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                                                <div style={{ width: `${expensePercent}%`, background: '#ef4444', height: '100%', borderRadius: '4px', transition: 'width 1s ease-out' }} />
                                            </div>
                                            <span style={{ fontSize: '0.8rem', color: '#ef4444', width: '60px', textAlign: 'right' }}>Gider</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Floating Quick Add Button */}
            <button
                onClick={() => setIsAddModalOpen(true)}
                style={{
                    position: 'fixed', bottom: '32px', right: '32px',
                    width: '64px', height: '64px', borderRadius: '50%',
                    background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                    color: '#fff', border: 'none',
                    fontSize: '32px',
                    boxShadow: `0 12px 28px -4px ${config.theme.primaryColor}80, inset 0 1px 0 rgba(255,255,255,0.3)`,
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 100, transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
                }}
                onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
                +
            </button>
            <style jsx>{`
                @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
};
