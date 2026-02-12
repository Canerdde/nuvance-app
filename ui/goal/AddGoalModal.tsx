"use client";

import React, { useState } from 'react';
import { GoalCategory, GoalType, GoalPriority } from '../../core/types';
import { useGoals } from '../../core/hooks/useGoals';
import { useNuvanceContext } from '../../core/context/ContextEngine';

interface AddGoalModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGoalAdded?: () => void;
}

export const AddGoalModal = ({ isOpen, onClose, onGoalAdded }: AddGoalModalProps) => {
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

    if (!isOpen || !config) return null;

    const handleNext = () => setStep(step + 1);
    const handleBack = () => setStep(step - 1);

    const handleSubmit = async () => {
        if (!targetAmount) return;
        setIsSaving(true);
        const parsedTarget = Number(Number(targetAmount.replace(',', '.')).toFixed(2));
        const parsedMonthly = monthlyPlan ? Number(Number(monthlyPlan.replace(',', '.')).toFixed(2)) : undefined;

        if (isNaN(parsedTarget) || parsedTarget <= 0) {
            alert("Lütfen geçerli bir hedef tutar girin.");
            setIsSaving(false);
            return;
        }

        try {
            await createGoal({
                title: title || (type === 'saving' ? 'Birikim Hedefim' : 'Yeni Projem'),
                type,
                category: 'Hedef', // Default category
                targetAmount: parsedTarget,
                monthlyPlan: parsedMonthly,
                targetDate: targetDate || undefined,
                priority,
            });
            if (onGoalAdded) onGoalAdded();
            onClose();
            setStep(1);
            resetForm();
        } catch (error) {
            console.error("Save failed:", error);
            alert("Hedef kaydedilemedi. Lütfen tekrar deneyin.");
        } finally {
            setIsSaving(false);
        }
    };

    const resetForm = () => {
        setTitle('');
        setTargetAmount('');
        setTargetDate('');
        setMonthlyPlan('');
        setPriority('medium');
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div style={{
                background: '#1c1c1e', width: '100%', maxWidth: '440px', borderRadius: '32px', padding: '32px',
                border: '1px solid rgba(255,255,255,0.1)', position: 'relative', boxShadow: '0 24px 48px rgba(0,0,0,0.5)'
            }}>
                {/* Close */}
                <button onClick={onClose} style={{ position: 'absolute', top: '24px', right: '24px', background: 'rgba(255,255,255,0.05)', border: 'none', width: '36px', height: '36px', borderRadius: '50%', color: '#fff', fontSize: '18px', cursor: 'pointer', zIndex: 10 }}>×</button>

                {/* Step Content */}
                {step === 1 && (
                    <div style={{ animation: 'fadeIn 0.3s' }}>
                        <h2 style={{ fontSize: '1.6rem', fontWeight: '900', marginBottom: '12px', background: 'linear-gradient(to right, #fff, #888)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                            Hedef Yolunu Seç
                        </h2>
                        <p style={{ color: '#888', fontSize: '0.95rem', marginBottom: '32px', lineHeight: '1.6' }}>
                            Nasıl bir hedef planlıyorsun? Seçimine göre özel bir deneyim hazırlayacağız.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <button
                                onClick={() => { setType('saving'); handleNext(); }}
                                style={{
                                    background: 'linear-gradient(135deg, rgba(74, 222, 128, 0.1), rgba(34, 197, 94, 0.05))',
                                    border: '1px solid rgba(74, 222, 128, 0.2)',
                                    padding: '24px', borderRadius: '28px', textAlign: 'left', cursor: 'pointer',
                                    transition: 'transform 0.2s, background 0.2s',
                                    display: 'flex', alignItems: 'center', gap: '16px'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                            >
                                <span style={{ fontSize: '2.5rem' }}>💰</span>
                                <div>
                                    <p style={{ fontSize: '1.1rem', fontWeight: '900', color: '#4ade80', marginBottom: '4px' }}>Birikim Hedefi</p>
                                    <p style={{ fontSize: '0.8rem', color: '#888', lineHeight: '1.4' }}>Belirli bir tutara ulaşmak istiyorum <br />(örn: Gelecek yatırımı).</p>
                                </div>
                            </button>

                            <button
                                onClick={() => { setType('project'); handleNext(); }}
                                style={{
                                    background: 'linear-gradient(135deg, rgba(96, 165, 250, 0.1), rgba(59, 130, 246, 0.05))',
                                    border: '1px solid rgba(96, 165, 250, 0.2)',
                                    padding: '24px', borderRadius: '28px', textAlign: 'left', cursor: 'pointer',
                                    transition: 'transform 0.2s, background 0.2s',
                                    display: 'flex', alignItems: 'center', gap: '16px'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                            >
                                <span style={{ fontSize: '2.5rem' }}>📋</span>
                                <div>
                                    <p style={{ fontSize: '1.1rem', fontWeight: '900', color: '#60a5fa', marginBottom: '4px' }}>Planlı Harcama</p>
                                    <p style={{ fontSize: '0.8rem', color: '#888', lineHeight: '1.4' }}>Büyük bir harcama planlıyorum <br />(örn: Düğün masrafları).</p>
                                </div>
                            </button>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div style={{ animation: 'fadeIn 0.3s' }}>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: '900', marginBottom: '8px' }}>
                            {type === 'saving' ? '💰 Birikim Detayları' : '📋 Proje Planı'}
                        </h2>
                        <p style={{ color: '#888', fontSize: '0.9rem', marginBottom: '24px' }}>
                            {type === 'saving' ? 'Geleceğin için biriktirmeye başla.' : 'Büyük harcamanı şimdiden yönet.'}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {/* Common Header */}
                            <div style={{
                                background: type === 'saving' ? 'rgba(74, 222, 128, 0.05)' : 'rgba(96, 165, 250, 0.05)',
                                padding: '16px', borderRadius: '24px', border: `1px solid ${type === 'saving' ? '#4ade8020' : '#60a5fa20'}`,
                                display: 'flex', alignItems: 'center', gap: '12px'
                            }}>
                                <span style={{ fontSize: '2rem' }}>{type === 'saving' ? '📈' : '🏛️'}</span>
                                <div style={{ flex: 1 }}>
                                    <input
                                        type="text" value={title} onChange={e => setTitle(e.target.value)}
                                        placeholder={type === 'saving' ? "Hedefin ne? (örn: Yeni Ev)" : "Proje adı ne? (örn: Mutfak Tadilatı)"}
                                        style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.1rem', fontWeight: '900', width: '100%', outline: 'none' }}
                                    />
                                    <p style={{ fontSize: '0.65rem', color: '#666', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>HEDEF BAŞLIĞI</p>
                                </div>
                            </div>

                            {/* Specific Fields: Saving vs Project */}
                            {type === 'saving' ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.4s' }}>
                                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '14px 18px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <label style={{ fontSize: '0.7rem', color: '#888', fontWeight: '900', display: 'block' }}>HEDEF TUTAR (BİRİKİM)</label>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '6px' }}>
                                            <span style={{ fontSize: '1.3rem', fontWeight: '900', color: '#4ade80' }}>₺</span>
                                            <input
                                                value={targetAmount}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(',', '.');
                                                    if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
                                                        setTargetAmount(val);
                                                    }
                                                }}
                                                step="0.01"
                                                inputMode="decimal"
                                                placeholder="0.00"
                                                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.3rem', fontWeight: '900', width: '100%', outline: 'none' }}
                                            />
                                        </div>
                                    </div>
                                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '14px 18px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <label style={{ fontSize: '0.7rem', color: '#888', fontWeight: '900', display: 'block' }}>AYLIK TASARRUF PLANI (OPSİYONEL)</label>
                                        <input
                                            value={monthlyPlan}
                                            onChange={(e) => {
                                                const val = e.target.value.replace(',', '.');
                                                if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
                                                    setMonthlyPlan(val);
                                                }
                                            }}
                                            step="0.01"
                                            inputMode="decimal"
                                            placeholder="Her ay ne kadar kenara atacaksın?"
                                            style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', width: '100%', outline: 'none', marginTop: '6px' }}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.4s' }}>
                                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '14px 18px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <label style={{ fontSize: '0.7rem', color: '#888', fontWeight: '900', display: 'block' }}>TOPLAM BÜTÇE (PROJE)</label>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '6px' }}>
                                            <span style={{ fontSize: '1.3rem', fontWeight: '900', color: '#60a5fa' }}>₺</span>
                                            <input
                                                value={targetAmount}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(',', '.');
                                                    if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
                                                        setTargetAmount(val);
                                                    }
                                                }}
                                                step="0.01"
                                                inputMode="decimal"
                                                placeholder="0.00"
                                                style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.3rem', fontWeight: '900', width: '100%', outline: 'none' }}
                                            />
                                        </div>
                                    </div>
                                    <div style={{ background: 'rgba(96, 165, 250, 0.05)', padding: '14px 18px', borderRadius: '20px', border: '1px dashed rgba(96, 165, 250, 0.2)' }}>
                                        <p style={{ fontSize: '0.8rem', color: '#60a5fa', fontWeight: '600', lineHeight: '1.5' }}>
                                            💡 Proje harcamalarını (kalem kalem) hedefi oluşturduktan sonra detay sayfasından yönetebilirsin.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Common Footer Fields */}
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', padding: '14px 18px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <label style={{ fontSize: '0.7rem', color: '#888', fontWeight: '900', display: 'block' }}>HEDEF TARİH</label>
                                    <input
                                        type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)}
                                        style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '0.9rem', width: '100%', outline: 'none', marginTop: '6px', colorScheme: 'dark' }}
                                    />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ fontSize: '0.7rem', color: '#888', fontWeight: '900', display: 'block', marginBottom: '8px' }}>ÖNCELİK</label>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        {(['low', 'medium', 'high'] as GoalPriority[]).map((p) => {
                                            const labels = { low: 'Düşük', medium: 'Orta', high: 'Yüksek' };
                                            const colors = { low: '#888', medium: '#f5a623', high: '#ef4444' };
                                            const isActive = priority === p;
                                            return (
                                                <button
                                                    key={p}
                                                    onClick={() => setPriority(p)}
                                                    style={{
                                                        flex: 1,
                                                        background: isActive ? `${colors[p]}20` : 'rgba(255,255,255,0.03)',
                                                        border: `1px solid ${isActive ? colors[p] : 'rgba(255,255,255,0.05)'}`,
                                                        color: isActive ? colors[p] : '#666',
                                                        padding: '12px 2px',
                                                        borderRadius: '14px',
                                                        fontSize: '0.7rem',
                                                        fontWeight: '900',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s'
                                                    }}
                                                >
                                                    {labels[p]}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handleSubmit}
                            disabled={isSaving || !targetAmount}
                            style={{
                                marginTop: '32px', width: '100%', padding: '20px', borderRadius: '24px',
                                background: isSaving ? '#2c2c2e' : `linear-gradient(135deg, ${type === 'saving' ? '#4ade80' : config.theme.primaryColor}, ${type === 'saving' ? '#22c55e' : config.theme.accentColor})`,
                                color: '#fff', border: 'none', fontWeight: '900', fontSize: '1.1rem', cursor: isSaving ? 'default' : 'pointer',
                                boxShadow: isSaving ? 'none' : `0 12px 32px ${type === 'saving' ? 'rgba(74, 222, 128, 0.4)' : config.theme.primaryColor + '40'}`,
                                opacity: !targetAmount ? 0.5 : 1,
                                transition: 'all 0.3s'
                            }}
                        >
                            {isSaving ? 'Kaydediliyor...' : 'Hedefi Başlat 🚀'}
                        </button>

                        <button onClick={handleBack} style={{ marginTop: '20px', width: '100%', background: 'transparent', border: 'none', color: '#666', fontSize: '0.9rem', fontWeight: '700', cursor: 'pointer' }}>Geri Dön</button>
                    </div>
                )}

                {/* Transitions */}
                <style jsx>{`
                    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                    .no-scrollbar::-webkit-scrollbar { display: none; }
                    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                `}</style>
            </div>
        </div>
    );
};
