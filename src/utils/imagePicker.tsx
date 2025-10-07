import {launchCamera, launchImageLibrary, ImageLibraryOptions, CameraOptions, Asset} from "react-native-image-picker";

const options: ImageLibraryOptions & CameraOptions = {
    mediaType: "photo",
    quality: 0.7,
};

export async function pickImageFromGallery(): Promise<string | null> {
    return new Promise((resolve, reject) => {
        launchImageLibrary(options, (response) => {
            if (response.didCancel) {
                resolve(null);
            } else if (response.errorCode) {
                reject(response.errorMessage);
            } else {
                const asset: Asset | undefined = response.assets?.[0];
                resolve(asset?.uri ?? null);
            }
        });
    });
}

export async function takePhoto(): Promise<string | null> {
    return new Promise((resolve, reject) => {
        launchCamera(options, (response) => {
            if (response.didCancel) {
                resolve(null);
            } else if (response.errorCode) {
                reject(response.errorMessage);
            } else {
                const asset: Asset | undefined = response.assets?.[0];
                resolve(asset?.uri ?? null);
            }
        });
    });
}
