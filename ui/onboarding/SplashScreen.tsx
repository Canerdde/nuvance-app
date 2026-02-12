"use client";

import React, { useEffect, useState } from 'react';

export const SplashScreen = ({ onComplete }: { onComplete: () => void }) => {
    const [isFading, setIsFading] = useState(false);

    useEffect(() => {
        // Hold splash for 2 seconds then fade out
        const timer = setTimeout(() => {
            setIsFading(true);
            setTimeout(onComplete, 500); // Wait for fade animation
        }, 2000);

        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: '#000',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999,
            opacity: isFading ? 0 : 1,
            transition: 'opacity 0.5s ease-out'
        }}>
            <h1 style={{
                fontSize: '2.5rem',
                fontWeight: '900',
                color: '#fff',
                letterSpacing: '2px'
            }}>NUVANCE</h1>
            <p style={{
                color: '#888', fontSize: '1rem', letterSpacing: '2px', textTransform: 'uppercase',
                animation: 'fadeIn 1s ease-out'
            }}>
                Hayatına göre şekillenen finans
            </p>
            <style jsx>{`
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
};
