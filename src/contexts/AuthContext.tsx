"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  collection,
  writeBatch,
} from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase/client";
import { UserProfile } from "@/types";
import { DEFAULT_CATEGORIES } from "@/lib/constants";

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, name?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateCurrency: (currency: string) => Promise<void>;
  updateAvatar: (avatarId: string | null) => Promise<void>;
  updateUpiId: (upiId: string | null) => Promise<void>;
  refreshProfile: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  sendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  checkEmailVerified: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper to ensure user doc + seeded categories exist in Firestore
  const initUserDocument = async (authUser: User, customName?: string) => {
    try {
      const userRef = doc(db, "users", authUser.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        const displayName = customName || authUser.displayName || "User";
        const newProfile: UserProfile = {
          uid: authUser.uid,
          displayName,
          email: authUser.email,
          photoURL: authUser.photoURL || null,
          avatarId: null,
          currency: "INR",
          upiId: null,
          createdAt: new Date().toISOString(),
          defaultCategories: DEFAULT_CATEGORIES,
        };

        await setDoc(userRef, {
          displayName,
          email: authUser.email,
          currency: "INR",
          createdAt: serverTimestamp(),
          defaultCategories: DEFAULT_CATEGORIES,
        });

        // Seed default categories into users/{uid}/categories subcollection
        const batch = writeBatch(db);
        for (const catName of DEFAULT_CATEGORIES) {
          const catRef = doc(collection(db, "users", authUser.uid, "categories"));
          batch.set(catRef, {
            name: catName,
            isDefault: true,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();

        setUserProfile(newProfile);
      } else {
        const data = userSnap.data();
        setUserProfile({
          uid: authUser.uid,
          displayName: data.displayName || authUser.displayName || "User",
          email: data.email || authUser.email,
          photoURL: authUser.photoURL || data.photoURL || null,
          avatarId: data.avatarId || null,
          currency: data.currency || "INR",
          upiId: data.upiId || null,
          createdAt: data.createdAt ? data.createdAt.toDate?.()?.toISOString?.() || new Date().toISOString() : new Date().toISOString(),
          defaultCategories: data.defaultCategories || DEFAULT_CATEGORIES,
        });
      }
    } catch (err) {
      console.error("Error initializing user doc:", err);
      // Fallback profile if Firestore is offline or in mock state
      setUserProfile({
        uid: authUser.uid,
        displayName: customName || authUser.displayName || "User",
        email: authUser.email,
        photoURL: authUser.photoURL || null,
        avatarId: null,
        currency: "INR",
        createdAt: new Date().toISOString(),
        defaultCategories: DEFAULT_CATEGORIES,
      });
    }
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    try {
      const userRef = doc(db, "users", auth.currentUser.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data();
        setUserProfile({
          uid: auth.currentUser.uid,
          displayName: data.displayName || auth.currentUser.displayName,
          email: data.email || auth.currentUser.email,
          photoURL: auth.currentUser.photoURL || data.photoURL || null,
          avatarId: data.avatarId || null,
          currency: data.currency || "INR",
          upiId: data.upiId || null,
          createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          defaultCategories: data.defaultCategories || DEFAULT_CATEGORIES,
        });
      }
    } catch (e) {
      console.error("Failed to refresh profile:", e);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      if (authUser) {
        try {
          const token = await authUser.getIdToken();
          document.cookie = `__session=${token}; path=/; max-age=${60 * 60 * 24 * 5}`;
        } catch (e) {
          console.error("Failed to get token for cookie", e);
        }
        await initUserDocument(authUser);
        setUser(authUser); // Important: set user AFTER cookie is written to avoid race condition
      } else {
        document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
        setUserProfile(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithEmail = async (email: string, pass: string) => {
    const res = await signInWithEmailAndPassword(auth, email, pass);
    await initUserDocument(res.user);
  };

  const signUpWithEmail = async (
    email: string,
    pass: string,
    name?: string
  ) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    if (name && res.user) {
      await updateProfile(res.user, { displayName: name });
    }
    try {
      await sendEmailVerification(res.user);
    } catch (verErr) {
      console.warn("Could not automatically send verification email:", verErr);
    }
    await initUserDocument(res.user, name);
  };

  const sendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error("No active user session");
    await sendEmailVerification(auth.currentUser);
  };

  const sendPasswordReset = async (email: string) => {
    if (!email) throw new Error("Email is required");
    await sendPasswordResetEmail(auth, email);
  };

  const checkEmailVerified = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    return auth.currentUser.emailVerified;
  };

  const signInWithGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);
    await initUserDocument(res.user);
  };

  const logout = async () => {
    await fbSignOut(auth);
    setUser(null);
    setUserProfile(null);
  };

  const updateCurrency = async (newCurrency: string) => {
    if (!user) return;
    try {
      const userRef = doc(db, "users", user.uid);
      await setDoc(userRef, { currency: newCurrency }, { merge: true });
      setUserProfile((prev) => (prev ? { ...prev, currency: newCurrency } : null));
    } catch (err) {
      console.error("Failed to update currency:", err);
      throw err;
    }
  };

  const updateAvatar = async (avatarId: string | null) => {
    if (!user) return;
    try {
      const userRef = doc(db, "users", user.uid);
      await setDoc(userRef, { avatarId }, { merge: true });
      setUserProfile((prev) => (prev ? { ...prev, avatarId } : null));
    } catch (err) {
      console.error("Failed to update avatar:", err);
      throw err;
    }
  };

  const updateUpiId = async (upiId: string | null) => {
    if (!user) return;
    try {
      const cleaned = upiId?.trim() || null;
      const userRef = doc(db, "users", user.uid);
      await setDoc(userRef, { upiId: cleaned }, { merge: true });
      setUserProfile((prev) => (prev ? { ...prev, upiId: cleaned } : null));
    } catch (err) {
      console.error("Failed to update UPI ID:", err);
      throw err;
    }
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return await auth.currentUser.getIdToken();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        logout,
        updateCurrency,
        updateAvatar,
        updateUpiId,
        refreshProfile,
        getIdToken,
        sendVerificationEmail,
        sendPasswordReset,
        checkEmailVerified,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
