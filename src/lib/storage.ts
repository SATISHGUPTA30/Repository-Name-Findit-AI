import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage, isFirebaseConfigured } from "./firebase";

export async function uploadImage(file: File, path: string): Promise<string> {
  if (!isFirebaseConfigured) {
    // Demo mode: do not save base64 images in localStorage.
    // The form still shows preview, item details still save locally.
    return "";
  }

  try {
    const timestamp = Date.now();
    const fileName = `${timestamp}_${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
    const storageRef = ref(storage, `${path}/${fileName}`);

    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type,
    });

    return getDownloadURL(snapshot.ref);
  } catch (error) {
    console.error("Error uploading image:", error);
    // Do not break demo/submission flow if storage rules are not ready.
    return "";
  }
}

export async function uploadItemImage(
  file: File,
  type: "lost" | "found"
): Promise<string> {
  return uploadImage(file, `items/${type}`);
}
