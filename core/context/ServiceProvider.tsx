"use client";

import React, { createContext, useContext, useMemo, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import { ITransactionService } from '../services/ITransactionService';
import { IGoalService } from '../services/IGoalService';
import { ISubscriptionService } from '../services/ISubscriptionService';

import { LocalTransactionService } from '../services/LocalTransactionService';
import { SupabaseTransactionService } from '../services/SupabaseTransactionService';
import { LocalGoalService } from '../services/LocalGoalService';
import { SupabaseGoalService } from '../services/SupabaseGoalService';
import { LocalSubscriptionService } from '../services/LocalSubscriptionService';
import { SupabaseSubscriptionService } from '../services/SupabaseSubscriptionService';
import { MigrationService } from '../services/MigrationService';

interface ServiceContextType {
    transactionService: ITransactionService;
    goalService: IGoalService;
    subscriptionService: ISubscriptionService;
}

const ServiceContext = createContext<ServiceContextType | undefined>(undefined);

// Singleton instances for services
const localTxs = new LocalTransactionService();
const cloudTxs = new SupabaseTransactionService();
const localGoals = new LocalGoalService();
const cloudGoals = new SupabaseGoalService();
const localSubs = new LocalSubscriptionService();
const cloudSubs = new SupabaseSubscriptionService();

const migrationService = new MigrationService(
    localTxs, cloudTxs,
    localGoals, cloudGoals,
    localSubs, cloudSubs
);

export const ServiceProvider = ({ children }: { children: React.ReactNode }) => {
    const { user, authMode } = useAuth();
    const isCloud = authMode === 'cloud' && !!user;
    const prevMode = React.useRef(authMode);

    useEffect(() => {
        if (prevMode.current === 'guest' && authMode === 'cloud' && user) {
            console.log("[ServiceProvider] Guest -> Cloud transition detected. Triggering migration...");
            migrationService.migrateLocalToCloud(user.id)
                .then(() => {
                    console.log("[ServiceProvider] Migration finished.");
                })
                .catch(err => console.error("[ServiceProvider] Migration failed:", err));
        }
        prevMode.current = authMode;
    }, [authMode, user]);

    const services = useMemo(() => ({
        transactionService: isCloud ? cloudTxs : localTxs,
        goalService: isCloud ? cloudGoals : localGoals,
        subscriptionService: isCloud ? cloudSubs : localSubs
    }), [isCloud]);

    return (
        <ServiceContext.Provider value={services}>
            {children}
        </ServiceContext.Provider>
    );
};

export const useServices = () => {
    const context = useContext(ServiceContext);
    if (!context) throw new Error("useServices must be used within ServiceProvider");
    return context;
};
