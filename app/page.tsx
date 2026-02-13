"use client";

import React, { useState, useEffect } from 'react';
import { useNuvanceContext } from '@/core/context/ContextEngine';
import { useAuth } from '@/core/context/AuthProvider';
import { useRouter } from 'next/navigation';
import { OnboardingFlow } from '@/ui/onboarding/OnboardingFlow';
import { Dashboard } from '@/ui/dashboard/Dashboard';
import { AuthScreen } from '@/ui/auth/AuthScreen';
import { SplashScreen } from '@/ui/onboarding/SplashScreen';
import { UserContext } from '@/core/types';

export default function Home() {
  const { user, authMode, isInitialized: authInitialized } = useAuth();
  const { currentContext, setContext, isLoading: contextLoading } = useNuvanceContext();
  const router = useRouter();

  // Local state for the UX flow
  const [showSplash, setShowSplash] = useState(true);
  const [selectedScenario, setSelectedScenario] = useState<UserContext | null>(null);

  // Flow State Management
  // 1. Splash Screen forces wait
  // 2. Scenario Selection (if not logged in OR if logged in but no context set)
  // 3. Auth Gate (only if cloud-required scenario selected but no user)
  // 4. Dashboard

  // Handle Pending Invitation
  useEffect(() => {
    if (user && authInitialized) {
      const pendingToken = localStorage.getItem('pending_invite_token');
      if (pendingToken) {
        localStorage.removeItem('pending_invite_token');
        router.push(`/join/${pendingToken}`);
      }
    }
  }, [user, authInitialized]);

  const handleScenarioSelect = (scenario: UserContext) => {
    setSelectedScenario(scenario);
    if (user || authMode === 'guest') {
      // If already logged in OR in guest mode, update context immediately
      setContext(scenario);
    }
  };

  // If loading basic resources
  // We strictly wait for authInitialized before making any routing/rendering decisions
  if (!authInitialized || contextLoading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
        <div style={{ color: '#fff', fontSize: '1rem', opacity: 0.5 }}>Yükleniyor...</div>
      </div>
    );
  }

  // 1. Splash Screen
  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  // 2. Dashboard Path (User + Context OR Guest + Context)
  if (currentContext) {
    // SECURITY GUARD: Family mode REQUIRES Cloud / User
    if (currentContext === 'family' && !user) {
      return (
        <div style={{ animation: 'fadeIn 0.5s ease' }}>
          <AuthScreen
            welcomeMessage="Aile moduna geçmek için giriş yap"
            subMessage="Paylaşımlı bütçe ve senkronizasyon için hesap gereklidir."
            onLoginSuccess={() => setContext('family')}
          />
          <style jsx>{`
                      @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                   `}</style>
        </div>
      );
    }
    return <Dashboard />;
  }

  // 3. Choice Path: Scenario Selection
  return <OnboardingFlow onSelectScenario={handleScenarioSelect} />;
}
