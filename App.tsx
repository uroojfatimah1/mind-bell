import React, { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AppNavigator from "./src/navigations/AppNavigator";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import LockScreen from "./src/components/LockScreen";

function AppInner() {
    const { isLocked, biometricsEnabled, tryAuthenticate, lock } = useAuth();
    const appState = useRef(AppState.currentState);
    const resumeTimer = useRef<any>(null);

    useEffect(() => {
        // When app starts and something left locked, attempt unlock once
        if (isLocked && biometricsEnabled) {
            // small delay to let native UI attach
            setTimeout(() => {
                tryAuthenticate("Unlock MindBell");
            }, 400);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // run once on mount

    useEffect(() => {
        const sub = AppState.addEventListener("change", (nextState) => {
            // background -> set locked (do not auth here)
            if (appState.current.match(/active/) && nextState.match(/inactive|background/)) {
                if (biometricsEnabled) {
                    lock();
                }
            }

            // resume: if app becomes active and locked, attempt authentication
            if (appState.current.match(/inactive|background/) && nextState === "active") {
                if (biometricsEnabled) {
                    // Cancel any previous timer, then schedule new attempt
                    if (resumeTimer.current) clearTimeout(resumeTimer.current);
                    resumeTimer.current = setTimeout(() => {
                        tryAuthenticate("Unlock MindBell");
                    }, 450); // small delay to avoid Android race
                }
            }

            appState.current = nextState;
        });

        return () => {
            if (resumeTimer.current) clearTimeout(resumeTimer.current);
            sub.remove();
        };
    }, [biometricsEnabled, tryAuthenticate, lock]);

    return (
        <>
            <AppNavigator />
            {isLocked && <LockScreen />}
        </>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
                <AppInner />
            </GestureHandlerRootView>
        </AuthProvider>
    );
}
