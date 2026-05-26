import React, { useState, useEffect } from 'react';
import { 
  Home, Target, ArrowLeftRight, LayoutGrid, Menu, 
  Settings, ScanLine, Plus, Infinity, Award, ArrowRight,
  Flame, Droplets, Zap, ShieldCheck, Key, Gift, Database
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  
  // Symulacja kopania (Mining)
  const [ksmBalance, setKsmBalance] = useState(0);
  const [unclaimedKsm, setUnclaimedKsm] = useState(0.000000);
  const miningRatePerHour = 0.05; // 0.05 KSM na godzinę
  const miningRatePerSecond = miningRatePerHour / 3600;
  const storageCapacity = 0.2; // Max KSM w magazynie zanim trzeba odebrać

  useEffect(() => {
    const interval = setInterval(() => {
      setUnclaimedKsm(prev => {
        const nextValue = prev + miningRatePerSecond;
        return nextValue > storageCapacity ? storageCapacity : nextValue;
      });
    }, 1000); // Aktualizacja co sekundę

    return () => clearInterval(interval);
  }, []);

  const handleClaim = () => {
    setKsmBalance(prev => prev + unclaimedKsm);
    setUnclaimedKsm(0);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView 
          ksmBalance={ksmBalance} 
          unclaimedKsm={unclaimedKsm} 
          capacity={storageCapacity}
          onClaim={handleClaim}
        />;
      case 'missions':
        return <MissionsView />;
      case 'swap':
        return <SwapView />;
      case 'apps':
        return <AppsView />;
      case 'more':
        return <MoreView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden">
      {/* Top Header */}
      <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-[#161616]">
        <div className="flex items-center space-x-2">
          <Menu className="w-5 h-5 text-gray-400" />
          <span className="bg-yellow-600/20 text-yellow-500 text-xs px-2 py-1 rounded-full font-bold flex items-center">
            <Flame className="w-3 h-3 mr-1" /> KSM
          </span>
        </div>
        <div className="flex items-center space-x-3 text-gray-400">
          <ScanLine className="w-5 h-5" />
          <Settings className="w-5 h-5" />
        </div>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto pb-20">
        {renderContent()}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 w-full bg-[#161616] border-t border-gray-800 flex justify-around items-center pb-safe pt-2">
        <NavItem icon={<Home />} label="Home" isActive={activeTab === 'home'} onClick={() => setActiveTab('home')} />
        <NavItem icon={<Target />} label="Missions" isActive={activeTab === 'missions'} onClick={() => setActiveTab('missions')} />
        <NavItem icon={<ArrowLeftRight />} label="Swap" isActive={activeTab === 'swap'} onClick={() => setActiveTab('swap')} />
        <NavItem icon={<LayoutGrid />} label="Apps" isActive={activeTab === 'apps'} onClick={() => setActiveTab('apps')} />
        <NavItem icon={<Menu />} label="More" isActive={activeTab === 'more'} onClick={() => setActiveTab('more')} />
      </div>
    </div>
  );
}

// --- VIEWS ---

function HomeView({ ksmBalance, unclaimedKsm, capacity, onClaim }) {
  const fillPercentage = (unclaimedKsm / capacity) * 100;
  
  return (
    <div className="p-4 space-y-4">
      {/* Total Balance Card */}
      <div className="bg-[#1c1c1e] rounded-2xl p-4 shadow-lg border border-gray-800">
        <p className="text-gray-400 text-sm">Total Balance</p>
        <h1 className="text-4xl font-extrabold mt-1 tracking-tight">$2.19</h1>
        
        <div className="flex justify-between mt-6">
          <ActionButton icon={<Plus />} label="Deposit" />
          <ActionButton icon={<Infinity />} label="Perps" />
          <ActionButton icon={<Award />} label="Earn" />
          <ActionButton icon={<ArrowRight />} label="Transfer" />
        </div>
      </div>

      {/* Mining Dashboard Card */}
      <div className="bg-gradient-to-br from-[#2a2a2c] to-[#1a1a1c] rounded-2xl p-1 overflow-hidden relative border border-gray-800">
        {/* Animated Background Effect */}
        <div className="absolute bottom-0 w-full h-1/2 bg-yellow-500/10 blur-2xl"></div>
        
        <div className="bg-[#1c1c1e]/90 backdrop-blur-sm rounded-xl p-5 relative z-10">
          <div className="flex justify-between items-center mb-6">
            <div>
              <p className="text-sm text-gray-400 font-medium">KSM Balance</p>
              <h2 className="text-2xl font-bold flex items-center">
                <Flame className="w-5 h-5 text-yellow-500 mr-2" />
                {ksmBalance.toFixed(4)}
              </h2>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">In storage</p>
              <p className="text-lg font-bold text-yellow-500">{unclaimedKsm.toFixed(6)}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Storage Fill</span>
              <span>{fillPercentage.toFixed(1)}%</span>
            </div>
            <div className="h-3 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
              <div 
                className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400 transition-all duration-1000 ease-linear"
                style={{ width: `${Math.min(fillPercentage, 100)}%` }}
              ></div>
            </div>
            
            <button 
              onClick={onClaim}
              disabled={unclaimedKsm < 0.0001}
              className="w-full mt-4 bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Claim $KSM
            </button>
          </div>
        </div>
      </div>

      {/* Token List */}
      <div className="mt-6">
        <h3 className="text-lg font-bold mb-3 px-1">Assets</h3>
        <div className="space-y-3">
          <TokenRow name="KSM" amount={ksmBalance.toFixed(4)} price="$1.20" change="+5.4%" icon={<Flame className="text-yellow-500 w-5 h-5"/>} />
          <TokenRow name="NEAR" amount="0.694" price="$2.70" change="+15.31%" icon={<Zap className="text-green-500 w-5 h-5"/>} />
          <TokenRow name="TON" amount="12.4" price="$5.12" change="-1.2%" icon={<Droplets className="text-blue-500 w-5 h-5"/>} />
        </div>
      </div>
    </div>
  );
}

function MissionsView() {
  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Boost your mining!</h2>
      <p className="text-gray-400 text-sm mb-6">Complete missions to upgrade your storage and mining speed.</p>
      
      <div className="space-y-4">
        <MissionCard 
          title="Titanium Storage" 
          desc="Increase the fill time to claim less often"
          status="Completed • L6"
          icon="📦"
        />
        <MissionCard 
          title="Neon Multi-fireplace" 
          desc="Increase passive mining speed"
          status="Completed • L6"
          icon="🔥"
        />
        <MissionCard 
          title="Uranium Boxes" 
          desc="Boost mining speed by 1.5x, 2x, 3x times!"
          status="Mission • L5"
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

function SwapView() {
  return (
    <div className="p-4 flex flex-col items-center justify-center h-[70vh]">
      <ArrowLeftRight className="w-16 h-16 text-gray-600 mb-4" />
      <h2 className="text-xl font-bold">Swap & Bridge</h2>
      <p className="text-gray-400 text-center mt-2">Wymiana tokenów będzie dostępna wkrótce.</p>
    </div>
  );
}

function AppsView() {
  const categories = [
    { name: 'DEX', icon: '💱' },
    { name: 'Stake & Lend', icon: '🏦' },
    { name: 'Social', icon: '🌐' },
    { name: 'NFT', icon: '🎨' },
    { name: 'Utilities', icon: '🛠️' },
  ];

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-6">Explore Apps</h2>
      <div className="grid grid-cols-2 gap-4">
        {categories.map((cat, i) => (
          <div key={i} className="bg-[#1c1c1e] p-4 rounded-xl border border-gray-800 flex flex-col items-center justify-center text-center hover:bg-[#252528] cursor-pointer transition-colors">
            <span className="text-3xl mb-2">{cat.icon}</span>
            <span className="font-semibold text-sm">{cat.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MoreView() {
  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-6">Menu</h2>
      <div className="bg-[#1c1c1e] rounded-2xl border border-gray-800 overflow-hidden">
        <MenuRow icon={<ShieldCheck className="text-green-500"/>} title="Approvals" />
        <MenuRow icon={<Gift className="text-red-500"/>} title="Firedrops" />
        <MenuRow icon={<Zap className="text-yellow-500"/>} title="Gas Refuel" />
        <MenuRow icon={<Database className="text-purple-500"/>} title="Solana Storage" />
        <MenuRow icon={<Key className="text-gray-400"/>} title="Manage PRIVATE keys" isLast />
      </div>
    </div>
  );
}

// --- COMPONENTS ---

function NavItem({ icon, label, isActive, onClick }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center justify-center w-full py-2 ${isActive ? 'text-yellow-500' : 'text-gray-500 hover:text-gray-300'}`}>
      {React.cloneElement(icon, { className: 'w-6 h-6 mb-1' })}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

function ActionButton({ icon, label }) {
  return (
    <div className="flex flex-col items-center cursor-pointer">
      <div className="w-12 h-12 bg-gray-800 hover:bg-gray-700 rounded-full flex items-center justify-center mb-2 transition-colors">
        {React.cloneElement(icon, { className: 'w-5 h-5 text-white' })}
      </div>
      <span className="text-xs text-gray-300">{label}</span>
    </div>
  );
}

function TokenRow({ name, amount, price, change, icon }) {
  const isPositive = change.startsWith('+');
  return (
    <div className="flex items-center justify-between p-3 bg-[#1c1c1e] rounded-xl border border-gray-800">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center">
          {icon}
        </div>
        <div>
          <h4 className="font-bold text-sm">{name}</h4>
          <p className="text-xs text-gray-400">{price} • <span className={isPositive ? 'text-green-500' : 'text-red-500'}>{change}</span></p>
        </div>
      </div>
      <div className="text-right">
        <h4 className="font-bold text-sm">{amount}</h4>
      </div>
    </div>
  );
}

function MissionCard({ title, desc, status, icon, isPending }) {
  return (
    <div className="bg-[#1c1c1e] p-4 rounded-xl border border-gray-800 flex items-center space-x-4 cursor-pointer hover:bg-[#252528] transition-colors">
      <div className="text-4xl bg-gray-800 p-2 rounded-lg">{icon}</div>
      <div className="flex-1">
        <h4 className="font-bold text-sm">{title}</h4>
        <p className="text-xs text-gray-400 mt-1">{desc}</p>
        <p className={`text-xs font-semibold mt-2 ${isPending ? 'text-yellow-500' : 'text-gray-500'}`}>
          {isPending ? '🏆 ' : '✅ '}{status}
        </p>
      </div>
      <ArrowRight className="w-5 h-5 text-gray-600" />
    </div>
  );
}

function MenuRow({ icon, title, isLast }) {
  return (
    <div className={`flex items-center justify-between p-4 cursor-pointer hover:bg-gray-800 transition-colors ${!isLast ? 'border-b border-gray-800' : ''}`}>
      <div className="flex items-center space-x-3">
        {icon}
        <span className="font-semibold text-sm">{title}</span>
      </div>
      <ArrowRight className="w-4 h-4 text-gray-500" />
    </div>
  );
}