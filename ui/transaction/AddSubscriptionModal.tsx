"use client";

import React, { useState, useEffect } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { Subscription, SubscriptionCategory, BillingCycle } from '../../core/types';
import { useSubscriptions } from '../../core/hooks/useSubscriptions';

export interface AddSubscriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    editSubscription?: Subscription | null;
}

const CATEGORIES: SubscriptionCategory[] = ['Streaming', 'Yazılım', 'Oyun', 'Spor', 'Eğitim', 'Diğer'];

export const AddSubscriptionModal = ({ isOpen, onClose, editSubscription }: AddSubscriptionModalProps) => {
    const { config } = useNuvanceContext();
    const { addSubscription, updateSubscription, deleteSubscription } = useSubscriptions();

    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('TRY');
    const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
    const [category, setCategory] = useState<SubscriptionCategory>('Streaming');
    const [nextPaymentDate, setNextPaymentDate] = useState('');
    const [isTrial, setIsTrial] = useState(false);
    const [trialEndDate, setTrialEndDate] = useState('');
    const [autoRenew, setAutoRenew] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    useEffect(() => {
        if (editSubscription) {
            setName(editSubscription.name);
            setAmount(editSubscription.amount.toString());
            setCurrency(editSubscription.currency);
            setBillingCycle(editSubscription.billingCycle);
            setCategory(editSubscription.category);
            setNextPaymentDate(editSubscription.nextPaymentDate);
            setIsTrial(editSubscription.isTrial);
            setTrialEndDate(editSubscription.trialEndDate || '');
            setAutoRenew(editSubscription.autoRenew);
        } else if (isOpen) {
            setName('');
            setAmount('');
            setCurrency('TRY');
            setBillingCycle('monthly');
            setCategory('Streaming');
            setNextPaymentDate(new Date().toISOString().split('T')[0]);
            setIsTrial(false);
            setTrialEndDate('');
            setAutoRenew(true);
        }
    }, [editSubscription, isOpen]);

    if (!isOpen || !config) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        setIsSubmitting(true);
        const parsedAmount = Number(Number(amount.replace(',', '.')).toFixed(2));
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
            alert("Lütfen geçerli bir tutar girin.");
            setIsSubmitting(false);
            return;
        }

        try {
            const subData = {
                name,
                amount: parsedAmount,
                currency,
                billingCycle,
                category,
                nextPaymentDate,
                isTrial,
                trialEndDate: isTrial ? trialEndDate : undefined,
                autoRenew,
                isActive: true
            };

            if (editSubscription) {
                await updateSubscription(editSubscription.id, subData);
            } else {
                await addSubscription(subData);
            }
            onClose();
        } catch (error: any) {
            console.error("Abonelik hatası:", error);
            alert("Abonelik kaydedilemedi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const confirmDelete = async () => {
        if (editSubscription) {
            await deleteSubscription(editSubscription.id);
            onClose();
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: '20px'
        }} onClick={onClose}>
            <div style={{
                background: '#1c1c1e', width: '100%', maxWidth: '450px',
                borderRadius: '32px', padding: '32px',
                boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
                maxHeight: '90vh', overflowY: 'auto',
                border: '1px solid rgba(255,255,255,0.08)'
            }} onClick={e => e.stopPropagation()}>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#fff' }}>
                        {editSubscription ? 'Aboneliği Düzenle' : 'Yeni Abonelik'}
                    </h2>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', width: 32, height: 32, borderRadius: '50%', color: '#fff', cursor: 'pointer' }}>✕</button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                    {/* Name */}
                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <label style={{ display: 'block', fontSize: '0.7rem', color: '#888', marginBottom: '4px', fontWeight: '700' }}>ABONELİK ADI</label>
                        <input
                            type="text" value={name} onChange={e => setName(e.target.value)}
                            placeholder="Örn: Netflix, Spotify..." required
                            style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1.1rem', fontWeight: '600', outline: 'none' }}
                        />
                    </div>

                    {/* Amount & Cycle */}
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <label style={{ display: 'block', fontSize: '0.7rem', color: '#888', marginBottom: '4px', fontWeight: '700' }}>TUTAR</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <input
                                    value={amount}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(',', '.');
                                        if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
                                            setAmount(val);
                                        }
                                    }}
                                    step="0.01"
                                    inputMode="decimal"
                                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                                    placeholder="0" required
                                    style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1.1rem', fontWeight: '600', outline: 'none' }}
                                />
                                <span style={{ color: '#666', fontWeight: '800' }}>₺</span>
                            </div>
                        </div>
                        <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', padding: '8px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column' }}>
                            <label style={{ display: 'block', fontSize: '0.6rem', color: '#888', paddingLeft: '8px', marginBottom: '2px', fontWeight: '700' }}>DÖNGÜ</label>
                            <div style={{ display: 'flex', height: '100%' }}>
                                <button type="button" onClick={() => setBillingCycle('monthly')} style={{ flex: 1, background: billingCycle === 'monthly' ? '#2ecc71' : 'transparent', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer' }}>Aylık</button>
                                <button type="button" onClick={() => setBillingCycle('yearly')} style={{ flex: 1, background: billingCycle === 'yearly' ? '#2ecc71' : 'transparent', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '0.75rem', fontWeight: '700', cursor: 'pointer' }}>Yıllık</button>
                            </div>
                        </div>
                    </div>

                    {/* Category */}
                    <div className="no-scrollbar" style={{ display: 'flex', gap: '8px', overflowX: 'auto', padding: '4px 2px', margin: '0 -4px' }}>
                        {CATEGORIES.map(cat => (
                            <button
                                key={cat} type="button" onClick={() => setCategory(cat)}
                                style={{
                                    flex: '0 0 auto', padding: '10px 16px', borderRadius: '14px',
                                    background: category === cat ? '#2ecc71' : 'rgba(255,255,255,0.03)',
                                    color: category === cat ? '#000' : '#888',
                                    border: 'none', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    <style jsx>{`
                        .no-scrollbar::-webkit-scrollbar { display: none; }
                        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                    `}</style>

                    {/* Date */}
                    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <label style={{ display: 'block', fontSize: '0.7rem', color: '#888', marginBottom: '4px', fontWeight: '700' }}>SONRAKİ ÖDEME</label>
                        <input
                            type="date" value={nextPaymentDate} onChange={e => setNextPaymentDate(e.target.value)} required
                            style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', fontWeight: '600', outline: 'none' }}
                        />
                    </div>

                    {/* Trial Toggle */}
                    <div
                        onClick={() => setIsTrial(!isTrial)}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderRadius: '20px', background: isTrial ? 'rgba(241, 196, 15, 0.1)' : 'rgba(255,255,255,0.03)', border: '1px solid transparent', borderColor: isTrial ? '#f1c40f50' : 'transparent', cursor: 'pointer' }}
                    >
                        <div>
                            <p style={{ fontSize: '0.9rem', fontWeight: '700' }}>Deneme Süresi mi?</p>
                            <p style={{ fontSize: '0.7rem', color: '#666' }}>Eğer ücretsiz denemedeyse işaretle.</p>
                        </div>
                        <div style={{ width: 44, height: 24, borderRadius: 12, background: isTrial ? '#f1c40f' : '#444', position: 'relative' }}>
                            <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: isTrial ? 23 : 3, transition: 'all 0.2s' }} />
                        </div>
                    </div>

                    {isTrial && (
                        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '20px', border: '1px solid #f1c40f50' }}>
                            <label style={{ display: 'block', fontSize: '0.7rem', color: '#f1c40f', marginBottom: '4px', fontWeight: '700' }}>DENEME BİTİŞ TARİHİ</label>
                            <input
                                type="date" value={trialEndDate} onChange={e => setTrialEndDate(e.target.value)} required={isTrial}
                                style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', fontWeight: '600', outline: 'none' }}
                            />
                        </div>
                    )}

                    {/* Auto Renew Toggle */}
                    <div
                        onClick={() => setAutoRenew(!autoRenew)}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderRadius: '20px', background: 'rgba(255,255,255,0.03)', cursor: 'pointer' }}
                    >
                        <div>
                            <p style={{ fontSize: '0.9rem', fontWeight: '700' }}>Otomatik Yenile</p>
                            <p style={{ fontSize: '0.7rem', color: '#666' }}>Süresi dolunca otomatik çekim yapılır.</p>
                        </div>
                        <div style={{ width: 44, height: 24, borderRadius: 12, background: autoRenew ? '#2ecc71' : '#444', position: 'relative' }}>
                            <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: autoRenew ? 23 : 3, transition: 'all 0.2s' }} />
                        </div>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit" disabled={isSubmitting || !name || !amount}
                        style={{
                            width: '100%', padding: '20px', borderRadius: '24px',
                            background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                            color: '#fff', border: 'none', fontSize: '1.1rem', fontWeight: '800', cursor: 'pointer',
                            opacity: (isSubmitting || !name || !amount) ? 0.5 : 1,
                            marginTop: '12px', boxShadow: '0 10px 20px rgba(0,0,0,0.3)'
                        }}
                    >
                        {isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}
                    </button>

                    {editSubscription && (
                        <button
                            type="button" onClick={() => setShowDeleteConfirm(true)}
                            style={{ background: 'transparent', border: 'none', color: '#f87171', fontSize: '0.9rem', fontWeight: '700', cursor: 'pointer', marginTop: '8px' }}
                        >
                            Aboneliği Sil
                        </button>
                    )}
                </form>
            </div>

            {/* Delete Confirmation */}
            {showDeleteConfirm && (
                <div style={{ position: 'absolute', inset: 0, background: '#1c1c1e', borderRadius: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', zIndex: 1100 }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '8px' }}>Emin misin?</h3>
                    <p style={{ fontSize: '0.85rem', color: '#888', textAlign: 'center', marginBottom: '24px' }}>Bu abonelik verisi tamamen silinecek.</p>
                    <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
                        <button onClick={() => setShowDeleteConfirm(false)} style={{ flex: 1, padding: '16px', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', color: '#fff', border: 'none', fontWeight: '700' }}>Vazgeç</button>
                        <button onClick={confirmDelete} style={{ flex: 1, padding: '16px', borderRadius: '16px', background: '#f87171', color: '#fff', border: 'none', fontWeight: '700' }}>Evet, Sil</button>
                    </div>
                </div>
            )}
        </div>
    );
};
