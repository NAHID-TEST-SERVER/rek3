import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AuthScreen from './components/AuthScreen';
import UserPanel from './components/UserPanel';
import AdminPanel from './components/AdminPanel';
import AIAssistant from './components/AIAssistant';
import { Loader2, WifiOff } from 'lucide-react';
import { useState, useEffect } from 'react';

function AppContent() {
  const { user, userData, loading, isAdmin } = useAuth();
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <>
      {isOffline && (
        <div className="fixed top-0 left-0 right-0 bg-red-500 text-white text-[10px] py-1 text-center z-[100] flex items-center justify-center gap-2">
          <WifiOff className="w-3 h-3" /> আপনি বর্তমানে অফলাইনে আছেন। কিছু ফিচার কাজ নাও করতে পারে।
        </div>
      )}
      {!user ? <AuthScreen /> : (isAdmin ? <AdminPanel /> : <UserPanel />)}
      {user && <AIAssistant />}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </AuthProvider>
  );
}
