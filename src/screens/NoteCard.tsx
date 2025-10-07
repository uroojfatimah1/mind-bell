import React, { useState } from "react";
import { Text, TouchableOpacity, Image, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    useSharedValue,
    withSpring,
} from "react-native-reanimated";
import realm from "../db/realm";
import {scheduleOnRN} from "react-native-worklets";
import {useTheme} from "../navigations/AppNavigator.tsx";

export default function NoteCard({ note, grid, onPress }) {
    const translateX = useSharedValue(0);
    const [swiped, setSwiped] = useState(false);
    const { theme } = useTheme();
    const styles = getStyles(theme);

    const handleDelete = (id) => {
        realm.write(() => {
            const noteToDelete = realm.objectForPrimaryKey("Note", id);
            if (noteToDelete) realm.delete(noteToDelete);
        });
    };

    const handlePin = (id) => {
        realm.write(() => {
            const noteToPin = realm.objectForPrimaryKey("Note", id);
            if (noteToPin) noteToPin.pinned = !noteToPin.pinned;
        });
    };

    const panGesture = Gesture.Pan()
        .onUpdate((event) => {
            translateX.value = event.translationX;
        })
        .onEnd(() => {
            if (translateX.value > 100) {
                scheduleOnRN(() => handlePin(note.id));
            } else if (translateX.value < -100) {
                scheduleOnRN(() => handleDelete(note.id));
            }
            translateX.value = withSpring(0);
        });

    return (
        <GestureDetector gesture={panGesture}>
            <Animated.View style={[styles.swipeContainer]}>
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
                        <Text style={styles.content} numberOfLines={grid ? 3 : 2}>
                            {note.content || "No content available"}
                        </Text>
                    </View>
                </TouchableOpacity>
            </Animated.View>
        </GestureDetector>
    );
}

function getStyles(theme) {
    return StyleSheet.create({
        swipeContainer: {
            marginVertical: 8,
        },
        card: {
            flex: 1,
            margin: 6,
            padding: 12,
            borderRadius: 12,
            backgroundColor: theme === "dark" ? "#121212" : "#fff",
            borderWidth: 1,
            borderColor: theme === "dark" ? "#eee" : "#ccc",
            shadowColor: "#000",
            shadowOffset: {width: 0, height: 2},
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
        },
        cardGrid: {
            flex: 0.5,
        },
        pinnedCard: {
            backgroundColor: theme === "dark" ? "#3b352e" : "#fff8e6",
            borderColor: theme === "dark" ? "#c77f2c" : "#ffd27f",
        },
        image: {
            width: "100%",
            height: 150,
            borderRadius: 10,
            marginBottom: 10,
            backgroundColor: "#f2f2f2",
        },
        textContainer: {
            flex: 1,
        },
        title: {
            fontSize: 16,
            fontWeight: "600",
            color: theme === "dark" ? "#fff" : "#333",
            marginBottom: 4,
        },
        content: {
            fontSize: 14,
            color: theme === "dark" ? "#ebe8e8" : "#666",
            lineHeight: 20,
        },
        leftAction: {
            backgroundColor: "#FFD700",
            justifyContent: "center",
            padding: 20,
            borderRadius: 12,
        },
        rightAction: {
            backgroundColor: "#FF3B30",
            justifyContent: "center",
            padding: 20,
            borderRadius: 12,
        },
        actionText: {
            color: "#fff",
            fontWeight: "700",
            fontSize: 16,
        },
    });
}
