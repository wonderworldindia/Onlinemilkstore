import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import { AdminRecord, UserProfileDoc } from '../types/erp';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  adminRecord: AdminRecord | null;
  isAdmin: boolean;
  isBootstrapAdmin: boolean;
  loading: boolean;
  cloudConnected: boolean;
  cloudStatusMessage: string;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerCustomerEmail: (name: string, email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [cloudStatusMessage, setCloudStatusMessage] = useState('Checking Firestore connection...');

  const loadUserRecords = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      setAdminRecord(null);
      return;
    }

    // 1. Ensure least-privilege user profile exists
    try {
      const userRef = doc(db, 'users', u.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        setProfile(userSnap.data() as UserProfileDoc);
      } else {
        const fresh: Record<string, unknown> = {
          uid: u.uid,
          email: u.email || 'user@example.com',
          displayName: u.displayName || u.email?.split('@')[0] || 'Customer',
          role: 'customer',
          emailVerified: Boolean(u.emailVerified),
          deletionRequested: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, fresh);
        setProfile(fresh as unknown as UserProfileDoc);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${u.uid}`);
    }

    // 2. Verify Admin RBAC strictly against admins/{uid} or verified bootstrap email
    const isBoot =
      Boolean(u.emailVerified) &&
      (u.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    try {
      const adminRef = doc(db, 'admins', u.uid);
      const adminSnap = await getDoc(adminRef);
      if (adminSnap.exists()) {
        const rec = adminSnap.data() as AdminRecord;
        setAdminRecord(rec.active ? rec : null);
      } else if (isBoot) {
        const bootRec: Record<string, unknown> = {
          uid: u.uid,
          email: u.email || BOOTSTRAP_ADMIN_EMAIL,
          displayName: u.displayName || 'Store Owner',
          role: 'owner',
          active: true,
          grantedBy: 'bootstrap',
          grantedAt: serverTimestamp(),
        };
        await setDoc(adminRef, bootRec).catch(() => {});
        setAdminRecord({
          uid: u.uid,
          email: u.email || BOOTSTRAP_ADMIN_EMAIL,
          displayName: u.displayName || 'Store Owner',
          role: 'owner',
          active: true,
          grantedBy: 'bootstrap',
        });
      } else {
        setAdminRecord(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `admins/${u.uid}`);
      setAdminRecord(
        isBoot
          ? {
              uid: u.uid,
              email: u.email || BOOTSTRAP_ADMIN_EMAIL,
              displayName: u.displayName || 'Store Owner',
              role: 'owner',
              active: true,
              grantedBy: 'bootstrap',
            }
          : null
      );
    }
  }, []);

  useEffect(() => {
    let alive = true;
    testFirestoreConnection().then((res) => {
      if (!alive) return;
      setCloudConnected(res.ok);
      setCloudStatusMessage(res.message);
    });

    getRedirectResult(auth).catch(() => {
      // Surface sign-in errors via user-initiated flow; ignore empty redirect results
    });

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!alive) return;
      setUser(u);
      await loadUserRecords(u);
      if (alive) setLoading(false);
    });

    return () => {
      alive = false;
      unsub();
    };
  }, [loadUserRecords]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = String((err as { code?: string })?.code || '');
      if (code.includes('popup-blocked')) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      throw err;
    }
  };

  const signInEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerCustomerEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user).catch(() => {});
  };

  const sendResetEmail = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerification = async () => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await sendEmailVerification(auth.currentUser);
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setAdminRecord(null);
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload().catch(() => {});
      await loadUserRecords(auth.currentUser);
    }
  };

  const isBootstrapAdmin = Boolean(
    user?.emailVerified &&
      (user.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );
  const isAdmin = Boolean(user?.emailVerified && (adminRecord?.active || isBootstrapAdmin));

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        adminRecord,
        isAdmin,
        isBootstrapAdmin,
        loading,
        cloudConnected,
        cloudStatusMessage,
        signInWithGoogle,
        signInEmail,
        registerCustomerEmail,
        sendResetEmail,
        resendVerification,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
