import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, doc, updateDoc, getDocs, where, limit } from 'firebase/firestore';
import { ref, onValue } from 'firebase/database';
import { db, auth, rtdb } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, 
  ShoppingCart, 
  Bell, 
  User as UserIcon, 
  Menu, 
  X, 
  Plus, 
  Minus, 
  Trash2, 
  ChevronRight, 
  Star,
  ArrowRight,
  Package,
  MapPin,
  LogOut,
  MoreVertical,
  ArrowLeft,
  Search,
  Check
} from 'lucide-react';
import { toBanglaNumber, formatPrice, cn } from '../utils';
import ProfileDashboard from './profile/ProfileDashboard';

// --- Sub-components ---

const CategoryList = ({ selectedCategory, onSelectCategory }: any) => {
  const categories = [
    'সব', 'ইলেকট্রনিক্স', 'ফ্যাশন', 'ঘর সাজানো', 'সৌন্দর্য', 'খাদ্য', 
    'মোবাইল', 'ল্যাপটপ', 'ঘড়ি', 'জুতা', 'ব্যাগ', 'চশমা', 'বই', 'খেলনা'
  ];

  return (
    <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar">
      {categories.map((cat, i) => (
        <button 
          key={i} 
          onClick={() => onSelectCategory(cat === 'সব' ? '' : cat)}
          className={cn(
            "px-4 py-2 rounded-full border shadow-sm text-xs font-medium whitespace-nowrap transition-colors",
            (selectedCategory === cat || (cat === 'সব' && !selectedCategory))
              ? "bg-primary text-white border-primary" 
              : "bg-white text-gray-600 border-gray-100 hover:bg-primary/10"
          )}
        >
          {cat}
        </button>
      ))}
    </div>
  );
};

const ProductCard = ({ product, onAddToCart, onClick }: any) => {
  const offerPrice = product.discount 
    ? product.productPrice - (product.productPrice * product.discount / 100)
    : product.productPrice;

  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white rounded-[2px] p-3 shadow-sm border border-gray-100 flex flex-col gap-2"
    >
      <div className="relative aspect-square rounded-[2px] overflow-hidden bg-gray-50 cursor-pointer" onClick={onClick}>
        <img src={product.productImage} className="w-full h-full object-cover" alt={product.productName} referrerPolicy="no-referrer" />
        {product.discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-[2px]">
            -{toBanglaNumber(product.discount)}%
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 flex-1">
        <h3 className="text-xs font-bold text-gray-800 line-clamp-1">{product.productName}</h3>
        <div className="flex flex-col mt-auto">
          {product.discount > 0 ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-primary">{formatPrice(offerPrice)}</span>
              <span className="text-[10px] text-gray-400 line-through">{formatPrice(product.productPrice)}</span>
            </div>
          ) : (
            <span className="text-sm font-bold text-primary">{formatPrice(product.productPrice)}</span>
          )}
        </div>
        <button 
          onClick={(e) => { e.stopPropagation(); onClick(); }}
          className="mt-2 w-full bg-primary text-white py-2 rounded-[2px] text-xs font-bold hover:bg-primary/90 transition-colors"
        >
          এখনই কিনুন
        </button>
      </div>
    </motion.div>
  );
};

// --- Main User Panel ---

export default function UserPanel() {
  const { userData } = useAuth();
  const [activeTab, setActiveTab] = useState('home');
  const [products, setProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutData, setCheckoutData] = useState({
    address: '',
    note: ''
  });
  const [showProfileUpdate, setShowProfileUpdate] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    address: ''
  });
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  useEffect(() => {
    if (userData) {
      setProfileData({
        name: userData.name || '',
        address: userData.address || ''
      });
    }
  }, [userData]);

  useEffect(() => {
    const unsubProducts = onValue(ref(rtdb, 'products'), (snapshot) => {
      const data = snapshot.val();
      setProducts(data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : []);
    });

    const unsubNotifs = onSnapshot(query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(10)), (s) => {
      setNotifications(s.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    if (userData?.uid) {
      const unsubOrders = onSnapshot(query(collection(db, 'orders'), where('userId', '==', userData.uid)), (s) => {
        setOrders(s.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => { unsubProducts(); unsubNotifs(); unsubOrders(); };
    }

    return () => { unsubProducts(); unsubNotifs(); };
  }, [userData]);

  const addToCart = (product: any) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      setCart(cart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
    // Show simple notification
    alert('কার্টে যোগ করা হয়েছে!');
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const cartTotal = cart.reduce((acc, item) => acc + (item.productPrice * item.quantity), 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !userData) return;
    setIsCheckingOut(true);
    try {
      await addDoc(collection(db, 'orders'), {
        userId: userData.uid,
        customerName: userData.name,
        mobile: userData.mobile,
        address: checkoutData.address,
        note: checkoutData.note,
        items: cart,
        total: cartTotal + 60, // Including delivery charge
        status: 'পেন্ডিং',
        createdAt: new Date().toISOString()
      });
      setCart([]);
      setShowCheckout(false);
      setActiveTab('profile');
      alert('অর্ডার সফলভাবে সম্পন্ন হয়েছে!');
    } catch (err) {
      console.error(err);
      alert('অর্ডার করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.productName?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const matchesCategory = selectedCategory ? p.category === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userData?.uid) return;
    setIsUpdatingProfile(true);
    try {
      await updateDoc(doc(db, 'users', userData.uid), {
        name: profileData.name,
        address: profileData.address
      });
      setShowProfileUpdate(false);
      alert('প্রোফাইল সফলভাবে আপডেট হয়েছে!');
    } catch (err) {
      console.error(err);
      alert('প্রোফাইল আপডেট করতে সমস্যা হয়েছে।');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const renderHome = () => (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input 
          type="text" 
          placeholder="প্রোডাক্ট খুঁজুন..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white rounded-xl shadow-sm border border-gray-100 outline-none focus:ring-2 focus:ring-primary/20 text-xs"
        />
      </div>

      <CategoryList selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} />

      <section>
        <div className="grid grid-cols-2 gap-2">
          {filteredProducts.map((p) => (
            <ProductCard 
              key={p.id} 
              product={p} 
              onAddToCart={addToCart} 
              onClick={() => setSelectedProduct(p)}
            />
          ))}
        </div>
        {filteredProducts.length === 0 && (
          <div className="text-center py-8 bg-white rounded-xl border border-dashed border-gray-200">
            <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-400 text-xs">কোনো পণ্য পাওয়া যায়নি</p>
          </div>
        )}
      </section>
    </div>
  );

  const renderCart = () => (
    <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-lg font-bold">আপনার কার্ট</h2>
      <div className="space-y-2">
        {cart.map((item) => (
          <div key={item.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex gap-3 items-center">
            <img src={item.productImage} className="w-16 h-16 rounded-lg object-cover" alt="" />
            <div className="flex-1">
              <h4 className="font-bold text-xs line-clamp-1">{item.productName}</h4>
              <p className="text-primary font-bold text-xs">{formatPrice(item.productPrice)}</p>
              <div className="flex items-center gap-2 mt-1">
                <button onClick={() => updateQuantity(item.id, -1)} className="p-1 bg-gray-100 rounded-md"><Minus className="w-3 h-3" /></button>
                <span className="font-bold text-xs">{toBanglaNumber(item.quantity)}</span>
                <button onClick={() => updateQuantity(item.id, 1)} className="p-1 bg-gray-100 rounded-md"><Plus className="w-3 h-3" /></button>
              </div>
            </div>
            <button onClick={() => removeFromCart(item.id)} className="text-red-400 p-2"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {cart.length === 0 && (
          <div className="text-center py-12">
            <ShoppingCart className="w-12 h-12 text-gray-200 mx-auto mb-2" />
            <p className="text-gray-400 text-xs">আপনার কার্ট খালি</p>
            <button onClick={() => setActiveTab('home')} className="mt-2 text-primary font-bold text-xs">কেনাকাটা শুরু করুন</button>
          </div>
        )}
      </div>

      {cart.length > 0 && (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-3">
          <div className="flex justify-between items-center text-gray-500 text-xs">
            <span>সাবটোটাল</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="flex justify-between items-center text-gray-500 text-xs">
            <span>ডেলিভারি চার্জ</span>
            <span>{formatPrice(60)}</span>
          </div>
          <div className="border-t border-gray-50 pt-3 flex justify-between items-center font-bold text-sm">
            <span>মোট</span>
            <span className="text-primary">{formatPrice(cartTotal + 60)}</span>
          </div>
          <button 
            onClick={() => setShowCheckout(true)}
            className="w-full py-3 bg-primary text-white rounded-xl font-bold shadow-sm shadow-primary/30 active:scale-95 transition-transform text-xs"
          >
            অর্ডার কনফার্ম করুন
          </button>
        </div>
      )}

      {/* Checkout Modal */}
      <AnimatePresence>
        {showCheckout && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-6 max-h-[90vh] overflow-y-auto shadow-xl"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold">ডেলিভারি তথ্য</h3>
                <button onClick={() => setShowCheckout(false)} className="p-2 bg-gray-100 rounded-full"><X className="w-4 h-4" /></button>
              </div>

              <form onSubmit={handleCheckout} className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1 mb-1 block">আপনার নাম</label>
                  <input 
                    type="text" 
                    value={userData?.name || ''}
                    disabled
                    className="w-full p-3 bg-gray-100 text-gray-500 rounded-xl outline-none border border-gray-100 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">মোবাইল নাম্বার</label>
                  <input 
                    type="text" 
                    value={userData?.mobile || ''}
                    disabled
                    className="w-full p-4 bg-gray-100 text-gray-500 rounded-2xl outline-none border border-gray-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">ডেলিভারি ঠিকানা</label>
                  <textarea 
                    placeholder="আপনার সম্পূর্ণ ঠিকানা লিখুন (বাড়ি নং, রাস্তা, এলাকা)" 
                    required
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 h-24 focus:ring-2 focus:ring-primary/20"
                    value={checkoutData.address}
                    onChange={e => setCheckoutData({...checkoutData, address: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase ml-2 mb-2 block">অতিরিক্ত নোট (ঐচ্ছিক)</label>
                  <input 
                    type="text" 
                    placeholder="যেমন: কলিং বেল বাজাবেন" 
                    className="w-full p-4 bg-gray-50 rounded-2xl outline-none border border-gray-100 focus:ring-2 focus:ring-primary/20"
                    value={checkoutData.note}
                    onChange={e => setCheckoutData({...checkoutData, note: e.target.value})}
                  />
                </div>

                <div className="pt-4">
                  <button disabled={isCheckingOut} type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/30 active:scale-95 transition-transform flex items-center justify-center gap-2 disabled:opacity-50">
                    {isCheckingOut ? 'অপেক্ষা করুন...' : <><Check className="w-5 h-5" /> অর্ডার প্লেস করুন</>}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderProfile = () => (
    <ProfileDashboard userData={userData} />
  );

  const renderNotifications = () => (
    <div className="space-y-4 animate-in fade-in duration-500">
      <h2 className="text-xl font-bold text-gray-800 mb-4">নোটিফিকেশন</h2>
      <div className="space-y-2">
        {notifications.map((notif) => (
          <div key={notif.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="overflow-hidden">
                <h4 className="font-bold text-sm truncate">{notif.title}</h4>
                <p className="text-xs text-gray-500 truncate">{notif.message}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[9px] text-gray-400 mb-1">{new Date(notif.createdAt).toLocaleDateString('bn-BD')}</p>
              {notif.buttonText && (
                <button 
                  onClick={() => { if (notif.buttonLink) window.location.href = notif.buttonLink; }}
                  className="px-3 py-1 bg-primary text-white rounded-lg text-[10px] font-bold shadow-sm"
                >
                  {notif.buttonText}
                </button>
              )}
            </div>
          </div>
        ))}
        {notifications.length === 0 && (
          <div className="text-center py-8 bg-white rounded-xl border border-gray-100">
            <Bell className="w-8 h-8 text-gray-200 mx-auto mb-2" />
            <p className="text-gray-400 text-xs">কোনো নোটিফিকেশন নেই</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md p-6 sticky top-0 z-40 flex justify-between items-center border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/30">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-secondary">আমার দোকান</h1>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setActiveTab('notifications')} 
            className="p-2 text-gray-600 relative"
          >
            <Bell className="w-6 h-6" />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 bg-red-500 text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                {toBanglaNumber(notifications.length)}
              </span>
            )}
          </button>
          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="p-2 text-gray-600">
              <Menu className="w-6 h-6" />
            </button>
          
          <AnimatePresence>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)}></div>
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden"
                >
                  {[
                    { id: 'home', label: 'ড্যাশবোর্ড', icon: Home },
                    { id: 'cart', label: 'কার্ট', icon: ShoppingCart },
                    { id: 'notifications', label: 'নোটিফিকেশন', icon: Bell },
                    { id: 'profile', label: 'প্রোফাইল', icon: UserIcon },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => { setActiveTab(item.id); setShowMenu(false); }}
                      className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-gray-50 text-gray-700 font-medium border-b border-gray-50 last:border-none text-xs"
                    >
                      <item.icon className="w-4 h-4 text-primary" />
                      {item.label}
                    </button>
                  ))}
                  <button 
                    onClick={() => auth.signOut()}
                    className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-red-50 text-red-500 font-medium text-xs"
                  >
                    <LogOut className="w-4 h-4" /> লগআউট
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4">
        {activeTab === 'home' && renderHome()}
        {activeTab === 'cart' && renderCart()}
        {activeTab === 'profile' && renderProfile()}
        {activeTab === 'notifications' && renderNotifications()}
      </main>

      {/* Product Details Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center"
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-4">
                <button onClick={() => setSelectedProduct(null)} className="p-2 bg-gray-100 rounded-full"><ArrowLeft className="w-4 h-4" /></button>
                <h3 className="text-base font-bold">পণ্যের বিবরণ</h3>
                <button onClick={() => addToCart(selectedProduct)} className="p-2 bg-primary/10 text-primary rounded-full"><ShoppingCart className="w-4 h-4" /></button>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <img src={selectedProduct.productImage} className="w-full aspect-square object-cover rounded-xl shadow-md" alt="" />
                  {selectedProduct.discount > 0 && (
                    <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm">
                      -{toBanglaNumber(selectedProduct.discount)}% ছাড়
                    </span>
                  )}
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <h2 className="text-lg font-bold text-gray-800 leading-tight">{selectedProduct.productName}</h2>
                    <div className="flex items-center gap-1 bg-yellow-400/10 text-yellow-600 px-2 py-1 rounded-lg shrink-0">
                      <Star className="w-3 h-3 fill-yellow-400" />
                      <span className="text-[10px] font-bold">{toBanglaNumber(4.5)}</span>
                    </div>
                  </div>
                  <p className="text-primary font-medium text-[10px] bg-primary/10 inline-block px-2 py-0.5 rounded-lg">{selectedProduct.category}</p>
                </div>

                <div className="flex items-center justify-between bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <div className="flex flex-col">
                    <span className="text-gray-500 text-[9px] mb-0.5">মূল্য</span>
                    <div className="flex items-end gap-2">
                      <span className="text-xl font-bold text-primary">
                        {formatPrice(selectedProduct.discount ? selectedProduct.productPrice - (selectedProduct.productPrice * selectedProduct.discount / 100) : selectedProduct.productPrice)}
                      </span>
                      {selectedProduct.discount > 0 && (
                        <span className="text-[10px] text-gray-400 line-through mb-0.5">
                          {formatPrice(selectedProduct.productPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="bg-green-100 text-green-700 px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    স্টক আছে
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-gray-800 flex items-center gap-2 text-sm">
                    <div className="w-1 h-3 bg-primary rounded-full"></div>
                    বিবরণ
                  </h4>
                  <p className="text-gray-600 text-xs leading-relaxed bg-gray-50 p-3 rounded-xl border border-gray-100">
                    {selectedProduct.productDescription || 'কোনো বিবরণ দেওয়া নেই।'}
                  </p>
                </div>

                <div className="flex gap-2 pt-2">
                  <button 
                    onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }}
                    className="flex-1 py-2.5 bg-secondary text-white rounded-xl font-bold active:scale-95 transition-transform flex items-center justify-center gap-2 shadow-sm text-xs"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    কার্টে যোগ করুন
                  </button>
                  <button 
                    onClick={() => { addToCart(selectedProduct); setActiveTab('cart'); setSelectedProduct(null); }}
                    className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold shadow-sm shadow-primary/30 active:scale-95 transition-transform flex items-center justify-center gap-2 text-xs"
                  >
                    <Package className="w-4 h-4" />
                    এখনই কিনুন
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
