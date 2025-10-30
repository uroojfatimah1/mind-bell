import React, { useState, useRef, useEffect, useCallback } from "react";
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    TextInput,
    Modal,
    Alert,
    RefreshControl,
} from "react-native";
import realm from "../db/realm";
import NoteCard from "./NoteCard";
import { useSharedValue } from "react-native-reanimated";
import {useTheme} from "../navigations/AppNavigator.tsx";
import {useAuth} from "../context/AuthContext.tsx";

export default function NotesList({ navigation }) {
    const [notes, setNotes] = useState([]);
    const [filteredNotes, setFilteredNotes] = useState([]);
    const [grid, setGrid] = useState(false);
    const [searchVisible, setSearchVisible] = useState(false);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [filterMenu, setFilterMenu] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const debounceRef = useRef<number | null>(null);
    const layoutMode = useSharedValue(grid ? 1 : 0);
    const [refreshing, setRefreshing] = useState(false);
    const { biometricsEnabled, enableBiometrics, disableBiometrics } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const styles = getStyles(theme);

    useEffect(() => {
        let notesFromDB;
        try {
            notesFromDB = realm.objects("Note").sorted([
                ["pinned", true],
                ["updatedAt", true],
            ]);

            setNotes([...notesFromDB]);
            setFilteredNotes([...notesFromDB]);
            setLoading(false);

            const listener = () => {
                const updatedNotes = [...notesFromDB];
                setNotes(updatedNotes);
                applyFilters(updatedNotes, search, filter);
            };

            notesFromDB.addListener(listener);
            return () => notesFromDB.removeListener(listener);
        } catch (err) {
            console.error("Realm load error:", err);
            setError("Unable to load notes.");
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        layoutMode.value = grid ? 1 : 0;
    }, [grid]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        // reload data from DB or API here
        await new Promise(resolve => setTimeout(resolve, 1000));
        setRefreshing(false);
    }, []);

    const onToggleBiometrics = async () => {
        if (!biometricsEnabled) {
            const ok = await enableBiometrics();
            if (ok) Alert.alert("✅ Biometrics enabled");
            else Alert.alert("❌ Unable to enable biometrics");
        } else {
            await disableBiometrics();
            Alert.alert("Biometrics disabled");
        }
    };

    const applyFilters = useCallback((data, searchText, activeFilter) => {
        let results = data;
        if (searchText.trim()) {
            const lower = searchText.toLowerCase();
            results = results.filter(
                (n) =>
                    n.title?.toLowerCase().includes(lower) ||
                    n.content?.toLowerCase().includes(lower)
            );
        }
        if (activeFilter === "pinned") results = results.filter((n) => n.pinned);
        else if (activeFilter === "images") results = results.filter((n) => n.imageUri);
        else if (activeFilter === "recent") {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            results = results.filter((n) => n.updatedAt > weekAgo);
        }
        setFilteredNotes([...results]);
    }, []);

    const handleSearch = (text) => {
        setSearch(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            applyFilters(notes, text, filter);
        }, 300);
    };

    const handleFilterChange = (newFilter) => {
        setFilter(newFilter);
        setFilterMenu(false);
        applyFilters(notes, search, newFilter);
    };


    useEffect(() => {
        (async () => {
            setLoading(false);
        })();
    }, []);

    // Conditional rendering only after all hooks
    if (loading) {
        return (
            <View style={styles.stateContainer}>
                <Text style={styles.stateText}>Loading your notes...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.stateContainer}>
                <Text style={[styles.stateText, { color: "red" }]}>{error}</Text>
                <TouchableOpacity
                    onPress={() => {
                        setLoading(true);
                        setError(null);
                        setTimeout(() => setLoading(false), 500);
                    }}
                    style={styles.retryButton}
                >
                    <Text style={styles.retryText}>Try Again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={[styles.container]}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            {/* Navbar */}
            <View style={styles.navbar}>
                <Text style={styles.brand}>MindBell</Text>

                <View style={styles.actions}>
                    {/* 🔒 Lock */}
                    <TouchableOpacity
                        onPress={onToggleBiometrics}>
                        <Text style={styles.emojiIcon}>{biometricsEnabled ? "🔓" : "🔐"}</Text>
                    </TouchableOpacity>
                    {/* 🔍 Search */}
                    <TouchableOpacity onPress={() => setSearchVisible(!searchVisible)}>
                        <Text style={styles.emojiIcon}>🔍</Text>
                    </TouchableOpacity>

                    {/* 🧩 Filter */}
                    <TouchableOpacity onPress={() => setFilterMenu(!filterMenu)}>
                        <Text style={styles.emojiIcon}>🪄</Text>
                    </TouchableOpacity>

                    {/* 🗂️ or 🧱 Grid/List Toggle */}
                    <TouchableOpacity onPress={() => setGrid(!grid)}>
                        <Text style={styles.emojiIcon}>{grid ? "📋" : "🪟"}</Text>
                    </TouchableOpacity>

                    {/* 🌙 / ☀️ Theme Toggle */}
                    <TouchableOpacity onPress={toggleTheme} style={styles.themeToggle}>
                        <Text style={styles.emojiIcon}>
                            {theme === "light" ? "🌙" : "☀️"}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Search Bar */}
            {searchVisible && (
                <TextInput
                    placeholder="Search notes..."
                    style={styles.searchBar}
                    value={search}
                    onChangeText={handleSearch}
                    autoFocus
                />
            )}

            {/* Filter Menu */}
            <Modal visible={filterMenu} transparent animationType="fade">
                <TouchableOpacity
                    style={styles.modalOverlay}
                    onPress={() => setFilterMenu(false)}
                >
                    <View style={styles.filterMenu}>
                        {["all", "pinned", "images", "recent"].map((f) => (
                            <TouchableOpacity
                                key={f}
                                style={[
                                    styles.filterItem,
                                    filter === f && styles.filterActive,
                                ]}
                                onPress={() => handleFilterChange(f)}
                            >
                                <Text
                                    style={[
                                        styles.filterText,
                                        filter === f && styles.filterTextActive,
                                    ]}
                                >
                                    {f.charAt(0).toUpperCase() + f.slice(1)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </TouchableOpacity>
            </Modal>

            {filteredNotes.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No notes found.</Text>
                    <Text style={styles.emptySubText}>
                        Try creating one using the + button below.
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={filteredNotes}
                    key={grid ? "g" : "l"}
                    numColumns={grid ? 2 : 1}
                    keyExtractor={(item) => item.id.toString()}
                    columnWrapperStyle={grid ? { justifyContent: "space-between" } : null}
                    contentContainerStyle={{ paddingVertical: 20, paddingHorizontal: grid ? 0 : 10 }}
                    renderItem={({ item }) => (
                        <NoteCard
                            note={item}
                            grid={grid}
                            onPress={() => navigation.navigate("NoteDetail", { noteId: item.id })}
                        />
                    )}
                />
            )}

            {/* Floating Add Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => navigation.navigate("NoteDetail", { isNew: true })}
            >
                <Text style={styles.fabText}>+</Text>
            </TouchableOpacity>
        </KeyboardAvoidingView>
    );
}

function getStyles(theme) {
    return StyleSheet.create({
        loadingContainer: {
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#fff",
        },
        themeToggle: {
            padding: 8,
            borderRadius: 8,
        },
        toggleText: {
            fontSize: 22,
        },
        emojiIcon: {
            fontSize: 20,
            marginVertical: "auto"
        },
        container: {
            flex: 1,
            backgroundColor: theme === "dark" ? "#121212" : "#fff",
        },
        stateContainer: {
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: theme === "dark" ? "#121212" : "#fff",
        },
        stateText: {
            marginTop: 12,
            fontSize: 16,
            color: theme === "dark" ? "#fff" : "#444",
        },
        retryButton: {
            marginTop: 20,
            paddingHorizontal: 20,
            paddingVertical: 10,
            backgroundColor: "#6C63FF",
            borderRadius: 8,
        },
        retryText: {
            color: "#fff",
            fontWeight: "600",
        },
        emptySubText: {
            fontSize: 14,
            color: "#888",
            textAlign: "center",
            marginTop: 5,
        },
        navbar: {
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: 15,
            paddingTop: 37,
            backgroundColor: theme === "dark" ? "#121212" : "#fff",
            elevation: 3,
            shadowColor: "#000",
            shadowOpacity: 0.1,
            shadowRadius: 3,
            shadowOffset: {width: 0, height: 2},
        },
        brand: {
            fontSize: 20,
            fontWeight: "700",
            color: "#007AFF",
        },
        actions: {
            flexDirection: "row",
            gap: 16,
        },
        searchBar: {
            backgroundColor: theme === "dark" ? "#121212" : "#fff",
            borderWidth: 1,
            borderColor: theme === "dark" ? "#545454" : "#ccc",
            padding: 10,
            borderRadius: 12,
            margin: 12,
            fontSize: 16,
            elevation: 2,
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.2)",
            justifyContent: "flex-start",
            alignItems: "flex-end",
            paddingTop: 60,
            paddingRight: 20,
        },
        filterMenu: {
            backgroundColor: theme === "dark" ? "#121212" : "#fff",
            borderRadius: 12,
            paddingVertical: 8,
            width: 150,
            elevation: 5,
        },
        filterItem: {
            paddingVertical: 10,
            paddingHorizontal: 16,
        },
        filterActive: {backgroundColor: "#007AFF22"},
        filterText: {fontSize: 15, color: theme === "dark" ? "#fff" :"#333"},
        filterTextActive: {color: "#007AFF", fontWeight: "600"},
        emptyContainer: {flex: 1, alignItems: "center", justifyContent: "center"},
        emptyText: {fontSize: 16, color: theme === "dark" ? "#fff" : "#777"},
        fab: {
            position: "absolute",
            bottom: 42,
            right: 27,
            backgroundColor: "#007AFF",
            borderRadius: 30,
            width: 60,
            height: 60,
            alignItems: "center",
            justifyContent: "center",
            elevation: 5,
        },
        fabText: {
            color: "white",
            fontSize: 32,
            fontWeight: "600",
            marginTop: -2,
        },
    });
}