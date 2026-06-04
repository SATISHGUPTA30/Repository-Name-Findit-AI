import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "./firebase";
import type { UserProfile } from "@/types";

const googleProvider = new GoogleAuthProvider();
const DEMO_USER_KEY = "findit_demo_user";

function getDemoUser(): User {
  return {
    uid: "demo-user",
    email: "demo@findit.ai",
    displayName: "Demo User",
    photoURL: "",
  } as User;
}

function readDemoUser(): User | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(DEMO_USER_KEY) ? getDemoUser() : null;
}

export async function signInWithGoogle(): Promise<User> {
  if (!isFirebaseConfigured) {
    const demoUser = getDemoUser();
    if (typeof window !== "undefined") {
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify({ enabled: true }));
      window.dispatchEvent(new Event("findit-demo-auth-change"));
    }
    return demoUser;
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      const userProfile: Omit<UserProfile, "createdAt" | "updatedAt"> & {
        createdAt: ReturnType<typeof serverTimestamp>;
        updatedAt: ReturnType<typeof serverTimestamp>;
      } = {
        uid: user.uid,
        email: user.email || "",
        displayName: user.displayName || "",
        photoURL: user.photoURL || "",
        role: "user",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, userProfile);
    } else {
      await setDoc(userRef, { updatedAt: serverTimestamp() }, { merge: true });
    }

    return user;
  } catch (error) {
    console.error("Error signing in with Google:", error);
    throw error;
  }
}

export async function signOutUser(): Promise<void> {
  if (!isFirebaseConfigured) {
    if (typeof window !== "undefined") {
      localStorage.removeItem(DEMO_USER_KEY);
      window.dispatchEvent(new Event("findit-demo-auth-change"));
    }
    return;
  }

  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error("Error signing out:", error);
    throw error;
  }
}

export function onAuthChange(callback: (user: User | null) => void) {
  if (!isFirebaseConfigured) {
    const emit = () => callback(readDemoUser());
    emit();

    if (typeof window !== "undefined") {
      window.addEventListener("findit-demo-auth-change", emit);
      window.addEventListener("storage", emit);
      return () => {
        window.removeEventListener("findit-demo-auth-change", emit);
        window.removeEventListener("storage", emit);
      };
    }

    return () => {};
  }

  return onAuthStateChanged(auth, callback);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured) {
    if (uid !== "demo-user") return null;
    return {
      uid: "demo-user",
      email: "demo@findit.ai",
      displayName: "Demo User",
      photoURL: "",
      role: "admin",
      createdAt: { toDate: () => new Date() } as unknown as UserProfile["createdAt"],
      updatedAt: { toDate: () => new Date() } as unknown as UserProfile["updatedAt"],
    };
  }

  try {
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      return userSnap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error("Error getting user profile:", error);
    return null;
  }
}
