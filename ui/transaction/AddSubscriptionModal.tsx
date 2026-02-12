"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { Subscription, SubscriptionCategory, BillingCycle } from '../../core/types';
import { useSubscriptions } from '../../core/hooks/useSubscriptions';
import { MobileModal } from '../components/MobileModal';

export interface AddSubscriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    editSubscription?: Subscription | null;
}

const CATEGORIES: SubscriptionCategory[] = ['Streaming', 'Yazılım', 'Oyun', 'Spor', 'Eğitim', 'Diğer'];

export const AddSubscriptionModal = React.memo(({ isOpen, onClose, editSubscription }: AddSubscriptionModalProps) => {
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

    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !name || !amount) return;

        setIsSubmitting(true);
        const parsedAmount = Number(Number(amount.replace(',', '.')).toFixed(2));

        if (isNaN(parsedAmount) || parsedAmount <= 0) {
            setIsSubmitting(false);
            return;
        }

        try {
            // Optimistic close
            onClose();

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
        } catch (error: any) {
            console.error("Abonelik hatası:", error);
        } finally {
            setIsSubmitting(false);
        }
    }, [name, amount, currency, billingCycle, category, nextPaymentDate, isTrial, trialEndDate, autoRenew, editSubscription, isSubmitting, addSubscription, updateSubscription, onClose]);

    const confirmDelete = useCallback(async () => {
        if (editSubscription) {
            onClose();
            await deleteSubscription(editSubscription.id);
        }
    }, [editSubscription, deleteSubscription, onClose]);

    const footer = (
        <button
            onClick={handleSubmit}
            disabled={!name || !amount || isSubmitting}
            style={{
                width: '100%',
                padding: '18px',
                borderRadius: '18px',
                background: `linear-gradient(135deg, ${config?.theme.primaryColor || '#2ecc71'}, ${config?.theme.accentColor || '#27ae60'})`,
                border: 'none',
                color: '#fff',
                fontSize: '1.05rem',
                fontWeight: '800',
                opacity: (name && amount) ? 1 : 0.5,
                transition: 'all 0.2s ease',
                cursor: (name && amount) ? 'pointer' : 'not-allowed',
                boxShadow: (name && amount) ? '0 8px 20px rgba(0,0,0,0.3)' : 'none'
            }}
        >
            {isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}
        </button>
    );

    const headerAction = editSubscription ? (
        <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: 'none',
                color: '#ef4444',
                padding: '6px 12px',
                borderRadius: '10px',
                fontSize: '0.85rem',
                fontWeight: '600'
            }}
        >Sil</button>
    ) : null;

    if (!isOpen || !config) return null;

    return (
        <MobileModal
            isOpen={isOpen}
            onClose={onClose}
            title={editSubscription ? 'Abonelik Düzenle' : 'Yeni Abonelik'}
            footer={footer}
            headerAction={headerAction}
        >
            <style jsx>{`
                .cycle-btn { flex: 1; padding: 12px; border: none; border-radius: 12px; font-size: 0.85rem; font-weight: 700; cursor: pointer; transition: all 0.2s; }
                .cat-pill { flex: 0 0 auto; padding: 10px 18px; border-radius: 14px; font-size: 0.8rem; font-weight: 700; cursor: pointer; transition: all 0.2s; border: none; }
                .input-box { background: #1c1c1e; padding: 16px; border-radius: 18px; border: 1px solid rgba(255,255,255,0.05); }
                .label { display: block; font-size: 0.7rem; color: #666; font-weight: 800; margin-bottom: 6px; letter-spacing: 0.5px; }
                .toggle-row { display: flex; align-items: center; justify-content: space-between; padding: 16px; border-radius: 18px; background: #1c1c1e; border: 1px solid rgba(255,255,255,0.05); cursor: pointer; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                {/* Name & Amount */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="input-box">
                        <label className="label">ABONELİK ADI</label>
                        <input
                            type="text" value={name} onChange={e => setName(e.target.value)}
                            placeholder="Örn: Netflix, Spotify..." required
                            autoFocus={!editSubscription}
                            style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1.1rem', fontWeight: '600', outline: 'none' }}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <div className="input-box" style={{ flex: 1.5 }}>
                            <label className="label">TUTAR</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <input
                                    value={amount}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(',', '.');
                                        if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) setAmount(val);
                                    }}
                                    inputMode="decimal" placeholder="0.00" required
                                    style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1.2rem', fontWeight: '800', outline: 'none' }}
                                />
                                <span style={{ color: '#666', fontWeight: '800' }}>₺</span>
                            </div>
                        </div>
                        <div className="input-box" style={{ flex: 1, padding: '8px' }}>
                            <label className="label" style={{ paddingLeft: '8px' }}>DÖNGÜ</label>
                            <div style={{ display: 'flex', gap: '4px' }}>
                                <button type="button" onClick={() => setBillingCycle('monthly')} className="cycle-btn" style={{ background: billingCycle === 'monthly' ? '#2ecc71' : 'rgba(255,255,255,0.05)', color: billingCycle === 'monthly' ? '#000' : '#888' }}>Aylık</button>
                                <button type="button" onClick={() => setBillingCycle('yearly')} className="cycle-btn" style={{ background: billingCycle === 'yearly' ? '#2ecc71' : 'rgba(255,255,255,0.05)', color: billingCycle === 'yearly' ? '#000' : '#888' }}>Yıllık</button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Categories */}
                <div>
                    <label className="label">KATEGORİ</label>
                    <div className="no-scrollbar" style={{ display: 'flex', gap: '8px', overflowX: 'auto', padding: '4px 0' }}>
                        {CATEGORIES.map(cat => (
                            <button
                                key={cat} type="button" onClick={() => setCategory(cat)}
                                className="cat-pill"
                                style={{
                                    background: category === cat ? '#2ecc71' : '#1c1c1e',
                                    color: category === cat ? '#000' : '#888',
                                    border: category === cat ? 'none' : '1px solid rgba(255,255,255,0.05)'
                                }}
                            >{cat}</button>
                        ))}
                    </div>
                </div>

                {/* Date */}
                <div className="input-box">
                    <label className="label">SONRAKİ ÖDEME</label>
                    <input
                        type="date" value={nextPaymentDate} onChange={e => setNextPaymentDate(e.target.value)} required
                        style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', fontWeight: '600', outline: 'none', colorScheme: 'dark' }}
                    />
                </div>

                {/* Toggles */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div onClick={() => setIsTrial(!isTrial)} className="toggle-row" style={{ background: isTrial ? 'rgba(241, 196, 15, 0.1)' : '#1c1c1e', borderColor: isTrial ? '#f1c40f50' : 'rgba(255,255,255,0.05)' }}>
                        <div>
                            <p style={{ fontSize: '0.95rem', fontWeight: '600', color: isTrial ? '#fff' : '#888' }}>Deneme Süresi</p>
                            <p style={{ fontSize: '0.75rem', color: '#555' }}>Ücretsiz deneme aktif mi?</p>
                        </div>
                        <div style={{ width: 40, height: 20, borderRadius: 10, background: isTrial ? '#f1c40f' : '#444', position: 'relative', transition: 'all 0.2s' }}>
                            <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: isTrial ? 23 : 3, transition: 'all 0.2s' }} />
                        </div>
                    </div>

                    {isTrial && (
                        <div className="input-box" style={{ animation: 'fadeIn 0.3s', border: '1px solid #f1c40f50' }}>
                            <label className="label" style={{ color: '#f1c40f' }}>DENEME BİTİŞ TARİHİ</label>
                            <input
                                type="date" value={trialEndDate} onChange={e => setTrialEndDate(e.target.value)} required={isTrial}
                                style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', fontWeight: '600', outline: 'none', colorScheme: 'dark' }}
                            />
                        </div>
                    )}

                    <div onClick={() => setAutoRenew(!autoRenew)} className="toggle-row">
                        <div>
                            <p style={{ fontSize: '0.95rem', fontWeight: '600', color: autoRenew ? '#fff' : '#888' }}>Otomatik Yenile</p>
                            <p style={{ fontSize: '0.75rem', color: '#555' }}>Her dönem otomatik yenilenir.</p>
                        </div>
                        <div style={{ width: 40, height: 20, borderRadius: 10, background: autoRenew ? '#2ecc71' : '#444', position: 'relative', transition: 'all 0.2s' }}>
                            <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: autoRenew ? 23 : 3, transition: 'all 0.2s' }} />
                        </div>
                    </div>
                </div>

                {/* Delete Confirm Overlay */}
                {showDeleteConfirm && (
                    <div style={{ position: 'absolute', inset: 0, background: '#000', zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', textAlign: 'center' }}>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '8px' }}>Emin misin?</h3>
                        <p style={{ color: '#888', marginBottom: '32px' }}>Bu abonelik verisi silinecektir.</p>
                        <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
                            <button onClick={() => setShowDeleteConfirm(false)} style={{ flex: 1, padding: '16px', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', color: '#fff', border: 'none', fontWeight: '700' }}>Vazgeç</button>
                            <button onClick={confirmDelete} style={{ flex: 1, padding: '16px', borderRadius: '16px', background: '#ef4444', color: '#fff', border: 'none', fontWeight: '700' }}>Sil</button>
                        </div>
                    </div>
                )}
            </div>
        </MobileModal>
    );
});

AddSubscriptionModal.displayName = 'AddSubscriptionModal';
