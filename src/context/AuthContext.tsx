import React, {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
    ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ReactNativeBiometrics from "react-native-biometrics";
import * as Keychain from "react-native-keychain";

type AuthContextType = {
    biometricsAvailable: boolean;
    biometricsEnabled: boolean;
    enableBiometrics: () => Promise<boolean>;
    disableBiometrics: () => Promise<void>;
    // low-level biometric prompt (returns true/false)
    authenticate: (promptMessage?: string) => Promise<boolean>;
    // high-level: attempts authenticate once (deduped) and unlocks on success
    tryAuthenticate: (promptMessage?: string) => Promise<boolean>;
    isLocked: boolean;
    lock: () => void;
    unlock: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);
export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
};

const STORAGE_KEY = "app.biometrics.enabled";
const KEYCHAIN_SERVICE = "com.mindbell.biometricKey";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [biometricsAvailable, setBiometricsAvailable] = useState(false);
    const [biometricsEnabled, setBiometricsEnabled] = useState(false);
    const [isLocked, setIsLocked] = useState(false);

    // concurrency guard for tryAuthenticate
    const authInProgress = useRef(false);

    useEffect(() => {
        (async () => {
            try {
                const rnBiometrics = new ReactNativeBiometrics();
                const availability = await rnBiometrics.isSensorAvailable();
                setBiometricsAvailable(!!availability.available);

                const stored = await AsyncStorage.getItem(STORAGE_KEY);
                const enabled = stored === "true";
                setBiometricsEnabled(enabled);

                if (enabled) {
                    // initial lock if biometrics enabled
                    setIsLocked(true);
                }
            } catch (err) {
                console.warn("AuthProvider init err:", err);
            }
        })();
    }, []);

    const lock = () => setIsLocked(true);
    const unlock = () => {
        setIsLocked(false);
    };

    // low-level authenticate that always resolves true/false and has a built-in timeout
    const authenticate = async (promptMessage = "Authenticate to continue") => {
        try {
            const rnBiometrics = new ReactNativeBiometrics();

            // Try Keychain which will show biometric UI if configured
            try {
                const credentials = await Keychain.getGenericPassword({
                    service: KEYCHAIN_SERVICE,
                    authenticationPrompt: {
                        title: promptMessage,
                        cancel: "Cancel",
                    },
                });
                if (credentials) {
                    // keychain retrieval succeeded => biometric successful
                    return true;
                }
            } catch (e) {
                // Keychain may throw if not available or canceled — continue to biometric prompt fallback
                console.log("Keychain check failed or not present:", e?.message || e);
            }

            // Fallback to simple prompt. Add a timeout to avoid hanging
            const promptPromise = rnBiometrics.simplePrompt({ promptMessage });
            const timeout = new Promise<{ success: boolean }>((res) =>
                setTimeout(() => res({ success: false }), 8000)
            );
            const res = (await Promise.race([promptPromise, timeout])) as any;
            // result format: { success: boolean } for simplePrompt
            return !!res?.success;
        } catch (err: any) {
            console.warn("authenticate error:", err?.message || err);
            return false;
        }
    };

    // high-level: dedupes concurrent auth attempts and unlocks on success
    const tryAuthenticate = async (promptMessage = "Unlock MindBell") => {
        if (authInProgress.current) {
            console.log("Auth already in progress, skipping");
            return false;
        }
        authInProgress.current = true;
        try {
            const ok = await authenticate(promptMessage);
            if (ok) {
                unlock();
                return true;
            }
            return false;
        } catch (err) {
            console.warn("tryAuthenticate error", err);
            return false;
        } finally {
            // small delay before allowing another attempt to avoid immediate reentry
            setTimeout(() => {
                authInProgress.current = false;
            }, 700);
        }
    };

    const enableBiometrics = async () => {
        if (!biometricsAvailable) return false;
        const secret = Math.random().toString(36).slice(2);
        try {
            await Keychain.setGenericPassword("mindbell", secret, {
                service: KEYCHAIN_SERVICE,
                accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
                accessible: Keychain.ACCESSIBLE.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
            });
            await AsyncStorage.setItem(STORAGE_KEY, "true");
            setBiometricsEnabled(true);
            setIsLocked(true); // immediately lock
            return true;
        } catch (err) {
            console.error("enableBiometrics error", err);
            return false;
        }
    };

    const disableBiometrics = async () => {
        try {
            await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
            await AsyncStorage.removeItem(STORAGE_KEY);
            setBiometricsEnabled(false);
        } catch (err) {
            console.error("disableBiometrics error", err);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                biometricsAvailable,
                biometricsEnabled,
                enableBiometrics,
                disableBiometrics,
                authenticate,
                tryAuthenticate,
                isLocked,
                lock,
                unlock,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
