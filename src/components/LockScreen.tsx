import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { useAuth } from "../context/AuthContext";

export default function LockScreen() {
    const { tryAuthenticate } = useAuth();
    const [loading, setLoading] = useState(false);

    const onUnlock = async () => {
        if (loading) return;
        setLoading(true);
        const ok = await tryAuthenticate("Unlock MindBell");
        setLoading(false);
        if (!ok) {
            Alert.alert("Authentication failed", "Please try again or check your device biometrics.");
        }
    };

    return (
        <View style={styles.overlay}>
            <Text style={styles.title}>🔒 MindBell Locked</Text>

            {loading ? (
                <ActivityIndicator size="large" color="#fff" style={{ marginTop: 16 }} />
            ) : (
                <TouchableOpacity onPress={onUnlock} style={styles.button}>
                    <Text style={styles.buttonText}>Unlock with Biometrics</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "#000000dd",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 9999,
    },
    title: { color: "#fff", fontSize: 22, fontWeight: "700" },
    button: {
        marginTop: 16,
        backgroundColor: "#1e90ff",
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 10,
    },
    buttonText: { color: "#fff", fontWeight: "600" },
});
