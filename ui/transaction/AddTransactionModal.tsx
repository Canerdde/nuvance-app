"use client";

import React, { useState, useCallback, useMemo } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { Transaction, TransactionType } from '../../core/types';
import { useTransactions } from '../../core/hooks/useTransactions';
import { MobileModal } from '../components/MobileModal';

export interface AddTransactionModalProps {
    isOpen: boolean;
    onClose: () => void;
    editTransaction?: Transaction | null;
}

import {
    PERSONAL_EXPENSE_CATEGORIES,
    PERSONAL_INCOME_CATEGORIES,
    STUDENT_EXPENSE_CATEGORIES,
    STUDENT_INCOME_CATEGORIES
} from '../../core/constants/categories';

export const AddTransactionModal = React.memo(({ isOpen, onClose, editTransaction }: AddTransactionModalProps) => {
    const { config } = useNuvanceContext();
    const { addTransaction, updateTransaction, deleteTransaction } = useTransactions();

    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('TRY');
    const [description, setDescription] = useState('');
    const [type, setType] = useState<TransactionType>('expense');
    const [categoryId, setCategoryId] = useState('general');
    const [isRecurring, setIsRecurring] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Debt mode specific state
    const [relatedPerson, setRelatedPerson] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [isCompleted, setIsCompleted] = useState(false);

    // Reset/Load effect
    React.useEffect(() => {
        if (editTransaction) {
            setAmount(editTransaction.amount.toString());
            setDescription(editTransaction.description);
            setType(editTransaction.type);
            setIsRecurring(!!editTransaction.meta?.isRecurring);
            setCurrency(editTransaction.meta?.currency || 'TRY');
            setCategoryId(editTransaction.categoryId || 'general');
            setRelatedPerson(editTransaction.meta?.relatedPerson || '');
            setDueDate(editTransaction.meta?.dueDate || '');
            setIsCompleted(!!editTransaction.meta?.isCompleted);
        } else if (isOpen) {
            setAmount('');
            setDescription('');
            setType(config?.id === 'debt' ? 'receivable' : 'expense');
            setIsRecurring(false);
            setCurrency('TRY');
            setCategoryId('general');
            setRelatedPerson('');
            setDueDate('');
            setIsCompleted(false);
        }
    }, [editTransaction, isOpen, config?.id]);

    const isStudent = config?.id === 'student';
    const isDebtMode = config?.id === 'debt';

    const currentCategories = useMemo(() => {
        if (!type) return [];
        return type === 'income'
            ? (isStudent ? STUDENT_INCOME_CATEGORIES : PERSONAL_INCOME_CATEGORIES)
            : (isStudent ? STUDENT_EXPENSE_CATEGORIES : PERSONAL_EXPENSE_CATEGORIES);
    }, [type, isStudent]);

    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting || !amount) return;

        setIsSubmitting(true);
        const parsedAmount = Number(Number(amount.replace(',', '.')).toFixed(2));

        if (isNaN(parsedAmount) || parsedAmount <= 0) {
            setIsSubmitting(false);
            return;
        }

        try {
            // Optimistic close
            onClose();

            if (editTransaction) {
                updateTransaction(editTransaction.id, {
                    amount: parsedAmount,
                    type,
                    description,
                    categoryId,
                    meta: { ...editTransaction.meta, isRecurring, currency, relatedPerson, dueDate, isCompleted }
                });
            } else {
                addTransaction(parsedAmount, type, description, categoryId, { currency, relatedPerson, dueDate, isCompleted });
            }
        } catch (error: any) {
            console.error("İşlem hatası:", error);
        } finally {
            setIsSubmitting(false);
        }
    }, [amount, isSubmitting, editTransaction, type, description, categoryId, isRecurring, currency, relatedPerson, dueDate, isCompleted, addTransaction, updateTransaction, onClose]);

    const confirmDelete = useCallback(async () => {
        if (editTransaction) {
            onClose();
            await deleteTransaction(editTransaction.id);
        }
    }, [editTransaction, deleteTransaction, onClose]);

    const getCurrencySymbol = (code: string) => {
        switch (code) {
            case 'USD': return '$';
            case 'EUR': return '€';
            case 'TRY': default: return '₺';
        }
    };

    const modalTitle = editTransaction ? 'İşlemi Düzenle' : (
        isDebtMode
            ? (type === 'receivable' ? 'Alacak Ekle' : 'Borç Ekle')
            : (type === 'income' ? 'Gelir Ekle' : 'Harcama Ekle')
    );

    const footer = (
        <button
            onClick={handleSubmit}
            disabled={!amount || isSubmitting}
            style={{
                width: '100%',
                padding: '18px',
                borderRadius: '18px',
                background: type === 'income' || type === 'receivable'
                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                    : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                border: 'none',
                color: '#fff',
                fontSize: '1.05rem',
                fontWeight: '700',
                opacity: amount ? 1 : 0.5,
                transition: 'all 0.2s ease',
                cursor: amount ? 'pointer' : 'not-allowed',
                boxShadow: amount ? '0 8px 20px rgba(0,0,0,0.3)' : 'none'
            }}
        >
            {isSubmitting ? 'Kaydediliyor...' : (editTransaction ? 'Güncelle' : 'Kaydet')}
        </button>
    );

    const headerAction = editTransaction ? (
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

    if (!config) return null;

    return (
        <MobileModal
            isOpen={isOpen}
            onClose={onClose}
            title={modalTitle}
            footer={footer}
            headerAction={headerAction}
        >
            <style jsx>{`
                .type-segment { flex: 1; text-align: center; padding: 12px; border-radius: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s; border: none; font-size: 0.9rem; }
                .currency-pill { padding: 6px 14px; border-radius: 16px; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: all 0.2s; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.05); color: #888; }
                .currency-pill.active { background: rgba(255,255,255,0.2); color: #fff; border-color: rgba(255,255,255,0.3); }
                .input-group { background: #1c1c1e; border-radius: 18px; padding: 14px; display: flex; align-items: center; border: 1px solid rgba(255,255,255,0.05); }
                .cat-scroll { 
                    display: flex; 
                    gap: 12px; 
                    overflow-x: auto; 
                    padding: 4px 16px 16px 16px; 
                    margin: 0 -20px;
                    scroll-snap-type: x mandatory;
                    -webkit-overflow-scrolling: touch;
                }
                .cat-item { 
                    flex-shrink: 0; 
                    min-width: 84px;
                    display: flex; 
                    flex-direction: column; 
                    align-items: center; 
                    gap: 8px; 
                    cursor: pointer; 
                    scroll-snap-align: start;
                }
                .cat-icon { 
                    width: 56px; 
                    height: 56px; 
                    border-radius: 20px; 
                    background: rgba(255,255,255,0.05); 
                    display: flex; 
                    align-items: center; 
                    justify-content: center; 
                    font-size: 24px; 
                    transition: all 0.2s; 
                }
                .cat-item.active .cat-icon { background: ${type === 'income' || type === 'receivable' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}; border: 1px solid ${type === 'income' || type === 'receivable' ? '#10b98150' : '#ef444450'}; transform: scale(1.1); }
                .cat-label { 
                    font-size: 0.75rem; 
                    color: #888; 
                    font-weight: 500; 
                    text-align: center; 
                    white-space: nowrap; 
                    transition: color 0.2s; 
                }
                .cat-item.active .cat-label { color: #fff; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                {/* Segmented Control */}
                <div style={{ display: 'flex', background: '#1c1c1e', borderRadius: '18px', padding: '5px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <button
                        type="button"
                        onClick={() => { setType(isDebtMode ? 'debt' : 'expense'); setCategoryId('general'); }}
                        className="type-segment"
                        style={{
                            background: (type === 'expense' || type === 'debt') ? '#ef4444' : 'transparent',
                            color: (type === 'expense' || type === 'debt') ? '#fff' : '#888'
                        }}
                    >
                        {config.labels.expense}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setType(isDebtMode ? 'receivable' : 'income'); setCategoryId('general'); }}
                        className="type-segment"
                        style={{
                            background: (type === 'income' || type === 'receivable') ? '#10b981' : 'transparent',
                            color: (type === 'income' || type === 'receivable') ? '#fff' : '#888'
                        }}
                    >
                        {config.labels.income}
                    </button>
                </div>

                {/* Main Amount Input */}
                <div style={{ textAlign: 'center', padding: '10px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '8px' }}>
                        <input
                            value={amount}
                            onChange={(e) => {
                                const val = e.target.value.replace(',', '.');
                                if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) setAmount(val);
                            }}
                            autoFocus
                            inputMode="decimal"
                            placeholder="0.00"
                            style={{
                                width: '100%',
                                background: 'transparent',
                                border: 'none',
                                fontSize: '4rem',
                                fontWeight: '800',
                                color: (type === 'income' || type === 'receivable') ? '#10b981' : '#ef4444',
                                textAlign: 'center',
                                outline: 'none'
                            }}
                        />
                        <span style={{ fontSize: '2rem', color: '#666', fontWeight: '600', marginBottom: '16px' }}>{getCurrencySymbol(currency)}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '12px' }}>
                        {['TRY', 'USD', 'EUR'].map(cur => (
                            <button
                                key={cur}
                                type="button"
                                onClick={() => setCurrency(cur)}
                                className={`currency-pill ${currency === cur ? 'active' : ''}`}
                            >{cur}</button>
                        ))}
                    </div>
                </div>

                {!isDebtMode && (
                    <div>
                        <p style={{ fontSize: '0.75rem', fontWeight: '800', color: '#666', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', paddingLeft: '20px' }}>KATEGORİ</p>
                        <div className="cat-scroll no-scrollbar">
                            {currentCategories.map(cat => (
                                <div
                                    key={cat.id}
                                    className={`cat-item ${categoryId === cat.id ? 'active' : ''}`}
                                    onClick={() => setCategoryId(cat.id)}
                                >
                                    <div className="cat-icon">{cat.icon}</div>
                                    <span className="cat-label">{cat.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Inputs */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {isDebtMode && (
                        <div className="input-group">
                            <span style={{ fontSize: '1.2rem', marginRight: '12px' }}>👤</span>
                            <input
                                type="text"
                                placeholder="Kişi İsmi"
                                value={relatedPerson}
                                onChange={(e) => setRelatedPerson(e.target.value)}
                                style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', outline: 'none' }}
                            />
                        </div>
                    )}

                    <div className="input-group">
                        <span style={{ fontSize: '1.2rem', marginRight: '12px' }}>📝</span>
                        <input
                            type="text"
                            placeholder="Açıklama"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', outline: 'none' }}
                        />
                    </div>

                    {isDebtMode && (
                        <div className="input-group">
                            <span style={{ fontSize: '1.2rem', marginRight: '12px' }}>📅</span>
                            <input
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                style={{ width: '100%', background: 'transparent', border: 'none', color: '#fff', fontSize: '1rem', outline: 'none', colorScheme: 'dark' }}
                            />
                        </div>
                    )}
                </div>

                {/* Toggles */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {isDebtMode && editTransaction && (
                        <div onClick={() => setIsCompleted(!isCompleted)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderRadius: '18px', background: isCompleted ? 'rgba(74, 222, 128, 0.1)' : '#1c1c1e', border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                            <span style={{ fontSize: '0.95rem', color: isCompleted ? '#fff' : '#888' }}>Ödeme Tamamlandı</span>
                            <div style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid', borderColor: isCompleted ? '#4ade80' : '#444', background: isCompleted ? '#4ade80' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {isCompleted && <span style={{ color: '#000', fontSize: '12px', fontWeight: 'bold' }}>✓</span>}
                            </div>
                        </div>
                    )}

                    {config.features.hasRecurring && (
                        <div onClick={() => setIsRecurring(!isRecurring)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderRadius: '18px', background: isRecurring ? 'rgba(16, 185, 129, 0.1)' : '#1c1c1e', border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                            <span style={{ fontSize: '0.95rem', color: isRecurring ? '#fff' : '#888' }}>Her ay tekrarla</span>
                            <div style={{ width: 40, height: 20, borderRadius: 10, background: isRecurring ? '#10b981' : '#444', position: 'relative', transition: 'all 0.2s' }}>
                                <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: isRecurring ? 23 : 3, transition: 'all 0.2s' }} />
                            </div>
                        </div>
                    )}
                </div>

                {/* Delete Confirmation Overlay */}
                {showDeleteConfirm && (
                    <div style={{ position: 'absolute', inset: 0, background: '#000', zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', textAlign: 'center' }}>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '8px' }}>Emin misin?</h3>
                        <p style={{ color: '#888', marginBottom: '32px' }}>Bu işlem kalıcı olarak silinecektir.</p>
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

AddTransactionModal.displayName = 'AddTransactionModal';
