"use client";

import React from 'react';
import { UserContext } from '../../core/types';
import { useAuth } from '../../core/context/AuthProvider';

interface OnboardingFlowProps {
    onSelectScenario: (context: UserContext) => void;
}

export const OnboardingFlow = ({ onSelectScenario }: OnboardingFlowProps) => {
    const { signOut } = useAuth();
    // const { setContext } = useNuvanceContext(); // Not used directly here anymore

    const scenarios = [
        { id: 'personal', title: 'Kişisel', desc: 'Günlük gelir–gider ve kişisel bütçe takibi', icon: '👤' },
        { id: 'student', title: 'Öğrenci', desc: 'Harçlık, aylık giderler ve kalan bakiye', icon: '🎓' },
        { id: 'debt', title: 'Borç & Alacak', desc: 'Kimden alacağın var, kime borçlusun?', icon: '🤝' },
        { id: 'family', title: 'Aile', desc: 'Ortak bütçe ve paylaşılan harcamalar', icon: '🏠' },
        { id: 'wedding', title: 'Özel Hedef', desc: 'Düğün, ev kurma, taşınma gibi büyük planlı harcamalar', icon: '💒' },
        { id: 'subscription', title: 'Abonelik Takip', desc: 'Netflix, Spotify, yazılım ve aboneliklerin takibi', icon: '🔄' },
    ];

    const handleSelect = (id: string) => {
        // Map unknown IDs to 'personal' for MVP safety
        // In real app, these would have their own config or map to specific existing ones
        let validContext: UserContext = 'personal';

        if (id === 'student' || id === 'debt' || id === 'family' || id === 'wedding' || id === 'subscription') {
            validContext = id as UserContext;
        }

        onSelectScenario(validContext);
    };

    return (
        <div style={{ minHeight: '100vh', padding: '40px 20px', background: '#000', color: '#fff' }}>
            <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                <header style={{ marginBottom: '40px', position: 'relative' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                        <button
                            onClick={() => signOut()}
                            style={{
                                background: 'transparent',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: '#888',
                                padding: '8px 16px',
                                borderRadius: '12px',
                                fontSize: '0.8rem',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                            onMouseOver={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = '#fff'; }}
                            onMouseOut={e => { e.currentTarget.style.color = '#888'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                        >
                            Çıkış Yap
                        </button>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '8px' }}>
                            Nuvance’ı ne için kullanacaksın?
                        </h1>
                        <p style={{ color: '#888', fontSize: '1.1rem' }}>
                            İhtiyacına göre şekillenir.
                        </p>
                    </div>
                </header>

                <div style={{ display: 'grid', gap: '16px' }}>
                    {scenarios.map(s => (
                        <button
                            key={s.id}
                            onClick={() => handleSelect(s.id)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '16px',
                                padding: '24px', borderRadius: '16px',
                                background: '#1c1c1e', border: '1px solid #333',
                                textAlign: 'left', cursor: 'pointer',
                                transition: 'transform 0.2s, background 0.2s',
                                width: '100%'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = '#2c2c2e'}
                            onMouseOut={e => e.currentTarget.style.background = '#1c1c1e'}
                        >
                            <span style={{ fontSize: '2rem' }}>{s.icon}</span>
                            <div>
                                <h1 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '4px', color: '#fff' }}>{s.title}</h1>
                                <p style={{ fontSize: '0.9rem', color: '#888', lineHeight: '1.4' }}>{s.desc}</p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
