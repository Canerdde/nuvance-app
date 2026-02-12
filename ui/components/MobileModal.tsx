"use client";

import React, { useEffect, useCallback } from 'react';

interface MobileModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
    headerAction?: React.ReactNode;
}

export const MobileModal = React.memo(({
    isOpen,
    onClose,
    title,
    children,
    footer,
    headerAction
}: MobileModalProps) => {

    // Lock scroll on body when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.classList.add('modal-open');
            return () => { document.body.classList.remove('modal-open'); };
        }
    }, [isOpen]);

    // Handle escape key
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    if (!isOpen) return null;

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 2000,
                display: 'flex',
                flexDirection: 'column',
                background: 'rgba(0, 0, 0, 0.4)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                animation: 'modalFadeIn 0.3s ease-out',
                height: '100dvh', // Dynamic viewport height for mobile
                width: '100vw',
                overflow: 'hidden'
            }}
            onClick={onClose}
        >
            <style jsx global>{`
                @keyframes modalFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes modalSlideUp {
                    from { transform: translateY(100%); }
                    to { transform: translateY(0); }
                }
                .mobile-modal-content {
                    animation: modalSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
                }
                /* Scroll isolation */
                body.modal-open {
                    overflow: hidden !important;
                    height: 100vh;
                    position: fixed;
                    width: 100%;
                }
                html {
                    -webkit-tap-highlight-color: transparent;
                }
                /* Safe area padding for iOS */
                .safe-bottom {
                    padding-bottom: env(safe-area-inset-bottom);
                }
            `}</style>

            <div
                className="mobile-modal-content"
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    background: '#000',
                    width: '100%',
                    maxWidth: '600px',
                    margin: '0 auto',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 -10px 40px rgba(0,0,0,0.5)',
                    borderTop: '1px solid rgba(255,255,255,0.1)'
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Fixed Height Centered Header */}
                <header style={{
                    height: '56px',
                    minHeight: '56px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    background: 'rgba(0,0,0,0.8)',
                    backdropFilter: 'blur(10px)',
                    zIndex: 10,
                    marginTop: 'env(safe-area-inset-top)'
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            position: 'absolute',
                            left: '16px',
                            background: 'rgba(255,255,255,0.1)',
                            border: 'none',
                            color: '#fff',
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '16px',
                            cursor: 'pointer'
                        }}
                    >✕</button>

                    <h2 style={{
                        fontSize: '1.05rem',
                        fontWeight: '600',
                        color: '#fff',
                        margin: 0,
                        textAlign: 'center'
                    }}>
                        {title}
                    </h2>

                    {headerAction && (
                        <div style={{ position: 'absolute', right: '16px' }}>
                            {headerAction}
                        </div>
                    )}
                </header>

                {/* Scrollable Body */}
                <main style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '24px 20px',
                    WebkitOverflowScrolling: 'touch'
                }}>
                    {children}
                </main>

                {/* Sticky Footer */}
                {footer && (
                    <footer style={{
                        padding: '16px 20px',
                        background: 'rgba(0,0,0,0.8)',
                        backdropFilter: 'blur(10px)',
                        borderTop: '1px solid rgba(255,255,255,0.05)',
                        zIndex: 10,
                        paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)'
                    }}>
                        {footer}
                    </footer>
                )}
            </div>
        </div>
    );
});

MobileModal.displayName = 'MobileModal';
