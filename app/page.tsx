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
  const { user, loading: authLoading, isInitialized: authInitialized } = useAuth();
  const { currentContext, setContext, isLoading: contextLoading } = useNuvanceContext();
  const router = useRouter();

  // Local state for the UX flow
  const [showSplash, setShowSplash] = useState(true);
  const [selectedScenario, setSelectedScenario] = useState<UserContext | null>(null);

  // Flow State Management
  // 1. Splash Screen forces wait
  // 2. Scenario Selection (if not logged in OR if logged in but no context set)
  // 3. Auth Gate (only if scenario selected but no user)
  // 4. Dashboard

  // Handle Pending Invitation
  useEffect(() => {
    if (user && !authLoading) {
      const pendingToken = localStorage.getItem('pending_invite_token');
      if (pendingToken) {
        localStorage.removeItem('pending_invite_token');
        router.push(`/join/${pendingToken}`);
      }
    }
  }, [user, authLoading]);

  const handleScenarioSelect = (scenario: UserContext) => {
    setSelectedScenario(scenario);
    if (user) {
      // If already logged in, update context immediately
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

  // 2. Logged In & Ready -> Dashboard
  if (user && currentContext) {
    return <Dashboard />;
  }

  // 3. Logged In but No Context -> Scenario Selection (Skipping Auth Gate)
  if (user && !currentContext) {
    return <OnboardingFlow onSelectScenario={(s) => setContext(s)} />;
  }

  // 4. Not Logged In, No Scenario Selected -> Scenario Selection
  if (!user && !selectedScenario) {
    return <OnboardingFlow onSelectScenario={handleScenarioSelect} />;
  }

  // 5. Not Logged In, Scenario Selected -> Auth Gate
  if (!user && selectedScenario) {
    return (
      <div style={{ animation: 'fadeIn 0.5s ease' }}>
        <AuthScreen
          welcomeMessage="Devam etmek için giriş yap"
          subMessage="Seçimini kaydetmek ve verilerini korumak için"
          onLoginSuccess={() => setContext(selectedScenario)}
        />
        <style jsx>{`
                @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
             `}</style>
      </div>
    );
  }

  return null;
}
