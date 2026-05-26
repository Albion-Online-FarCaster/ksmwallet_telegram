import React, { useState, useEffect } from 'react';
import { 
  Home, Target, ArrowLeftRight, LayoutGrid, Menu, 
  Settings, ScanLine, Plus, Infinity as InfinityIcon, Award, ArrowRight,
  Flame, Droplets, Zap, ShieldCheck, Key, Gift, Database, RefreshCw, Copy, CheckCircle, AlertCircle
} from 'lucide-react';

// TypeScript declarations for Telegram WebApp SDK
declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initDataUnsafe?: {
          user?: {
            id: number;
            username?: string;
            first_name?: string;
            last_name?: string;
          }
        };
        ready: () => void;
        expand: () => void;
      }
    }
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);
  
  // User ID and Username (from Telegram WebApp SDK or mockup)
  const [telegramId, setTelegramId] = useState('web_tester');
  const [username, setUsername] = useState('Miner');

  // Backend Synced State
  const [ksmBalance, setKsmBalance] = useState(0.0);
  const [unclaimedKsm, setUnclaimedKsm] = useState(0.0);
  const [miningLevel, setMiningLevel] = useState(1);
  const [storageLevel, setStorageLevel] = useState(1);
  const [hourlyRate, setHourlyRate] = useState(0.05);
  const [capacity, setCapacity] = useState(0.2);
  const [miningUpgradeCost, setMiningUpgradeCost] = useState<number | null>(0.2);
  const [storageUpgradeCost, setStorageUpgradeCost] = useState<number | null>(0.15);

  // Simulation of other token assets
  const [nearBalance, setNearBalance] = useState(0.694);
  const [tonBalance, setTonBalance] = useState(12.400);

  // Popups & Toast state
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [transferTarget, setTransferTarget] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [swapAmount, setSwapAmount] = useState('');
  const [swapDirection, setSwapDirection] = useState<'KSM_TO_NEAR' | 'NEAR_TO_KSM'>('KSM_TO_NEAR');
  const [copiedText, setCopiedText] = useState(false);

  // Get User Details on Mount
  useEffect(() => {
    let tgId = 'web_tester';
    let tgUser = 'Miner';

    if (window.Telegram?.WebApp) {
      const webapp = window.Telegram.WebApp;
      webapp.ready();
      webapp.expand();

      const user = webapp.initDataUnsafe?.user;
      if (user) {
        tgId = user.id.toString();
        tgUser = user.username || user.first_name || `User_${user.id}`;
      }
    }

    setTelegramId(tgId);
    setUsername(tgUser);
    fetchUserState(tgId, tgUser);
  }, []);

  // Poll state occasionally to ensure database sync
  useEffect(() => {
    if (loading) return;
    const syncInterval = setInterval(() => {
      fetchUserState(telegramId, username, true);
    }, 15000); // Sync every 15 seconds

    return () => clearInterval(syncInterval);
  }, [loading, telegramId, username]);

  // Real-time Mining Simulator
  useEffect(() => {
    if (loading) return;

    const interval = setInterval(() => {
      setUnclaimedKsm(prev => {
        const ratePerSecond = hourlyRate / 3600;
        const nextValue = prev + ratePerSecond;
        return nextValue > capacity ? capacity : nextValue;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, hourlyRate, capacity]);

  // Helper for Toasts
  const triggerToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // API Call: Fetch or create user
  const fetchUserState = async (tgId: string, tgUser: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/user?telegramId=${tgId}&username=${encodeURIComponent(tgUser)}`);
      const data = await res.json();
      if (res.ok) {
        setKsmBalance(data.user.ksmBalance);
        setUnclaimedKsm(data.unclaimedKsm);
        setMiningLevel(data.user.miningLevel);
        setStorageLevel(data.user.storageLevel);
        setHourlyRate(data.hourlyRate);
        setCapacity(data.capacity);
        setMiningUpgradeCost(data.miningUpgradeCost);
        setStorageUpgradeCost(data.storageUpgradeCost);
      } else {
        console.error("Failed to load user state:", data.error);
      }
    } catch (err) {
      console.error("Error loading user state:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // API Call: Claim
  const handleClaim = async () => {
    try {
      const res = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegramId })
      });
      const data = await res.json();

      if (res.ok) {
        setKsmBalance(data.user.ksmBalance);
        setUnclaimedKsm(0.0);
        setHourlyRate(data.hourlyRate);
        setCapacity(data.capacity);
        triggerToast(`Claimed ${data.claimedAmount.toFixed(6)} KSM successfully! 🚀`);
      } else {
        triggerToast(data.error || "Claim failed", 'error');
      }
    } catch (err) {
      triggerToast("Network error. Try again.", 'error');
    }
  };

  // API Call: Upgrade
  const handleUpgrade = async (type: 'mining' | 'storage') => {
    try {
      const res = await fetch('/api/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegramId, type })
      });
      const data = await res.json();

      if (res.ok) {
        setKsmBalance(data.user.ksmBalance);
        setUnclaimedKsm(data.unclaimedKsm);
        setMiningLevel(data.user.miningLevel);
        setStorageLevel(data.user.storageLevel);
        setHourlyRate(data.hourlyRate);
        setCapacity(data.capacity);
        setMiningUpgradeCost(data.miningUpgradeCost);
        setStorageUpgradeCost(data.storageUpgradeCost);
        setActiveModal(null);
        triggerToast(`Upgraded ${type === 'mining' ? 'fireplace speed' : 'storage capacity'} successfully! 🎉`);
      } else {
        triggerToast(data.error || "Upgrade failed", 'error');
      }
    } catch (err) {
      triggerToast("Network error during upgrade.", 'error');
    }
  };

  // API Call: Faucet / Firedrop
  const handleClaimFiredrop = async () => {
    try {
      const res = await fetch('/api/firedrop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegramId })
      });
      const data = await res.json();

      if (res.ok) {
        setKsmBalance(data.user.ksmBalance);
        setActiveModal(null);
        triggerToast("Firedrop of +1.5 KSM claimed successfully! 🔥");
      } else {
        triggerToast(data.error || "Firedrop claim failed", 'error');
      }
    } catch (err) {
      triggerToast("Network error during Firedrop.", 'error');
    }
  };

  // Simulated Actions
  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(transferAmount);
    if (!transferTarget) {
      triggerToast("Please input a valid target address", 'error');
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      triggerToast("Please enter a valid transfer amount", 'error');
      return;
    }
    if (amount > ksmBalance) {
      triggerToast("Insufficient KSM balance", 'error');
      return;
    }

    setKsmBalance(prev => prev - amount);
    setActiveModal(null);
    setTransferAmount('');
    setTransferTarget('');
    triggerToast(`Successfully transferred ${amount.toFixed(4)} KSM to ${transferTarget.slice(0,6)}...! 📤`);
  };

  const handleSwap = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(swapAmount);
    if (isNaN(amount) || amount <= 0) {
      triggerToast("Please enter a valid amount", 'error');
      return;
    }

    if (swapDirection === 'KSM_TO_NEAR') {
      if (amount > ksmBalance) {
        triggerToast("Insufficient KSM balance", 'error');
        return;
      }
      const rate = 0.44; // 1 KSM = 0.44 NEAR
      const received = amount * rate;
      setKsmBalance(prev => prev - amount);
      setNearBalance(prev => prev + received);
      triggerToast(`Swapped ${amount} KSM for ${received.toFixed(4)} NEAR! 💱`);
    } else {
      if (amount > nearBalance) {
        triggerToast("Insufficient NEAR balance", 'error');
        return;
      }
      const rate = 2.27; // 1 NEAR = 2.27 KSM
      const received = amount * rate;
      setNearBalance(prev => prev - amount);
      setKsmBalance(prev => prev + received);
      triggerToast(`Swapped ${amount} NEAR for ${received.toFixed(4)} KSM! 💱`);
    }
    setSwapAmount('');
  };

  const copyAddressToClipboard = () => {
    const addr = `KSM_${telegramId}_MINE_NETLIFY`;
    navigator.clipboard.writeText(addr);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
    triggerToast("Address copied to clipboard! 📋");
  };

  // Render Views
  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center h-[60vh] space-y-3">
          <RefreshCw className="w-10 h-10 text-yellow-500 animate-spin" />
          <p className="text-gray-400 text-sm">Loading wallet status...</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <HomeView 
            username={username}
            ksmBalance={ksmBalance} 
            unclaimedKsm={unclaimedKsm} 
            capacity={capacity}
            hourlyRate={hourlyRate}
            nearBalance={nearBalance}
            tonBalance={tonBalance}
            onClaim={handleClaim}
            onOpenModal={(modal: string | null) => setActiveModal(modal)}
          />
        );
      case 'missions':
        return (
          <MissionsView 
            miningLevel={miningLevel}
            storageLevel={storageLevel}
            onOpenUpgrade={(modal: string | null) => setActiveModal(modal)}
          />
        );
      case 'swap':
        return (
          <SwapView 
            ksmBalance={ksmBalance}
            nearBalance={nearBalance}
            swapAmount={swapAmount}
            swapDirection={swapDirection}
            setSwapAmount={setSwapAmount}
            setSwapDirection={setSwapDirection}
            onSwap={handleSwap}
          />
        );
      case 'apps':
        return <AppsView />;
      case 'more':
        return <MoreView onOpenModal={(modal: string | null) => setActiveModal(modal)} />;
      default:
        return <div className="p-4 text-center">Section Not Found</div>;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden select-none">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2 px-4 py-3 rounded-xl shadow-2xl transition-all duration-300 border backdrop-blur-md ${
          toastMessage.type === 'success' 
            ? 'bg-green-500/20 border-green-500/50 text-green-200' 
            : 'bg-red-500/20 border-red-500/50 text-red-200'
        }`}>
          {toastMessage.type === 'success' ? <CheckCircle className="w-4 h-4 text-green-400" /> : <AlertCircle className="w-4 h-4 text-red-400" />}
          <span className="text-xs font-semibold">{toastMessage.text}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex justify-between items-center p-4 border-b border-gray-900 bg-[#161616]">
        <div className="flex items-center space-x-2">
          <Menu className="w-5 h-5 text-gray-400 cursor-pointer hover:text-white" />
          <span className="bg-yellow-600/10 border border-yellow-500/30 text-yellow-500 text-xs px-2.5 py-1 rounded-full font-bold flex items-center">
            <Flame className="w-3 h-3 mr-1 animate-pulse" /> KSM Wallet
          </span>
        </div>
        <div className="flex items-center space-x-3 text-gray-400">
          <ScanLine className="w-5 h-5 hover:text-white cursor-pointer" onClick={() => triggerToast("Scanner initialized! 🔍")} />
          <Settings className="w-5 h-5 hover:text-white cursor-pointer" onClick={() => triggerToast("Settings opened! ⚙️")} />
        </div>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto pb-24">
        {renderContent()}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#161616]/95 backdrop-blur-md border-t border-gray-900 flex justify-around items-center pb-safe pt-2 z-30">
        <NavItem icon={<Home />} label="Home" isActive={activeTab === 'home'} onClick={() => setActiveTab('home')} />
        <NavItem icon={<Target />} label="Boosters" isActive={activeTab === 'missions'} onClick={() => setActiveTab('missions')} />
        <NavItem icon={<ArrowLeftRight />} label="Swap" isActive={activeTab === 'swap'} onClick={() => setActiveTab('swap')} />
        <NavItem icon={<LayoutGrid />} label="Apps" isActive={activeTab === 'apps'} onClick={() => setActiveTab('apps')} />
        <NavItem icon={<Menu />} label="More" isActive={activeTab === 'more'} onClick={() => setActiveTab('more')} />
      </div>

      {/* --- MODALS & DIALOGS --- */}

      {/* Deposit Modal */}
      {activeModal === 'deposit' && (
        <Modal onClose={() => setActiveModal(null)} title="Deposit Assets">
          <div className="space-y-4 text-center p-2">
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 text-xs text-yellow-400 flex items-center justify-start space-x-3">
              <Flame className="w-5 h-5 shrink-0" />
              <p className="text-left font-medium leading-relaxed">Deposit KSM to your self-custodial mining wallet. Transfer will activate immediately.</p>
            </div>
            <div className="space-y-2">
              <p className="text-gray-400 text-xs text-left">Your Deposit Address</p>
              <div className="bg-[#242426] p-3 rounded-xl flex items-center justify-between border border-gray-800">
                <span className="font-mono text-xs text-gray-200 select-all truncate mr-2">
                  KSM_{telegramId}_MINE_NETLIFY
                </span>
                <button 
                  onClick={copyAddressToClipboard}
                  className="p-1.5 hover:bg-gray-700 rounded-lg text-yellow-500 transition-colors shrink-0"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="pt-2">
              <button 
                onClick={() => setActiveModal(null)}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-xl text-sm transition-colors shadow-lg"
              >
                Close Panel
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Transfer Modal */}
      {activeModal === 'transfer' && (
        <Modal onClose={() => setActiveModal(null)} title="Transfer KSM">
          <form onSubmit={handleTransfer} className="space-y-4 p-1">
            <div className="space-y-1.5">
              <label className="text-gray-400 text-xs font-semibold block">Destination Wallet</label>
              <input 
                type="text" 
                placeholder="Paste destination address..." 
                value={transferTarget}
                onChange={(e) => setTransferTarget(e.target.value)}
                className="w-full bg-[#242426] text-white border border-gray-800 focus:border-yellow-500 outline-none p-3 rounded-xl text-sm transition-colors font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <label className="text-gray-400 block">Amount to Transfer</label>
                <span className="text-yellow-500">Max: {ksmBalance.toFixed(5)} KSM</span>
              </div>
              <div className="relative">
                <input 
                  type="number" 
                  step="any"
                  placeholder="0.00" 
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full bg-[#242426] text-white border border-gray-800 focus:border-yellow-500 outline-none p-3 rounded-xl text-sm transition-colors"
                />
                <button 
                  type="button" 
                  onClick={() => setTransferAmount(ksmBalance.toString())}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-yellow-500 hover:text-yellow-400"
                >
                  MAX
                </button>
              </div>
            </div>
            <div className="pt-2">
              <button 
                type="submit"
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-xl text-sm transition-colors shadow-lg"
              >
                Transfer KSM
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Upgrade Fireplace Modal */}
      {activeModal === 'upgrade_mining' && (
        <Modal onClose={() => setActiveModal(null)} title="Neon Multi-fireplace">
          <div className="space-y-4 text-center p-1">
            <div className="text-5xl my-4">🔥</div>
            <p className="text-sm text-gray-300">
              Increase passive mining speed by upgrading your fireplace. Faster fireplaces yield more KSM per second.
            </p>
            
            <div className="bg-[#242426] p-4 rounded-xl border border-gray-800 flex justify-around text-center text-xs">
              <div>
                <p className="text-gray-400">Current Speed</p>
                <p className="text-lg font-bold text-white mt-1">L{miningLevel} ({hourlyRate.toFixed(2)} KSM/h)</p>
              </div>
              <div className="border-r border-gray-800"></div>
              <div>
                <p className="text-gray-400">Next Speed</p>
                {miningLevel < 6 ? (
                  <p className="text-lg font-bold text-yellow-500 mt-1">
                    L{miningLevel + 1}
                  </p>
                ) : (
                  <p className="text-lg font-bold text-green-500 mt-1">MAXED</p>
                )}
              </div>
            </div>

            {miningLevel < 6 ? (
              <div className="pt-2">
                <button 
                  onClick={() => handleUpgrade('mining')}
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-xl text-sm transition-colors shadow-lg flex justify-center items-center space-x-2"
                >
                  <span>Upgrade fireplace for {miningUpgradeCost} KSM</span>
                </button>
                <p className="text-[10px] text-gray-500 mt-2">Unclaimed mining will be automatically claimed upon upgrading</p>
              </div>
            ) : (
              <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-3 text-xs font-semibold">
                Your Neon Multi-fireplace is at maximum speed level 6! 🏆
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Upgrade Storage Modal */}
      {activeModal === 'upgrade_storage' && (
        <Modal onClose={() => setActiveModal(null)} title="Titanium Storage">
          <div className="space-y-4 text-center p-1">
            <div className="text-5xl my-4">📦</div>
            <p className="text-sm text-gray-300">
              Increase the fill time capacity of your storage. Upgraded storage allows you to claim less frequently.
            </p>
            
            <div className="bg-[#242426] p-4 rounded-xl border border-gray-800 flex justify-around text-center text-xs">
              <div>
                <p className="text-gray-400">Current Storage</p>
                <p className="text-lg font-bold text-white mt-1">L{storageLevel} ({capacity.toFixed(2)} KSM)</p>
              </div>
              <div className="border-r border-gray-800"></div>
              <div>
                <p className="text-gray-400">Next Storage</p>
                {storageLevel < 6 ? (
                  <p className="text-lg font-bold text-yellow-500 mt-1">
                    L{storageLevel + 1}
                  </p>
                ) : (
                  <p className="text-lg font-bold text-green-500 mt-1">MAXED</p>
                )}
              </div>
            </div>

            {storageLevel < 6 ? (
              <div className="pt-2">
                <button 
                  onClick={() => handleUpgrade('storage')}
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-xl text-sm transition-colors shadow-lg flex justify-center items-center space-x-2"
                >
                  <span>Upgrade storage for {storageUpgradeCost} KSM</span>
                </button>
                <p className="text-[10px] text-gray-500 mt-2">Unclaimed mining will be automatically claimed upon upgrading</p>
              </div>
            ) : (
              <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-3 text-xs font-semibold">
                Your Titanium Storage is at maximum size level 6! 🏆
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Firedrops (Faucet) Modal */}
      {activeModal === 'firedrops' && (
        <Modal onClose={() => setActiveModal(null)} title="Free Firedrops">
          <div className="space-y-4 text-center p-1">
            <div className="text-5xl my-4">🎁</div>
            <h4 className="font-bold text-base text-yellow-500">Claim Free test $KSM Firedrop!</h4>
            <p className="text-sm text-gray-300 leading-relaxed">
              We have embedded a serverless faucet for your demo! Claim a quick firedrop of **1.5 KSM** instantly to test storage and fireplace speed upgrades!
            </p>

            <div className="pt-2">
              <button 
                onClick={handleClaimFiredrop}
                className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-black font-bold py-3 rounded-xl text-sm transition-colors shadow-lg"
              >
                Claim +1.5 KSM Free
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Manage Private Keys Modal */}
      {activeModal === 'private_keys' && (
        <Modal onClose={() => setActiveModal(null)} title="Manage Private Keys">
          <div className="space-y-4 p-1">
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-xs flex items-start space-x-2">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>**DO NOT** share private keys with anyone. Anyone possessing your private keys can access your entire wallet funds.</p>
            </div>

            <div className="space-y-2">
              <p className="text-gray-400 text-xs">Self-Custodial Account Private Key</p>
              <div className="bg-[#242426] p-3.5 rounded-xl border border-gray-800 font-mono text-[10px] break-all select-all leading-normal text-yellow-500">
                {`4a4f89d380c102a921d7bcf05ef89${telegramId.slice(0,3)}ca2367ff0725a39cb25df1a2386927bf`}
              </div>
            </div>

            <div className="pt-2">
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(`4a4f89d380c102a921d7bcf05ef89${telegramId.slice(0,3)}ca2367ff0725a39cb25df1a2386927bf`);
                  triggerToast("Private Key copied to clipboard! 📋");
                }}
                className="w-full bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 rounded-xl text-sm transition-colors"
              >
                Copy Private Key
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// --- VIEWS ---

function HomeView({ username, ksmBalance, unclaimedKsm, capacity, hourlyRate, nearBalance, tonBalance, onClaim, onOpenModal }: any) {
  const fillPercentage = (unclaimedKsm / capacity) * 100;
  
  return (
    <div className="p-4 space-y-4">
      {/* Hello User Greeting */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h4 className="text-sm font-bold text-gray-400">Witaj,</h4>
          <h2 className="text-xl font-extrabold text-white">@{username}</h2>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Platform</p>
          <p className="text-xs font-semibold text-yellow-500">Netlify Cloud</p>
        </div>
      </div>

      {/* Total Balance Card */}
      <div className="bg-[#1c1c1e] rounded-2xl p-5 shadow-lg border border-gray-900">
        <p className="text-gray-400 text-xs">Estimated Combined Balance</p>
        <h1 className="text-3xl font-extrabold mt-1 tracking-tight">
          ${(ksmBalance * 1.20 + nearBalance * 2.70 + tonBalance * 5.12).toFixed(2)}
        </h1>
        
        <div className="flex justify-between mt-5">
          <ActionButton icon={<Plus />} label="Deposit" onClick={() => onOpenModal('deposit')} />
          <ActionButton icon={<InfinityIcon />} label="Perps" onClick={() => onOpenModal('perps')} />
          <ActionButton icon={<Award />} label="Earn" onClick={() => onOpenModal('earn')} />
          <ActionButton icon={<ArrowRight />} label="Transfer" onClick={() => onOpenModal('transfer')} />
        </div>
      </div>

      {/* Mining Dashboard Card */}
      <div className="bg-gradient-to-br from-[#2a2a2c] to-[#141415] rounded-2xl p-[1px] overflow-hidden relative border border-gray-900 shadow-xl">
        {/* Animated Background Effect */}
        <div className="absolute bottom-0 w-full h-1/2 bg-yellow-500/5 blur-2xl"></div>
        
        <div className="bg-[#1c1c1e]/90 backdrop-blur-sm rounded-2xl p-5 relative z-10">
          <div className="flex justify-between items-center mb-6">
            <div>
              <p className="text-xs text-gray-400 font-medium">Your $KSM Balance</p>
              <h2 className="text-2xl font-black flex items-center mt-1">
                <Flame className="w-5 h-5 text-yellow-500 mr-2 animate-pulse" />
                {ksmBalance.toFixed(5)}
              </h2>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">In passive storage</p>
              <p className="text-lg font-bold text-yellow-500 mt-1">{unclaimedKsm.toFixed(6)}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span className="flex items-center">
                <Database className="w-3.5 h-3.5 mr-1 text-gray-500" />
                Storage capacity ({capacity.toFixed(2)} KSM)
              </span>
              <span className="font-semibold text-yellow-500">{Math.min(fillPercentage, 100).toFixed(1)}%</span>
            </div>
            <div className="h-3 bg-gray-950 rounded-full overflow-hidden border border-gray-800 p-[1px]">
              <div 
                className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400 transition-all duration-1000 ease-linear rounded-full"
                style={{ width: `${Math.min(fillPercentage, 100)}%` }}
              ></div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-gray-500 pt-1">
              <span>Fireplace power: {hourlyRate.toFixed(2)} KSM/h</span>
              <span>{fillPercentage >= 100 ? "⚠️ Storage Full - Claim now!" : "Active mining..."}</span>
            </div>
            
            <button 
              onClick={onClaim}
              disabled={unclaimedKsm < 0.000001}
              className="w-full mt-4 bg-yellow-50 hover:bg-yellow-400 text-black font-bold py-3.5 rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:scale-100 disabled:bg-gray-800 disabled:text-gray-500"
            >
              Claim $KSM
            </button>
          </div>
        </div>
      </div>

      {/* Token List */}
      <div className="mt-4">
        <h3 className="text-sm font-bold text-gray-400 mb-3 px-1">Main Cryptocurrencies</h3>
        <div className="space-y-2.5">
          <TokenRow name="KSM" amount={ksmBalance.toFixed(4)} price="$1.20" change="+5.40%" icon={<Flame className="text-yellow-500 w-5 h-5"/>} />
          <TokenRow name="NEAR" amount={nearBalance.toFixed(4)} price="$2.70" change="+15.31%" icon={<Zap className="text-green-500 w-5 h-5"/>} />
          <TokenRow name="TON" amount={tonBalance.toFixed(4)} price="$5.12" change="-1.20%" icon={<Droplets className="text-blue-500 w-5 h-5"/>} />
        </div>
      </div>
    </div>
  );
}

function MissionsView({ miningLevel, storageLevel, onOpenUpgrade }: any) {
  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-bold">Boost your mining!</h2>
      <p className="text-gray-400 text-xs leading-relaxed">Upgrade your self-custodial storage and multi-fireplace system to increase passive mining speed and claim intervals.</p>
      
      <div className="space-y-3 pt-2">
        <div onClick={() => onOpenUpgrade('upgrade_storage')}>
          <MissionCard 
            title="Titanium Storage" 
            desc="Increase the fill time to claim less often"
            status={`Active • Level ${storageLevel}`}
            icon="📦"
          />
        </div>
        <div onClick={() => onOpenUpgrade('upgrade_mining')}>
          <MissionCard 
            title="Neon Multi-fireplace" 
            desc="Increase passive mining speed"
            status={`Active • Level ${miningLevel}`}
            icon="🔥"
          />
        </div>
        <MissionCard 
          title="Uranium Boxes" 
          desc="Boost mining speed by 1.5x, 2x, 3x times!"
          status="Coming soon"
          isPending
          icon="☢️"
        />
        <MissionCard 
          title="Invite 5 Friends" 
          desc="Get extra 20% from their mining"
          status="0/5 Invited"
          isPending
          icon="🤝"
        />
      </div>
    </div>
  );
}

function SwapView({ ksmBalance, nearBalance, swapAmount, swapDirection, setSwapAmount, setSwapDirection, onSwap }: any) {
  const isKsmToNear = swapDirection === 'KSM_TO_NEAR';
  
  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-bold mb-1">Swap & Bridge</h2>
      <p className="text-gray-400 text-xs">Trade instant cryptocurrency pairs directly on the Polkadot edge network.</p>

      <form onSubmit={onSwap} className="bg-[#1c1c1e] p-5 rounded-2xl border border-gray-900 space-y-4 mt-2">
        {/* From Token */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Pay With</span>
            <span>Balance: {isKsmToNear ? ksmBalance.toFixed(4) : nearBalance.toFixed(4)}</span>
          </div>
          <div className="bg-[#141415] p-3 rounded-xl border border-gray-800 flex justify-between items-center">
            <input 
              type="number" 
              step="any"
              placeholder="0.0"
              value={swapAmount}
              onChange={(e) => setSwapAmount(e.target.value)}
              className="bg-transparent text-white font-bold text-lg outline-none w-2/3"
            />
            <span className="font-bold text-sm bg-gray-800 px-3 py-1.5 rounded-lg flex items-center space-x-1">
              {isKsmToNear ? '🔥 KSM' : '⚡ NEAR'}
            </span>
          </div>
        </div>

        {/* Swap Switch Button */}
        <div className="flex justify-center -my-2">
          <button 
            type="button"
            onClick={() => setSwapDirection((prev: 'KSM_TO_NEAR' | 'NEAR_TO_KSM') => prev === 'KSM_TO_NEAR' ? 'NEAR_TO_KSM' : 'KSM_TO_NEAR')}
            className="bg-yellow-500 hover:bg-yellow-400 text-black p-2.5 rounded-full shadow-lg border-2 border-[#1c1c1e] active:rotate-180 transition-transform duration-300"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* To Token */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Receive</span>
            <span>Balance: {isKsmToNear ? nearBalance.toFixed(4) : ksmBalance.toFixed(4)}</span>
          </div>
          <div className="bg-[#141415] p-3 rounded-xl border border-gray-800 flex justify-between items-center">
            <div className="text-white font-bold text-lg">
              {swapAmount ? (parseFloat(swapAmount) * (isKsmToNear ? 0.44 : 2.27)).toFixed(4) : '0.0'}
            </div>
            <span className="font-bold text-sm bg-gray-800 px-3 py-1.5 rounded-lg">
              {isKsmToNear ? '⚡ NEAR' : '🔥 KSM'}
            </span>
          </div>
        </div>

        <div className="text-[10px] text-gray-500 flex justify-between px-1">
          <span>Slippage tolerance: 0.5%</span>
          <span>1 KSM = 0.44 NEAR</span>
        </div>

        <button 
          type="submit"
          className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3.5 rounded-xl text-sm transition-colors shadow-lg mt-2"
        >
          Confirm Swap Pair
        </button>
      </form>
    </div>
  );
}

function AppsView() {
  const categories = [
    { name: 'DEX Aggregators', icon: '💱', desc: 'Swap cross-chain tokens instantly' },
    { name: 'Stake & Lend Hub', icon: '🏦', desc: 'Secure passive returns' },
    { name: 'Web3 Socials', icon: '🌐', desc: 'Decentralized chat networks' },
    { name: 'NFT Galleries', icon: '🎨', desc: 'Collect limited digital art pieces' },
    { name: 'Developer Utilities', icon: '🛠️', desc: 'Deploy scripts on edge nodes' },
  ];

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-bold">Explore Apps</h2>
      <p className="text-gray-400 text-xs">Access decentralized protocols using our integrated browser engine.</p>
      
      <div className="grid grid-cols-1 gap-3 pt-2">
        {categories.map((cat, i) => (
          <div key={i} className="bg-[#1c1c1e] p-4 rounded-xl border border-gray-900 flex items-center justify-between hover:bg-[#252528] cursor-pointer transition-colors group">
            <div className="flex items-center space-x-3.5">
              <span className="text-2xl bg-gray-800/80 p-2.5 rounded-xl">{cat.icon}</span>
              <div className="text-left">
                <span className="font-bold text-sm block group-hover:text-yellow-500 transition-colors">{cat.name}</span>
                <span className="text-[10px] text-gray-500 block mt-0.5">{cat.desc}</span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-yellow-500 transition-colors" />
          </div>
        ))}
      </div>
    </div>
  );
}

function MoreView({ onOpenModal }: any) {
  return (
    <div className="p-4 space-y-4">
      <h2 className="text-2xl font-bold">More Options</h2>
      <p className="text-gray-400 text-xs">Manage approvals, gas, private credentials, and test drops.</p>
      
      <div className="bg-[#1c1c1e] rounded-2xl border border-gray-900 overflow-hidden mt-2">
        <div onClick={() => onOpenModal('firedrops')}>
          <MenuRow icon={<Gift className="text-red-500"/>} title="Firedrops (Free $KSM Faucet)" />
        </div>
        <div onClick={() => onOpenModal('private_keys')}>
          <MenuRow icon={<Key className="text-gray-400"/>} title="Manage PRIVATE keys" />
        </div>
        <MenuRow icon={<ShieldCheck className="text-green-500"/>} title="Contract Approvals" />
        <MenuRow icon={<Zap className="text-yellow-500"/>} title="Gas Refuel Network" />
        <MenuRow icon={<Database className="text-purple-500"/>} title="Solana Storage Provider" isLast />
      </div>
    </div>
  );
}

// --- REUSABLE COMPONENTS ---

function NavItem({ icon, label, isActive, onClick }: any) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center justify-center w-full py-1.5 transition-colors ${isActive ? 'text-yellow-500' : 'text-gray-500 hover:text-gray-300'}`}>
      {React.cloneElement(icon, { className: 'w-5.5 h-5.5 mb-1' })}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

function ActionButton({ icon, label, onClick }: any) {
  return (
    <div className="flex flex-col items-center cursor-pointer group" onClick={onClick}>
      <div className="w-11 h-11 bg-gray-800 hover:bg-yellow-500 hover:text-black rounded-full flex items-center justify-center mb-1.5 transition-all active:scale-95 border border-gray-800">
        {React.cloneElement(icon, { className: 'w-4.5 h-4.5 transition-colors group-hover:text-black' })}
      </div>
      <span className="text-[10px] text-gray-400 font-semibold group-hover:text-white transition-colors">{label}</span>
    </div>
  );
}

function TokenRow({ name, amount, price, change, icon }: any) {
  const isPositive = change.startsWith('+');
  return (
    <div className="flex items-center justify-between p-3.5 bg-[#1c1c1e] rounded-xl border border-gray-900 hover:bg-[#202022] transition-colors">
      <div className="flex items-center space-x-3.5">
        <div className="w-9 h-9 rounded-xl bg-gray-800/80 flex items-center justify-center">
          {icon}
        </div>
        <div className="text-left">
          <h4 className="font-bold text-sm text-white">{name}</h4>
          <p className="text-[10px] text-gray-500 mt-0.5">{price} • <span className={isPositive ? 'text-green-500' : 'text-red-500 font-semibold'}>{change}</span></p>
        </div>
      </div>
      <div className="text-right">
        <h4 className="font-bold text-sm text-white">{amount}</h4>
      </div>
    </div>
  );
}

function MissionCard({ title, desc, status, icon, isPending }: any) {
  return (
    <div className="bg-[#1c1c1e] p-4 rounded-xl border border-gray-900 flex items-center justify-between cursor-pointer hover:bg-[#252528] transition-colors group">
      <div className="flex items-center space-x-4">
        <div className="text-3xl bg-gray-950 p-2.5 rounded-xl border border-gray-800 shrink-0">{icon}</div>
        <div className="text-left">
          <h4 className="font-bold text-sm group-hover:text-yellow-500 transition-colors">{title}</h4>
          <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{desc}</p>
          <p className={`text-[10px] font-bold mt-2.5 ${isPending ? 'text-yellow-500' : 'text-gray-400'}`}>
            {isPending ? '🏆 ' : '✅ '}{status}
          </p>
        </div>
      </div>
      <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-yellow-500 transition-colors" />
    </div>
  );
}

function MenuRow({ icon, title, isLast }: any) {
  return (
    <div className={`flex items-center justify-between p-4 cursor-pointer hover:bg-[#242426] transition-all group ${!isLast ? 'border-b border-gray-900' : ''}`}>
      <div className="flex items-center space-x-3.5">
        <span className="transition-transform group-hover:scale-110 duration-200">{icon}</span>
        <span className="font-bold text-sm text-gray-200 group-hover:text-white transition-colors">{title}</span>
      </div>
      <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-white transition-colors" />
    </div>
  );
}

// Custom Modal Wrapper
function Modal({ children, onClose, title }: any) {
  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="bg-[#1c1c1e] w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border-t sm:border border-gray-900 p-6 relative z-10 animate-slide-up sm:animate-fade-in shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-black text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white font-bold p-1 rounded-lg text-sm bg-gray-800 hover:bg-gray-700 transition-colors">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
