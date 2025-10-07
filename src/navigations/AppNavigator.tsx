import React, {
    useEffect,
    useState,
    useCallback,
    createContext,
    useContext,
} from "react";
import {
    NavigationContainer,
    DefaultTheme,
    DarkTheme,
} from "@react-navigation/native";
import { View, StatusBar } from "react-native";
import messaging from "@react-native-firebase/messaging";
import notifee, {
    AuthorizationStatus,
    AndroidImportance,
} from "@notifee/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import NotesList from "../screens/NotesList";
import NoteDetail from "../screens/NoteDetail";

const ThemeContext = createContext({ theme: "light", toggleTheme: () => {} });
export const useTheme = () => useContext(ThemeContext);

const Stack = createNativeStackNavigator();

async function requestPermissions() {
    const settings = await notifee.requestPermission();
    if (settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED) {
        console.log("✅ Notification permissions granted.");
    } else {
        console.log("❌ Notification permissions denied.");
    }
    await messaging().requestPermission();
}

export default function AppNavigator() {
    const [theme, setTheme] = useState<"light" | "dark">("light");

    useEffect(() => {
        (async () => {
            const saved = await AsyncStorage.getItem("app-theme");
            if (saved === "dark" || saved === "light") {
                setTheme(saved);
            }
        })();

        requestPermissions();
        notifee.createChannel({
            id: "reminders",
            name: "Reminders",
            importance: AndroidImportance.HIGH,
        });
    }, []);

    const toggleTheme = useCallback(async () => {
        const newTheme = theme === "light" ? "dark" : "light";
        setTheme(newTheme);
        await AsyncStorage.setItem("app-theme", newTheme);
    }, [theme]);

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            <NavigationContainer theme={theme === "dark" ? DarkTheme : DefaultTheme}>
                <StatusBar
                    barStyle={theme === "dark" ? "light-content" : "dark-content"}
                    backgroundColor={theme === "dark" ? "#000" : "#fff"}
                />
                <Stack.Navigator
                    initialRouteName="NotesList"
                    screenOptions={{
                        headerShown: false,
                        animation: "slide_from_right",
                    }}
                >
                    <Stack.Screen name="NotesList" component={NotesList} />
                    <Stack.Screen name="NoteDetail" component={NoteDetail} />
                </Stack.Navigator>
            </NavigationContainer>
        </ThemeContext.Provider>
    );
}
