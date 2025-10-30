import React, { useState, useEffect } from "react";
import {
    View,
    TextInput,
    Image,
    TouchableOpacity,
    Text,
    StyleSheet,
    ScrollView,
    Alert,
} from "react-native";
import realm from "../db/realm";
import { pickImageFromGallery, takePhoto } from "../utils/imagePicker";
import { requestCameraPermission } from "../components/requireCameraPermission.ts";
import DateTimePicker from "@react-native-community/datetimepicker";
import notifee, { TimestampTrigger, TriggerType } from "@notifee/react-native";
import {useTheme} from "../navigations/AppNavigator.tsx";

export default function NoteDetail({ route, navigation }) {
    const { noteId } = route.params || {};
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [imageUri, setImageUri] = useState(null as string | null | undefined);
    const [pinned, setPinned] = useState<boolean>(false);
    const [reminderDate, setReminderDate] = useState(null as Date | null | undefined);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [tempDate, setTempDate] = useState(new Date());
    const { theme } = useTheme();
    const styles = getStyles(theme);

    useEffect(() => {
        if (noteId) {
            const existingNote = realm.objectForPrimaryKey("Note", noteId);
            if (existingNote) {
                setTitle(existingNote.title as string);
                setContent(existingNote.content as string);
                setImageUri(existingNote.imageUri as string);
                setPinned(existingNote.pinned as boolean);
                setReminderDate(existingNote.reminderDate as Date);
            }
        }
    }, [noteId]);

    const scheduleReminder = async (dateTime, title = '') => {
        "use memo";
        if (dateTime.getTime() <= Date.now()) {
            Alert.alert('Invalid Time', 'Please select a future date and time.');
            return;
        }

        const trigger: TimestampTrigger = {
            type: TriggerType.TIMESTAMP,
            timestamp: dateTime.getTime(),
        };

        const channelId = await notifee.createChannel({
            id: 'reminders',
            name: 'Reminders',
            importance: 4,
        });

        await notifee.createTriggerNotification(
            {
                title: '⏰ Reminder',
                body: title?.trim() || 'You have a note reminder!',
                android: { channelId },
            },
            trigger
        );

        Alert.alert('Reminder Set', 'Your reminder has been scheduled successfully!');
    };

    const handleSave = async () => {
        if (!title || !title.trim()) {
            Alert.alert("Title Required", "Please enter a title before saving.");
            return;
        }
        realm.write(() => {
            if (noteId) {
                let note = realm.objectForPrimaryKey("Note", noteId);
                if (note) {
                    note.title = title;
                    note.content = content;
                    note.imageUri = imageUri;
                    note.pinned = pinned;
                    note.updatedAt = new Date();
                    note.reminderDate = reminderDate;
                }
            } else {
                realm.create("Note", {
                    id: new Realm.BSON.ObjectId(),
                    title,
                    content,
                    imageUri,
                    pinned,
                    reminderDate,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                });
            }
        });

        if (reminderDate) {
            await scheduleReminder(reminderDate);
        }

        navigation.goBack();
    };

    const handleDelete = () => {
        if (noteId) {
            realm.write(() => {
                let note = realm.objectForPrimaryKey("Note", noteId);
                if (note) realm.delete(note);
            });
            navigation.goBack();
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.topRow}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
                    <Text style={styles.backText}>‹</Text>
                </TouchableOpacity>
            </View>
            <TextInput
                placeholder="Title"
                value={title}
                onChangeText={setTitle}
                placeholderTextColor={theme === "dark" ? "#7d7777" : "#999"}
                style={styles.titleInput}
            />

            <TextInput
                placeholder="Write your note..."
                value={content}
                onChangeText={setContent}
                multiline
                textAlignVertical="top"
                style={styles.contentInput}
                placeholderTextColor={theme === "dark" ? "#7d7777" : "#999"}
            />

            {imageUri && <Image source={{ uri: imageUri }} style={styles.image} />}

            <View style={styles.row}>
                <TouchableOpacity
                    style={[styles.actionButton, styles.button]}
                    onPress={() => setShowDatePicker(true)}
                >
                    <Text style={styles.actionText}>
                        {reminderDate
                            ? `Reminder: ${reminderDate.toLocaleString()}`
                            : "⏰ Set Reminder"}
                    </Text>
                </TouchableOpacity>
            </View>
            {showDatePicker && (
                <DateTimePicker
                    value={tempDate}
                    mode="date"
                    display="default"
                    onChange={(event, selectedDate) => {
                        if (event.type === "dismissed") return setShowDatePicker(false);
                        setTempDate(selectedDate);
                        setShowDatePicker(false);
                        setShowTimePicker(true);
                    }}
                />
            )}

            {showTimePicker && (
                <DateTimePicker
                    value={tempDate}
                    mode="time"
                    display="default"
                    onChange={(event, selectedTime) => {
                        if (event.type === "dismissed") return setShowTimePicker(false);

                        const fullDateTime = new Date(tempDate);
                        fullDateTime.setHours(selectedTime.getHours());
                        fullDateTime.setMinutes(selectedTime.getMinutes());

                        setReminderDate(fullDateTime);
                        setShowTimePicker(false);
                    }}
                />
            )}

            <TouchableOpacity
                style={[styles.pinButton, pinned && styles.pinActive]}
                onPress={() => setPinned(!pinned)}
            >
                <Text style={[styles.pinText, pinned && styles.pinTextActive]}>
                    {pinned ? "📌 Unpin Note" : "📌 Pin Note"}
                </Text>
            </TouchableOpacity>

            <View style={styles.row}>
                <TouchableOpacity
                    style={styles.button}
                    onPress={async () => {
                        const uri = await pickImageFromGallery();
                        if (uri) setImageUri(uri);
                    }}
                >
                    <Text style={styles.buttonText}>📁 Gallery</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.button}
                    onPress={async () => {
                        const granted = await requestCameraPermission();
                        if (granted) {
                            const uri = await takePhoto();
                            if (uri) setImageUri(uri);
                        }
                    }}
                >
                    <Text style={styles.buttonText}>📸 Camera</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.actionRow}>
                {noteId && (
                    <TouchableOpacity
                        style={[styles.actionButton, styles.deleteButton]}
                        onPress={handleDelete}
                    >
                        <Text style={styles.actionText}>Delete</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={[styles.actionButton, styles.saveButton]}
                    onPress={handleSave}
                >
                    <Text style={styles.actionText}>Save</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

function getStyles(theme) {
    return StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        paddingTop: 25,
        backgroundColor:  theme === "dark" ? "#121212" : "#F9FAFB",
    },
    topRow: {
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
        paddingHorizontal: 16,
        backgroundColor: "transparent",
    },
    backButton: {
        marginTop: 15,
    },
    backText: {
        fontSize: 32,
        fontWeight: "900",
        color: theme === "dark" ? "#fff" : "#222",
    },
    title: {
        fontSize: 18,
        fontWeight: "700",
        color: theme === "dark" ? "#fff" : "#222",
    },
    exportButton: {
        backgroundColor: '#6A5ACD',
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 10,
        marginHorizontal: 6,
    },
    titleInput: {
        fontSize: 20,
        fontWeight: "600",
        borderBottomWidth: 1,
        borderColor:  theme === "dark" ? "#7d7777" : "#ddd",
        marginBottom: 12,
        paddingVertical: 6,
        color:  theme === "dark" ? "#fff" : "#333",
    },
    contentInput: {
        borderWidth: 1,
        borderColor: theme === "dark" ? "#7d7777" : "#ddd",
        borderRadius: 12,
        padding: 12,
        fontSize: 16,
        minHeight: 150,
        backgroundColor:  theme === "dark" ? "#121212" : "#fff",
        color: theme === "dark" ? "#ebe8e8" : "#666",
        marginBottom: 16,
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 12,
    },
    button: {
        flex: 1,
        marginHorizontal: 4,
        backgroundColor: "#007AFF",
        padding: 12,
        borderRadius: 8,
        alignItems: "center",
    },
    buttonText: {
        color: "#fff",
        fontWeight: "500",
        fontSize: 14,
    },
    image: {
        width: "100%",
        height: 200,
        borderRadius: 12,
        marginBottom: 16,
    },
    pinButton: {
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#007AFF",
        alignItems: "center",
        marginBottom: 16,
    },
    pinActive: {
        backgroundColor: "#007AFF",
    },
    pinText: {
        color: "#007AFF",
        fontWeight: "500",
        fontSize: 16,
    },
    pinTextActive: {
        color: "#fff",
    },
    actionRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 10,
    },
    actionButton: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        alignItems: "center",
    },
    saveButton: {
        backgroundColor: "#34C759",
    },
    deleteButton: {
        backgroundColor: "#FF3B30",
    },
    actionText: {
        color: "#fff",
        fontWeight: "600",
        fontSize: 16,
    },
});
}
