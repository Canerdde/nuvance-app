"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useTransactions } from '../../core/hooks/useTransactions';
import { useAuth } from '../../core/context/AuthProvider';
import { AddTransactionModal } from '../transaction/AddTransactionModal';
import { SupabaseGroupService } from '../../core/services/SupabaseGroupService';
import { Transaction } from '../../core/types';
import { NotificationService } from '../../core/services/NotificationService';

const groupService = new SupabaseGroupService();

export const FamilyDashboard = () => {
    const { config, setContext } = useNuvanceContext();
    const { transactions, balance, loading, refresh } = useTransactions();
    const { user, refresh: refreshUser, isInitialized: authInitialized, updateProfile } = useAuth();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [members, setMembers] = useState<any[]>([]);
    const [invites, setInvites] = useState<any[]>([]);
    const [isGroupLoading, setIsGroupLoading] = useState(false);
    const [inviteToken, setInviteToken] = useState<string | null>(null);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [familyName, setFamilyName] = useState('');
    const [adminName, setAdminName] = useState('');
    const [groupName, setGroupName] = useState('');
    const [isEditingName, setIsEditingName] = useState(false);
    const [tempGroupName, setTempGroupName] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

    // Auto-hide toast
    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    useEffect(() => {
        if (user?.groupId) {
            loadGroupData();

            // Request notification permission
            NotificationService.requestPermission();
        }
    }, [user?.groupId]);

    // Monthly Closing Check
    useEffect(() => {
        if (!loading && user?.groupId && transactions.length > 0 && members.length > 0 && user.notificationsEnabled !== false) {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            // Calculate previous month stats
            const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
            const prevMonthIndex = prevMonthDate.getMonth();
            const prevYear = prevMonthDate.getFullYear();

            const prevTransactions = transactions.filter(t => {
                const d = new Date(t.date);
                return d.getMonth() === prevMonthIndex && d.getFullYear() === prevYear;
            });

            if (prevTransactions.length > 0) {
                const exp = prevTransactions.reduce((acc, t) => t.type === 'expense' ? acc + t.amount : acc, 0);
                const inc = prevTransactions.reduce((acc, t) => t.type === 'income' ? acc + t.amount : acc, 0);

                const spendingMap: Record<string, number> = {};
                prevTransactions.forEach(t => {
                    if (t.type === 'expense') spendingMap[t.userId] = (spendingMap[t.userId] || 0) + t.amount;
                });

                let topSpenderId = Object.keys(spendingMap).sort((a, b) => spendingMap[b] - spendingMap[a])[0];
                let topSpenderName = members.find(m => m.id === topSpenderId)?.full_name || 'Bilinmeyen';

                NotificationService.checkAndNotify(prevMonthIndex, prevYear, months[prevMonthIndex], {
                    expense: exp,
                    income: inc,
                    topSpender: topSpenderName
                });
            }
        }
    }, [loading, transactions, members, user?.notificationsEnabled]);

    const loadGroupData = async () => {
        if (!user?.groupId) return;
        setIsGroupLoading(true);
        try {
            const [mems, group] = await Promise.all([
                groupService.getMembers(user.groupId),
                groupService.getGroupDetails(user.groupId)
            ]);
            setMembers(mems);
            setGroupName(group.name);
        } catch (error) {
            console.error("Failed to load group data", error);
        } finally {
            setIsGroupLoading(false);
        }
    };

    const handleCreateGroup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !familyName || !adminName) return;
        setIsGroupLoading(true);
        try {
            await groupService.createGroup(familyName, user.id, adminName);
            await refreshUser();
            setContext('family');
        } catch (error: any) {
            console.error("Grup oluşturma hatası:", error);
            setToast({ msg: "Grup oluşturulamadı: " + error.message, type: 'error' });
        } finally {
            setIsGroupLoading(false);
        }
    };

    const handleGenerateInvite = async () => {
        if (!user?.groupId) return;
        try {
            const invite = await groupService.createInvite(user.groupId);
            setInviteToken(invite.token);
        } catch (error) {
            alert("Davet linki oluşturulamadı.");
        }
    };

    const handleUpdateName = async () => {
        if (!user?.groupId || !tempGroupName) return;
        try {
            await groupService.updateGroupName(user.groupId, tempGroupName);
            setGroupName(tempGroupName);
            setIsEditingName(false);
        } catch (error) {
            setToast({ msg: "Aile adı güncellenemedi.", type: 'error' });
        }
    };

    const formatMoney = (amount: number, currency: string = 'TRY') => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const stats = useMemo(() => {
        const filtered = transactions.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
        });

        const totals = filtered.reduce((acc, t) => {
            const cur = t.meta?.currency || 'TRY';
            if (!acc.byCurrency[cur]) {
                acc.byCurrency[cur] = { income: 0, expense: 0 };
            }
            if (t.type === 'income') acc.byCurrency[cur].income += t.amount;
            if (t.type === 'expense') acc.byCurrency[cur].expense += t.amount;
            return acc;
        }, { byCurrency: {} as Record<string, { income: number, expense: number }> });

        const mainStats = totals.byCurrency['TRY'] || { income: 0, expense: 0 };

        // Member-based stats using Map for O(1) recognition
        const memberMap = new Map(members.map(m => [m.id, { ...m, income: 0, expense: 0 }]));

        filtered.forEach(t => {
            const m = memberMap.get(t.userId);
            if (m) {
                if (t.type === 'income') m.income += t.amount;
                if (t.type === 'expense') m.expense += t.amount;
            }
        });

        const memberStats = Array.from(memberMap.values())
            .map(m => ({ id: m.id, name: m.full_name || 'Bilinmeyen', income: m.income, expense: m.expense }))
            .sort((a, b) => b.expense - a.expense);

        // Simple insights
        const maxSpender = memberStats.length > 0 ? memberStats[0] : null;
        const minSpender = memberStats.length > 0 ? [...memberStats].sort((a, b) => a.expense - b.expense)[0] : null;

        return { ...totals, mainStats, memberStats, maxSpender, minSpender, filteredTransactions: filtered, memberMap };
    }, [transactions, selectedMonth, selectedYear, members]);

    const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

    if (!authInitialized) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
                Aile verileri yükleniyor...
            </div>
        );
    }

    if (!user?.groupId) {
        if (!showCreateForm) {
            return (
                <div style={{ padding: '40px 20px', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
                    <span style={{ fontSize: '4rem' }}>🏠</span>
                    <h2 style={{ marginTop: '24px', fontWeight: '800' }}>Aile Bütçenizi Başlatın</h2>
                    <p style={{ color: '#888', lineHeight: '1.6', marginTop: '12px' }}>
                        Aynı evde yaşayanların bütçesini şeffaf şekilde yönetmesi için Aile Modu tasarımına geçin.
                    </p>
                    <button
                        onClick={() => setShowCreateForm(true)}
                        style={{
                            marginTop: '32px', width: '100%', padding: '16px', borderRadius: '16px',
                            background: config?.theme.primaryColor, color: '#fff', border: 'none',
                            fontWeight: '700', cursor: 'pointer', fontSize: '1rem'
                        }}
                    >
                        Başlat
                    </button>
                </div>
            );
        }

        return (
            <div style={{ padding: '40px 20px', maxWidth: '400px', margin: '0 auto' }}>
                <header style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <span style={{ fontSize: '3rem' }}>📝</span>
                    <h2 style={{ marginTop: '16px', fontWeight: '800' }}>Aile Kurulumu</h2>
                    <p style={{ color: '#888', fontSize: '0.9rem' }}>Lütfen aşağıdaki bilgileri doldurun.</p>
                </header>

                <form onSubmit={handleCreateGroup} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#888', marginBottom: '8px', marginLeft: '4px' }}>Aile Adı (Üyeler bunu görecek)</label>
                        <input
                            required
                            placeholder="Örn: Yılmaz Ailesi"
                            value={familyName}
                            onChange={e => setFamilyName(e.target.value)}
                            style={{ width: '100%', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', color: '#888', marginBottom: '8px', marginLeft: '4px' }}>Senin Görünen Adın</label>
                        <input
                            required
                            placeholder="Örn: Caner (Baba)"
                            value={adminName}
                            onChange={e => setAdminName(e.target.value)}
                            style={{ width: '100%', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isGroupLoading}
                        style={{
                            marginTop: '12px', width: '100%', padding: '16px', borderRadius: '16px',
                            background: config?.theme.primaryColor, color: '#fff', border: 'none',
                            fontWeight: '700', cursor: isGroupLoading ? 'not-allowed' : 'pointer',
                            fontSize: '1rem', opacity: isGroupLoading ? 0.7 : 1
                        }}
                    >
                        {isGroupLoading ? 'Kuruluyor...' : 'Bütçeyi Oluştur'}
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px', paddingBottom: '120px', maxWidth: '600px', margin: '0 auto' }}>
            <AddTransactionModal
                isOpen={isAddModalOpen}
                onClose={() => { setIsAddModalOpen(false); setEditingTransaction(null); refresh(); }}
                editTransaction={editingTransaction}
            />

            {/* Header */}
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '40px', height: '40px', borderRadius: '14px',
                        background: `linear-gradient(135deg, ${config?.theme.primaryColor}, ${config?.theme.accentColor})`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '20px'
                    }}>
                        👨‍👩‍👧
                    </div>
                    <div>
                        {isEditingName ? (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <input
                                    value={tempGroupName}
                                    onChange={e => setTempGroupName(e.target.value)}
                                    autoFocus
                                    style={{ background: '#000', border: '1px solid #333', color: '#fff', padding: '4px 8px', borderRadius: '8px', fontSize: '0.9rem' }}
                                />
                                <button onClick={handleUpdateName} style={{ background: config?.theme.primaryColor, border: 'none', color: '#000', padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.7rem' }}>Kaydet</button>
                                <button onClick={() => setIsEditingName(false)} style={{ background: '#333', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.7rem' }}>Vazgeç</button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <h1 style={{ fontSize: '1.1rem', fontWeight: '800' }}>{groupName || 'Aile Bütçesi'}</h1>
                                {user?.role === 'admin' && (
                                    <button
                                        onClick={() => { setIsEditingName(true); setTempGroupName(groupName); }}
                                        style={{ background: 'none', border: 'none', color: '#666', fontSize: '0.8rem', cursor: 'pointer', padding: 0 }}
                                    >
                                        ✏️
                                    </button>
                                )}
                            </div>
                        )}
                        <p style={{ fontSize: '0.75rem', color: '#888' }}>Ortak yaşam, şeffaf düzen.</p>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={async () => {
                            try {
                                const newState = !user?.notificationsEnabled;
                                if (newState) {
                                    const hint = NotificationService.getPlatformHint();
                                    if (hint) {
                                        setToast({ msg: hint, type: 'error' });
                                        // Still update profile so it's ready when they add to home screen
                                    }

                                    const granted = await NotificationService.requestPermission();
                                    if (!granted && !hint) {
                                        setToast({ msg: "Bildirim izni reddedildi. Tarayıcı ayarlarından açmalısın.", type: 'error' });
                                        return;
                                    }
                                }
                                await updateProfile?.({ notificationsEnabled: newState });
                                await refreshUser();
                                setToast({ msg: newState ? "Bildirimler aktif edildi." : "Bildirimler kapatıldı.", type: 'success' });
                            } catch (e) {
                                setToast({ msg: "Ayarlar güncellenirken hata oluştu.", type: 'error' });
                            }
                        }}
                        style={{
                            background: user?.notificationsEnabled !== false ? 'rgba(250, 204, 21, 0.1)' : 'rgba(255,255,255,0.05)',
                            border: 'none', padding: '8px 12px', borderRadius: '12px',
                            color: user?.notificationsEnabled !== false ? '#facc15' : '#666',
                            fontSize: '0.8rem', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', gap: '4px',
                            transition: 'all 0.2s'
                        }}
                        title={user?.notificationsEnabled !== false ? 'Bildirimler Açık' : 'Bildirimler Kapalı'}
                    >
                        {user?.notificationsEnabled !== false ? '🔔 Aktif' : '🔕 Kapalı'}
                    </button>
                    <button
                        onClick={() => setContext(null)}
                        style={{ background: 'rgba(255,255,255,0.05)', border: 'none', padding: '8px 16px', borderRadius: '16px', color: '#fff', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                        ⇄ Değiştir
                    </button>
                </div>
            </header>

            {/* Month Selector */}
            <div
                className="no-scrollbar"
                style={{ display: 'flex', gap: '12px', overflowX: 'auto', marginBottom: '24px', paddingBottom: '4px' }}
            >
                {months.map((m, idx) => (
                    <button
                        key={m}
                        onClick={() => setSelectedMonth(idx)}
                        style={{
                            padding: '8px 16px', borderRadius: '12px', whiteSpace: 'nowrap',
                            background: selectedMonth === idx ? '#fff' : 'rgba(255,255,255,0.05)',
                            color: selectedMonth === idx ? '#000' : '#888',
                            border: 'none', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer'
                        }}
                    >
                        {m}
                    </button>
                ))}
            </div>

            {/* Monthly Summary Card */}
            <div style={{
                background: '#1c1c1e', padding: '24px', borderRadius: '32px',
                border: '1px solid rgba(255,255,255,0.08)', marginBottom: '32px',
                boxShadow: '0 20px 40px -10px rgba(0,0,0,0.4)',
                position: 'relative', overflow: 'hidden'
            }}>
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <p style={{ color: '#888', fontSize: '0.8rem', fontWeight: '700', letterSpacing: '0.05em', marginBottom: '16px' }}>{months[selectedMonth].toUpperCase()} AYI AİLE ÖZETİ</p>

                    {/* TRY Summary (Main) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
                        <div>
                            <h2 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#fff' }}>{formatMoney(stats.mainStats.income - stats.mainStats.expense, 'TRY')}</h2>
                            <p style={{ color: stats.mainStats.income >= stats.mainStats.expense ? '#4ade80' : '#f87171', fontSize: '0.9rem', fontWeight: '600' }}>
                                {stats.mainStats.income >= stats.mainStats.expense ? 'Pozitif Bakiye' : 'Harcama Geliri Aştı'}
                            </p>
                        </div>
                    </div>

                    {/* Other Currencies Summary */}
                    {Object.keys(stats.byCurrency).filter(c => c !== 'TRY').map(cur => (
                        <div key={cur} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '16px' }}>
                            <span style={{ fontWeight: '700', color: '#888' }}>{cur} Özeti:</span>
                            <span style={{ fontWeight: '800', color: '#fff' }}>{formatMoney(stats.byCurrency[cur].income - stats.byCurrency[cur].expense, cur)}</span>
                        </div>
                    ))}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '20px' }}>
                        <div>
                            <p style={{ color: '#888', fontSize: '0.75rem', marginBottom: '4px' }}>Toplam Gelir (TL)</p>
                            <p style={{ fontSize: '1.2rem', fontWeight: '800', color: '#4ade80' }}>{formatMoney(stats.mainStats.income, 'TRY')}</p>
                        </div>
                        <div>
                            <p style={{ color: '#888', fontSize: '0.75rem', marginBottom: '4px' }}>Toplam Gider (TL)</p>
                            <p style={{ fontSize: '1.2rem', fontWeight: '800', color: '#f87171' }}>{formatMoney(stats.mainStats.expense, 'TRY')}</p>
                        </div>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '16px', fontStyle: 'italic' }}>
                        "Bu ay ailece {formatMoney(stats.mainStats.expense, 'TRY')} harcadınız, {formatMoney(stats.mainStats.income, 'TRY')} eklediniz."
                    </p>
                </div>
                <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '150px', height: '150px', background: `${config?.theme.primaryColor}15`, borderRadius: '50%', filter: 'blur(40px)' }} />
            </div>

            {/* Member Spending Charts */}
            <div style={{ marginBottom: '40px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '20px' }}>Üye Bazlı Aylık Durum</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {stats.memberStats.map(m => {
                        const totalMax = Math.max(...stats.memberStats.map(s => Math.max(s.expense, s.income)), 1);
                        const expensePct = (m.expense / totalMax) * 100;
                        const incomePct = (m.income / totalMax) * 100;

                        return (
                            <div key={m.id}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: config?.theme.primaryColor }} />
                                        <span style={{ fontSize: '0.9rem', fontWeight: '700' }}>{m.name}</span>
                                    </div>
                                    <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#888' }}>{formatMoney(m.expense)} harcama</span>
                                </div>
                                <div style={{ position: 'relative', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', overflow: 'hidden' }}>
                                    <div style={{ width: `${expensePct}%`, height: '100%', background: config?.theme.primaryColor, transition: 'width 1s cubic-bezier(0.16, 1, 0.3, 1)' }} />
                                </div>
                                {m.income > 0 && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                                        <div style={{ width: `${incomePct}%`, height: '4px', background: '#4ade8050', borderRadius: '2px' }} />
                                        <span style={{ fontSize: '0.7rem', color: '#4ade80' }}>+{formatMoney(m.income)} katkı</span>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Mini Insights */}
                <div style={{ marginTop: '32px', padding: '20px', background: 'rgba(255,255,255,0.03)', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <p style={{ fontSize: '0.9rem', fontWeight: '700', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>💡</span> Aylık Mini İçgörü
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {stats.maxSpender && stats.maxSpender.expense > 0 ? (
                            <p style={{ fontSize: '0.85rem', color: '#aaa' }}>• Bu ay en yüksek harcama: <strong style={{ color: '#fff' }}>{stats.maxSpender.name}</strong></p>
                        ) : null}
                        {stats.minSpender && stats.minSpender.expense > 0 ? (
                            <p style={{ fontSize: '0.85rem', color: '#aaa' }}>• En düşük harcama: <strong style={{ color: '#fff' }}>{stats.minSpender.name}</strong></p>
                        ) : null}
                        <p style={{ fontSize: '0.85rem', color: '#aaa' }}>• Toplam işlem sayısı: <strong style={{ color: '#fff' }}>{stats.filteredTransactions.length} adet</strong></p>
                    </div>
                </div>
            </div>

            {/* Members Section */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: '700' }}>Aile Üyeleri</h3>
                    <button
                        onClick={handleGenerateInvite}
                        style={{ color: config?.theme.primaryColor, background: 'none', border: 'none', fontWeight: '600', fontSize: '0.85rem', cursor: 'pointer' }}
                    >
                        + Üye Davet Et
                    </button>
                </div>
                <div
                    className="no-scrollbar"
                    style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '8px' }}
                >
                    {members.map(m => (
                        <div key={m.id} style={{
                            background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: '20px',
                            display: 'flex', alignItems: 'center', gap: '10px', minWidth: 'fit-content'
                        }}>
                            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                {m.full_name?.charAt(0) || '?'}
                            </div>
                            <div>
                                <p style={{ fontSize: '0.85rem', fontWeight: '600', margin: 0 }}>{m.full_name || 'Bilinmeyen'}</p>
                                <span style={{ fontSize: '0.65rem', color: '#888' }}>
                                    {m.role === 'admin' ? '👑 Yönetici' : 'Üye'} {m.id === user?.id && '• Sen'}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
                {inviteToken && (
                    <div style={{ marginTop: '16px', background: '#facc1515', padding: '16px', borderRadius: '20px', border: '1px solid #facc1530' }}>
                        <p style={{ fontSize: '0.8rem', color: '#facc15', fontWeight: '700', marginBottom: '8px' }}>Davet Linki (Nuvance Deep Link):</p>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                readOnly
                                value={`${process.env.NEXT_PUBLIC_APP_DOMAIN || 'https://nuvance.com.tr'}/join/${inviteToken}`}
                                style={{ flex: 1, background: '#000', border: 'none', color: '#fff', padding: '8px', borderRadius: '8px', fontSize: '0.8rem' }}
                            />
                            <button
                                onClick={() => {
                                    const link = `${process.env.NEXT_PUBLIC_APP_DOMAIN || 'https://nuvance.com.tr'}/join/${inviteToken}`;
                                    navigator.clipboard.writeText(link);
                                    setToast({ msg: "Bağlantı kopyalandı!", type: 'success' });
                                }}
                                style={{ background: '#facc15', border: 'none', padding: '8px 12px', borderRadius: '8px', fontWeight: '700', fontSize: '0.8rem' }}
                            >
                                Kopyala
                            </button>
                        </div>
                        <p style={{ fontSize: '0.7rem', color: '#888', marginTop: '12px' }}>
                            Uygulama yüklüyse otomatik açılır, değilse web üzerinden devam eder.
                        </p>
                    </div>
                )}
            </div>

            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '16px' }}>{months[selectedMonth]} İşlem Detayları</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {loading ? <p style={{ textAlign: 'center', color: '#666' }}>Yükleniyor...</p> :
                    stats.filteredTransactions.length === 0 ? <p style={{ textAlign: 'center', color: '#666', padding: '40px' }}>Bu ay henüz ortak bir harcama yok.</p> :
                        stats.filteredTransactions.map(t => {
                            const member = stats.memberMap.get(t.userId);
                            return (
                                <div
                                    key={t.id}
                                    onClick={() => { setEditingTransaction(t); setIsAddModalOpen(true); }}
                                    style={{
                                        background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '24px',
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{
                                            width: 36, height: 36, borderRadius: '12px',
                                            background: t.type === 'income' ? '#4ade8015' : '#f8717115',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem'
                                        }}>
                                            {member?.full_name?.charAt(0) || '👤'}
                                        </div>
                                        <div>
                                            <p style={{ fontWeight: '600', fontSize: '0.95rem' }}>{t.description || (t.type === 'income' ? 'Gelir' : 'Gider')}</p>
                                            <p style={{ fontSize: '0.75rem', color: '#666' }}>
                                                <span style={{ color: config?.theme.primaryColor, fontWeight: '700' }}>{member?.full_name || 'Bilinmeyen'}</span> • {new Date(t.date).toLocaleDateString('tr-TR')}
                                            </p>
                                        </div>
                                    </div>
                                    <p style={{ fontWeight: '800', color: t.type === 'income' ? '#4ade80' : '#f87171' }}>
                                        {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount, t.meta?.currency || 'TRY')}
                                    </p>
                                </div>
                            );
                        })
                }
            </div>

            {/* FAB */}
            <button
                onClick={() => setIsAddModalOpen(true)}
                style={{
                    position: 'fixed', bottom: '32px', right: '32px',
                    width: '64px', height: '64px', borderRadius: '22px',
                    background: `linear-gradient(135deg, ${config?.theme.primaryColor}, ${config?.theme.accentColor})`,
                    color: '#fff', border: 'none', fontSize: '32px', cursor: 'pointer',
                    boxShadow: `0 12px 28px -4px rgba(245, 166, 35, 0.3)`,
                    zIndex: 100
                }}
            >
                +
            </button>

            {/* Toast System */}
            {toast && (
                <div style={{
                    position: 'fixed', bottom: '40px', left: '50%', transform: 'translateX(-50%)',
                    background: toast.type === 'success' ? '#10b981' : '#ef4444',
                    color: '#fff', padding: '12px 24px', borderRadius: '16px',
                    fontSize: '0.9rem', fontWeight: '600', zIndex: 1000,
                    boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                    animation: 'slideUpToast 0.3s ease-out'
                }}>
                    {toast.type === 'success' ? '✅' : '⚠️'} {toast.msg}
                </div>
            )}

            <style jsx>{`
                @keyframes slideUpToast {
                    from { transform: translate(-50%, 20px); opacity: 0; }
                    to { transform: translate(-50%, 0); opacity: 1; }
                }
            `}</style>
            <style jsx>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};
