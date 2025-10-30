import React from "react";
import { Text, View, TouchableOpacity, Image, StyleSheet } from "react-native";
import { SwipeRow } from "react-native-swipe-list-view";
import realm from "../db/realm";
import { useTheme } from "../navigations/AppNavigator.tsx";

export default function NoteCard({ note, grid, onPress }) {
    const { theme } = useTheme();
    const styles = getStyles(theme);

    const handleDelete = (id) => {
        try {
            realm.write(() => {
                const noteToDelete = realm.objectForPrimaryKey("Note", id);
                if (noteToDelete) realm.delete(noteToDelete);
            });
        } catch (err) {
            console.error("Error deleting note:", err);
        }
    };

    const handlePinToggle = (id) => {
        try {
            realm.write(() => {
                const target = realm.objectForPrimaryKey("Note", id);
                if (target) target.pinned = !target.pinned;
            });
        } catch (err) {
            console.error("Error toggling pin:", err);
        }
    };

    const renderCardContent = () => (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.85}
            style={[
                styles.card,
                grid && styles.cardGrid,
                note.pinned && styles.pinnedCard,
            ]}
        >
            {note.imageUri && (
                <Image
                    resizeMode="cover"
                    style={styles.image}
                    source={{ uri: note.imageUri }}
                />
            )}
            <View style={styles.textContainer}>
                <Text style={styles.title} numberOfLines={1}>
                    {note.title || "Untitled"}
                </Text>
                <Text style={styles.content} numberOfLines={grid ? 3 : 4}>
                    {note.content || "No content available"}
                </Text>
            </View>
            {note.pinned && (
                <View style={styles.pinBadge}>
                    <Text style={styles.pinText}>📌</Text>
                </View>
            )}
        </TouchableOpacity>
    );

    // Only wrap with SwipeRow if in grid mode
    if (!grid) {
        return (
            <SwipeRow
                rightOpenValue={-75}
                leftOpenValue={75}
                disableRightSwipe={false}
                disableLeftSwipe={false}
                stopRightSwipe={-75}
                stopLeftSwipe={75}
                friction={8}
                tension={50}
            >
                {/* Hidden row (actions) */}
                <View style={styles.hiddenRow}>
                    <TouchableOpacity
                        style={[styles.hiddenButton, styles.deleteButton]}
                        onPress={() => handleDelete(note.id)}
                    >
                        <Text style={styles.hiddenText}>Delete</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.hiddenButton, styles.pinButton]}
                        onPress={() => handlePinToggle(note.id)}
                    >
                        <Text style={styles.hiddenText}>
                            {note.pinned ? "Unpin" : "Pin"}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Visible row */}
                {renderCardContent()}
            </SwipeRow>
        );
    }

    // Card display mode (no swipe)
    return renderCardContent();
}

const getStyles = (theme) => {
    const isDark = theme === "dark";
    return StyleSheet.create({
        card: {
            backgroundColor: isDark ? "#1e1e1e" : "#fff",
            borderRadius: 14,
            padding: 14,
            marginVertical: 6,
            marginHorizontal: 8,
            borderWidth: 1,
            borderColor: isDark ? "#333" : "#e3e3e3",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.15,
            shadowRadius: 5,
            elevation: 3,
            overflow: "hidden",
        },
        cardGrid: {
            width: "48%",
            marginVertical: 6,
        },
        pinnedCard: {
            borderColor: "#f6c46a",
        },
        image: {
            width: "100%",
            height: 140,
            borderRadius: 10,
            marginBottom: 10,
        },
        textContainer: { flex: 1 },
        title: { fontSize: 16, fontWeight: "700", color: isDark ? "#fff" : "#222" },
        content: { fontSize: 14, color: isDark ? "#ccc" : "#555", lineHeight: 20 },
        pinBadge: { position: "absolute", top: 8, right: 8 },
        pinText: { fontSize: 16 },

        // Hidden swipe actions
        hiddenRow: {
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            height: "100%",
            borderRadius: 14,
            overflow: "hidden",
        },
        hiddenButton: {
            justifyContent: "center",
            alignItems: "center",
            width: 75,
            height: "100%",
        },
        deleteButton: { backgroundColor: "transparent" },
        pinButton: { backgroundColor: "transparent" },
        hiddenText: {
            fontSize: 14,
            fontWeight: "600",
            color: theme === "dark" ? "#fff" : "#000",
        },
    });
};