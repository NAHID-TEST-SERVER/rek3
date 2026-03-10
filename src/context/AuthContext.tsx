import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';

interface AuthContextType {
  user: User | null;
  userData: any | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  isAdmin: false,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubUser: (() => void) | null = null;
    let unsubAdmin: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      
      // Cleanup previous listeners
      if (unsubUser) unsubUser();
      if (unsubAdmin) unsubAdmin();

      if (currentUser) {
        // Use onSnapshot for better offline support
        unsubUser = onSnapshot(doc(db, 'users', currentUser.uid), (userDoc) => {
          if (userDoc.exists()) {
            setUserData(userDoc.data());
            setLoading(false);
          } else {
            // Check admin collection if not in users
            unsubAdmin = onSnapshot(doc(db, 'admins', currentUser.uid), (adminDoc) => {
              if (adminDoc.exists()) {
                setUserData({ ...adminDoc.data(), role: 'admin' });
              } else {
                setUserData(null);
              }
              setLoading(false);
            }, (error) => {
              console.error("Admin Firestore error:", error);
              setLoading(false);
            });
          }
        }, (error) => {
          console.error("User Firestore error:", error);
          setLoading(false);
        });
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubUser) unsubUser();
      if (unsubAdmin) unsubAdmin();
    };
  }, []);

  const isAdmin = userData?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, userData, loading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
