import { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Heart, 
  Check, 
  RotateCcw, 
  Plus, 
  Volume2, 
  VolumeX, 
  Home, 
  ClipboardList, 
  ChefHat, 
  Truck, 
  CheckCircle, 
  TrendingUp, 
  User, 
  Coffee, 
  ArrowRight, 
  ChevronLeft, 
  X,
  Award,
  Milk,
  Baby
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Order, 
  OrderStatus, 
  CLASS_MEMBERS, 
  CATEGORIES, 
  DRINK_LIST, 
  DrinkInfo, 
  CategoryType 
} from './types';

// Importing generated images
import blueberryImg from './assets/images/blueberry_smoothie_1783408235746.jpg';
import tomatoImg from './assets/images/tomato_juice_1783408252210.jpg';

export default function App() {
  // TTS & Sound settings
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  // Screen routing state: 'home' | 'order' | 'kitchen'
  const [currentScreen, setCurrentScreen] = useState<'home' | 'order' | 'kitchen'>('home');

  // List of live orders fetched from the server
  const [orders, setOrders] = useState<Order[]>([]);
  const previousOrdersCountRef = useRef<number>(0);

  // Guide modal state
  const [showPlayGuide, setShowPlayGuide] = useState(false);

  // --- Order Wizard States ---
  const [orderStep, setOrderStep] = useState<number>(1); // 1: Category, 2: Name, 3: Drink & Details, 4: Complete
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | null>(null);
  const [selectedName, setSelectedName] = useState<string>('');
  const [selectedDrink, setSelectedDrink] = useState<'블루베리 스무디' | '토마토 주스' | null>(null);
  const [selectedCupType, setSelectedCupType] = useState<'pretty' | 'normal'>('normal');
  const [selectedStrawType, setSelectedStrawType] = useState<'thick' | 'thin' | 'none'>('none');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [newlyCreatedOrder, setNewlyCreatedOrder] = useState<Order | null>(null);

  // Custom Confirmation Dialog State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const resetWizard = () => {
    setOrderStep(1);
    setSelectedCategory(null);
    setSelectedName('');
    setSelectedDrink(null);
    setSelectedCupType('normal');
    setSelectedStrawType('none');
    setNewlyCreatedOrder(null);
  };

  // Confetti array for success screen
  const [confetti, setConfetti] = useState<{ id: number; left: number; delay: number; color: string; size: number }[]>([]);

  // Sound effects synthesizer
  const playSound = (type: 'click' | 'success' | 'cancel' | 'ding' | 'bell') => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (type === 'click') {
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } else if (type === 'cancel') {
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === 'ding') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } else if (type === 'bell') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
        osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.08); // C6
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'success') {
        osc.type = 'sine';
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
        osc.frequency.setValueAtTime(1046.50, now + 0.3); // C6
        osc.frequency.setValueAtTime(1318.51, now + 0.4); // E6
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.6);
        osc.start();
        osc.stop(now + 0.6);
      }
    } catch (e) {
      console.log('Audio error:', e);
    }
  };

  // TTS Readout voice assistant
  const speak = (text: string) => {
    if (!ttsEnabled) return;
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // Cancel current readouts
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ko-KR';
        utterance.rate = 1.05; // Friendly pace
        utterance.pitch = 1.3; // Cute kids' environment tone
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      console.error('TTS error:', e);
    }
  };

  // Helper to fetch orders from server
  const fetchOrders = async () => {
    try {
      const response = await fetch('/api/orders');
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    }
  };

  // Poll server for updates every 3 seconds to keep kitchen in sync
  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 3000);
    return () => clearInterval(interval);
  }, []);

  // Monitor order count and announce new orders via TTS + bell sound
  useEffect(() => {
    if (orders.length > previousOrdersCountRef.current) {
      const isFirstLoad = previousOrdersCountRef.current === 0;
      previousOrdersCountRef.current = orders.length;

      if (!isFirstLoad) {
        const latestOrder = orders[0]; // Server unshifts new orders to front
        playSound('bell');
        setTimeout(() => {
          speak(`띵동! 새로운 주문이에요. ${latestOrder.category} ${latestOrder.name}님이 ${latestOrder.drink}를 주문하셨습니다.`);
        }, 350);
      }
    } else {
      previousOrdersCountRef.current = orders.length;
    }
  }, [orders]);

  // Auto-redirect to home after 10 seconds when on order success screen
  useEffect(() => {
    if (currentScreen === 'order' && orderStep === 4) {
      const timer = setTimeout(() => {
        resetWizard();
        setCurrentScreen('home');
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [currentScreen, orderStep]);

  // Generate confetti elements
  const generateConfetti = () => {
    const colors = ['#f472b6', '#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#f87171'];
    const newConfetti = Array.from({ length: 60 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 12 + 6,
    }));
    setConfetti(newConfetti);
  };

  // Set default cup/straw recommendation based on drink selection
  useEffect(() => {
    if (selectedDrink === '블루베리 스무디') {
      setSelectedCupType('pretty');
      setSelectedStrawType('thick');
    } else if (selectedDrink === '토마토 주스') {
      setSelectedCupType('normal');
      setSelectedStrawType('thin');
    }
  }, [selectedDrink]);

  // Handle drink click on main screen
  const handleDrinkDetailClick = (drink: DrinkInfo) => {
    playSound('click');
    speak(`${drink.name}! 효능은 ${drink.benefits}`);
  };

  // Start Order Flow
  const startOrderFlow = () => {
    playSound('click');
    setOrderStep(1);
    setSelectedCategory(null);
    setSelectedName('');
    setSelectedDrink(null);
    setSelectedCupType('normal');
    setSelectedStrawType('none');
    setNewlyCreatedOrder(null);
    setCurrentScreen('order');
    speak('주문하기를 시작합니다! 먼저 우리 반 또는 선생님 버튼을 눌러주세요.');
  };

  // Wizard Step Navigation
  const selectCategory = (category: CategoryType) => {
    playSound('click');
    setSelectedCategory(category);
    setSelectedName('');
    setOrderStep(2);
    speak(`${category}를 선택하셨습니다. 이제 이름을 눌러주세요.`);
  };

  const selectName = (name: string) => {
    playSound('click');
    setSelectedName(name);
    setOrderStep(3);
    if (selectedCategory === '선생님') {
      speak(`${name} 선생님 반가워요! 어떤 맛있는 보물 음료를 드시고 싶나요?`);
    } else {
      speak(`${name} 어린이 반가워요! 어떤 맛있는 보물 음료를 먹고 싶나요?`);
    }
  };

  const submitOrder = async () => {
    if (!selectedCategory || !selectedName || !selectedDrink) return;
    playSound('click');
    setIsSubmittingOrder(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          name: selectedName,
          drink: selectedDrink,
          cupType: selectedCupType,
          strawType: selectedStrawType
        })
      });

      if (response.ok) {
        const data = await response.json();
        setNewlyCreatedOrder(data);
        playSound('success');
        generateConfetti();
        setOrderStep(4);
        
        const suffix = selectedCategory === '선생님' ? '선생님' : '어린이';
        const voiceMsg = `주문 완료! ${selectedName} ${suffix}님의 새콤달콤 ${selectedDrink} 주문이 주방으로 배달되었습니다! 맛있게 만들어서 배달해 드릴게요! 조금만 기다려주세요!`;
        speak(voiceMsg);
        
        // Redirection timer is now handled declaratively by useEffect
      }
    } catch (err) {
      console.error('Error submitting order:', err);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Update order status (Kitchen dashboard)
  const updateOrderStatus = async (id: string, currentStatus: OrderStatus) => {
    let nextStatus: OrderStatus = 'pending';
    if (currentStatus === 'pending') nextStatus = 'preparing';
    else if (currentStatus === 'preparing') nextStatus = 'delivering';
    else if (currentStatus === 'delivering') nextStatus = 'completed';
    else return;

    playSound('click');
    try {
      const response = await fetch(`/api/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });

      if (response.ok) {
        const updated = await response.json();
        fetchOrders();
        
        let msg = '';
        const suffix = updated.category === '선생님' ? '선생님' : '어린이';
        if (nextStatus === 'preparing') {
          msg = `${updated.name} ${suffix}님의 음료를 맛있게 만들기 시작했습니다!`;
        } else if (nextStatus === 'delivering') {
          msg = `${updated.name} ${suffix}님의 음료 만들기 끝! 배달 출발합니다! 띵동!`;
        } else if (nextStatus === 'completed') {
          msg = `${updated.name} ${suffix}님에게 건강 음료 배달이 완료되었습니다! 맛있게 드세요!`;
        }
        speak(msg);
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // Delete/Cancel Order (Kitchen dashboard)
  const deleteOrder = (id: string, name: string) => {
    playSound('cancel');
    const order = orders.find(o => o.id === id);
    const suffix = order && order.category === '선생님' ? '선생님' : '어린이';
    
    setConfirmModal({
      isOpen: true,
      title: '주문 삭제 🗑️',
      message: `${name} ${suffix}님의 주문을 삭제할까요?`,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/orders/${id}`, { method: 'DELETE' });
          if (response.ok) {
            fetchOrders();
            speak(`${name} ${suffix}님의 주문이 취소되었습니다.`);
          }
        } catch (err) {
          console.error('Error deleting order:', err);
        }
        setConfirmModal(null);
      }
    });
  };

  // Reset all orders
  const resetAllOrders = () => {
    playSound('cancel');
    setConfirmModal({
      isOpen: true,
      title: '모든 주문 지우기 ⚠️',
      message: '모든 주문 기록을 전부 지우고 새로 시작할까요?\n(이 작업은 취소할 수 없습니다)',
      onConfirm: async () => {
        try {
          const response = await fetch('/api/orders/reset', { method: 'POST' });
          if (response.ok) {
            fetchOrders();
            speak('모든 주문 기록이 깨끗하게 지워졌습니다. 배달 놀이를 새로 시작해요!');
          }
        } catch (err) {
          console.error('Error resetting orders:', err);
        }
        setConfirmModal(null);
      }
    });
  };

  // Get count stats
  const getStats = () => {
    const stats = { blueberry: 0, tomato: 0, total: 0 };
    orders.forEach(o => {
      stats.total++;
      if (o.drink === '블루베리 스무디') stats.blueberry++;
      else if (o.drink === '토마토 주스') stats.tomato++;
    });
    return stats;
  };

  const stats = getStats();

  return (
    <div className="min-h-screen bg-vibrant-bg text-vibrant-charcoal flex flex-col font-sans select-none pb-12">
      {/* Header Bar */}
      <header className="bg-vibrant-yellow border-b-4 border-vibrant-charcoal sticky top-0 z-40 px-6 py-4 shadow-md flex items-center justify-between">
        <div 
          onClick={() => { playSound('click'); resetWizard(); setCurrentScreen('home'); }}
          className="flex items-center gap-3 cursor-pointer hover:scale-105 transition-transform"
        >
          <span className="text-3xl md:text-4xl">🌱</span>
          <div>
            <h1 className="text-xl md:text-2xl font-jua text-vibrant-charcoal leading-tight">
              텃밭 보물 건강 음료 전문점
            </h1>
            <p className="text-xs md:text-sm text-vibrant-charcoal/80 font-sans tracking-tight">
              우리가 손수 기른 건강하고 시원한 천연 음료 주문판
            </p>
          </div>
        </div>

        {/* Floating Utility Controls (Child-friendly volume toggles) */}
        <div className="flex items-center gap-2">
          {/* Voice Assist Toggle */}
          <button
            onClick={() => {
              const nextVal = !ttsEnabled;
              setTtsEnabled(nextVal);
              playSound('click');
              if (nextVal) setTimeout(() => speak('안녕! 목소리 안내가 켜졌어!'), 100);
            }}
            className={`flex items-center justify-center p-2 rounded-full border-2 border-vibrant-charcoal transition-all cursor-pointer shadow-sm active:translate-y-0.5 ${
              ttsEnabled 
                ? 'bg-vibrant-green text-white' 
                : 'bg-white text-slate-400'
            }`}
            title="목소리 안내 켜기/끄기"
          >
            {ttsEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          {/* Home/Order/Kitchen quick router */}
          {currentScreen !== 'home' && (
            <button
              onClick={() => { playSound('click'); resetWizard(); setCurrentScreen('home'); }}
              className="flex items-center gap-1 bg-white hover:bg-sky-50 border-2 border-vibrant-charcoal text-sky-800 font-jua text-xs md:text-sm px-3.5 py-2 rounded-full transition-colors cursor-pointer shadow-sm active:translate-y-0.5"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">첫 화면</span>
            </button>
          )}

          {currentScreen !== 'kitchen' && (
            <button
              onClick={() => {
                playSound('click');
                resetWizard();
                setCurrentScreen('kitchen');
                speak('주방 확인판으로 이동합니다.');
              }}
              className="flex items-center gap-1.5 bg-vibrant-orange hover:bg-orange-600 border-2 border-vibrant-charcoal text-white font-jua text-xs md:text-sm px-4 py-2 rounded-full transition-all cursor-pointer shadow-md hover:scale-105 active:translate-y-0.5"
            >
              <ClipboardList className="w-4 h-4" />
              <span>전체주문 확인</span>
              {orders.filter(o => o.status !== 'completed').length > 0 && (
                <span className="bg-red-500 text-white text-xxs font-sans rounded-full w-5 h-5 flex items-center justify-center animate-bounce">
                  {orders.filter(o => o.status !== 'completed').length}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 flex-1 w-full flex flex-col">
        
        {/* --- SCREEN 1: HOME (MENU BOARD) --- */}
        {currentScreen === 'home' && (
          <div className="flex-1 flex flex-col gap-6">
            
            {/* Playful Welcome Banner */}
            <div className="bg-vibrant-orange text-white py-6 px-6 rounded-[32px] shadow-lg text-center relative overflow-hidden border-4 border-vibrant-charcoal">
              <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(#fff_20%,transparent_20%)] bg-[size:16px_16px]"></div>
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="relative z-10"
              >
                <div className="flex justify-center gap-2 mb-2">
                  <span className="text-3xl animate-bounce delay-100">🍓</span>
                  <span className="text-3xl animate-bounce delay-200">🌿</span>
                  <span className="text-3xl animate-bounce delay-300">🫐</span>
                  <span className="text-3xl animate-bounce delay-400">🍅</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-jua mb-2 drop-shadow-md">
                  텃밭 보물로 만든 건강 음료
                </h2>
                <p className="text-base md:text-lg font-sans max-w-2xl mx-auto drop-shadow-sm font-medium opacity-90">
                  유치원 텃밭에서 우리가 사랑으로 직접 기른 열매들로 만들었어요!
                  <br />새콤달콤 맛있는 보물 주스를 주문해보세요!
                </p>
              </motion.div>
            </div>

            {/* Side-by-Side Drinks Section (Everything visible at once!) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1">
              {DRINK_LIST.map((drink, idx) => {
                const imgSource = drink.id === 'blueberry' ? blueberryImg : tomatoImg;
                return (
                  <motion.div
                    key={drink.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: idx * 0.15 }}
                    className={`bg-white rounded-[32px] overflow-hidden border-4 border-vibrant-charcoal shadow-lg flex flex-col transition-all relative group`}
                  >
                    {/* Corner badge for Kids eye-catcher */}
                    <div className="absolute top-4 left-4 z-10 bg-vibrant-yellow px-4 py-1.5 rounded-full border-2 border-vibrant-charcoal flex items-center gap-1.5 shadow-sm">
                      <span className="text-lg">{drink.emoji}</span>
                      <span className="font-jua text-xs text-vibrant-charcoal">보물 음료 {idx + 1}호</span>
                    </div>

                    {/* Left/Right splitting in large screens: Top is image, bottom is details */}
                    <div className="relative h-80 md:h-[420px] w-full overflow-hidden bg-slate-100 flex items-center justify-center">
                      <img 
                        src={imgSource} 
                        alt={drink.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-6">
                        <div className="text-white">
                          <h3 className="text-3xl font-jua flex items-center gap-2 drop-shadow-md">
                            {drink.emoji} {drink.name}
                          </h3>
                        </div>
                      </div>
                    </div>

                    {/* Inner Content Area */}
                    <div className="p-6 flex-1 flex flex-col gap-6">
                      
                      {/* Efficacy (효능) - Prominent Box */}
                      <div 
                        onClick={() => handleDrinkDetailClick(drink)}
                        className={`p-4 rounded-2xl border-2 border-vibrant-charcoal cursor-pointer transition-all hover:scale-[1.02] shadow-sm ${
                          drink.id === 'blueberry' ? 'bg-purple-50/80 text-purple-950' : 'bg-red-50/80 text-red-950'
                        }`}
                      >
                        <h4 className="text-sm font-bold text-vibrant-charcoal/70 mb-1 flex items-center gap-1">
                          <Sparkles className={`w-4 h-4 ${drink.id === 'blueberry' ? 'text-purple-600' : 'text-red-600'}`} />
                          이 음료를 먹으면 몸이 어떻게 될까요? (효능)
                        </h4>
                        <p className={`text-lg font-jua ${drink.id === 'blueberry' ? 'text-purple-900' : 'text-red-900'}`}>
                          {drink.benefits}
                        </p>
                      </div>

                      {/* Ingredients laid out in a single horizontal row */}
                      <div className="bg-vibrant-yellow/10 p-5 rounded-2xl border-2 border-vibrant-charcoal flex flex-col gap-3">
                        <h4 className="font-jua text-base text-vibrant-charcoal flex items-center gap-1.5 justify-center">
                          🧺 {drink.name} 준비 재료
                        </h4>
                        <div className="flex flex-wrap gap-2 justify-center items-center">
                          {drink.ingredients.map((ing, i) => (
                            <span 
                              key={i} 
                              className="bg-white px-3.5 py-1.5 rounded-xl border-2 border-vibrant-charcoal text-xs md:text-sm text-vibrant-charcoal font-medium font-sans inline-block shadow-xxs"
                            >
                              📍 {ing}
                            </span>
                          ))}
                        </div>
                      </div>

                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Massive Call to Action buttons */}
            <div className="mt-4 flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                id="main_order_button"
                onClick={startOrderFlow}
                className="w-full sm:w-80 h-20 bg-vibrant-orange hover:bg-orange-600 text-white rounded-[32px] font-jua text-2xl shadow-lg border-4 border-vibrant-charcoal border-b-8 active:border-b-4 active:translate-y-1 transition-all flex items-center justify-center gap-3 cursor-pointer"
              >
                <span className="text-3xl animate-bounce">🥤</span>
                <span>건강 음료 주문하기</span>
              </button>
            </div>

          </div>
        )}


        {/* --- SCREEN 2: STEP-BY-STEP ORDER WIZARD --- */}
        {currentScreen === 'order' && (
          <div className="bg-white rounded-[32px] border-4 border-vibrant-charcoal p-6 md:p-8 shadow-xl max-w-4xl mx-auto w-full flex-1 flex flex-col">
            
            {/* Wizard Header / Navigation Back */}
            <div className="flex items-center justify-between border-b-2 border-slate-100 pb-4 mb-6">
              <button
                onClick={() => {
                  playSound('cancel');
                  if (orderStep > 1 && orderStep < 4) {
                    setOrderStep(prev => prev - 1);
                    speak('이전 단계로 돌아갑니다.');
                  } else {
                    setCurrentScreen('home');
                    speak('처음 화면으로 돌아갑니다.');
                  }
                }}
                className="flex items-center gap-1.5 bg-white border-2 border-vibrant-charcoal hover:bg-slate-50 text-vibrant-charcoal font-jua text-sm md:text-base px-3 py-1.5 rounded-full shadow-sm cursor-pointer active:translate-y-0.5"
              >
                <ChevronLeft className="w-5 h-5" />
                <span>뒤로 가기</span>
              </button>

              <h2 className="text-2xl font-jua text-vibrant-charcoal text-center flex items-center gap-2">
                📝 텃밭 음료 주문서 작성
              </h2>

              <span className="text-sm font-sans font-extrabold text-vibrant-charcoal/60">
                {orderStep < 4 ? `${orderStep} / 3 단계` : '완료 🎉'}
              </span>
            </div>

            {/* Visual Step Indicator Progress Bar */}
            {orderStep < 4 && (
              <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden mb-8 border-2 border-vibrant-charcoal">
                <div 
                  className="bg-vibrant-orange h-full rounded-full border-r-2 border-vibrant-charcoal transition-all duration-500"
                  style={{ width: `${(orderStep / 3) * 100}%` }}
                ></div>
              </div>
            )}

            {/* STEP 1: SELECT CATEGORY */}
            {orderStep === 1 && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-1 flex flex-col justify-center items-center"
              >
                <h3 className="text-2xl font-jua text-vibrant-charcoal mb-8 text-center">
                  어느 반인가요? 알맞은 반을 선택해 주세요! 🌱
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-2xl">
                  {/* Category Card: Yeolmae 1 */}
                  <button
                    onClick={() => selectCategory(CATEGORIES.YEOLMAE_1)}
                    className="h-36 bg-purple-50 hover:bg-purple-100 border-4 border-vibrant-charcoal text-purple-950 rounded-2xl flex flex-col items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all group cursor-pointer hover:scale-105"
                  >
                    <span className="text-4xl group-hover:animate-bounce">🍇</span>
                    <span className="font-jua text-xl">열매 1반</span>
                  </button>

                  {/* Category Card: Yeolmae 2 */}
                  <button
                    onClick={() => selectCategory(CATEGORIES.YEOLMAE_2)}
                    className="h-36 bg-emerald-50 hover:bg-emerald-100 border-4 border-vibrant-charcoal text-emerald-950 rounded-2xl flex flex-col items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all group cursor-pointer hover:scale-105"
                  >
                    <span className="text-4xl group-hover:animate-bounce">🍓</span>
                    <span className="font-jua text-xl">열매 2반</span>
                  </button>

                  {/* Category Card: Teachers */}
                  <button
                    onClick={() => selectCategory(CATEGORIES.TEACHER)}
                    className="h-36 bg-amber-50 hover:bg-amber-100 border-4 border-vibrant-charcoal text-amber-950 rounded-2xl flex flex-col items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all group cursor-pointer hover:scale-105"
                  >
                    <span className="text-4xl group-hover:animate-bounce">👩‍🏫</span>
                    <span className="font-jua text-xl">선생님</span>
                  </button>
                </div>

                <div className="mt-12 bg-amber-50 border-4 border-dashed border-amber-300 rounded-[24px] p-6 w-full max-w-2xl text-center shadow-xs">
                  <p className="text-vibrant-charcoal font-jua text-base md:text-lg leading-relaxed flex flex-col items-center gap-2">
                    <span className="flex items-center gap-2 text-xl">🛵 신나는 배달 주문 방법! 🏍️</span>
                    <span className="text-slate-600 font-sans font-bold text-sm">
                      카테고리 누르고, 이름 누르고, 블루베리 스무디, 토마토 주스 중에 하나 골라서 메뉴 주문 하면 맛있게 만들어서 배달해 드릴게요 조금만 기다려주세요!
                    </span>
                  </p>
                </div>
              </motion.div>
            )}

            {/* STEP 2: SELECT NAME */}
            {orderStep === 2 && selectedCategory && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-1 flex flex-col"
              >
                <div className="text-center mb-6">
                  <span className="inline-block bg-vibrant-yellow px-4 py-1.5 rounded-full text-vibrant-charcoal font-jua text-sm border-2 border-vibrant-charcoal mb-2 shadow-sm">
                    {selectedCategory}
                  </span>
                  <h3 className="text-2xl font-jua text-vibrant-charcoal">
                    이름을 찾아 콕! 눌러주세요 🌟
                  </h3>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 overflow-y-auto max-h-96 p-4 border-4 border-vibrant-charcoal rounded-[24px] bg-[#FFFBEB]/30">
                  {CLASS_MEMBERS[selectedCategory].map((name) => {
                    const isSelected = selectedName === name;
                    let colorClasses = 'bg-white border-2 border-vibrant-charcoal text-vibrant-charcoal hover:bg-slate-50';
                    
                    if (isSelected) {
                      colorClasses = selectedCategory === '열매1반' 
                        ? 'bg-purple-500 border-4 border-vibrant-charcoal text-white font-bold scale-105 shadow-md' 
                        : selectedCategory === '열매2반' 
                        ? 'bg-vibrant-green border-4 border-vibrant-charcoal text-white font-bold scale-105 shadow-md' 
                        : 'bg-amber-400 border-4 border-vibrant-charcoal text-vibrant-charcoal font-extrabold scale-105 shadow-md';
                    }

                    return (
                      <button
                        key={name}
                        onClick={() => selectName(name)}
                        className={`h-16 rounded-xl border shadow-xs transition-all flex items-center justify-center text-lg font-jua cursor-pointer ${colorClasses}`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* STEP 3: SELECT DRINK & CUSTOMIZATION */}
            {orderStep === 3 && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex-1 flex flex-col"
              >
                <div className="text-center mb-6">
                  <div className="flex justify-center items-center gap-2 mb-2">
                    <span className="inline-block bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-xs font-sans font-bold border border-purple-200">
                      {selectedCategory}
                    </span>
                    <span className="inline-block bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-sans font-bold border border-emerald-200">
                      {selectedName} {selectedCategory === '선생님' ? '선생님' : '어린이'}
                    </span>
                  </div>
                  <h3 className="text-2xl font-jua text-vibrant-charcoal">
                    어떤 건강 음료를 고를까요? 🥤
                  </h3>
                </div>

                <div className="overflow-y-auto max-h-[460px] p-2">
                  {/* Drink Selection */}
                  <div className="flex flex-col gap-4 max-w-2xl mx-auto w-full">
                    <h4 className="font-jua text-lg text-slate-700 flex items-center gap-1.5 justify-center">
                      🥤 맛있는 건강 음료 고르기
                    </h4>
                    <div className="grid grid-cols-1 gap-3">
                      {DRINK_LIST.map((drink) => {
                        const isSelected = selectedDrink === drink.name;
                        return (
                          <button
                            key={drink.id}
                            onClick={() => {
                              playSound('click');
                              setSelectedDrink(drink.name);
                              speak(`${drink.name}를 골랐어요!`);
                            }}
                            className={`p-4 rounded-2xl border-4 text-left transition-all flex items-center gap-4 cursor-pointer hover:scale-[1.01] ${
                              isSelected 
                                ? 'bg-[#FFFBEB] border-vibrant-orange shadow-md scale-[1.01]' 
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span className="text-4xl">{drink.emoji}</span>
                            <div className="flex-1">
                              <h5 className="font-jua text-xl text-slate-800">{drink.name}</h5>
                              <p className="text-xxs text-slate-500 font-sans mt-0.5">{drink.benefits}</p>
                            </div>
                            {isSelected && (
                              <div className="w-8 h-8 rounded-full bg-vibrant-orange text-white flex items-center justify-center border-2 border-vibrant-charcoal">
                                <Check className="w-5 h-5" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="mt-6 pt-4 border-t-2 border-slate-100 flex justify-end">
                  <button
                    disabled={!selectedDrink || isSubmittingOrder}
                    onClick={submitOrder}
                    className={`w-full md:w-64 h-14 rounded-2xl border-b-4 font-jua text-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      selectedDrink
                        ? 'bg-vibrant-orange hover:bg-orange-600 border-orange-700 text-white hover:scale-[1.02]'
                        : 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isSubmittingOrder ? (
                      <span>주문 전송 중... 🚀</span>
                    ) : (
                      <>
                        <span>주문 완료하기! 🚀</span>
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 4: ORDER SUCCESS SCREEN */}
            {orderStep === 4 && newlyCreatedOrder && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex-1 flex flex-col items-center justify-center text-center relative py-6"
              >
                {/* Confetti Explosion Canvas */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
                  {confetti.map((c) => (
                    <div
                      key={c.id}
                      className="absolute rounded-full animate-fall"
                      style={{
                        left: `${c.left}%`,
                        backgroundColor: c.color,
                        width: `${c.size}px`,
                        height: `${c.size}px`,
                        top: `-20px`,
                        animationDelay: `${c.delay}s`,
                        animationDuration: `${3 + Math.random() * 2}s`,
                        opacity: 0.7,
                      }}
                    />
                  ))}
                </div>

                {/* Big Success Check */}
                <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6 border-4 border-emerald-300 shadow-md">
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                  >
                    <CheckCircle className="w-16 h-16" />
                  </motion.div>
                </div>

                <h3 className="text-3xl font-jua text-slate-900 mb-2">
                  우와! 성공적으로 주문 완료! 🎉
                </h3>
                <div className="bg-emerald-50 border-4 border-dashed border-emerald-300 rounded-[24px] p-4 max-w-sm mb-6 shadow-xs">
                  <p className="text-emerald-950 font-jua text-base leading-relaxed flex flex-col items-center gap-2">
                    <span className="text-4xl animate-bounce">🛵💨</span>
                    <span>맛있게 만들어서 배달해 드릴게요!</span>
                    <span>조금만 기다려주세요 🏍️</span>
                  </p>
                </div>

                {/* Receipt Card */}
                <div className="bg-amber-50/50 border-4 border-dashed border-amber-200 rounded-3xl p-6 w-full max-w-sm mb-8 text-slate-700 shadow-xs relative">
                  <span className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-amber-200 text-amber-800 text-xxs font-sans font-extrabold px-3 py-1 rounded-full border border-amber-300">
                    건강음료 영수증
                  </span>

                  <div className="space-y-3.5 mt-2 font-jua text-lg">
                    <div className="flex justify-between border-b border-amber-200/50 pb-2">
                      <span className="text-slate-400 font-sans text-xs">받는 사람</span>
                      <span className="text-slate-800">
                        {newlyCreatedOrder.category === '선생님' 
                          ? `${newlyCreatedOrder.name} 선생님` 
                          : `${newlyCreatedOrder.category} ${newlyCreatedOrder.name} 어린이`}
                      </span>
                    </div>

                    <div className="flex justify-between border-b border-amber-200/50 pb-2">
                      <span className="text-slate-400 font-sans text-xs">주문 음료</span>
                      <span className="text-emerald-700 font-extrabold text-xl">
                        {newlyCreatedOrder.drink === '블루베리 스무디' ? '🫐 블루베리 스무디' : '🍅 토마토 주스'}
                      </span>
                    </div>

                    {newlyCreatedOrder.category !== '선생님' && (
                      <>
                        <div className="flex justify-between text-base">
                          <span className="text-slate-400 font-sans text-xs">예쁜 컵 여부</span>
                          <span>{newlyCreatedOrder.cupType === 'pretty' ? '🥤 예쁜 유리컵' : '🥛 일반 종이컵'}</span>
                        </div>

                        <div className="flex justify-between text-base">
                          <span className="text-slate-400 font-sans text-xs">빨대 종류</span>
                          <span>
                            {newlyCreatedOrder.strawType === 'thick' 
                              ? '🥤 굵은 빨대' 
                              : newlyCreatedOrder.strawType === 'thin' 
                              ? '🥢 얇은 빨대' 
                              : '🌱 빨대 없음'}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Return Home */}
                <button
                  onClick={() => { 
                    playSound('click'); 
                    resetWizard();
                    setCurrentScreen('home'); 
                  }}
                  className="w-full max-w-xs h-14 bg-amber-400 hover:bg-amber-500 border-b-4 border-amber-600 text-white rounded-2xl font-jua text-lg shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Home className="w-5 h-5" />
                  <span>처음 화면으로 돌아가기</span>
                </button>
                
                <span className="text-xxs text-slate-400 font-sans mt-3">
                  (10초 뒤에 자동으로 처음 화면으로 돌아갑니다)
                </span>
              </motion.div>
            )}

          </div>
        )}


        {/* --- SCREEN 3: KITCHEN & DELIVERY DASHBOARD --- */}
        {currentScreen === 'kitchen' && (
          <div className="flex-1 flex flex-col gap-6">
            
            {/* Control stats bar */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              {/* Stat Total */}
              <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 flex items-center gap-4 shadow-xs">
                <div className="w-12 h-12 bg-sky-100 text-sky-700 rounded-xl flex items-center justify-center">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-slate-400 font-bold text-xs">오늘 총 주문 수</h4>
                  <p className="text-2xl font-jua text-sky-800">{stats.total} 잔</p>
                </div>
              </div>

              {/* Stat Blueberry */}
              <div className="bg-white p-4 rounded-2xl border-2 border-purple-200 flex items-center gap-4 shadow-xs">
                <div className="w-12 h-12 bg-purple-100 text-purple-700 rounded-xl flex items-center justify-center text-2xl">
                  🫐
                </div>
                <div>
                  <h4 className="text-slate-400 font-bold text-xs">블루베리 스무디</h4>
                  <p className="text-2xl font-jua text-purple-800">{stats.blueberry} 잔</p>
                </div>
              </div>

              {/* Stat Tomato */}
              <div className="bg-white p-4 rounded-2xl border-2 border-red-200 flex items-center gap-4 shadow-xs">
                <div className="w-12 h-12 bg-red-100 text-red-700 rounded-xl flex items-center justify-center text-2xl">
                  🍅
                </div>
                <div>
                  <h4 className="text-slate-400 font-bold text-xs">토마토 주스</h4>
                  <p className="text-2xl font-jua text-red-800">{stats.tomato} 잔</p>
                </div>
              </div>

              {/* Reset/Admin Action */}
              <div className="bg-white p-3 rounded-2xl border-2 border-amber-200 flex flex-col justify-center items-stretch gap-2 shadow-xs">
                <button
                  onClick={resetAllOrders}
                  className="bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-800 text-xs font-jua py-2.5 px-3 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>주문판 완전히 비우기 (초기화)</span>
                </button>
              </div>

            </div>

            {/* Split dashboard grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
              
              {/* COLUMN A: 맛있게 제조 중 (Pending & Preparing) */}
              <div className="bg-white rounded-3xl border-4 border-slate-200 p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3 mb-4">
                  <h3 className="text-xl font-jua text-amber-700 flex items-center gap-2">
                    <ChefHat className="w-6 h-6 animate-bounce text-amber-500" />
                    <span>⏳ 맛있게 준비 중인 음료 ({orders.filter(o => o.status === 'pending' || o.status === 'preparing').length})</span>
                  </h3>
                  <span className="text-xxs font-sans font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                    실시간 새로고침 중 🔄
                  </span>
                </div>

                <div className="space-y-4 flex-1 overflow-y-auto max-h-[500px] pr-2">
                  {orders.filter(o => o.status === 'pending' || o.status === 'preparing').length === 0 ? (
                    <div className="h-48 flex flex-col justify-center items-center text-slate-400 border-2 border-dashed border-slate-100 rounded-2xl">
                      <span className="text-4xl mb-2">😴</span>
                      <p className="font-jua">들어온 주문이 없어요!</p>
                      <p className="text-xxs font-sans">음료를 주문하면 여기에 자동으로 보여요.</p>
                    </div>
                  ) : (
                    orders.filter(o => o.status === 'pending' || o.status === 'preparing').map((order) => {
                      const isPending = order.status === 'pending';
                      return (
                        <div 
                          key={order.id}
                          className={`p-4 rounded-2xl border-2 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                            isPending ? 'bg-amber-50/40 border-amber-200' : 'bg-emerald-50/40 border-emerald-200'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-3xl mt-1">
                              {order.drink === '블루베리 스무디' ? '🫐' : '🍅'}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`text-xxs font-sans font-bold px-2 py-0.5 rounded-full border ${
                                  order.category === '열매1반' 
                                    ? 'bg-purple-100 text-purple-800 border-purple-200' 
                                    : order.category === '열매2반'
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                    : 'bg-amber-100 text-amber-800 border-amber-200'
                                }`}>
                                  {order.category}
                                </span>
                                <span className="font-jua text-lg text-slate-800">
                                  {order.name} {order.category === '선생님' ? '선생님' : '어린이'}
                                </span>
                              </div>
                              <h4 className="font-jua text-xl text-slate-900 mt-1">
                                {order.drink}
                              </h4>
                              {order.category !== '선생님' && (
                                <div className="flex flex-wrap gap-2 mt-1.5 text-xs text-slate-500 font-sans">
                                  <span className="bg-white px-2 py-0.5 rounded border border-slate-200/60">
                                    컵: {order.cupType === 'pretty' ? '🥤 유리컵' : '🥛 종이컵'}
                                  </span>
                                  <span className="bg-white px-2 py-0.5 rounded border border-slate-200/60">
                                    빨대: {order.strawType === 'thick' ? '굵은 것' : order.strawType === 'thin' ? '얇은 것' : '없음'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex sm:flex-col gap-2 shrink-0">
                            <button
                              onClick={() => updateOrderStatus(order.id, order.status)}
                              className={`flex-1 h-12 sm:w-28 rounded-xl font-jua text-sm text-white shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                                isPending 
                                  ? 'bg-amber-400 hover:bg-amber-500' 
                                  : 'bg-emerald-500 hover:bg-emerald-600'
                              }`}
                            >
                              {isPending ? (
                                <>
                                  <span>🥣 만들기 시작</span>
                                </>
                              ) : (
                                <>
                                  <Truck className="w-4 h-4" />
                                  <span>배달 출발! 🛵</span>
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => deleteOrder(order.id, order.name)}
                              className="bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 w-12 sm:w-28 h-12 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
                              title="주문 취소"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>


              {/* COLUMN B: 신나는 배달 중 / 배달 완료 (Delivering & Completed) */}
              <div className="bg-white rounded-3xl border-4 border-slate-200 p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3 mb-4">
                  <h3 className="text-xl font-jua text-emerald-700 flex items-center gap-2">
                    <Truck className="w-6 h-6 animate-pulse text-emerald-500" />
                    <span>🛵 신나는 배달 중 / 완료 ({orders.filter(o => o.status === 'delivering' || o.status === 'completed').length})</span>
                  </h3>
                  <span className="text-xxs text-slate-400 font-sans font-bold">
                    배달완료는 초록 마크 🎉
                  </span>
                </div>

                <div className="space-y-4 flex-1 overflow-y-auto max-h-[500px] pr-2">
                  {orders.filter(o => o.status === 'delivering' || o.status === 'completed').length === 0 ? (
                    <div className="h-48 flex flex-col justify-center items-center text-slate-400 border-2 border-dashed border-slate-100 rounded-2xl">
                      <span className="text-4xl mb-2">📦</span>
                      <p className="font-jua">완료되거나 배달 중인 주스가 없어요!</p>
                      <p className="text-xxs font-sans">주스를 만들어 출발하면 여기에 나와요.</p>
                    </div>
                  ) : (
                    orders.filter(o => o.status === 'delivering' || o.status === 'completed').map((order) => {
                      const isDelivering = order.status === 'delivering';
                      return (
                        <div 
                          key={order.id}
                          className={`p-4 rounded-2xl border-2 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                            isDelivering ? 'bg-sky-50/40 border-sky-200 animate-pulse' : 'bg-slate-50/80 border-slate-200'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-3xl mt-1">
                              {order.drink === '블루베리 스무디' ? '🫐' : '🍅'}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`text-xxs font-sans font-bold px-2 py-0.5 rounded-full border ${
                                  order.category === '열매1반' 
                                    ? 'bg-purple-100 text-purple-800' 
                                    : order.category === '열매2반'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {order.category}
                                </span>
                                <span className="font-jua text-lg text-slate-800">
                                  {order.name} {order.category === '선생님' ? '선생님' : '어린이'}
                                </span>
                              </div>
                              <h4 className="font-jua text-xl text-slate-900 mt-1">
                                {order.drink}
                              </h4>
                              <p className="text-xxs text-slate-400 mt-1 font-sans">
                                상태: {isDelivering ? '🛵 배달 출발했어요' : '🎉 배달 도착 완료!'}
                              </p>
                            </div>
                          </div>

                          <div className="flex gap-2 shrink-0">
                            {isDelivering ? (
                              <button
                                onClick={() => updateOrderStatus(order.id, order.status)}
                                className="w-full sm:w-28 h-12 bg-sky-500 hover:bg-sky-600 text-white font-jua text-sm rounded-xl shadow-xs cursor-pointer transition-colors flex items-center justify-center gap-1"
                              >
                                <Check className="w-4 h-4" />
                                <span>배달 완료 🎉</span>
                              </button>
                            ) : (
                              <div className="bg-emerald-100 border border-emerald-300 text-emerald-800 font-jua text-sm px-4 h-12 rounded-xl flex items-center justify-center gap-1">
                                <Award className="w-4 h-4" />
                                <span>배달 끝!</span>
                              </div>
                            )}

                            <button
                              onClick={() => deleteOrder(order.id, order.name)}
                              className="bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 w-12 h-12 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
                              title="삭제"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

      </main>

      {/* Confetti styles injector */}
      <style>{`
        @keyframes fall {
          0% {
            transform: translateY(-20px) rotate(0deg);
          }
          100% {
            transform: translateY(100vh) rotate(360deg);
          }
        }
        .animate-fall {
          animation-name: fall;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
        }
        .text-xxs {
          font-size: 0.65rem;
        }
      `}</style>

      {/* Custom Confirmation Dialog */}
      <AnimatePresence>
        {confirmModal && confirmModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl border-4 border-vibrant-charcoal p-6 max-w-sm w-full shadow-2xl text-center animate-pulse-once"
            >
              <div className="text-4xl mb-3">❓</div>
              <h3 className="text-xl font-jua text-vibrant-charcoal mb-2 font-bold">
                {confirmModal.title}
              </h3>
              <p className="text-sm font-sans text-slate-600 mb-6 whitespace-pre-line leading-relaxed">
                {confirmModal.message}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => {
                    playSound('click');
                    setConfirmModal(null);
                  }}
                  className="px-5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 font-jua text-sm transition-all cursor-pointer"
                >
                  아니오 (취소)
                </button>
                <button
                  onClick={() => {
                    playSound('click');
                    confirmModal.onConfirm();
                  }}
                  className="px-5 py-2.5 rounded-xl border-2 border-vibrant-charcoal bg-vibrant-orange hover:bg-orange-600 text-white font-jua text-sm transition-all shadow-sm cursor-pointer"
                >
                  네, 할래요!
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
