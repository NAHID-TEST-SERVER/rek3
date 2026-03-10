import React, { useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile 
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Lock, User, Eye, EyeOff, ShieldCheck, Loader2, X, Check } from 'lucide-react';
import { cn } from '../utils';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'error' | 'success' } | null>(null);

  const showToast = (message: string, type: 'error' | 'success' = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const [formData, setFormData] = useState({
    mobile: '',
    password: '',
    confirmPassword: '',
    name: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const email = `${formData.mobile}@app.com`;

    try {
      if (isLogin) {
        // Login
        await signInWithEmailAndPassword(auth, email, formData.password);
        setSuccess('সফলভাবে লগইন হয়েছে!');
      } else {
        // Register
        if (formData.password !== formData.confirmPassword) {
          throw new Error('পাসওয়ার্ড মিলছে না');
        }
        if (formData.mobile.length < 11) {
          throw new Error('সঠিক মোবাইল নাম্বার দিন');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, formData.password);
        const user = userCredential.user;

        await updateProfile(user, { displayName: formData.name });

        // Save to Firestore
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          mobile: formData.mobile,
          name: formData.name || 'ব্যবহারকারী',
          role: 'user',
          createdAt: new Date().toISOString(),
        });

        setSuccess('আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে');
        setTimeout(() => setIsLogin(true), 2000);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('মোবাইল নাম্বার বা পাসওয়ার্ড ভুল');
      } else if (err.code === 'auth/email-already-in-use') {
        showToast('এই নাম্বার দিয়ে ইতিমধ্যে অ্যাকাউন্ট খোলা হয়েছে');
      } else {
        setError(err.message || 'কিছু একটা ভুল হয়েছে');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-br from-primary/10 to-secondary/10 relative overflow-hidden">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, x: 100, y: -20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className={cn(
              "fixed top-6 right-6 z-[100] p-4 rounded-2xl shadow-2xl border flex items-center gap-3 min-w-[300px]",
              toast.type === 'error' ? "bg-red-50 border-red-100 text-red-600" : "bg-green-50 border-green-100 text-green-600"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
              toast.type === 'error' ? "bg-red-500 text-white" : "bg-green-500 text-white"
            )}>
              {toast.type === 'error' ? <X className="w-5 h-5" /> : <Check className="w-5 h-5" />}
            </div>
            <p className="font-bold text-sm">{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 border border-white/20"
      >
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/30">
            <ShieldCheck className="text-white w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">
            {isAdminLogin ? 'অ্যাডমিন লগইন' : (isLogin ? 'স্বাগতম' : 'নতুন অ্যাকাউন্ট')}
          </h1>
          <p className="text-gray-500 mt-2">
            {isAdminLogin ? 'আপনার অ্যাডমিন তথ্য দিয়ে প্রবেশ করুন' : (isLogin ? 'আপনার অ্যাকাউন্টে লগইন করুন' : 'তথ্য দিয়ে রেজিস্ট্রেশন সম্পন্ন করুন')}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && !isAdminLogin && (
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                name="name"
                placeholder="আপনার নাম"
                required
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                onChange={handleChange}
              />
            </div>
          )}

          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="tel"
              name="mobile"
              placeholder="মোবাইল নাম্বার (যেমন: 01xxxxxxxxx)"
              required
              pattern="01[3-9][0-9]{8}"
              title="সঠিক ১১ ডিজিটের মোবাইল নাম্বার দিন"
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              onChange={handleChange}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
              required
              minLength={6}
              className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              onChange={handleChange}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {!isLogin && !isAdminLogin && (
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="password"
                name="confirmPassword"
                placeholder="পুনরায় পাসওয়ার্ড দিন"
                required
                minLength={6}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                onChange={handleChange}
              />
            </div>
          )}

          <AnimatePresence>
            {error && (
              <motion.p 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-red-500 text-sm font-medium text-center"
              >
                {error}
              </motion.p>
            )}
            {success && (
              <motion.p 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-green-500 text-sm font-medium text-center"
              >
                {success}
              </motion.p>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/30 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'লগইন করুন' : 'অ্যাকাউন্ট তৈরি করুন')}
          </button>
        </form>

        <div className="mt-8 text-center space-y-4">
          <button 
            onClick={() => {
              setIsLogin(!isLogin);
              setIsAdminLogin(false);
            }}
            className="text-primary font-semibold hover:underline"
          >
            {isLogin ? 'নতুন অ্যাকাউন্ট তৈরি করুন' : 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন'}
          </button>
          
          <div className="pt-4 border-top border-gray-100">
            <button 
              onClick={() => {
                setIsAdminLogin(!isAdminLogin);
                setIsLogin(true);
              }}
              className="text-gray-400 text-sm hover:text-secondary transition-colors"
            >
              {isAdminLogin ? 'ইউজার লগইন' : 'অ্যাডমিন লগইন'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
