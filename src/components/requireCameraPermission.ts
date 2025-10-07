import {PermissionsAndroid} from "react-native";

export async function requestCameraPermission() {
    const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
            title: "Camera Permission",
            message: "This app needs access to your camera",
            buttonNeutral: "Ask Me Later",
            buttonNegative: "Cancel",
            buttonPositive: "OK",
        }
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
}
