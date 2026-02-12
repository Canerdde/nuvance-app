"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Goal, GoalContribution, GoalExpense, UserContext } from '../../core/types';
import { useGoals } from '../../core/hooks/useGoals';
import { useNuvanceContext } from '../../core/context/ContextEngine';

interface GoalDetailViewProps {
    goal: Goal;
    savingCapacity: number;
    onClose: () => void;
}

export const GoalDetailView = ({ goal, savingCapacity, onClose }: GoalDetailViewProps) => {
    const { config } = useNuvanceContext();
    const { getGoalDetails, addContribution, addProjectItem, updateProjectItem, deleteGoal } = useGoals();
    const [contributions, setContributions] = useState<GoalContribution[]>([]);
    const [projectItems, setProjectItems] = useState<GoalExpense[]>([]);
    const [loading, setLoading] = useState(true);

    // Simulation State
    const [simContribution, setSimContribution] = useState(goal.monthlyPlan || Math.min(savingCapacity, 1000));

    // Form states
    const [showAddContrib, setShowAddContrib] = useState(false);
    const [contribAmount, setContribAmount] = useState('');
    const [contribNote, setContribNote] = useState('');

    useEffect(() => {
        const fetchDetails = async () => {
            const details = await getGoalDetails(goal.id);
            setContributions(details.contributions);
            setProjectItems(details.projectItems);
            setLoading(false);
        };
        fetchDetails();
    }, [goal.id, getGoalDetails]);

    const formatMoney = (amount: number) => {
        return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
    };

    // --- Simulation Logic ---
    const remainingAmount = goal.targetAmount - goal.currentAmount;
    const monthsToReach = simContribution > 0 ? Math.ceil(remainingAmount / simContribution) : Infinity;

    const handleAddContrib = async () => {
        if (!contribAmount) return;
        setLoading(true);
        await addContribution(goal.id, Number(contribAmount), contribNote);
        setContribAmount('');
        setContribNote('');
        setShowAddContrib(false);
        // Refresh local state (simplification: we rely on parent refresh usually)
        setLoading(false);
        onClose(); // Close to refresh dashboard
    };

    const handleDelete = async () => {
        if (!window.confirm("Bu hedefi silmek istediğine emin misin?")) return;
        setLoading(true);
        try {
            await deleteGoal(goal.id);
            onClose();
        } catch (error) {
            console.error("Delete failed:", error);
            alert("Silme işlemi başarısız oldu.");
        } finally {
            setLoading(false);
        }
    };

    if (!config) return null;

    return (
        <div style={{ position: 'fixed', inset: 0, background: '#121214', zIndex: 1900, overflowY: 'auto', paddingBottom: '40px' }}>
            {/* Header */}
            <header style={{
                padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                position: 'sticky', top: 0, background: '#121214', zIndex: 10, backdropFilter: 'blur(10px)'
            }}>
                <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', padding: '10px 20px', borderRadius: '16px', color: '#fff', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer' }}>← Geri</button>
                <div style={{ textAlign: 'center' }}>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: '900', color: goal.type === 'saving' ? '#4ade80' : '#60a5fa' }}>{goal.title}</h2>
                    <p style={{ fontSize: '0.7rem', color: '#666', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        {goal.type === 'saving' ? '💰 BİRİKİM HEDEFİ' : '📋 PLANLI HARCAMA'}
                    </p>
                </div>
                <button
                    onClick={handleDelete}
                    style={{ background: 'rgba(239, 68, 68, 0.1)', border: 'none', padding: '10px 20px', borderRadius: '16px', color: '#ef4444', fontSize: '0.85rem', fontWeight: '700', cursor: 'pointer' }}
                >
                    Sil
                </button>
            </header>

            <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
                {/* Hero Card */}
                <div style={{
                    background: `linear-gradient(135deg, ${goal.type === 'saving' ? '#4ade8015' : '#60a5fa15'}, ${goal.type === 'saving' ? '#22c55e10' : '#3b82f610'})`,
                    padding: '40px 32px', borderRadius: '36px', border: `1px solid ${goal.type === 'saving' ? '#4ade8020' : '#60a5fa20'}`, marginBottom: '32px',
                    textAlign: 'center', boxShadow: `0 20px 40px ${goal.type === 'saving' ? 'rgba(74, 222, 128, 0.05)' : 'rgba(96, 165, 250, 0.05)'}`
                }}>
                    <p style={{ fontSize: '0.85rem', color: '#888', marginBottom: '12px', fontWeight: '600' }}>
                        İlerleme: %{Math.round((goal.currentAmount / goal.targetAmount) * 100)}
                    </p>
                    <h3 style={{ fontSize: '2.8rem', fontWeight: '900', marginBottom: '20px', color: '#fff' }}>{formatMoney(goal.currentAmount)}</h3>

                    <div style={{ height: '14px', background: 'rgba(255,255,255,0.05)', borderRadius: '7px', overflow: 'hidden', marginBottom: '20px' }}>
                        <div style={{
                            width: `${Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)}%`,
                            height: '100%',
                            background: `linear-gradient(90deg, ${goal.type === 'saving' ? '#4ade80' : '#60a5fa'}, ${goal.type === 'saving' ? '#22c55e' : '#3b82f6'})`,
                            transition: 'width 1.5s cubic-bezier(0.34, 1.56, 0.64, 1)'
                        }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', alignItems: 'baseline' }}>
                        <span style={{ fontSize: '0.9rem', color: '#666' }}>Hedef:</span>
                        <span style={{ fontSize: '1rem', fontWeight: '800', color: '#fff' }}>{formatMoney(goal.targetAmount)}</span>
                    </div>
                </div>

                {/* Simulation Slider (WOW Feature) */}
                <div style={{
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
                    padding: '28px', borderRadius: '32px', marginBottom: '32px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontSize: '1.2rem' }}>🚀</span>
                            <h4 style={{ fontSize: '0.9rem', fontWeight: '900', letterSpacing: '0.5px' }}>{goal.type === 'saving' ? 'BİRİKİM SİMÜLASYONU' : 'PLAN SİMÜLASYONU'}</h4>
                        </div>
                        <div style={{
                            background: goal.type === 'saving' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(96, 165, 250, 0.1)',
                            padding: '6px 14px', borderRadius: '14px', border: `1px solid ${goal.type === 'saving' ? '#4ade8020' : '#60a5fa20'}`
                        }}>
                            <span style={{ fontSize: '0.85rem', fontWeight: '800', color: goal.type === 'saving' ? '#4ade80' : '#60a5fa' }}>
                                {monthsToReach === Infinity ? 'Hesaplanıyor' : `${monthsToReach} Ay`}
                            </span>
                        </div>
                    </div>

                    <div style={{ marginBottom: '28px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                            <span style={{ fontSize: '0.8rem', color: '#888', fontWeight: '600' }}>Aylık {goal.type === 'saving' ? 'Birikim' : 'Ayırılacak Bütçe'}</span>
                            <span style={{ fontSize: '1.1rem', fontWeight: '900', color: '#fff' }}>{formatMoney(simContribution)}</span>
                        </div>
                        <input
                            type="range" min="0" max={Math.max(savingCapacity * 2, 10000)} step="100"
                            value={simContribution}
                            onChange={(e) => setSimContribution(Number(e.target.value))}
                            style={{
                                width: '100%', accentColor: goal.type === 'saving' ? '#4ade80' : '#60a5fa', cursor: 'pointer',
                                height: '8px', borderRadius: '4px'
                            }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
                            <span style={{ fontSize: '0.7rem', color: '#444', fontWeight: '700' }}>₺0</span>
                            <span style={{ fontSize: '0.7rem', color: '#666', fontWeight: '700' }}>Kapasite: {formatMoney(savingCapacity)}</span>
                        </div>
                    </div>

                    <div style={{
                        background: simContribution > savingCapacity ? (savingCapacity === 0 ? 'rgba(245, 166, 35, 0.05)' : 'rgba(239, 68, 68, 0.05)') : 'rgba(255,255,255,0.02)',
                        padding: '18px', borderRadius: '24px', border: `1px solid ${simContribution > savingCapacity ? (savingCapacity === 0 ? '#f5a62340' : '#ef444440') : 'rgba(255,255,255,0.05)'}`,
                        transition: 'all 0.3s'
                    }}>
                        <p style={{ fontSize: '0.85rem', color: '#ccc', textAlign: 'center', lineHeight: '1.6' }}>
                            {simContribution === 0 ? (
                                <span style={{ color: '#888' }}>👆 Aylık biriktirmek istediğin tutarı slider ile belirleyerek süreyi hesapla.</span>
                            ) : simContribution > savingCapacity ? (
                                savingCapacity === 0 ? (
                                    <span style={{ color: '#f5a623' }}>💡 **Kapasite Verisi Eksik**: Kişisel harcamalarında "Gelir" kaydı bulunmadığı için kapasite hesaplanamıyor. Gelirlerini eklersen bu analiz netleşecektir.</span>
                                ) : (
                                    <span style={{ color: '#f87171' }}>⚠️ Mevcut tasarruf kapasiteni (**{formatMoney(savingCapacity)}**) aşıyorsun. Bütçen sarsılabilir.</span>
                                )
                            ) : (
                                <span>✨ Her ay **{formatMoney(simContribution)}** ayırırsan, hedefine **{monthsToReach} ay** içinde ulaşırsın.</span>
                            )}
                        </p>
                    </div>
                </div>

                {/* Savings / Project Management */}
                <div style={{ marginBottom: '32px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h4 style={{ fontSize: '1rem', fontWeight: '900' }}>
                            {goal.type === 'saving' ? '💰 Birikim Geçmişi' : '📋 Harcama Kalemleri'}
                        </h4>
                        <button
                            onClick={() => setShowAddContrib(!showAddContrib)}
                            style={{
                                background: goal.type === 'saving' ? '#4ade80' : '#60a5fa',
                                border: 'none', color: '#fff', padding: '10px 20px', borderRadius: '18px',
                                fontSize: '0.8rem', fontWeight: '800', cursor: 'pointer',
                                boxShadow: `0 8px 16px ${goal.type === 'saving' ? '#4ade8030' : '#60a5fa30'}`
                            }}
                        >
                            + {goal.type === 'saving' ? 'Kayıt Ekle' : 'Bütçe Tahmini Ekle'}
                        </button>
                    </div>

                    {showAddContrib && (
                        <div style={{ background: '#1c1c1e', padding: '20px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '16px', animation: 'fadeIn 0.3s' }}>
                            <input
                                type="number" placeholder="Tutar" value={contribAmount} onChange={e => setContribAmount(e.target.value)}
                                style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: 'none', padding: '12px', borderRadius: '12px', color: '#fff', marginBottom: '12px', outline: 'none' }}
                            />
                            <input
                                type="text" placeholder="Not (Opsiyonel)" value={contribNote} onChange={e => setContribNote(e.target.value)}
                                style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: 'none', padding: '12px', borderRadius: '12px', color: '#fff', marginBottom: '16px', outline: 'none' }}
                            />
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={handleAddContrib} style={{ flex: 1, background: config.theme.primaryColor, border: 'none', color: '#fff', padding: '12px', borderRadius: '12px', fontWeight: '700' }}>Kaydet</button>
                                <button onClick={() => setShowAddContrib(false)} style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: 'none', color: '#888', padding: '12px', borderRadius: '12px' }}>İptal</button>
                            </div>
                        </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {goal.type === 'saving' ? (
                            contributions.length === 0 ? <p style={{ textAlign: 'center', color: '#444', fontSize: '0.85rem' }}>Henüz birikim kaydı yok.</p> :
                                contributions.map(c => (
                                    <div key={c.id} style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <p style={{ fontWeight: '700', fontSize: '0.9rem' }}>{formatMoney(c.amount)}</p>
                                            <p style={{ fontSize: '0.75rem', color: '#666' }}>{new Date(c.date).toLocaleDateString('tr-TR')}</p>
                                        </div>
                                        {c.note && <p style={{ fontSize: '0.75rem', color: '#888' }}>{c.note}</p>}
                                    </div>
                                ))
                        ) : (
                            projectItems.length === 0 ? <p style={{ textAlign: 'center', color: '#444', fontSize: '0.85rem' }}>Harcama planı henüz eklenmedi.</p> :
                                projectItems.map(item => (
                                    <div key={item.id} style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '16px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <p style={{ fontWeight: '700' }}>{item.title}</p>
                                            <p style={{ fontWeight: '700' }}>{formatMoney(item.plannedAmount)}</p>
                                        </div>
                                        <div style={{ height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                                            <div style={{ width: `${Math.min(100, (item.actualAmount / item.plannedAmount) * 100)}%`, height: '100%', background: '#60a5fa' }} />
                                        </div>
                                    </div>
                                ))
                        )}
                    </div>
                </div>
            </div>

            <style jsx>{`
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};
