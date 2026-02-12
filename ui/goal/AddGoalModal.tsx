"use client";

import React, { useState, useCallback } from 'react';
import { GoalCategory, GoalType, GoalPriority } from '../../core/types';
import { useGoals } from '../../core/hooks/useGoals';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { MobileModal } from '../components/MobileModal';

interface AddGoalModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGoalAdded?: () => void;
}

export const AddGoalModal = React.memo(({ isOpen, onClose, onGoalAdded }: AddGoalModalProps) => {
    const { config } = useNuvanceContext();
    const { createGoal } = useGoals();
    const [step, setStep] = useState(1);
    const [isSaving, setIsSaving] = useState(false);

    // Form State
    const [type, setType] = useState<GoalType>('saving');
    const [title, setTitle] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [targetDate, setTargetDate] = useState('');
    const [monthlyPlan, setMonthlyPlan] = useState('');
    const [priority, setPriority] = useState<GoalPriority>('medium');

    const handleNext = useCallback(() => setStep(s => s + 1), []);
    const handleBack = useCallback(() => setStep(s => s - 1), []);

    const resetForm = useCallback(() => {
        setTitle('');
        setTargetAmount('');
        setTargetDate('');
        setMonthlyPlan('');
        setPriority('medium');
        setStep(1);
    }, []);

    const handleSubmit = useCallback(async () => {
        if (!targetAmount) return;
        setIsSaving(true);
        const parsedTarget = Number(Number(targetAmount.replace(',', '.')).toFixed(2));
        const parsedMonthly = monthlyPlan ? Number(Number(monthlyPlan.replace(',', '.')).toFixed(2)) : undefined;

        if (isNaN(parsedTarget) || parsedTarget <= 0) {
            setIsSaving(false);
            return;
        }

        try {
            // Optimistic close
            onClose();

            await createGoal({
                title: title || (type === 'saving' ? 'Birikim Hedefim' : 'Yeni Projem'),
                type,
                category: 'Hedef',
                targetAmount: parsedTarget,
                monthlyPlan: parsedMonthly,
                targetDate: targetDate || undefined,
                priority,
            });
            if (onGoalAdded) onGoalAdded();
            resetForm();
        } catch (error) {
            console.error("Save failed:", error);
        } finally {
            setIsSaving(false);
        }
    }, [targetAmount, monthlyPlan, title, type, priority, targetDate, createGoal, onGoalAdded, onClose, resetForm]);

    const footer = step === 2 ? (
        <button
            onClick={handleSubmit}
            disabled={isSaving || !targetAmount}
            style={{
                width: '100%', padding: '18px', borderRadius: '18px',
                background: `linear-gradient(135deg, ${type === 'saving' ? '#4ade80' : config?.theme.primaryColor || '#007aff'}, ${type === 'saving' ? '#22c55e' : config?.theme.accentColor || '#0051ff'})`,
                color: '#fff', border: 'none', fontWeight: '800', fontSize: '1.05rem', cursor: 'pointer',
                boxShadow: `0 8px 24px ${type === 'saving' ? 'rgba(74, 222, 128, 0.3)' : 'rgba(0,122,255,0.3)'}`,
                opacity: targetAmount ? 1 : 0.5,
                transition: 'all 0.2s'
            }}
        >
            {isSaving ? 'Kaydediliyor...' : 'Hedefi Başlat 🚀'}
        </button>
    ) : null;

    const headerAction = step === 2 ? (
        <button onClick={handleBack} style={{ background: 'transparent', border: 'none', color: '#888', fontWeight: '600', fontSize: '0.9rem' }}>Geri</button>
    ) : null;

    if (!config) return null;

    return (
        <MobileModal
            isOpen={isOpen}
            onClose={onClose}
            title={step === 1 ? 'Hedef Türü' : 'Hedef Detayları'}
            footer={footer}
            headerAction={headerAction}
        >
            <style jsx>{`
                .type-card { background: #1c1c1e; border: 1px solid rgba(255,255,255,0.05); padding: 24px; border-radius: 28px; text-align: left; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; gap: 16px; margin-bottom: 20px; }
                .type-card:active { transform: scale(0.98); background: #2c2c2e; }
                .input-box { background: #1c1c1e; padding: 16px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.05); }
                .label { display: block; font-size: 0.7rem; color: #666; font-weight: 800; margin-bottom: 6px; letter-spacing: 0.5px; }
                .prio-btn { flex: 1; padding: 12px; border-radius: 12px; font-size: 0.75rem; font-weight: 800; cursor: pointer; transition: all 0.2s; }
            `}</style>

            {step === 1 ? (
                <div style={{ animation: 'fadeIn 0.3s' }}>
                    <div className="type-card" onClick={() => { setType('saving'); handleNext(); }}>
                        <span style={{ fontSize: '2.5rem' }}>💰</span>
                        <div>
                            <p style={{ fontSize: '1.1rem', fontWeight: '800', color: '#4ade80', marginBottom: '2px' }}>Birikim Hedefi</p>
                            <p style={{ fontSize: '0.8rem', color: '#666' }}>Belli bir meblağa ulaşmak istiyorum.</p>
                        </div>
                    </div>
                    <div className="type-card" onClick={() => { setType('project'); handleNext(); }}>
                        <span style={{ fontSize: '2.5rem' }}>📋</span>
                        <div>
                            <p style={{ fontSize: '1.1rem', fontWeight: '800', color: '#60a5fa', marginBottom: '2px' }}>Planlı Harcama</p>
                            <p style={{ fontSize: '0.8rem', color: '#666' }}>Büyük bir projeyi finanse ediyorum.</p>
                        </div>
                    </div>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.3s' }}>

                    <div className="input-box" style={{ background: type === 'saving' ? 'rgba(74, 222, 128, 0.03)' : 'rgba(96, 165, 250, 0.03)' }}>
                        <label className="label">HEDEF BAŞLIĞI</label>
                        <input
                            type="text" value={title} onChange={e => setTitle(e.target.value)}
                            placeholder={type === 'saving' ? "Örn: Yeni Araba" : "Örn: Ev Tadilatı"}
                            style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.15rem', fontWeight: '800', width: '100%', outline: 'none' }}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <div className="input-box" style={{ flex: 1.5 }}>
                            <label className="label">HEDEF TUTAR</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <input
                                    value={targetAmount}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(',', '.');
                                        if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) setTargetAmount(val);
                                    }}
                                    inputMode="decimal" placeholder="0.00"
                                    style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.25rem', fontWeight: '800', width: '100%', outline: 'none' }}
                                />
                                <span style={{ color: '#666', fontWeight: '800' }}>₺</span>
                            </div>
                        </div>
                        <div className="input-box" style={{ flex: 1 }}>
                            <label className="label">TARİH</label>
                            <input
                                type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)}
                                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '0.85rem', width: '100%', outline: 'none', colorScheme: 'dark' }}
                            />
                        </div>
                    </div>

                    {type === 'saving' && (
                        <div className="input-box">
                            <label className="label">AYLIK TASARRUF PLANI</label>
                            <input
                                value={monthlyPlan}
                                onChange={(e) => {
                                    const val = e.target.value.replace(',', '.');
                                    if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) setMonthlyPlan(val);
                                }}
                                inputMode="decimal" placeholder="Her ay ne kadar?"
                                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', width: '100%', outline: 'none' }}
                            />
                        </div>
                    )}

                    <div>
                        <label className="label">ÖNCELİK</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            {(['low', 'medium', 'high'] as GoalPriority[]).map(p => {
                                const active = priority === p;
                                const color = p === 'high' ? '#ef4444' : p === 'medium' ? '#f5a623' : '#888';
                                return (
                                    <button
                                        key={p} onClick={() => setPriority(p)}
                                        className="prio-btn"
                                        style={{
                                            background: active ? color : '#1c1c1e',
                                            color: active ? '#fff' : '#666',
                                            border: active ? 'none' : '1px solid rgba(255,255,255,0.05)'
                                        }}
                                    >
                                        {p === 'low' ? 'Düşük' : p === 'medium' ? 'Orta' : 'Yüksek'}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </MobileModal>
    );
});

AddGoalModal.displayName = 'AddGoalModal';
