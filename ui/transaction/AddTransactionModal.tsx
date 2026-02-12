"use client";

import React, { useState } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { Transaction, TransactionType } from '../../core/types';
import { useTransactions } from '../../core/hooks/useTransactions';

export interface AddTransactionModalProps {
    isOpen: boolean;
    onClose: () => void;
    editTransaction?: Transaction | null; // Optional transaction to edit
}

import {
    PERSONAL_EXPENSE_CATEGORIES,
    PERSONAL_INCOME_CATEGORIES,
    STUDENT_EXPENSE_CATEGORIES,
    STUDENT_INCOME_CATEGORIES
} from '../../core/constants/categories';

export const AddTransactionModal = ({ isOpen, onClose, editTransaction }: AddTransactionModalProps) => {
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

    // Effect to pre-fill data when editing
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
            // Reset if opening in add mode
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
    }, [editTransaction, isOpen]);

    if (!isOpen || !config) return null;

    const isStudent = config.id === 'student';
    const isDebtMode = config.id === 'debt';

    // Dynamic categories based on type and context
    const currentCategories = type === 'income'
        ? (isStudent ? STUDENT_INCOME_CATEGORIES : PERSONAL_INCOME_CATEGORIES)
        : (isStudent ? STUDENT_EXPENSE_CATEGORIES : PERSONAL_EXPENSE_CATEGORIES);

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
            onClose(); // Close instantly, don't wait for server
        } catch (error: any) {
            console.error("İşlem hatası:", error);
            alert("İşlem kaydedilemedi: " + (error.message || "Bilinmeyen hata"));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = () => {
        setShowDeleteConfirm(true);
    };

    const confirmDelete = async () => {
        if (editTransaction) {
            await deleteTransaction(editTransaction.id);
            onClose();
        }
    };

    const getCurrencySymbol = (code: string) => {
        switch (code) {
            case 'USD': return '$';
            case 'EUR': return '€';
            case 'TRY': default: return '₺';
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
            zIndex: 1000, padding: '20px'
        }} onClick={onClose}>
            <div style={{
                background: 'rgba(28, 28, 30, 0.95)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                width: '100%', maxWidth: '500px',
                borderRadius: '32px',
                padding: '32px',
                paddingBottom: '40px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1)',
                animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                marginBottom: 'env(safe-area-inset-bottom)',
                border: '1px solid rgba(255,255,255,0.05)'
            }} onClick={e => e.stopPropagation()}>

                <style jsx>{`
                    @keyframes slideUp { from { transform: translateY(100%) scale(0.95); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }
                    .type-segment { flex: 1; text-align: center; padding: 12px; border-radius: 16px; font-weight: 600; cursor: pointer; transition: all 0.2s; border: none; font-size: 0.95rem; }
                    .currency-pill { padding: 8px 16px; border-radius: 20px; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: all 0.2s; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.05); color: #888; }
                    .currency-pill.active { background: rgba(255,255,255,0.2); color: #fff; border-color: rgba(255,255,255,0.3); }
                    .input-group { background: #2c2c2e; border-radius: 20px; padding: 16px; display: flex; align-items: center; border: 1px solid transparent; transition: border-color 0.2s; }
                    .input-group:focus-within { border-color: ${config.theme.primaryColor}; }
                    
                    /* Hide spin buttons */
                    input[type=number]::-webkit-inner-spin-button, 
                    input[type=number]::-webkit-outer-spin-button { 
                        -webkit-appearance: none; 
                        margin: 0; 
                    }
                    input[type=number] {
                        -moz-appearance: textfield;
                    }

                    .cat-item {
                        display: flex; flex-direction: column; align-items: center; gap: 8px;
                        cursor: pointer; opacity: 0.6; transition: all 0.2s;
                    }
                    .cat-item.active { opacity: 1; transform: scale(1.05); }
                    /* Hide scrollbar for Chrome, Safari and Opera */
                    .cat-scroll-container::-webkit-scrollbar {
                        display: none;
                    }
                    .cat-scroll-container {
                        -ms-overflow-style: none;  /* IE and Edge */
                        scrollbar-width: none;  /* Firefox */
                    }
                    .no-scrollbar::-webkit-scrollbar { display: none; }
                    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                    .cat-icon {
                        width: 64px; height: 64px; border-radius: 24px; 
                        background: rgba(255,255,255,0.03);
                        border: 1px solid rgba(255,255,255,0.05);
                        display: flex; align-items: center; justify-content: center; 
                        font-size: 28px; /* Larger icon */
                        transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        position: relative;
                        overflow: hidden;
                    }
                    .cat-icon::after {
                        content: ''; position: absolute; inset: 0; 
                        background: linear-gradient(135deg, rgba(255,255,255,0.1), transparent); 
                        opacity: 0; transition: opacity 0.3s;
                    }
                    .cat-item.active .cat-icon {
                        transform: translateY(-4px);
                        box-shadow: 0 12px 24px -8px ${(type === 'income' || type === 'receivable') ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'};
                        background: ${(type === 'income' || type === 'receivable') ? 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(16,185,129,0.1))' : 'linear-gradient(135deg, rgba(239,68,68,0.2), rgba(239,68,68,0.1))'};
                        border-color: ${(type === 'income' || type === 'receivable') ? 'rgba(16,185,129,0.5)' : 'rgba(239,68,68,0.5)'};
                    }
                    .cat-item.active .cat-icon::after { opacity: 1; }
                `}</style>

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#fff' }}>
                        {editTransaction ? 'Düzenle' : (
                            isDebtMode
                                ? (type === 'receivable' ? 'Alacak Ekle' : 'Borç Ekle')
                                : (type === 'income' ? 'Gelir Ekle' : 'Harcama Ekle')
                        )}
                    </h2>
                    {editTransaction && (
                        <button
                            type="button"
                            onClick={handleDelete}
                            style={{
                                background: 'rgba(239, 68, 68, 0.1)', border: 'none',
                                color: '#ef4444', cursor: 'pointer', padding: '8px 16px', borderRadius: '12px',
                                fontSize: '0.9rem', fontWeight: '600'
                            }}
                        >
                            Sil
                        </button>
                    )}
                    {!editTransaction && (
                        <button
                            onClick={onClose}
                            style={{ background: 'rgba(255,255,255,0.1)', border: 'none', width: 32, height: 32, borderRadius: '50%', color: '#fff', cursor: 'pointer' }}
                        >✕</button>
                    )}
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                    {/* Segmented Control for Type */}
                    <div style={{ display: 'flex', background: '#2c2c2e', borderRadius: '20px', padding: '6px', gap: '8px' }}>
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

                    {/* Amount & Currency */}
                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '8px' }}>
                            <input
                                value={amount}
                                onChange={(e) => {
                                    const val = e.target.value.replace(',', '.');
                                    // Allow only numbers with up to 2 decimal places
                                    if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
                                        setAmount(val);
                                    }
                                }}
                                step="0.01"
                                inputMode="decimal"
                                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                                required
                                autoFocus={!editTransaction}
                                style={{
                                    width: '180px', background: 'transparent', border: 'none',
                                    fontSize: '3.5rem', fontWeight: '800',
                                    color: (type === 'income' || type === 'receivable') ? '#10b981' : '#ef4444',
                                    textAlign: 'right', outline: 'none',
                                    fontFamily: 'var(--font-geist-sans), sans-serif'
                                }}
                            />
                            <span style={{ fontSize: '2rem', color: '#666', fontWeight: '600', marginBottom: '12px' }}>
                                {getCurrencySymbol(currency)}
                            </span>
                        </div>

                        {/* Currency Selector Pills */}
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '16px' }}>
                            {['TRY', 'USD', 'EUR'].map(cur => (
                                <button
                                    key={cur}
                                    type="button"
                                    onClick={() => setCurrency(cur)}
                                    className={`currency-pill ${currency === cur ? 'active' : ''}`}
                                >
                                    {cur}
                                </button>
                            ))}
                        </div>
                    </div>

                    {!isDebtMode && (
                        <div className="cat-scroll-container no-scrollbar" style={{
                            marginTop: '8px',
                            marginBottom: '8px',
                            overflowX: 'auto',
                            padding: '8px 20px 20px 20px',
                            margin: '0 -20px',
                            display: 'flex',
                            gap: '24px',
                            scrollSnapType: 'x mandatory',
                            WebkitOverflowScrolling: 'touch'
                        }}>
                            {currentCategories.map(cat => (
                                <div
                                    key={cat.id}
                                    className={`cat-item ${categoryId === cat.id ? 'active' : ''}`}
                                    onClick={() => setCategoryId(cat.id)}
                                    style={{
                                        flex: '0 0 auto',
                                        scrollSnapAlign: 'start',
                                        textAlign: 'center',
                                        width: '64px'
                                    }}
                                >
                                    <div className="cat-icon">{cat.icon}</div>
                                    <span style={{ fontSize: '0.8rem', color: categoryId === cat.id ? '#fff' : '#888', fontWeight: '500', marginTop: '10px', display: 'block', transition: 'color 0.2s', whiteSpace: 'nowrap' }}>{cat.label}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Person Input (Debt Only) */}
                    {isDebtMode && (
                        <div className="input-group">
                            <span style={{ fontSize: '1.2rem', marginRight: '12px' }}>👤</span>
                            <input
                                type="text"
                                placeholder="Kişi İsmi"
                                value={relatedPerson}
                                onChange={(e) => setRelatedPerson(e.target.value)}
                                required={isDebtMode}
                                style={{
                                    width: '100%', background: 'transparent', border: 'none',
                                    color: '#fff', fontSize: '1rem', outline: 'none',
                                    fontWeight: '500'
                                }}
                            />
                        </div>
                    )}

                    {/* Description Input */}
                    <div className="input-group">
                        <span style={{ fontSize: '1.2rem', marginRight: '12px' }}>📝</span>
                        <input
                            type="text"
                            placeholder={isDebtMode ? "Açıklama (opsiyonel)" : (type === 'income'
                                ? (isStudent ? "Gelir nereden geldi?" : "Gelir kaynağı nedir?")
                                : (isStudent ? "Ne için harcadın?" : "Ne için harcadın?"))}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required={!isDebtMode && categoryId === 'general'}
                            style={{
                                width: '100%', background: 'transparent', border: 'none',
                                color: '#fff', fontSize: '1rem', outline: 'none',
                                fontWeight: '500'
                            }}
                        />
                    </div>

                    {/* Date / Due Date Input */}
                    {isDebtMode && (
                        <div className="input-group">
                            <span style={{ fontSize: '1.2rem', marginRight: '12px' }}>📅</span>
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                                <label style={{ fontSize: '0.7rem', color: '#888', marginBottom: '2px' }}>Ödeme / Tahsilat Tarihi</label>
                                <input
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    style={{
                                        width: '100%', background: 'transparent', border: 'none',
                                        color: '#fff', fontSize: '1rem', outline: 'none',
                                        fontWeight: '500'
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Mark as Completed (Debt Mode Edit only) */}
                    {isDebtMode && editTransaction && (
                        <div
                            onClick={() => setIsCompleted(!isCompleted)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '12px',
                                padding: '16px', borderRadius: '20px', cursor: 'pointer',
                                background: isCompleted ? 'rgba(74, 222, 128, 0.1)' : '#2c2c2e',
                                border: `1px solid ${isCompleted ? '#4ade80' : 'transparent'}`,
                                transition: 'all 0.2s'
                            }}
                        >
                            <div style={{
                                width: '24px', height: '24px', borderRadius: '50%',
                                border: '2px solid #666',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                borderColor: isCompleted ? '#4ade80' : '#666',
                                background: isCompleted ? '#4ade80' : 'transparent'
                            }}>
                                {isCompleted && <span style={{ color: '#fff', fontSize: '12px' }}>✓</span>}
                            </div>
                            <span style={{ fontSize: '0.95rem', color: isCompleted ? '#fff' : '#888', flex: 1 }}>
                                Tamamlandı olarak işaretle
                            </span>
                        </div>
                    )}

                    {/* Recurring Toggle */}
                    {config.features.hasRecurring && (
                        <div
                            onClick={() => setIsRecurring(!isRecurring)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '12px',
                                padding: '16px', borderRadius: '20px', cursor: 'pointer',
                                background: isRecurring ? 'rgba(16, 185, 129, 0.1)' : '#2c2c2e',
                                border: `1px solid ${isRecurring ? '#10b981' : 'transparent'}`,
                                transition: 'all 0.2s'
                            }}
                        >
                            <div style={{
                                width: '24px', height: '24px', borderRadius: '50%',
                                border: '2px solid #666',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                borderColor: isRecurring ? '#10b981' : '#666',
                                background: isRecurring ? '#10b981' : 'transparent'
                            }}>
                                {isRecurring && <span style={{ color: '#fff', fontSize: '12px' }}>✓</span>}
                            </div>
                            <span style={{ fontSize: '0.95rem', color: isRecurring ? '#fff' : '#888', flex: 1 }}>
                                Her ay tekrarla
                            </span>
                        </div>
                    )}

                    {/* Delete Confirmation Overlay */}
                    {showDeleteConfirm && (
                        <div style={{
                            position: 'absolute', inset: 0, background: 'rgba(28, 28, 30, 0.98)',
                            borderRadius: '32px', zIndex: 10,
                            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px'
                        }}>
                            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🗑️</div>
                            <h3 style={{ color: '#fff', marginBottom: '8px', fontSize: '1.25rem' }}>Emin misin?</h3>
                            <p style={{ color: '#888', textAlign: 'center', marginBottom: '32px' }}>
                                Bu işlemi silmek üzeresin. Bu işlem geri alınamaz.
                            </p>
                            <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowDeleteConfirm(false)}
                                    style={{
                                        flex: 1, padding: '16px', borderRadius: '16px',
                                        background: 'rgba(255,255,255,0.1)', color: '#fff',
                                        border: 'none', fontWeight: 'bold', cursor: 'pointer'
                                    }}
                                >
                                    Vazgeç
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmDelete}
                                    style={{
                                        flex: 1, padding: '16px', borderRadius: '16px',
                                        background: '#ef4444', color: '#fff',
                                        border: 'none', fontWeight: 'bold', cursor: 'pointer'
                                    }}
                                >
                                    Evet, Sil
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={!amount}
                        style={{
                            width: '100%', padding: '20px', borderRadius: '24px',
                            background: type === 'income'
                                ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                                : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                            border: 'none',
                            color: '#fff', fontSize: '1.1rem', fontWeight: 'bold',
                            marginTop: '8px',
                            opacity: amount ? 1 : 0.5,
                            transform: amount ? 'scale(1)' : 'scale(0.98)',
                            transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            boxShadow: amount ? `0 10px 30px -10px ${type === 'income' ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)'}` : 'none',
                            cursor: amount ? 'pointer' : 'not-allowed',
                            letterSpacing: '0.5px'
                        }}
                    >
                        {isSubmitting ? 'Kaydediliyor...' : (editTransaction ? 'Güncelle' : 'Kaydet')}
                    </button>
                </form>
            </div>
        </div>
    );
};
