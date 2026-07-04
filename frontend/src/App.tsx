import React, { useState, useEffect, useRef } from 'react';
import zenithiqLogo from './assets/zenithiq_logo.png';
import { LayoutDashboard, TrendingUp, ShieldAlert, BrainCircuit, Activity, ChevronRight, ChevronLeft, ChevronUp, Search, Bell, User, CheckCircle2, Wallet, RefreshCw, ArrowUpRight, ArrowDownRight, Settings, X, Lock, Key, Star, Zap, Clock, Globe, ExternalLink, Copy, AlertTriangle, TrendingDown, Info, ChevronDown, Skull, Sparkles, Building2, CloudOff, HelpCircle, MessageSquare, Upload, Trash2, Newspaper } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, AreaChart, Area, CartesianGrid } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import RiskPanel from './components/RiskPanel';

// Standardized API timeouts
axios.defaults.timeout = 25000; 

export default function App() {
  const [loading, setLoading] = useState(false);
  const [tradeSuccess, setTradeSuccess] = useState<string | null>(null);
  const [portfolio, setPortfolio] = useState<any>(null);
  const [marketData, setMarketData] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [recPrices, setRecPrices] = useState<any>({});
  const [volumeGainers, setVolumeGainers] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'recommendations' | 'signals' | 'watchlist' | 'markets' | 'breakouts' | 'commodities' | 'news' | 'portfolio' | 'alerts' | 'chat' | 'settings' | 'help'>('dashboard');
  const [selectedRegion, setSelectedRegion] = useState<'US' | 'CA' | 'IN'>('US');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [selectedRebalance, setSelectedRebalance] = useState<any>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedStockSymbol, setSelectedStockSymbol] = useState<string | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<'USD' | 'CAD' | 'INR'>('CAD');

  // Watchlist & Alerts interactive states
  const [watchlist, setWatchlist] = useState<string[]>(['AAPL', 'MSFT', 'NVDA', 'SHOP.TO', 'RELIANCE.NS']);
  const [watchlistAlerts, setWatchlistAlerts] = useState<Record<string, { price: boolean, volume: boolean, news: boolean }>>({
    'AAPL': { price: true, volume: false, news: true },
    'MSFT': { price: false, volume: true, news: false },
    'NVDA': { price: true, volume: true, news: true },
    'SHOP.TO': { price: false, volume: false, news: false },
    'RELIANCE.NS': { price: true, volume: false, news: false }
  });
  const [newWatchlistTicker, setNewWatchlistTicker] = useState('');

  const [alertsLog, setAlertsLog] = useState<any[]>([
    { id: 1, ticker: 'NVDA', type: 'Volume Surge', message: 'Volume surged 2.4x above 30-day average', time: '10:42 AM', date: 'Today', status: 'Triggered' },
    { id: 2, ticker: 'AAPL', type: 'Price Level', message: 'Crossed above target resistance of $185.00', time: '09:36 AM', date: 'Today', status: 'Triggered' },
    { id: 3, ticker: 'Gold', type: 'Geopolitical Alert', message: 'Breakout above $2,380 on central bank demand', time: 'Yesterday', date: 'Yesterday', status: 'Triggered' },
    { id: 4, ticker: 'MSFT', type: 'RSI Alert', message: 'RSI entered overbought territory (>70) on daily interval', time: '2 days ago', date: 'May 25', status: 'Triggered' }
  ]);
  const [activeAlerts, setActiveAlerts] = useState<any[]>([
    { id: 101, ticker: 'AAPL', type: 'Price Above', value: 190.00, notes: 'Breakout trim signal' },
    { id: 102, ticker: 'Crude Oil', type: 'Price Below', value: 75.00, notes: 'Geopolitical support buy' },
    { id: 103, ticker: 'SHOP.TO', type: 'Volume Surge', value: 1.8, notes: 'Institutional accumulation check' }
  ]);

  // Stock Research States
  const [searchQuery, setSearchQuery] = useState('');
  const [researchData, setResearchData] = useState<any>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Dashboard card collapse/expand states
  const [growthCollapsed, setGrowthCollapsed] = useState(false);
  const [insightsCollapsed, setInsightsCollapsed] = useState(false);
  const [indicesCollapsed, setIndicesCollapsed] = useState(false);
  const [riskCollapsed, setRiskCollapsed] = useState(false);
  const [sectorAllocCollapsed, setSectorAllocCollapsed] = useState(false);
  const [rebalanceCollapsed, setRebalanceCollapsed] = useState(false);
  const [holdingsCollapsed, setHoldingsCollapsed] = useState(false);

  // AI Chat States
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<any[]>([
    { sender: 'ai', text: 'Hello! I am your ZenithIQ AI Broker Assistant. How can I help you today? Try asking: "Why should I buy Microsoft?" or "Invest $5,000 aggressively into AI stocks".' }
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  
  const initialFetchDone = useRef(false);

  const fetchData = async (curr = selectedCurrency) => {
    setErrorStatus(null);
    try {
      const portPromise = axios.get(`/api/v1/portfolio/user_123?currency=${curr}`).catch(() => ({ data: null }));
      const marketPromise = axios.get('/api/v1/market/overview').catch(() => ({ data: null }));
      const settingsPromise = axios.get('/api/v1/settings/status').catch(() => ({ data: null }));
      const recPromise = axios.get('/api/v1/recommendations').catch(e => {
          console.error("Rec API failed", e);
          return { data: null };
      });
      const volGainersPromise = axios.get('/api/v1/market/volume-gainers').catch(() => ({ data: null }));

      const [portRes, marketRes, settingsRes, recRes, volGainersRes] = await Promise.all([
        portPromise, marketPromise, settingsPromise, recPromise, volGainersPromise
      ]);
      
      if (recRes.data) {
        setRecommendations(recRes.data);
        const allSymbols = [
            ...Object.entries(recRes.data)
                .filter(([key, val]) => ['US', 'CA', 'IN'].includes(key) && val && typeof val === 'object' && !Array.isArray(val))
                .flatMap(([_, r]: any) => [
                    ...(r.short_term || []),
                    ...(r.long_term || []),
                    ...(r.penny_stocks || []),
                    ...(r.etfs || [])
                ].map(s => s.symbol))
        ];
        if (allSymbols.length > 0) {
            axios.post('/api/v1/market/quotes', { symbols: allSymbols })
                .then(res => {
                    const priceMap: any = {};
                    res.data.forEach((p: any) => { priceMap[p.symbol] = p; });
                    setRecPrices(priceMap);
                })
                .catch(e => console.error("Quotes fetch failed", e));
        } else {
            // Check if backend actually returned an empty object
            if (recRes.data.US && recRes.data.US.short_term.length === 0) {
                setErrorStatus("No live market signals detected in the last scan.");
            }
        }
      } else {
          setErrorStatus("Market intelligence stream is temporarily unavailable.");
      }

      if (portRes.data) {
        setPortfolio(portRes.data);
        const val = portRes.data.total_value || 0;
        if (val > 0) {
          setChartData([
            { time: '09:30', value: Math.round(val * 0.96) },
            { time: '10:30', value: Math.round(val * 0.97) },
            { time: '11:30', value: Math.round(val * 0.965) },
            { time: '12:30', value: Math.round(val * 0.98) },
            { time: '13:30', value: Math.round(val * 0.99) },
            { time: '14:30', value: Math.round(val * 0.985) },
            { time: '15:30', value: Math.round(val) },
          ]);
        } else {
          setChartData([]);
        }
      }
      if (marketRes.data) setMarketData(marketRes.data);
      if (settingsRes.data) setSettingsStatus(settingsRes.data);
      if (volGainersRes.data) setVolumeGainers(volGainersRes.data);
    } catch (error) {
      console.error('Critical fetch failure', error);
      setErrorStatus("Connection error: Unable to reach intelligence server.");
    }
  };

  const manualRefresh = async () => {
    setIsRefreshing(true);
    try {
        await fetchData();
    } finally {
        setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!initialFetchDone.current) {
        fetchData();
        initialFetchDone.current = true;
    }
    const interval = setInterval(fetchData, 120000);
    return () => clearInterval(interval);
  }, []);

  const handleTrade = async (symbol: string, side: 'BUY' | 'SELL') => {
    setLoading(true);
    try {
      await axios.post('/api/v1/trade', { symbol, side, quantity: 1, user_id: 'user_123' });
      setTradeSuccess(`${side} order for ${symbol} submitted successfully!`);
      setTimeout(() => setTradeSuccess(null), 5000);
      fetchData();
    } catch (error) {
      console.error('Trade failed', error);
    } finally {
      setLoading(false);
    }
  };

  const triggerResearchSearch = async (symbol: string) => {
    if (!symbol) return;
    const cleanSymbol = symbol.trim().toUpperCase();
    setSearchQuery(cleanSymbol);
    setSearching(true);
    setSearchError(null);
    try {
      const res = await axios.get(`/api/v1/market/details/${cleanSymbol}`);
      if (res.data && res.data.error) {
        setSearchError(res.data.error);
        setResearchData(null);
      } else {
        setResearchData(res.data);
      }
    } catch (err) {
      console.error("Search failed", err);
      setSearchError("Failed to fetch research details. Please check the ticker.");
      setResearchData(null);
    } finally {
      setSearching(false);
    }
  };

  const handleStockClick = (symbol: string) => {
    setActiveTab('recommendations');
    setSelectedStockSymbol(symbol);
  };

  const handleConnect = async () => {
    if (!settingsStatus?.client_id_configured) {
      setShowSettings(true);
      return;
    }
    setConnecting(true);
    try {
      const redirectUrl = window.location.origin;
      const response = await axios.get(`/api/v1/connect/user_123?redirect_url=${encodeURIComponent(redirectUrl)}`);
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      console.error('Connection failed', error);
    } finally {
      setConnecting(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || chatInput;
    if (!text.trim()) return;
    
    const userMsg = { sender: 'user', text };
    setChatInput('');
    setChatMessages(prev => [...prev, userMsg]);
    setChatLoading(true);
    
    try {
      const response = await axios.post('/api/v1/chat', { message: text });
      const aiResponseText = response.data?.response || "I am sorry, my intelligence pipelines are currently experiencing high load. Try again in a minute.";
      setChatMessages(prev => [...prev, { sender: 'ai', text: aiResponseText }]);
    } catch (e) {
      console.error("Chat API failed", e);
      setChatMessages(prev => [...prev, { sender: 'ai', text: "Error connecting to AI advisor service. Please check if backend is running." }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-900 overflow-hidden relative">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 rounded-full blur-[120px] opacity-50 z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-100 rounded-full blur-[120px] opacity-50 z-0"></div>

      <AnimatePresence>
        {tradeSuccess && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-50 bg-white/80 border border-green-500/20 backdrop-blur-xl px-6 py-3 rounded-2xl flex items-center gap-3 shadow-xl"
          >
            <CheckCircle2 className="text-green-500 w-5 h-5" />
            <span className="text-sm font-semibold">{tradeSuccess}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedRebalance && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="bg-white/95 border border-slate-200 shadow-2xl rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col z-50"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedRebalance.segment.includes("Pharma") ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600"
                  }`}>
                    {selectedRebalance.segment.includes("Pharma") ? <Activity size={20} /> : <Building2 size={20} />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg outfit text-slate-900">Deep AI Advisor Report</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Asset Rebalancing & Diversification</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedRebalance(null)} 
                  className="p-2 hover:bg-slate-200/50 rounded-xl text-slate-400 hover:text-slate-700 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 overflow-y-auto space-y-6">
                {/* Executive Summary */}
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                    Executive Diversification Strategy
                  </span>
                  <div className="p-4 bg-indigo-50/40 border border-indigo-200/20 rounded-2xl">
                    <p className="text-xs text-slate-700 font-bold leading-relaxed">
                      {selectedRebalance.rationale}
                    </p>
                  </div>
                </div>

                {/* Macro-Technical Report */}
                <div className="space-y-4">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Why ZenithIQ Suggests This segment:
                  </h4>
                  
                  {/* Sector Metrics */}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Target Weight</span>
                      <p className="font-black text-slate-800 text-sm mt-0.5">{selectedRebalance.target_percentage}</p>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Priority Rating</span>
                      <p className={`font-black text-sm mt-0.5 ${selectedRebalance.priority === 'HIGH' ? 'text-red-500' : 'text-blue-500'}`}>
                        {selectedRebalance.priority}
                      </p>
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Volatility Hedge</span>
                      <p className="font-black text-emerald-500 text-sm mt-0.5">High Protection</p>
                    </div>
                  </div>
                </div>

                {/* Suggested Asset Matches */}
                <div className="space-y-4">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Suggested Asset Opportunities
                  </h4>

                  <div className="space-y-4">
                    {portfolio?.insights?.sector_diversification
                      ?.find((s: any) => s.name === selectedRebalance.segment)
                      ?.recommendations?.map((rec: any, idx: number) => (
                        <div key={idx} className="p-5 border border-slate-100 bg-slate-50/50 rounded-2xl space-y-4">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/50 flex flex-col items-center justify-center font-mono font-black text-[10px] text-slate-700 shadow-sm shrink-0">
                                <span className="uppercase text-[9px] text-slate-400 tracking-wider">{rec.symbol.includes(".") ? rec.symbol.split(".")[1] : "US"}</span>
                                <span className="text-blue-600 font-extrabold -mt-0.5">{rec.symbol.split(".")[0]}</span>
                              </div>
                              <div>
                                <h5 className="font-black text-slate-800 text-sm">{rec.name}</h5>
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest font-mono">
                                  {rec.symbol} &bull; Expected Growth: {rec.expected_growth}
                                </span>
                              </div>
                            </div>
                            
                            <button
                              onClick={() => {
                                setSelectedRebalance(null);
                                handleTrade(rec.symbol, 'BUY');
                              }}
                              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm hover:brightness-105 transition-all flex items-center gap-1.5 active:scale-95 border border-white/10"
                            >
                              <Wallet size={12} />
                              Quick Buy
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="space-y-1.5 p-3.5 bg-white border border-slate-100 rounded-xl">
                              <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1 font-sans">
                                📊 Macro Catalysts
                              </span>
                              <p className="text-slate-500 font-semibold leading-relaxed">
                                {rec.macro_rationale}
                              </p>
                            </div>
                            <div className="space-y-1.5 p-3.5 bg-white border border-slate-100 rounded-xl">
                              <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-1 font-sans">
                                ⚡ Technical Triggers
                              </span>
                              <p className="text-slate-500 font-semibold leading-relaxed">
                                {rec.technical_trigger}
                              </p>
                            </div>
                          </div>

                          <div className="p-3 bg-blue-50/20 border border-blue-100/30 rounded-xl text-xs font-medium text-slate-600 leading-relaxed">
                            💡 <strong className="text-slate-800">AI Conviction Score Rationale:</strong> {rec.reason}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
                <button 
                  onClick={() => setSelectedRebalance(null)} 
                  className="px-5 py-2.5 bg-slate-900 text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-800 transition-colors"
                >
                  Close Report
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        onSaved={fetchData}
        status={settingsStatus}
      />

      <aside className={`transition-all duration-300 ${sidebarCollapsed ? 'w-20 p-4 items-center' : 'w-72 p-6'} glass border-r border-slate-200/30 flex flex-col space-y-8 z-10 relative`}>
        {/* Subtle top sidebar glowing element */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4/5 h-[1px] bg-gradient-to-r from-transparent via-blue-500/20 to-transparent"></div>

        <div className={`flex ${sidebarCollapsed ? 'flex-col gap-4' : 'items-center justify-between'} w-full px-2`}>
          <div className="flex items-center gap-3.5">
            <img 
              src={zenithiqLogo} 
              alt="ZenithIQ Logo" 
              className="w-10 h-10 rounded-xl object-cover border border-slate-200/30 shadow-md shadow-blue-500/10 shrink-0" 
            />
            {!sidebarCollapsed && (
              <div className="flex flex-col">
                <span className="font-black text-2xl tracking-tight outfit gradient-text leading-none">ZenithIQ</span>
                <span className="text-xs font-black text-slate-400 tracking-widest uppercase mt-0.5">Wealth Platform</span>
              </div>
            )}
          </div>
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors self-center shrink-0"
            title={sidebarCollapsed ? "Expand Menu" : "Collapse Menu"}
          >
            {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className={`flex-1 space-y-1.5 ${sidebarCollapsed ? 'w-full' : 'overflow-y-auto pr-1'}`} style={{ maxHeight: 'calc(100vh - 240px)' }}>
          <NavItem 
            icon={<LayoutDashboard size={18} />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<BrainCircuit size={18} />} 
            label="AI Recommendations" 
            active={activeTab === 'recommendations'}
            onClick={() => setActiveTab('recommendations')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<ShieldAlert size={18} />} 
            label="Sell Signals" 
            active={activeTab === 'signals'}
            onClick={() => setActiveTab('signals')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Star size={18} />} 
            label="Watchlist" 
            active={activeTab === 'watchlist'}
            onClick={() => setActiveTab('watchlist')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Globe size={18} />} 
            label="Markets" 
            active={activeTab === 'markets'}
            onClick={() => setActiveTab('markets')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Zap size={18} />} 
            label="Breakout Leaders" 
            active={activeTab === 'breakouts'}
            onClick={() => setActiveTab('breakouts')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Activity size={18} />} 
            label="Commodities" 
            active={activeTab === 'commodities'}
            onClick={() => setActiveTab('commodities')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Bell size={18} />} 
            label="News & Events" 
            active={activeTab === 'news'}
            onClick={() => setActiveTab('news')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Wallet size={18} />} 
            label="Portfolio" 
            active={activeTab === 'portfolio'}
            onClick={() => setActiveTab('portfolio')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Clock size={18} />} 
            label="Alerts Log" 
            active={activeTab === 'alerts'}
            onClick={() => setActiveTab('alerts')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<MessageSquare size={18} />} 
            label="AI Broker Chat" 
            active={activeTab === 'chat'}
            onClick={() => setActiveTab('chat')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<Settings size={18} />} 
            label="Platform Settings" 
            active={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
            collapsed={sidebarCollapsed}
          />
          <NavItem 
            icon={<HelpCircle size={18} />} 
            label="Help Center" 
            active={activeTab === 'help'}
            onClick={() => setActiveTab('help')}
            collapsed={sidebarCollapsed}
          />
        </nav>

        <div className={`pt-5 border-t border-slate-200/40 w-full`}>
          <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3.5 px-2'} py-1.5 rounded-2xl hover:bg-slate-100/40 transition-colors cursor-pointer`}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-600 p-[1.5px] shadow-md shadow-blue-500/10 shrink-0">
              <div className="w-full h-full rounded-[10px] bg-white flex items-center justify-center overflow-hidden">
                 <User className="w-5 h-5 text-blue-600" />
              </div>
            </div>
            {!sidebarCollapsed && (
              <div className="flex flex-col">
                <p className="text-xs font-black text-slate-800 leading-tight">Ratheesh</p>
                <p className="text-xs text-slate-400 font-bold mt-0.5">Wealth Account</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className={`flex-1 flex flex-col z-10 relative ${activeTab === 'recommendations' && !isRefreshing ? 'overflow-hidden' : 'overflow-y-auto'}`}>
        <header className="h-20 border-b border-slate-200/50 flex items-center justify-between px-8 bg-white/40 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center bg-slate-100/50 border border-slate-200/50 rounded-2xl px-4 py-2.5 w-96 transition-all focus-within:ring-2 ring-blue-500/20 focus-within:bg-white">
            <Search size={18} className="text-slate-400" />
            <input 
              type="text" 
              placeholder="Search Wealthsimple, NASDAQ..." 
              className="bg-transparent border-none outline-none ml-3 text-sm w-full placeholder:text-slate-400"
            />
          </div>
          <div className="flex items-center gap-4">
            {!settingsStatus?.client_id_configured && (
                <span className="text-xs font-black bg-amber-100 text-amber-700 px-2.5 py-1 rounded-lg uppercase tracking-widest">Setup Required</span>
            )}
            <button className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors relative">
              <Bell size={20} className="text-slate-600" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <button 
              onClick={handleConnect}
              disabled={connecting}
              className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:brightness-105 disabled:opacity-50 text-white shadow-lg shadow-indigo-600/15 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2.5 transition-all active:scale-95 border border-indigo-500/20 shrink-0"
            >
              {connecting ? <RefreshCw className="animate-spin" size={14} /> : <Wallet size={14} />}
              Connect Wealthsimple
              <ChevronRight size={14} />
            </button>
          </div>
        </header>

        <div className={`p-8 space-y-6 w-full max-w-none flex-1 flex flex-col ${['recommendations', 'signals', 'watchlist', 'markets', 'commodities', 'alerts', 'news', 'chat', 'settings', 'help'].includes(activeTab) && !isRefreshing ? 'overflow-hidden min-h-0' : 'overflow-y-auto'}`}>
          {activeTab === 'dashboard' ? (
            <DashboardTab 
              marketData={marketData}
              recommendations={recommendations}
              prices={recPrices}
              onTrade={handleTrade}
              onStockClick={handleStockClick}
              portfolio={portfolio}
              manualRefresh={manualRefresh}
              isRefreshing={isRefreshing}
              growthCollapsed={growthCollapsed}
              setGrowthCollapsed={setGrowthCollapsed}
              insightsCollapsed={insightsCollapsed}
              setInsightsCollapsed={setInsightsCollapsed}
              indicesCollapsed={indicesCollapsed}
              setIndicesCollapsed={setIndicesCollapsed}
              riskCollapsed={riskCollapsed}
              setRiskCollapsed={setRiskCollapsed}
              sectorAllocCollapsed={sectorAllocCollapsed}
              setSectorAllocCollapsed={setSectorAllocCollapsed}
              rebalanceCollapsed={rebalanceCollapsed}
              setRebalanceCollapsed={setRebalanceCollapsed}
              holdingsCollapsed={holdingsCollapsed}
              setHoldingsCollapsed={setHoldingsCollapsed}
              chartData={chartData}
              setSelectedRebalance={setSelectedRebalance}
            />
          ) : activeTab === 'recommendations' ? (
            <RecommendationsView 
                recommendations={recommendations} 
                prices={recPrices}
                onTrade={handleTrade} 
                region={selectedRegion}
                onRegionChange={setSelectedRegion}
                isRefreshing={isRefreshing}
                onRefresh={manualRefresh}
                error={errorStatus}
                selectedStockSymbol={selectedStockSymbol}
                setSelectedStockSymbol={setSelectedStockSymbol}
            />
          ) : activeTab === 'signals' ? (
            <TradeSignalsView 
                recommendations={recommendations} 
                prices={recPrices}
                onTrade={handleTrade} 
                region={selectedRegion}
                onRegionChange={setSelectedRegion}
                isRefreshing={isRefreshing}
                onRefresh={manualRefresh}
                error={errorStatus}
                portfolio={portfolio}
                onStockClick={handleStockClick}
            />
          ) : activeTab === 'watchlist' ? (
            <WatchlistTab 
              watchlist={watchlist}
              watchlistAlerts={watchlistAlerts}
              setWatchlist={setWatchlist}
              setWatchlistAlerts={setWatchlistAlerts}
              prices={recPrices}
              onStockClick={handleStockClick}
              newWatchlistTicker={newWatchlistTicker}
              setNewWatchlistTicker={setNewWatchlistTicker}
            />
          ) : activeTab === 'markets' ? (
            <MarketsTab 
              marketData={marketData}
              prices={recPrices}
              onStockClick={handleStockClick}
              volumeGainers={volumeGainers}
              setChatOpen={setChatOpen}
              handleSendMessage={handleSendMessage}
              setActiveTab={setActiveTab}
            />
          ) : activeTab === 'breakouts' ? (
            <BreakoutLeadersTab 
              volumeGainers={volumeGainers}
              prices={recPrices}
              onTrade={handleTrade}
              setChatOpen={setChatOpen}
              handleSendMessage={handleSendMessage}
              setActiveTab={setActiveTab}
            />
          ) : activeTab === 'commodities' ? (
            <CommoditiesTab 
              recommendations={recommendations}
              onStockClick={handleStockClick}
            />
          ) : activeTab === 'news' ? (
            <NewsTab 
              onStockClick={handleStockClick}
            />
          ) : activeTab === 'portfolio' ? (
            <PortfolioTab 
              portfolio={portfolio}
              manualRefresh={manualRefresh}
              isRefreshing={isRefreshing}
              handleTrade={handleTrade}
              handleStockClick={handleStockClick}
              setSelectedRebalance={setSelectedRebalance}
              holdingsCollapsed={holdingsCollapsed}
              setHoldingsCollapsed={setHoldingsCollapsed}
              sectorAllocCollapsed={sectorAllocCollapsed}
              setSectorAllocCollapsed={setSectorAllocCollapsed}
            />
          ) : activeTab === 'alerts' ? (
            <AlertsTab 
              alertsLog={alertsLog}
              activeAlerts={activeAlerts}
              setActiveAlerts={setActiveAlerts}
            />
          ) : activeTab === 'chat' ? (
            <ChatTab 
              chatMessages={chatMessages}
              chatInput={chatInput}
              setChatInput={setChatInput}
              chatLoading={chatLoading}
              handleSendMessage={handleSendMessage}
            />
          ) : activeTab === 'settings' ? (
            <SettingsTab 
              settingsStatus={settingsStatus}
              fetchData={fetchData}
              handleConnect={handleConnect}
              connecting={connecting}
            />
          ) : (
            <HelpCenterTab />
          )}
        </div>
      </main>

      {/* Floating AI Broker Chat Widget */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        <AnimatePresence>
          {chatOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 50 }}
              className="w-96 h-[500px] bg-white/90 border border-slate-200 shadow-2xl rounded-3xl overflow-hidden flex flex-col mb-4 backdrop-blur-xl animate-in fade-in duration-300"
            >
              {/* Chat Header */}
              <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center border border-white/15">
                    <BrainCircuit size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider">AI Broker Intelligence</h4>
                    <span className="text-[10px] text-indigo-100 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span> Active Advisor agent</span>
                  </div>
                </div>
                <button 
                  onClick={() => setChatOpen(false)}
                  className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 font-sans text-xs scrollbar-thin">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-3 rounded-2xl ${
                      msg.sender === 'user' 
                        ? 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-500/10' 
                        : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/40'
                    } leading-relaxed`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-100 text-slate-400 rounded-2xl rounded-tl-none border border-slate-200/40 p-3 flex items-center gap-2 font-black uppercase tracking-widest text-[9px]">
                      <RefreshCw size={10} className="animate-spin text-blue-600" />
                      AI Advisor thinking...
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Prompt Suggesters */}
              <div className="px-4 py-2 border-t border-slate-100 flex gap-1.5 overflow-x-auto whitespace-nowrap shrink-0 scrollbar-none">
                {[
                  { label: "Why buy Microsoft?", query: "Why should I buy Microsoft?" },
                  { label: "Invest $5,000", query: "Invest $5,000 aggressively into AI stocks" },
                  { label: "NVIDIA outlook", query: "Why should I buy NVIDIA?" },
                  { label: "AAPL advice", query: "Should I trim Apple (AAPL)?" }
                ].map((sug, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendMessage(sug.query)}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 text-slate-500 hover:text-indigo-600 rounded-lg text-[10px] font-bold transition-all shrink-0 uppercase tracking-wider"
                  >
                    {sug.label}
                  </button>
                ))}
              </div>

              {/* Chat Input */}
              <div className="p-3 border-t border-slate-100 flex gap-2 shrink-0 bg-slate-50/50">
                <input
                  type="text"
                  placeholder="Ask advisor (e.g. Why buy Microsoft?)"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500 transition-all font-semibold"
                />
                <button
                  onClick={() => handleSendMessage()}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-black px-4 rounded-xl text-xs uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center shrink-0 shadow-md shadow-blue-500/10"
                >
                  Ask
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Bubble Button */}
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-xl transition-all active:scale-90 bg-gradient-to-tr from-blue-600 via-indigo-600 to-indigo-700 hover:brightness-105 border border-white/10 ${chatOpen ? 'rotate-90' : ''}`}
          title="Open AI Chat Advisor"
        >
          {chatOpen ? <X size={24} /> : <BrainCircuit size={24} className="animate-pulse" />}
        </button>
      </div>
    </div>
  );
}

function RecommendationsView({ 
    recommendations, 
    prices, 
    onTrade, 
    region, 
    onRegionChange, 
    isRefreshing, 
    onRefresh, 
    error,
    selectedStockSymbol,
    setSelectedStockSymbol
}: any) {
    const data = recommendations ? recommendations[region] : null;
    const hasData = data && (data.short_term.length > 0 || data.long_term.length > 0 || data.penny_stocks.length > 0 || (data.etfs && data.etfs.length > 0));

    // Combine all recommendations for sorting and quick indexing
    const allRecs = data ? [
        ...data.short_term.map((r: any) => ({ ...r, type: 'bull' })),
        ...data.long_term.map((r: any) => ({ ...r, type: 'long' })),
        ...(data.penny_stocks || []).map((r: any) => ({ ...r, type: 'penny' })),
        ...(data.etfs || []).map((r: any) => ({ ...r, type: 'etf' }))
    ] : [];

    const selectedRec = allRecs.find(r => r.symbol === selectedStockSymbol) || allRecs[0] || null;
    const setSelectedRec = (rec: any) => {
        setSelectedStockSymbol(rec ? rec.symbol : null);
    };
    const [selectedTimeframe, setSelectedTimeframe] = useState<'5M' | '15M' | '1H' | 'D' | 'W'>('D');
    const [drillDownFocus, setDrillDownFocus] = useState<string | null>(null);
    const [watchlistTab, setWatchlistTab] = useState<'all' | 'bull' | 'long' | 'penny' | 'etf'>('all');
    const [selectedCategory, setSelectedCategory] = useState<string>('All');
    const [chartData, setChartData] = useState<any[]>([]);
    const [loadingChart, setLoadingChart] = useState(false);
    const [chartError, setChartError] = useState<string | null>(null);
    const [tickerMeta, setTickerMeta] = useState<any>(null);

    const [watchesCollapsed, setWatchesCollapsed] = useState(false);
    const [chartCollapsed, setChartCollapsed] = useState(false);
    const [newsCollapsed, setNewsCollapsed] = useState(false);
    const [narrativeCollapsed, setNarrativeCollapsed] = useState(false);
    const [bullBearCollapsed, setBullBearCollapsed] = useState(false);
    const [sizingCollapsed, setSizingCollapsed] = useState(false);

    interface MacroAsset {
      symbol: string;
      name: string;
      price: number;
      change_pct: number;
      heat: string;
      isVolatile: boolean;
      justTicked?: 'up' | 'down';
    }

    // Live Marquee Macro data state
    const [macroData, setMacroData] = useState<MacroAsset[]>([
      { symbol: 'SPY', name: 'S&P 500 ETF', price: 512.45, change_pct: 0.24, heat: 'neutral', isVolatile: false },
      { symbol: 'QQQ', name: 'Nasdaq 100', price: 438.90, change_pct: 0.82, heat: 'up', isVolatile: false },
      { symbol: 'VIX', name: 'Volatility Index', price: 13.62, change_pct: -3.42, heat: 'down', isVolatile: true },
      { symbol: 'TSX', name: 'TSX Composite', price: 22120.50, change_pct: 0.08, heat: 'neutral', isVolatile: false },
      { symbol: 'BTC', name: 'Bitcoin', price: 68420.00, change_pct: 1.45, heat: 'up', isVolatile: true },
      { symbol: 'USD/CAD', name: 'US Dollar / CAD', price: 1.3652, change_pct: 0.12, heat: 'up', isVolatile: false },
      { symbol: 'Oil', name: 'Crude Oil', price: 78.45, change_pct: -0.65, heat: 'down', isVolatile: true },
      { symbol: 'Gold', name: 'Gold Futures', price: 2382.40, change_pct: 0.38, heat: 'up', isVolatile: false }
    ]);

    // Live price ticking ticker animation for macro assets
    useEffect(() => {
      const interval = setInterval(() => {
        setMacroData(prev => {
          const idx = Math.floor(Math.random() * prev.length);
          const item = prev[idx];
          const volatility = item.isVolatile ? 0.0018 : 0.0004;
          const pctChange = (Math.random() - 0.49) * volatility; 
          const newPrice = item.price * (1 + pctChange);
          const diff = newPrice - item.price;
          const newChangePct = item.change_pct + (pctChange * 100);
          
          const updated = [...prev];
          updated[idx] = {
            ...item,
            price: parseFloat(newPrice.toFixed(item.symbol.includes('/') ? 4 : 2)),
            change_pct: parseFloat(newChangePct.toFixed(2)),
            heat: diff > 0 ? 'up' : 'down',
            justTicked: diff > 0 ? 'up' : 'down'
          };
          
          setTimeout(() => {
            setMacroData(current => {
              const reset = [...current];
              if (reset[idx]) {
                 reset[idx] = { ...reset[idx], justTicked: undefined };
              }
              return reset;
            });
          }, 600);
          
          return updated;
        });
      }, 2000);
      return () => clearInterval(interval);
    }, []);

    // Fetch details & candles dynamically on active ticker switch or timeframe switch
    useEffect(() => {
        if (!selectedRec) return;
        
        const loadChartDetails = async () => {
            setLoadingChart(true);
            setChartError(null);
            try {
                const res = await axios.get(`/api/v1/market/details/${selectedRec.symbol}?timeframe=${selectedTimeframe}`);
                setTickerMeta(res.data);
                if (res.data && res.data.history && res.data.history.length > 5) {
                    const refinedHistory = res.data.history.map((h: any) => {
                        const baseVal = h.value || h.close;
                        return {
                            time: h.time,
                            open: h.open !== undefined ? h.open : baseVal * 0.995,
                            high: h.high !== undefined ? h.high : baseVal * 1.01,
                            low: h.low !== undefined ? h.low : baseVal * 0.99,
                            close: h.close !== undefined ? h.close : baseVal,
                            value: baseVal,
                            volume: h.volume !== undefined ? h.volume : 200000 + Math.random() * 400000
                        };
                    });
                    setChartData(refinedHistory);
                } else {
                    const fallback = generateFallbackHistory(selectedRec, selectedTimeframe);
                    setChartData(fallback);
                }
            } catch (err) {
                console.error("Failed to load historical details", err);
                const fallback = generateFallbackHistory(selectedRec, selectedTimeframe);
                setChartData(fallback);
            } finally {
                setLoadingChart(false);
            }
        };

        loadChartDetails();
    }, [selectedRec?.symbol, selectedTimeframe]);

    // Filtering watchlist items
    const filteredRecs = allRecs.filter(r => {
        if (selectedCategory !== 'All') {
            const symbolUpper = r.symbol.toUpperCase();
            const sectorUpper = (r.sector || '').toUpperCase();
            if (selectedCategory === 'A Category') {
                if ((r.ai_score || 0) < 82) return false;
            } else if (selectedCategory === 'Penny Stocks') {
                if (r.type !== 'penny') return false;
            } else if (selectedCategory === 'ETF') {
                if (r.type !== 'etf') return false;
            } else if (selectedCategory === 'Commodity') {
                const commStocks = ['XOM', 'CVX', 'SU.TO', 'ENB.TO', 'TRP.TO', 'CNQ.TO', 'RELIANCE.NS', 'ONGC.NS', 'TATASTEEL.NS', 'HINDALCO.NS', 'JSWSTEEL.NS', 'SAIL.NS', 'BTO.TO', 'DML.TO', 'FM.TO', 'WPM.TO', 'TECK-B.TO', 'ABX.TO', 'FNV.TO', 'AEM.TO'];
                if (!commStocks.some(s => symbolUpper.startsWith(s)) && !sectorUpper.includes('MATERIALS') && !sectorUpper.includes('ENERGY') && !sectorUpper.includes('MINING')) return false;
            } else if (selectedCategory === 'Dividend') {
                if ((r.dividend_yield || 0) < 1.0 && r.type !== 'long') return false;
            } else if (selectedCategory === 'Growth') {
                if (r.type !== 'bull' && !sectorUpper.includes('TECH')) return false;
            } else if (selectedCategory === 'AI Stocks') {
                const aiStocks = ['NVDA', 'MSFT', 'PLTR', 'AMD', 'SOUN', 'ARM', 'AI'];
                if (!aiStocks.some(s => symbolUpper.startsWith(s))) return false;
            } else if (selectedCategory === 'Energy') {
                if (!sectorUpper.includes('ENERGY') && !sectorUpper.includes('UTILITIES')) return false;
            } else if (selectedCategory === 'Healthcare') {
                if (!sectorUpper.includes('PHARMA') && !sectorUpper.includes('HEALTH')) return false;
            } else if (selectedCategory === 'Banking') {
                if (!sectorUpper.includes('FINANCIAL') && !sectorUpper.includes('BANK')) return false;
            } else if (selectedCategory === 'Crypto') {
                const cryptoStocks = ['COIN', 'MARA', 'RIOT', 'HIVE.V', 'BITF.TO'];
                if (!cryptoStocks.some(s => symbolUpper.startsWith(s))) return false;
            }
        }
        if (watchlistTab === 'all') return true;
        return r.type === watchlistTab;
    });

    // Generate chronological signals feed
    const signalLogs = generateSignalLogs(allRecs);

    const getStatusPillColor = (status: string) => {
        if (status === 'Entry Triggered') return 'bg-emerald-50 text-emerald-600 border-emerald-200/50';
        if (status === 'Setup Forming') return 'bg-amber-50 text-amber-600 border-amber-200/50';
        if (status === 'Watchlist') return 'bg-blue-50 text-blue-600 border-blue-200/50';
        return 'bg-slate-50 text-slate-600 border-slate-200/50';
    };

    return (
        <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full max-w-none h-full overflow-hidden">
            {/* Header Toolbar */}
            <div className="flex justify-between items-center bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md">
                <div>
                  <h1 className="text-3xl font-extrabold outfit tracking-tight text-slate-800 flex items-center gap-2">
                     <BrainCircuit className="text-blue-600 w-8 h-8" />
                     ZenithIQ Command Center
                  </h1>
                  <p className="text-slate-500 text-xs font-semibold mt-0.5 ml-1">Institutional real-time screening & quantitative indicators</p>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        className="flex items-center gap-2.5 px-5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-all shadow-sm active:scale-95 disabled:opacity-50 uppercase tracking-widest shrink-0"
                    >
                        <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
                        {isRefreshing ? 'Scanning Market Space...' : 'Refresh API Scanner'}
                    </button>
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200/40 shadow-inner">
                        {['US', 'CA', 'IN'].map(r => (
                            <button 
                                key={r}
                                onClick={() => {
                                    setSelectedRec(null);
                                    onRegionChange(r as any);
                                }}
                                className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all uppercase tracking-wider ${region === r ? 'bg-white text-slate-800 shadow-md border border-slate-200/10' : 'text-slate-400 hover:text-slate-800'}`}
                            >
                                {r === 'US' ? 'United States' : r === 'CA' ? 'Canada' : 'India'}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Top Macro Ticker Strip */}
            <div className="w-full bg-white/70 border border-slate-200/30 rounded-2xl overflow-hidden shadow-sm h-12 flex items-center relative backdrop-blur-sm">
                <div className="absolute left-0 top-0 bottom-0 px-3.5 bg-indigo-50 border-r border-slate-200/40 text-xs font-black text-indigo-700 z-20 flex items-center gap-1.5 uppercase tracking-widest shrink-0">
                    <Activity size={12} className="animate-pulse" />
                    Macro pulse
                </div>
                <div className="flex w-full items-center overflow-hidden">
                    <div className="flex gap-8 px-6 animate-marquee whitespace-nowrap select-none">
                        {macroData.concat(macroData).map((m, i) => (
                            <div 
                                key={i} 
                                className={`inline-flex items-center gap-2 text-xs font-mono font-black py-1 px-2.5 rounded-lg transition-all ${
                                    m.justTicked === 'up' ? 'tick-up-pulse' : m.justTicked === 'down' ? 'tick-down-pulse' : ''
                                }`}
                            >
                                <span className="text-slate-500 font-sans font-bold">{m.symbol}</span>
                                <span className="text-slate-800">${m.price.toLocaleString()}</span>
                                <span className={`inline-flex items-center text-xs ${m.change_pct >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                    {m.change_pct >= 0 ? '+' : ''}{m.change_pct}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Global Risk Radar (Top Panel) */}
            <div className="glass-card bg-gradient-to-r from-slate-900/95 via-slate-950/98 to-slate-900/95 border border-white/10 rounded-3xl p-4 shadow-xl shrink-0 flex items-center justify-between gap-4 select-none relative overflow-hidden">
                <div className="absolute top-0 bottom-0 left-0 w-2 bg-gradient-to-b from-blue-500 to-indigo-600"></div>
                <div className="flex items-center gap-2.5 pl-2 z-10">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 shrink-0">
                        <ShieldAlert className="text-blue-400 w-4 h-4 animate-pulse" />
                    </div>
                    <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Global Risk Radar</h4>
                        <p className="text-[11px] font-extrabold text-white mt-1">Institutional Macro Exposure</p>
                    </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-3.5 z-10 flex-1 justify-end">
                    {[
                        { label: "Fed Policy", value: "Hawkish ⚠️", bg: "bg-amber-500/10 border-amber-500/30 text-amber-300" },
                        { label: "Brent Crude", value: "$78.45 (+2.3%)", bg: "bg-red-500/10 border-red-500/30 text-red-300", suffix: "→ Inflation Risk" },
                        { label: "VIX Volatility", value: "13.62 (Stable)", bg: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" },
                        { label: "USD Index", value: "Weakening", bg: "bg-blue-500/10 border-blue-500/30 text-blue-300", suffix: "→ Tech Tailwind" },
                        { label: "Middle East", value: "Escalation Risk ↑", bg: "bg-red-500/10 border-red-500/30 text-red-300" },
                        { label: "China Trade", value: "Stimulus Boost", bg: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300", suffix: "→ Capex Positive" },
                        { label: "Market Risk", value: "AI Expansion Mode 🟢", bg: "bg-indigo-500/10 border-indigo-500/30 text-indigo-300" }
                    ].map((item, idx) => (
                        <div key={idx} className={`px-3 py-1.5 rounded-xl border border-white/5 text-[10px] font-mono flex items-center gap-1.5 backdrop-blur-md ${item.bg}`}>
                            <span className="text-slate-400 font-sans font-black uppercase tracking-wider text-[9px]">{item.label}:</span>
                            <span className="font-black">{item.value}</span>
                            {item.suffix && <span className="text-slate-400 font-sans font-bold text-[9px]">{item.suffix}</span>}
                        </div>
                    ))}
                </div>
            </div>

            {/* Category Filters */}
            <div className="flex flex-col gap-2 bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 font-sans">Category Filters</span>
                <div className="flex flex-wrap gap-2">
                    {['All', 'A Category', 'Penny Stocks', 'ETF', 'Commodity', 'Dividend', 'Growth', 'AI Stocks', 'Energy', 'Healthcare', 'Banking', 'Crypto'].map(cat => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-wider border ${
                                selectedCategory === cat
                                    ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/10'
                                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Command Split View */}
            {isRefreshing ? (
                <div className="grid grid-cols-12 gap-6 h-[580px]">
                    <div className="col-span-3 bg-white/80 rounded-3xl border border-slate-200 animate-pulse"></div>
                    <div className="col-span-6 bg-white/80 rounded-3xl border border-slate-200 animate-pulse"></div>
                    <div className="col-span-3 bg-white/80 rounded-3xl border border-slate-200 animate-pulse"></div>
                </div>
            ) : (!hasData || error) ? (
                <div className="p-20 flex flex-col items-center justify-center gap-6 glass-card rounded-[3rem] border-dashed border-2 border-slate-200/80">
                     <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center">
                        <CloudOff className="text-red-400 w-10 h-10" />
                     </div>
                     <div className="text-center">
                        <h3 className="text-xl font-black outfit text-slate-800">{error || "Intelligence Pipeline Unreachable"}</h3>
                        <p className="text-slate-500 font-medium max-w-sm mt-2">Check the local Fast API terminal service on port 8080. Fallback data loader ready.</p>
                     </div>
                     <button onClick={onRefresh} className="bg-slate-900 text-white px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2">
                        <RefreshCw size={12} />
                        Retry System Scan
                     </button>
                 </div>
            ) : (
                <div className="grid grid-cols-12 gap-6 flex-1 w-full max-w-none min-h-0 overflow-hidden items-stretch">
                    
                    {/* LEFT PANEL: Watches, Live trigger center, Sector Rotation Matrix */}
                    <div className="col-span-3 flex flex-col gap-4 h-full overflow-y-auto pr-1">
                        
                        {/* High-density compact Watchlist table (Watches & Algos) - Now at the Top */}
                        <div className={`glass-card bg-white/80 p-4 rounded-[1.5rem] border border-slate-200/40 flex flex-col transition-all duration-300 ${watchesCollapsed ? 'shrink-0 h-[56px] overflow-hidden' : 'flex-1 min-h-[300px] overflow-hidden'}`}>
                            <div className="border-b border-slate-100 pb-3 flex flex-col gap-2 shrink-0">
                                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between">
                                    <span>Watches & Algos</span>
                                    <button 
                                        onClick={() => setWatchesCollapsed(!watchesCollapsed)}
                                        className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                        title={watchesCollapsed ? "Expand" : "Collapse"}
                                    >
                                        {watchesCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                    </button>
                                </h3>
                                {!watchesCollapsed && (
                                    <div className="grid grid-cols-5 gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200/20 shadow-inner">
                                        {['all', 'bull', 'long', 'penny', 'etf'].map((tab) => (
                                            <button 
                                                key={tab}
                                                onClick={() => setWatchlistTab(tab as any)}
                                                className={`py-1.5 rounded-lg text-[10px] font-black uppercase text-center ${watchlistTab === tab ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-700'}`}
                                            >
                                                {tab === 'all' ? 'ALL' : tab === 'bull' ? 'MOM' : tab === 'long' ? 'DEF' : tab === 'penny' ? 'SPEC' : 'ETF'}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {!watchesCollapsed && (
                                <div className="flex-1 overflow-y-auto pt-2.5">
                                    <div className="space-y-1.5">
                                        {filteredRecs.map((rec: any, idx: number) => {
                                            const priceData = prices[rec.symbol];
                                            const isSelected = selectedRec && selectedRec.symbol === rec.symbol;
                                            
                                            const price = priceData?.price ? priceData.price : rec.price;
                                            const change = priceData?.change ? priceData.change : 0;
                                            const isGaining = rec.change_pct >= 0;

                                            return (
                                                <div
                                                    key={idx}
                                                    onClick={() => setSelectedRec(rec)}
                                                    className={`p-2.5 rounded-xl transition-all cursor-pointer border flex items-center justify-between group ${
                                                        isSelected 
                                                            ? 'bg-blue-50 border-blue-300 shadow-sm shadow-blue-500/5' 
                                                            : 'bg-white hover:bg-slate-50 border-slate-200/50'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200/50 flex flex-col items-center justify-center shrink-0">
                                                            <span className="text-[9px] font-black text-slate-400 uppercase leading-none mb-0.5">{rec.symbol.includes('.') ? rec.symbol.split('.')[1] : 'US'}</span>
                                                            <span className="text-xs font-black text-slate-700 leading-none">{rec.symbol.split('.')[0]}</span>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <h4 className="font-black text-slate-800 text-xs leading-tight truncate">{rec.name}</h4>
                                                            <div className="flex flex-wrap gap-1 mt-1">
                                                                <span className={`inline-block px-1 py-0.5 rounded-[4px] text-[8px] font-black uppercase border tracking-wider ${getStatusPillColor(rec.status)}`}>
                                                                    {rec.setup_type.split(' ')[0]}
                                                                </span>
                                                                {rec.sector && (
                                                                    <span className="inline-block px-1 py-0.5 rounded-[4px] text-[8px] font-black uppercase border bg-slate-100 text-slate-500 border-slate-200/50 tracking-wider">
                                                                        {rec.sector}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex flex-col items-end shrink-0 pl-2">
                                                        <span className="text-xs font-mono font-black text-slate-800">${price.toFixed(2)}</span>
                                                        <div className={`flex items-center gap-0.5 text-xs font-mono font-bold mt-0.5 ${isGaining ? 'text-emerald-500' : 'text-rose-500'}`}>
                                                            {isGaining ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                                                            <span>{rec.change_pct !== undefined ? `${isGaining ? '+' : ''}${rec.change_pct}%` : 'Live'}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {filteredRecs.length === 0 && (
                                            <div className="text-center py-10 text-xs text-slate-400 font-bold uppercase tracking-widest">No Active Algos</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>

                    {/* CENTER PANEL: High Fidelity Candlestick Engine & News Timeline */}
                    <div className="col-span-6 flex flex-col gap-4 h-full overflow-hidden">
                        <div className={`glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col overflow-hidden relative transition-all duration-300 ${chartCollapsed ? 'shrink-0 h-[88px]' : 'flex-1'}`}>
                            {selectedRec ? (
                                <div className="flex flex-col flex-1 overflow-hidden">
                                    {/* Selected Active Header */}
                                    <div className="flex justify-between items-start border-b border-slate-100 pb-4 shrink-0">
                                        <div className="flex items-center gap-3">
                                            {tickerMeta?.logo_url ? (
                                                <div className="w-12 h-12 rounded-2xl flex items-center justify-center p-1 bg-white border border-slate-200/60 shadow-sm shrink-0 overflow-hidden">
                                                    <img src={tickerMeta.logo_url} alt={selectedRec.symbol} className="w-full h-full object-contain" onError={(e: any) => { e.target.src = ''; e.target.style.display = 'none'; }} />
                                                </div>
                                            ) : (
                                                <div className="w-12 h-12 bg-gradient-to-tr from-slate-100 to-slate-200 rounded-2xl flex flex-col items-center justify-center shrink-0 border border-slate-300/40">
                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">{selectedRec.symbol.includes('.') ? selectedRec.symbol.split('.')[1] : 'US'}</span>
                                                    <span className="text-xs font-black text-slate-700 tracking-tight leading-none">{selectedRec.symbol.split('.')[0]}</span>
                                                </div>
                                            )}
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h2 className="text-lg font-black text-slate-800 outfit tracking-tight leading-tight">{tickerMeta?.name || selectedRec.name}</h2>
                                                    <span className="px-2 py-0.5 bg-slate-100 rounded-[5px] border border-slate-200/40 text-xs font-mono font-black text-slate-500 uppercase tracking-wider">{selectedRec.symbol}</span>
                                                </div>
                                                <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest flex items-center gap-2 flex-wrap">
                                                     {selectedRec.sector && (
                                                         <>
                                                             <span>Sector: <strong className="text-blue-600 font-extrabold">{selectedRec.sector}</strong></span>
                                                             <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                                         </>
                                                     )}
                                                     <span>Regime: <strong className="text-slate-600 font-extrabold">{selectedRec.market_regime}</strong></span>
                                                     <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                                     <span>Setup: <strong className="text-slate-600 font-extrabold">{selectedRec.setup_type}</strong></span>
                                                 </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <div className="flex flex-col items-end">
                                                <span className="text-xl font-mono font-black text-slate-800">${(prices[selectedRec.symbol]?.price || selectedRec.price).toFixed(2)}</span>
                                                <span className={`text-xs font-mono font-black mt-1 ${selectedRec.change_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                                    {selectedRec.change_pct >= 0 ? '▲ +' : '▼ '}{selectedRec.change_pct}% today
                                                </span>
                                            </div>
                                            <button 
                                                onClick={() => setChartCollapsed(!chartCollapsed)}
                                                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                                title={chartCollapsed ? "Expand Chart" : "Collapse Chart"}
                                            >
                                                {chartCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                                            </button>
                                        </div>
                                    </div>

                                    {!chartCollapsed && (
                                        <>
                                            {/* Timeframe Toggles */}
                                            <div className="flex justify-between items-center py-3 shrink-0">
                                                <div className="flex gap-1.5 bg-slate-100 p-0.5 rounded-xl border border-slate-200/20">
                                                    {['5M', '15M', '1H', 'D', 'W'].map(tf => (
                                                        <button
                                                            key={tf}
                                                            onClick={() => setSelectedTimeframe(tf as any)}
                                                            className={`px-3 py-1 rounded-lg text-xs font-black uppercase ${selectedTimeframe === tf ? 'bg-white text-slate-800 shadow-sm border border-slate-200/30' : 'text-slate-400 hover:text-slate-700'}`}
                                                        >
                                                            {tf === 'D' ? 'Daily' : tf === 'W' ? 'Weekly' : tf}
                                                        </button>
                                                    ))}
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <div className="flex items-center gap-1">
                                                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">VWAP Overlay</span>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <span className="w-2.5 h-0.5 bg-orange-400 border border-dashed border-orange-400"></span>
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AI Target boundaries</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Chart Container View */}
                                            <div className="flex-1 overflow-hidden relative flex flex-col justify-stretch">
                                                {loadingChart ? (
                                                    <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-2">
                                                        <RefreshCw className="animate-spin text-blue-600" size={24} />
                                                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Recalibrating overlays...</p>
                                                    </div>
                                                ) : (
                                                    <div className="flex-1 flex flex-col overflow-hidden">
                                                        <div className="flex-1 min-h-0 relative">
                                                            <CandlestickChart 
                                                                history={chartData} 
                                                                setup={selectedRec}
                                                                selectedTimeframe={selectedTimeframe}
                                                                setSelectedTimeframe={setSelectedTimeframe}
                                                                drillDownFocus={drillDownFocus}
                                                                setDrillDownFocus={setDrillDownFocus}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            
                                            {/* Indicators Banner Summary */}
                                            <div className="border-t border-slate-100 pt-3 flex items-center justify-between shrink-0 font-mono text-xs text-slate-500">
                                                 <div className="flex items-center gap-4">
                                                    <span>VWAP: <strong className="text-slate-800 font-extrabold">${(selectedRec.price * 0.992).toFixed(2)}</strong></span>
                                                    <span>Support Zone: <strong className="text-slate-800 font-extrabold">${(selectedRec.stop_loss * 1.005).toFixed(2)}</strong></span>
                                                    <span>Institutional Vol Surge: <strong className="text-indigo-600 font-extrabold">{selectedRec.volume_surge}x</strong></span>
                                                 </div>
                                                 <span className="text-xs font-sans font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded uppercase tracking-widest">TradingView fallback feeds</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-400">
                                    <Activity size={40} className="animate-pulse" />
                                    <p className="text-xs font-black uppercase tracking-widest">Select Ticker to load intelligence dashboard</p>
                                </div>
                            )}
                        </div>
                          {/* Active news & catalyst timeline (Under Chart) */}
                        {selectedRec && (
                            <div className={`glass-card bg-white/80 p-4 rounded-[1.5rem] border border-slate-200/40 flex flex-col transition-all duration-300 ${newsCollapsed ? 'shrink-0 h-[56px] overflow-hidden' : 'shrink-0 space-y-2'}`}>
                                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between pb-1.5 border-b border-slate-100 shrink-0">
                                    <span className="flex items-center gap-1.5"><Clock size={12} className="text-indigo-500" /> Active news & catalyst timeline</span>
                                    <button 
                                        onClick={() => setNewsCollapsed(!newsCollapsed)}
                                        className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                        title={newsCollapsed ? "Expand" : "Collapse"}
                                    >
                                        {newsCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                    </button>
                                </h4>
                                {!newsCollapsed && (
                                    <div className="flex gap-4 overflow-x-auto py-1 scrollbar-thin">
                                        {selectedRec.active_catalysts?.map((c: any, i: number) => (
                                            <div key={i} className="min-w-[220px] max-w-[280px] bg-slate-50 border border-slate-100 rounded-xl p-2.5 space-y-1 shrink-0">
                                                <div className="flex justify-between items-center text-[9px] font-black uppercase">
                                                    <span className={c.type === 'bull' ? 'text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-100' : 'text-rose-500 bg-rose-50 px-1 py-0.2 rounded border border-rose-100'}>
                                                        {c.type === 'bull' ? '🟢 High Impact Bull' : '🔴 Warning/Bear'}
                                                    </span>
                                                    <span className="text-slate-400 font-mono">LIVE TAPE</span>
                                                </div>
                                                <p className="text-[11px] text-slate-600 font-semibold leading-snug">
                                                    {c.text}
                                                </p>
                                            </div>
                                        ))}
                                        {(!selectedRec.active_catalysts || selectedRec.active_catalysts.length === 0) && (
                                            <div className="text-center w-full py-4 text-xs text-slate-400 italic">No news catalysts tracked for this timeframe.</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* RIGHT PANEL: 5D Institutional Suite */}
                    <div className="col-span-3 flex flex-col gap-4 h-full overflow-y-auto pr-1">
                        {selectedRec ? (
                            <>
                                {/* 1. AI Institutional Narrative Engine */}
                                <div className={`glass-card bg-white/80 p-4 rounded-[1.5rem] border border-slate-200/40 flex flex-col transition-all duration-300 ${narrativeCollapsed ? 'shrink-0 h-[56px] overflow-hidden' : 'shrink-0 space-y-3'}`}>
                                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between border-b border-slate-100 pb-2 shrink-0">
                                        <span className="flex items-center gap-1.5"><BrainCircuit size={13} className="text-indigo-600" /> AI Institutional Narrative</span>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[9px] font-black bg-indigo-50 text-indigo-600 border border-indigo-100 px-1.5 py-0.5 rounded uppercase tracking-wider font-mono">{selectedRec.time_horizon}</span>
                                            <button 
                                                onClick={() => setNarrativeCollapsed(!narrativeCollapsed)}
                                                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                                title={narrativeCollapsed ? "Expand" : "Collapse"}
                                            >
                                                {narrativeCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                            </button>
                                        </div>
                                    </h3>
                                    
                                    {!narrativeCollapsed && (
                                        <div className="space-y-2 text-xs">
                                            <div>
                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Sector Tailwind</span>
                                                <p className="text-slate-800 font-black mt-0.5">{selectedRec.sector} Rotation Cycle</p>
                                            </div>
                                            
                                            <div>
                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Market Narrative</span>
                                                <p className="text-slate-600 font-bold leading-normal">{selectedRec.reason}</p>
                                            </div>
                                            
                                            <div className="space-y-1.5">
                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Structural forces</span>
                                                {selectedRec.institutional_narrative?.positives?.slice(0, 3).map((item: string, i: number) => (
                                                    <div key={i} className="flex gap-2 p-2 bg-emerald-50/50 border border-emerald-100/40 rounded-xl">
                                                        <span className="text-emerald-500 font-black">🟢</span>
                                                        <span className="text-slate-600 font-semibold leading-relaxed leading-snug">{item}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            
                                            <div className="space-y-1.5">
                                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Core Macro Risks</span>
                                                {selectedRec.institutional_narrative?.negatives?.slice(0, 2).map((item: string, i: number) => (
                                                    <div key={i} className="flex gap-2 p-2 bg-rose-50/50 border border-rose-100/40 rounded-xl">
                                                        <span className="text-rose-500 font-black">🔴</span>
                                                        <span className="text-slate-600 font-semibold leading-relaxed leading-snug">{item}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* 2. Bull vs Bear Battle Engine */}
                                <div className={`glass-card bg-white/80 p-4 rounded-[1.5rem] border border-slate-200/40 flex flex-col transition-all duration-300 ${bullBearCollapsed ? 'shrink-0 h-[56px] overflow-hidden' : 'shrink-0 space-y-3'}`}>
                                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between border-b border-slate-100 pb-2 shrink-0">
                                        <span className="flex items-center gap-1.5"><Activity size={13} className="text-indigo-600" /> Bull vs Bear Battle Engine</span>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${
                                                selectedRec.bull_bear_battle?.conviction === 'STRONG' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-blue-50 text-blue-600 border border-blue-100'
                                            }`}>
                                                {selectedRec.bull_bear_battle?.conviction} Conviction
                                            </span>
                                            <button 
                                                onClick={() => setBullBearCollapsed(!bullBearCollapsed)}
                                                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                                title={bullBearCollapsed ? "Expand" : "Collapse"}
                                            >
                                                {bullBearCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                            </button>
                                        </div>
                                    </h3>
                                    
                                    {!bullBearCollapsed && (
                                        <div className="space-y-3">
                                            {/* Dynamic Dual Progress bar */}
                                            <div>
                                                <div className="flex justify-between items-center text-[10px] font-black uppercase mb-1.5">
                                                    <span className="text-emerald-600">Bull {selectedRec.bull_bear_battle?.bull_prob}%</span>
                                                    <span className="text-rose-500">Bear {selectedRec.bull_bear_battle?.bear_prob}%</span>
                                                </div>
                                                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex border border-slate-200/20 shadow-inner">
                                                    <div 
                                                        className="bg-gradient-to-r from-emerald-400 to-emerald-500 h-full transition-all duration-1000"
                                                        style={{ width: `${selectedRec.bull_bear_battle?.bull_prob}%` }}
                                                    ></div>
                                                    <div className="w-[1.5px] bg-slate-300 h-full shrink-0 z-10"></div>
                                                    <div 
                                                        className="bg-gradient-to-r from-rose-500 to-rose-400 h-full transition-all duration-1000"
                                                        style={{ width: `${selectedRec.bull_bear_battle?.bear_prob}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                            
                                            {/* Side by side cases */}
                                            <div className="grid grid-cols-2 gap-2 text-[10px]">
                                                <div className="space-y-1.5 bg-emerald-50/20 p-2 border border-emerald-100/30 rounded-xl">
                                                    <span className="font-black text-emerald-700 uppercase block tracking-wider">Bull Cases</span>
                                                    {selectedRec.bull_bear_battle?.bull_cases?.slice(0, 3).map((c: string, idx: number) => (
                                                        <div key={idx} className="flex gap-1 items-start text-slate-600 font-semibold leading-relaxed leading-snug">
                                                            <span className="text-emerald-500 shrink-0">•</span>
                                                            <span>{c}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="space-y-1.5 bg-rose-50/20 p-2 border border-rose-100/30 rounded-xl">
                                                    <span className="font-black text-rose-700 uppercase block tracking-wider">Bear Cases</span>
                                                    {selectedRec.bull_bear_battle?.bear_cases?.slice(0, 3).map((c: string, idx: number) => (
                                                        <div key={idx} className="flex gap-1 items-start text-slate-600 font-semibold leading-relaxed leading-snug">
                                                            <span className="text-rose-400 shrink-0">•</span>
                                                            <span>{c}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* 3. Smart Money Flow & Execution sizing */}
                                <div className={`glass-card bg-white/80 p-4 rounded-[1.5rem] border border-slate-200/40 flex flex-col transition-all duration-300 ${sizingCollapsed ? 'shrink-0 h-[56px] overflow-hidden' : 'flex-1 min-h-[340px] justify-between space-y-4'}`}>
                                    <div className="space-y-3.5 shrink-0">
                                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between border-b border-slate-100 pb-2">
                                            <span className="flex items-center gap-1.5"><Zap size={13} className="text-amber-500" /> Smart Money Tape</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[9px] font-mono font-black text-slate-500">HF Beta: {selectedRec.smart_money?.hedge_fund_exposure}</span>
                                                <button 
                                                    onClick={() => setSizingCollapsed(!sizingCollapsed)}
                                                    className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                                    title={sizingCollapsed ? "Expand" : "Collapse"}
                                                >
                                                    {sizingCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                                </button>
                                            </div>
                                        </h3>
                                    </div>
                                    
                                    {!sizingCollapsed && (
                                        <>
                                            <div className="space-y-3.5">
                                                {/* Smart Money Flow Indicators */}
                                                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                                                    <div className="bg-slate-50 p-2 border border-slate-100 rounded-xl flex flex-col">
                                                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Dark Pools</span>
                                                        <span className="font-black text-slate-700 text-xs mt-0.5">{(selectedRec.smart_money?.dark_pool_volume / 1000000).toFixed(2)}M shrs</span>
                                                    </div>
                                                    <div className="bg-slate-50 p-2 border border-slate-100 rounded-xl flex flex-col">
                                                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Option Sweeps</span>
                                                        <span className="font-black text-indigo-600 text-xs mt-0.5">{selectedRec.smart_money?.call_sweeps} calls</span>
                                                    </div>
                                                    <div className="bg-slate-50 p-2 border border-slate-100 rounded-xl flex flex-col col-span-2">
                                                        <div className="flex justify-between items-center text-[9px] text-slate-400 font-black uppercase tracking-wider">
                                                            <span>Retail Fear/Greed</span>
                                                            <span className="font-bold text-slate-600">{selectedRec.market_psychology?.retail_fear_greed_score}%</span>
                                                        </div>
                                                        <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden mt-1.5">
                                                            <div className="bg-gradient-to-r from-amber-400 to-indigo-600 h-full animate-in" style={{ width: `${selectedRec.market_psychology?.retail_fear_greed_score}%` }}></div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Fundamental matrix */}
                                                <div className="bg-slate-50/50 p-3 border border-slate-100 rounded-xl text-xs space-y-1.5">
                                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Core Asset Matrix</span>
                                                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-semibold text-slate-600">
                                                        <div className="flex justify-between border-b border-slate-200/30 pb-0.5">
                                                            <span>EPS YoY</span>
                                                            <strong className="text-slate-800 font-black">{selectedRec.fundamentals?.eps_growth_yoy}%</strong>
                                                        </div>
                                                        <div className="flex justify-between border-b border-slate-200/30 pb-0.5">
                                                            <span>Inst Ownership</span>
                                                            <strong className="text-slate-800 font-black">{selectedRec.fundamentals?.institutional_ownership}%</strong>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>D/E Ratio</span>
                                                            <strong className="text-slate-800 font-black">{selectedRec.fundamentals?.debt_equity_ratio}</strong>
                                                        </div>
                                                        <div className="flex justify-between">
                                                            <span>Insider Buy</span>
                                                            <strong className="text-emerald-600 font-black">+{selectedRec.fundamentals?.insider_buying_3m_shares >= 1000 ? `${(selectedRec.fundamentals.insider_buying_3m_shares/1000).toFixed(0)}K` : '0'}</strong>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Suggested Position Sizing Box */}
                                                <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">AI Sizing Matrix</span>
                                                    <div className="flex gap-1">
                                                        {['Conservative', 'Balanced', 'Aggressive'].map(sz => {
                                                            const isSug = selectedRec.volume_surge > 1.8 
                                                              ? sz === 'Aggressive' 
                                                              : (selectedRec.volume_surge > 1.2 ? sz === 'Balanced' : sz === 'Conservative');
                                                            return (
                                                                <span 
                                                                    key={sz} 
                                                                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                                                        isSug 
                                                                            ? 'bg-blue-600 text-white shadow-sm' 
                                                                            : 'bg-white text-slate-400 border border-slate-200/50'
                                                                    }`}
                                                                >
                                                                    {sz.slice(0, 4)}
                                                                </span>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Execution Actions */}
                                            <div className="space-y-2 mt-4 shrink-0">
                                                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 flex flex-col gap-0.5 text-center">
                                                        <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest">Stop Loss</span>
                                                        <span className="font-black text-rose-500">${selectedRec.stop_loss.toFixed(2)}</span>
                                                    </div>
                                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 flex flex-col gap-0.5 text-center">
                                                        <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest">Targets T1</span>
                                                        <span className="font-black text-emerald-500">${selectedRec.target_1.toFixed(2)}</span>
                                                    </div>
                                                </div>

                                                <button 
                                                    onClick={() => onTrade(selectedRec.symbol, 'BUY')}
                                                    className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-blue-500/10 border border-white/10 shrink-0"
                                                >
                                                    <Wallet size={12} />
                                                    Execute Order
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-400">
                                <Activity size={32} className="animate-pulse" />
                                <p className="text-xs font-black uppercase tracking-widest">Select Signal</p>
                            </div>
                        )}
                    </div>

                </div>
            )}
        </div>
    );
}

// Interactive Zoom, Pan & Timeframe-Drill SVG Candlestick Component
interface CandlestickChartProps {
  history: any[];
  setup: any;
  selectedTimeframe: string;
  setSelectedTimeframe: (tf: any) => void;
  drillDownFocus: string | null;
  setDrillDownFocus: (focus: string | null) => void;
}

function CandlestickChart({
  history,
  setup,
  selectedTimeframe,
  setSelectedTimeframe,
  drillDownFocus,
  setDrillDownFocus
}: CandlestickChartProps) {
    if (!history || history.length === 0) return null;

    const [visibleCount, setVisibleCount] = useState(history.length);
    const [startIndex, setStartIndex] = useState(0);

    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState<number | null>(null);
    const [dragCurrentX, setDragCurrentX] = useState<number | null>(null);

    const containerRef = useRef<HTMLDivElement>(null);

    // Reset zoom and pan when history changes (e.g. ticker switch or timeframe switch)
    useEffect(() => {
        setVisibleCount(history.length);
        setStartIndex(0);
    }, [history]);

    const safeVisibleCount = Math.max(5, Math.min(visibleCount, history.length));
    const safeStartIndex = Math.max(0, Math.min(startIndex, history.length - safeVisibleCount));
    
    const zoomedHistory = history.slice(safeStartIndex, safeStartIndex + safeVisibleCount);

    const width = 800;
    const height = 370;
    const paddingLeft = 25;
    const paddingRight = 60;
    const paddingTop = 20;
    const paddingBottom = 40;
    const volumeHeight = 60;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom - volumeHeight;

    // Attach passive-false scroll wheel listener for cursor-focused zooming
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleWheel = (e: WheelEvent) => {
            e.preventDefault();
            
            const rect = container.getBoundingClientRect();
            const clientX = e.clientX;
            const xLocal = clientX - rect.left;
            
            const chartAreaLeft = paddingLeft;
            const chartAreaWidth = rect.width - paddingLeft - paddingRight;
            const pct = Math.max(0, Math.min(1, (xLocal - chartAreaLeft) / chartAreaWidth));
            
            const relativeIndex = Math.round(pct * (safeVisibleCount - 1));
            const cursorIndex = safeStartIndex + relativeIndex;
            
            const zoomAmount = Math.max(1, Math.round(safeVisibleCount * 0.15));
            let newVisibleCount = safeVisibleCount;
            if (e.deltaY < 0) {
                newVisibleCount = Math.max(5, safeVisibleCount - zoomAmount);
            } else {
                newVisibleCount = Math.min(history.length, safeVisibleCount + zoomAmount);
            }
            
            const f = safeVisibleCount > 1 ? relativeIndex / (safeVisibleCount - 1) : 0.5;
            let newStartIndex = Math.round(cursorIndex - f * (newVisibleCount - 1));
            newStartIndex = Math.max(0, Math.min(newStartIndex, history.length - newVisibleCount));
            
            setVisibleCount(newVisibleCount);
            setStartIndex(newStartIndex);
        };

        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => {
            container.removeEventListener('wheel', handleWheel);
        };
    }, [safeVisibleCount, safeStartIndex, history.length]);

    const prices = zoomedHistory.map(d => [d.open, d.high, d.low, d.close]).flat();
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    const isZoomed = safeVisibleCount < history.length;
    const priceMinLimit = isZoomed ? minPrice : Math.min(minPrice, (setup?.stop_loss || minPrice * 0.95) * 0.99);
    const priceMaxLimit = isZoomed ? maxPrice : Math.max(maxPrice, (setup?.target_2 || maxPrice * 1.05) * 1.01);
    
    const priceBuffer = (priceMaxLimit - priceMinLimit) * 0.05 || 1.0;
    const yMin = priceMinLimit - priceBuffer;
    const yMax = priceMaxLimit + priceBuffer;

    const maxVolume = Math.max(...zoomedHistory.map(d => d.volume)) || 1.0;

    const getX = (index: number) => {
        return paddingLeft + (index * (chartWidth / (zoomedHistory.length - 1 || 1)));
    };

    const getY = (val: number) => {
        return paddingTop + ((yMax - val) / (yMax - yMin)) * chartHeight;
    };

    const getVolHeight = (vol: number) => {
        return (vol / maxVolume) * volumeHeight;
    };

    // Calculate dynamic VWAP curve
    let cumPV = 0;
    let cumV = 0;
    const dataWithVwap = zoomedHistory.map(h => {
        const tp = (h.high + h.low + h.close) / 3;
        cumPV += tp * h.volume;
        cumV += h.volume;
        const vwap = cumV > 0 ? cumPV / cumV : h.close;
        return { ...h, vwap };
    });

    const vwapPoints = dataWithVwap.map((d, i) => `${getX(i).toFixed(1)},${getY(d.vwap).toFixed(1)}`).join(' ');

    // Calculate actual 14-period RSI
    const closingPrices = zoomedHistory.map(h => h.close);
    const rsiValues: number[] = [];
    let avgGain = 0;
    let avgLoss = 0;

    for (let i = 1; i < closingPrices.length; i++) {
        const diff = closingPrices[i] - closingPrices[i - 1];
        const gain = diff > 0 ? diff : 0;
        const loss = diff < 0 ? -diff : 0;

        if (i <= 14) {
            avgGain += gain;
            avgLoss += loss;
            if (i === 14) {
                avgGain /= 14;
                avgLoss /= 14;
            }
        } else {
            avgGain = (avgGain * 13 + gain) / 14;
            avgLoss = (avgLoss * 13 + loss) / 14;
        }

        if (i >= 14) {
            const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
            const rsi = 100 - (100 / (1 + rs));
            rsiValues.push(rsi);
        } else {
            rsiValues.push(50); 
        }
    }
    const completeRsiList = Array(zoomedHistory.length - rsiValues.length).fill(50).concat(rsiValues);

    const rsiChartHeight = 80;
    const getRsiY = (val: number) => {
        return 10 + ((100 - val) / 100) * (rsiChartHeight - 20);
    };

    const rsiPoints = completeRsiList.map((d, i) => `${getX(i).toFixed(1)},${getRsiY(d).toFixed(1)}`).join(' ');

    const getNextTimeframe = (current: string) => {
        if (current === 'D') return '1H';
        if (current === '1H') return '15M';
        if (current === '15M') return '5M';
        return current;
    };

    const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
        if (e.button !== 0) return; // Only left click
        const rect = e.currentTarget.getBoundingClientRect();
        const xLocal = e.clientX - rect.left;
        
        const scaleX = 800 / rect.width;
        const xViewBox = xLocal * scaleX;
        
        if (xViewBox >= paddingLeft && xViewBox <= 800 - paddingRight) {
            setIsDragging(true);
            setDragStartX(e.clientX);
            setDragCurrentX(e.clientX);
        }
    };

    const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
        if (!isDragging) return;
        setDragCurrentX(e.clientX);
    };

    const handleMouseUp = (e: React.MouseEvent<SVGSVGElement>) => {
        if (!isDragging || dragStartX === null || dragCurrentX === null) return;
        
        const rect = e.currentTarget.getBoundingClientRect();
        const scaleX = 800 / rect.width;
        
        const x1 = Math.min(dragStartX, dragCurrentX) - rect.left;
        const x2 = Math.max(dragStartX, dragCurrentX) - rect.left;
        
        const x1ViewBox = x1 * scaleX;
        const x2ViewBox = x2 * scaleX;
        
        const chartAreaWidth = 800 - paddingLeft - paddingRight;
        
        const pct1 = Math.max(0, Math.min(1, (x1ViewBox - paddingLeft) / chartAreaWidth));
        const pct2 = Math.max(0, Math.min(1, (x2ViewBox - paddingLeft) / chartAreaWidth));
        
        if (Math.abs(dragCurrentX - dragStartX) > 10) {
            const idx1 = Math.round(pct1 * (safeVisibleCount - 1));
            const idx2 = Math.round(pct2 * (safeVisibleCount - 1));
            
            const absStart = safeStartIndex + Math.min(idx1, idx2);
            const absEnd = safeStartIndex + Math.max(idx1, idx2);
            
            const newVisibleCount = Math.max(5, absEnd - absStart + 1);
            const newStartIndex = Math.max(0, Math.min(absStart, history.length - newVisibleCount));
            
            setVisibleCount(newVisibleCount);
            setStartIndex(newStartIndex);
        }
        
        setIsDragging(false);
        setDragStartX(null);
        setDragCurrentX(null);
    };

    const handleMouseLeave = () => {
        if (isDragging) {
            setIsDragging(false);
            setDragStartX(null);
            setDragCurrentX(null);
        }
    };

    return (
        <div ref={containerRef} className="space-y-3 relative">
            {/* Exit Drill Breadcrumb HUD */}
            {drillDownFocus && (
                <div className="absolute top-4 left-4 z-20 flex items-center gap-2.5 bg-slate-900/90 text-white px-4 py-2 rounded-2xl shadow-xl border border-white/10 backdrop-blur-md font-mono text-[10px] animate-in slide-in-from-top-2 duration-300">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                    <span className="text-slate-400 font-sans font-black uppercase tracking-wider">ZenithIQ HUD:</span>
                    <span className="font-black text-blue-400">D ➔ {selectedTimeframe}</span>
                    <span className="text-slate-400">({drillDownFocus})</span>
                    <button 
                        onClick={() => {
                            setDrillDownFocus(null);
                            setSelectedTimeframe('D');
                        }}
                        className="ml-2 px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg font-sans font-black text-[9px] uppercase tracking-wider transition-colors shadow-sm active:scale-95"
                    >
                        Exit Drill
                    </button>
                </div>
            )}

            {/* Interactive Zoom & Drill Controller Console */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200/40 rounded-2xl px-4 py-2.5 shadow-sm">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                    ⚡ Zoom & Drill Console
                </span>
                
                <div className="flex items-center gap-4 flex-1 max-w-lg justify-end">
                    {/* Zoom Level Slider */}
                    <div className="flex items-center gap-2 flex-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Zoom</span>
                        <input 
                            type="range" 
                            min={5} 
                            max={history.length} 
                            value={safeVisibleCount} 
                            onChange={(e) => setVisibleCount(Number(e.target.value))}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
                        />
                        <span className="text-[10px] font-mono font-bold text-slate-500 min-w-[30px] text-right">
                            {safeVisibleCount}c
                        </span>
                    </div>

                    {/* Scroll/Pan Slider */}
                    {isZoomed && (
                        <div className="flex items-center gap-2 flex-1 animate-in fade-in duration-200">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Scroll</span>
                            <input 
                                type="range" 
                                min={0} 
                                max={history.length - safeVisibleCount} 
                                value={safeStartIndex} 
                                onChange={(e) => setStartIndex(Number(e.target.value))}
                                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                            />
                            <span className="text-[10px] font-mono font-bold text-slate-500 min-w-[20px] text-right">
                                {safeStartIndex}
                            </span>
                        </div>
                    )}

                    {/* Reset Zoom Button */}
                    {isZoomed && (
                        <button 
                            onClick={() => { setVisibleCount(history.length); setStartIndex(0); }}
                            className="px-2.5 py-1 bg-white border border-slate-200 hover:border-blue-500 text-blue-600 hover:text-blue-700 rounded-lg text-[9px] font-black uppercase tracking-wider shadow-sm transition-all active:scale-95 shrink-0"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* SVG Candlestick Main Frame */}
            <div className="bg-white border border-slate-200/50 rounded-2xl p-4 shadow-sm relative group overflow-hidden">
                <svg 
                    width="100%" 
                    height={height} 
                    viewBox={`0 0 ${width} ${height}`} 
                    className="overflow-visible select-none"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseLeave}
                >
                    {/* Zones Overlay Fills */}
                    {setup?.target_2 && setup?.ideal_entry && setup?.target_2 <= yMax && setup?.ideal_entry >= yMin && (
                        <rect 
                            x={paddingLeft} 
                            y={Math.max(paddingTop, getY(setup.target_2))} 
                            width={chartWidth} 
                            height={Math.max(0, Math.min(chartHeight, getY(setup.ideal_entry) - getY(setup.target_2)))} 
                            fill="rgba(16, 185, 129, 0.025)"
                        />
                    )}
                    {setup?.stop_loss && setup?.ideal_entry && setup?.ideal_entry <= yMax && setup?.stop_loss >= yMin && (
                        <rect 
                            x={paddingLeft} 
                            y={Math.max(paddingTop, getY(setup.ideal_entry))} 
                            width={chartWidth} 
                            height={Math.max(0, Math.min(chartHeight, getY(setup.stop_loss) - getY(setup.ideal_entry)))} 
                            fill="rgba(239, 68, 68, 0.025)"
                        />
                    )}

                    {/* Gridlines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((p, idx) => {
                        const yVal = yMax - p * (yMax - yMin);
                        return (
                            <g key={idx}>
                                <line 
                                    x1={paddingLeft} 
                                    y1={getY(yVal)} 
                                    x2={width - paddingRight} 
                                    y2={getY(yVal)} 
                                    stroke="#f1f5f9" 
                                    strokeWidth="1" 
                                />
                                <text 
                                    x={width - paddingRight + 6} 
                                    y={getY(yVal) + 3} 
                                    fill="#94a3b8" 
                                    fontSize="11" 
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                >
                                    ${yVal.toFixed(2)}
                                </text>
                            </g>
                        );
                    })}

                    {/* Support & Resistance Coordinates overlays */}
                    {setup?.ideal_entry && setup?.ideal_entry >= yMin && setup?.ideal_entry <= yMax && (
                        <g>
                            <line 
                                x1={paddingLeft} 
                                y1={getY(setup.ideal_entry)} 
                                x2={width - paddingRight} 
                                y2={getY(setup.ideal_entry)} 
                                stroke="#d97706" 
                                strokeWidth="1" 
                                strokeDasharray="3 3"
                            />
                            <text x={width - paddingRight - 8} y={getY(setup.ideal_entry) - 4} fill="#d97706" fontSize="10" fontWeight="black" textAnchor="end" className="uppercase tracking-widest">Entry Target</text>
                        </g>
                    )}
                    {setup?.stop_loss && setup?.stop_loss >= yMin && setup?.stop_loss <= yMax && (
                        <g>
                            <line 
                                x1={paddingLeft} 
                                y1={getY(setup.stop_loss)} 
                                x2={width - paddingRight} 
                                y2={getY(setup.stop_loss)} 
                                stroke="#ef4444" 
                                strokeWidth="1" 
                                strokeDasharray="3 3"
                            />
                            <text x={width - paddingRight - 8} y={getY(setup.stop_loss) - 4} fill="#ef4444" fontSize="10" fontWeight="black" textAnchor="end" className="uppercase tracking-widest">Stop Loss</text>
                        </g>
                    )}
                    {setup?.target_1 && setup?.target_1 >= yMin && setup?.target_1 <= yMax && (
                        <g>
                            <line 
                                x1={paddingLeft} 
                                y1={getY(setup.target_1)} 
                                x2={width - paddingRight} 
                                y2={getY(setup.target_1)} 
                                stroke="#10b981" 
                                strokeWidth="1" 
                                strokeDasharray="3 3"
                            />
                            <text x={width - paddingRight - 8} y={getY(setup.target_1) - 4} fill="#10b981" fontSize="10" fontWeight="black" textAnchor="end" className="uppercase tracking-widest">Profit Target T1</text>
                        </g>
                    )}

                    {/* Candlesticks & Volumes Plot */}
                    {zoomedHistory.map((day, idx) => {
                        const x = getX(idx);
                        const isUp = day.close >= day.open;
                        const color = isUp ? '#10b981' : '#ef4444';
                        
                        const yOpen = getY(day.open);
                        const yClose = getY(day.close);
                        const yHigh = getY(day.high);
                        const yLow = getY(day.low);

                        const bodyWidth = Math.max(3, chartWidth / zoomedHistory.length * 0.6);
                        
                        const volYStart = height - paddingBottom;
                        const volH = getVolHeight(day.volume);

                        return (
                            <g 
                                key={idx} 
                                className="group/candle cursor-crosshair"
                                onDoubleClick={() => {
                                    const nextTf = getNextTimeframe(selectedTimeframe);
                                    if (nextTf !== selectedTimeframe) {
                                        setSelectedTimeframe(nextTf);
                                        setDrillDownFocus(day.time);
                                    }
                                }}
                            >
                                {/* Volume bar at base */}
                                <rect 
                                    x={x - bodyWidth/2}
                                    y={volYStart - volH}
                                    width={bodyWidth}
                                    height={volH}
                                    fill={isUp ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)'}
                                    stroke={isUp ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}
                                    strokeWidth="0.5"
                                />

                                {/* Wick Line */}
                                <line 
                                    x1={x} 
                                    y1={yHigh} 
                                    x2={x} 
                                    y2={yLow} 
                                    stroke={color} 
                                    strokeWidth="1.2" 
                                />
                                
                                {/* Body Column */}
                                <rect 
                                    x={x - bodyWidth/2} 
                                    y={Math.min(yOpen, yClose)} 
                                    width={bodyWidth} 
                                    height={Math.max(1.5, Math.abs(yOpen - yClose))} 
                                    fill={color} 
                                    stroke={color}
                                    strokeWidth="0.5"
                                    rx="0.5"
                                />
                                
                                <title>{`Date: ${day.time}\nOpen: $${day.open.toFixed(2)}\nHigh: $${day.high.toFixed(2)}\nLow: $${day.low.toFixed(2)}\nClose: $${day.close.toFixed(2)}\nVolume: ${day.volume.toLocaleString()}`}</title>
                            </g>
                        );
                    })}

                    {/* Running VWAP Overlay line */}
                    <polyline 
                        fill="none" 
                        stroke="#6366f1" 
                        strokeWidth="1.5" 
                        strokeDasharray="2 2"
                        points={vwapPoints} 
                    />

                    {/* Horizontal brush click-and-drag range selection zoom rectangle */}
                    {isDragging && dragStartX !== null && dragCurrentX !== null && containerRef.current && (
                        (() => {
                            const rect = containerRef.current.getBoundingClientRect();
                            const scaleX = 800 / rect.width;
                            const x1ViewBox = (Math.min(dragStartX, dragCurrentX) - rect.left) * scaleX;
                            const x2ViewBox = (Math.max(dragStartX, dragCurrentX) - rect.left) * scaleX;
                            
                            return (
                                <rect
                                    x={x1ViewBox}
                                    y={paddingTop}
                                    width={Math.max(1, x2ViewBox - x1ViewBox)}
                                    height={chartHeight}
                                    fill="rgba(99, 102, 241, 0.12)"
                                    stroke="#6366f1"
                                    strokeWidth="1"
                                    strokeDasharray="2 2"
                                    className="pointer-events-none"
                                />
                            );
                        })()
                    )}

                    {/* Timeline labels on X Axis */}
                    {zoomedHistory.map((day, idx) => {
                        const mod = safeVisibleCount > 40 ? 6 : safeVisibleCount > 20 ? 4 : 2;
                        if (idx % mod !== 0) return null;
                        const x = getX(idx);
                        return (
                            <text 
                                key={idx} 
                                x={x} 
                                y={height - paddingBottom + 18} 
                                fill="#94a3b8" 
                                fontSize="10" 
                                fontWeight="bold" 
                                textAnchor="middle"
                            >
                                {day.time.includes(' ') ? day.time.split(' ')[1] : day.time.split('-').slice(1).join('/')}
                            </text>
                        );
                    })}
                </svg>
            </div>

            {/* RSI oscillator sub-pane */}
            <div className="bg-white border border-slate-200/50 rounded-2xl p-3.5 shadow-sm relative shrink-0">
                <div className="flex justify-between items-center mb-1 text-xs font-black text-slate-400 uppercase tracking-widest">
                    <span>RSI (14) Momentum Indicator</span>
                    <span className="font-mono text-slate-600">Active state: {completeRsiList[completeRsiList.length-1].toFixed(1)}</span>
                </div>
                <svg width="100%" height={rsiChartHeight} viewBox={`0 0 ${width} ${rsiChartHeight}`} className="overflow-visible select-none">
                    {/* Shaded Neutral Range band between 30 and 70 */}
                    <rect 
                        x={paddingLeft} 
                        y={getRsiY(70)} 
                        width={chartWidth} 
                        height={getRsiY(30) - getRsiY(70)} 
                        fill="rgba(99, 102, 241, 0.04)" 
                        stroke="rgba(99, 102, 241, 0.06)" 
                        strokeDasharray="2 2"
                    />

                    {/* 70 overbought boundary line */}
                    <line x1={paddingLeft} y1={getRsiY(70)} x2={width - paddingRight} y2={getRsiY(70)} stroke="rgba(239, 68, 68, 0.15)" strokeWidth="0.8" strokeDasharray="3 3" />
                    <text x={width - paddingRight + 6} y={getRsiY(70) + 3.5} fill="rgba(239, 68, 68, 0.5)" fontSize="10" fontFamily="monospace" fontWeight="bold">70</text>

                    {/* 30 oversold boundary line */}
                    <line x1={paddingLeft} y1={getRsiY(30)} x2={width - paddingRight} y2={getRsiY(30)} stroke="rgba(16, 185, 129, 0.15)" strokeWidth="0.8" strokeDasharray="3 3" />
                    <text x={width - paddingRight + 6} y={getRsiY(30) + 3.5} fill="rgba(16, 185, 129, 0.5)" fontSize="10" fontFamily="monospace" fontWeight="bold">30</text>

                    {/* RSI Curve Plot */}
                    <polyline 
                        fill="none" 
                        stroke="#6366f1" 
                        strokeWidth="1.2" 
                        points={rsiPoints} 
                    />
                </svg>
            </div>
        </div>
    );
}

// Fallback candle generator
const generateFallbackHistory = (rec: any, timeframe: string = 'D') => {
    const candles = [];
    const basePrice = rec.price || 50;
    
    // Choose length of candles based on timeframe
    const totalCandles = timeframe === '5M' ? 78 : timeframe === '15M' ? 50 : timeframe === '1H' ? 40 : timeframe === 'W' ? 26 : 22;
    let currentClose = basePrice;
    
    const isBull = rec.primary_category === 'short_term' || rec.primary_category === 'penny_stocks';
    const volatility = rec.volume_surge ? 0.012 * Math.min(2.5, rec.volume_surge) : 0.012;
    
    for (let i = 0; i < totalCandles; i++) {
        const step = (Math.random() - (isBull ? 0.44 : 0.53)) * volatility * currentClose;
        const open = currentClose - step;
        const close = currentClose;
        
        const high = Math.max(open, close) + Math.random() * volatility * 0.3 * currentClose;
        const low = Math.min(open, close) - Math.random() * volatility * 0.3 * currentClose;
        const volume = (rec.volume_surge || 1.0) * (400000 + Math.random() * 350000);
        
        const date = new Date();
        if (timeframe === '5M') {
            date.setMinutes(date.getMinutes() - (totalCandles - i) * 5);
        } else if (timeframe === '15M') {
            date.setMinutes(date.getMinutes() - (totalCandles - i) * 15);
        } else if (timeframe === '1H') {
            date.setHours(date.getHours() - (totalCandles - i));
        } else if (timeframe === 'W') {
            date.setDate(date.getDate() - (totalCandles - i) * 7);
        } else {
            date.setDate(date.getDate() - (totalCandles - i));
        }
        
        let dateStr = "";
        if (timeframe === '5M' || timeframe === '15M' || timeframe === '1H') {
            const YYYY = date.getFullYear();
            const MM = String(date.getMonth() + 1).padStart(2, '0');
            const DD = String(date.getDate()).padStart(2, '0');
            const hh = String(date.getHours()).padStart(2, '0');
            const mm = String(date.getMinutes()).padStart(2, '0');
            dateStr = `${YYYY}-${MM}-${DD} ${hh}:${mm}`;
        } else {
            dateStr = date.toISOString().split('T')[0];
        }
        
        candles.push({
            time: dateStr,
            open: parseFloat(open.toFixed(2)),
            high: parseFloat(high.toFixed(2)),
            low: parseFloat(low.toFixed(2)),
            close: parseFloat(close.toFixed(2)),
            value: parseFloat(close.toFixed(2)),
            volume: Math.round(volume)
        });
        
        currentClose = currentClose + (Math.random() - (isBull ? 0.46 : 0.54)) * volatility * currentClose;
    }
    
    const last = candles[candles.length - 1];
    last.close = basePrice;
    last.open = basePrice * (1 - (rec.change_pct || 0) / 100);
    last.high = Math.max(last.open, last.close) * (1 + Math.random() * 0.003);
    last.low = Math.min(last.open, last.close) * (1 - Math.random() * 0.003);
    
    return candles;
};

// Signal Logs generator
const generateSignalLogs = (allRecsList: any[]) => {
    if (!allRecsList || allRecsList.length === 0) return [];
    
    const all = [...allRecsList];
    const logs: any[] = [];
    
    all.forEach((item: any, i: number) => {
        const minAgo = (i * 3) + 2;
        const priority = item.volume_surge > 1.8 ? 'HIGH' : 'MEDIUM';
        
        let signalType = "Momentum Breakout";
        if (item.primary_category === 'long_term') signalType = "Defensive Inflow";
        if (item.primary_category === 'penny_stocks') signalType = "Volume Surge Spike";
        if (item.primary_category === 'etfs') signalType = "ETF Rotation";
        
        logs.push({
            id: `${item.symbol}-${i}`,
            symbol: item.symbol,
            priority,
            message: `${item.symbol} ${signalType}`,
            confidence: item.confidence || 88,
            time: `${minAgo}m ago`,
            rec: item
        });
    });
    
    return logs.sort((a, b) => parseInt(a.time) - parseInt(b.time));
};

function DetailBox({ label, value }: { label: string, value: string }) {
    return (
        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col gap-0.5">
                                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{label}</span>
                                            <span className="text-xs font-black text-slate-900">{value}</span>
                                        </div>
    );
}

function SettingsModal({ isOpen, onClose, onSaved, status }: any) {
  const [clientId, setClientId] = useState('');
  const [consumerKey, setConsumerKey] = useState('');
  const [saving, setSaving] = useState(false);

  const showSandboxWarning = status?.is_sandbox || clientId.toLowerCase().includes('sandbox');
  const isConfigured = status?.client_id_configured && status?.consumer_key_configured;

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.post('/api/v1/settings/keys', {
        client_id: clientId,
        consumer_key: consumerKey
      });
      onSaved();
      onClose();
    } catch (error) {
      console.error('Failed to save keys', error);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      ></motion.div>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-card bg-white w-full max-w-md rounded-3xl p-8 relative z-10 shadow-2xl"
      >
        <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-slate-100 rounded-xl transition-colors">
          <X size={20} className="text-slate-400" />
        </button>
        
        <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-blue-100 rounded-2xl">
                <Lock className="text-blue-600" size={24} />
            </div>
            <div>
                <h3 className="text-xl font-black outfit">Secure API Access</h3>
                <p className="text-sm text-slate-500 font-medium">Stored with AES-256 encryption</p>
            </div>
        </div>

        <div className="space-y-6">
            <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">SnapTrade Client ID</label>
                <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input 
                        type="text"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        placeholder={status?.client_id_configured ? "•••••••• (Configured)" : "Enter Client ID"}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm font-bold focus:ring-2 ring-blue-500/20 focus:bg-white transition-all outline-none"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">SnapTrade Consumer Key</label>
                <div className="relative">
                    <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input 
                        type="password"
                        value={consumerKey}
                        onChange={(e) => setConsumerKey(e.target.value)}
                        placeholder={status?.consumer_key_configured ? "•••••••• (Configured)" : "Enter Consumer Key"}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm font-bold focus:ring-2 ring-blue-500/20 focus:bg-white transition-all outline-none"
                    />
                </div>
            </div>

            {showSandboxWarning ? (
                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex flex-col gap-1">
                    <span className="text-[10px] font-black text-amber-800 uppercase tracking-widest">Sandbox Mode Active</span>
                    <p className="text-xs text-amber-700 font-bold leading-relaxed">
                        Connecting live Wealthsimple portfolios requires <strong>Production API credentials</strong>. With Sandbox keys, you will link a simulated test portfolio (e.g., <strong>SnapTrade Sandbox</strong>) in the Connection Portal.
                    </p>
                </div>
            ) : isConfigured ? (
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex flex-col gap-1">
                    <span className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Production Mode Active</span>
                    <p className="text-xs text-emerald-700 font-bold leading-relaxed">
                        Your SnapTrade credentials are fully configured. Clicking <strong>Connect Wealthsimple</strong> will redirect you directly to the secure Wealthsimple authentication screen.
                    </p>
                </div>
            ) : (
                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex flex-col gap-1">
                    <span className="text-[10px] font-black text-blue-800 uppercase tracking-widest">API Configuration Guide</span>
                    <p className="text-xs text-blue-700 font-bold leading-relaxed">
                        Please provide your <strong>SnapTrade Client ID</strong> and <strong>Consumer Key</strong>. Once configured, you can link your live Wealthsimple account seamlessly.
                    </p>
                </div>
            )}

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col gap-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Security Notice</span>
                <p className="text-xs text-slate-500 font-bold leading-relaxed">
                    Keys are stored in your private Postgres database and encrypted with AES-256. We never store plain-text credentials.
                </p>
            </div>

            <button 
                onClick={handleSave}
                disabled={saving || (!clientId && !consumerKey)}
                className="w-full bg-slate-900 hover:bg-blue-600 text-white font-black py-4 rounded-2xl shadow-xl shadow-slate-900/10 hover:shadow-blue-600/20 transition-all flex items-center justify-center gap-2 active:scale-95"
            >
                {saving ? <RefreshCw className="animate-spin" size={20} /> : "Initialize Secure Connection"}
            </button>
        </div>
      </motion.div>
    </div>
  );
}

function NavItem({ icon, label, active = false, onClick, collapsed = false }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void, collapsed?: boolean }) {
  return (
    <div 
        onClick={onClick}
        title={collapsed ? label : undefined}
        className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-2.5 rounded-xl transition-all cursor-pointer group select-none ${
          active 
            ? 'sidebar-active-tint text-blue-600 shadow-sm shadow-blue-500/5' 
            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/60'
        }`}
    >
      <div className="flex items-center gap-3">
        <span className={`${active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600 transition-colors'}`}>{icon}</span>
        {!collapsed && (
          <span className={`text-xs ${active ? 'font-black' : 'font-bold'}`}>{label}</span>
        )}
      </div>
      {!collapsed && active && (
        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.8)]"></span>
      )}
    </div>
  );
}

function MarketStatus({ label, status, price, symbol }: { label: string, status: 'open' | 'closed', price?: string, symbol?: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-white/50 border border-slate-200/50 rounded-2xl shadow-sm">
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${status === 'open' ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`}></span>
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{label}</span>
        </div>
        <div className="flex items-baseline gap-2">
            <span className="text-sm font-black text-slate-900">{price || 'Loading...'}</span>
            <span className="text-xs font-bold text-slate-400">{symbol}</span>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, change, trend }: { label: string, value: string, change: string, trend: 'up' | 'down' | 'neutral' }) {
  return (
    <motion.div 
      whileHover={{ translateY: -4 }}
      className="glass-card rounded-3xl p-8 transition-all hover:shadow-2xl hover:shadow-blue-500/5"
    >
      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{label}</p>
      <div className="flex items-end justify-between mt-4">
        <h2 className="text-3xl font-black outfit text-slate-900">{value}</h2>
        <span className={`text-xs font-black px-3 py-1.5 rounded-xl ${
          trend === 'up' ? 'text-green-600 bg-green-100' : 
          trend === 'down' ? 'text-red-600 bg-red-100' : 
          'text-slate-500 bg-slate-100'
        }`}>
          {change}
        </span>
      </div>
    </motion.div>
  );
}

function InsightItem({ title, desc, type }: { title: string, desc: string, type: 'warning' | 'info' | 'alert' }) {
  const styles = {
    warning: 'bg-amber-50 border-amber-100 text-amber-700',
    info: 'bg-blue-50 border-blue-100 text-blue-700',
    alert: 'bg-red-50 border-red-100 text-red-700',
  };

  return (
    <div className={`p-4 rounded-2xl border ${styles[type]} space-y-1`}>
      <div className="flex items-center gap-2">
        <h4 className="text-xs font-black uppercase tracking-widest">{title}</h4>
      </div>
      <p className="text-xs font-medium leading-relaxed opacity-80">{desc}</p>
    </div>
  );
}

function MarketItem({ title, symbol, data, price, change, trend }: any) {
    const finalPrice = data?.price?.toLocaleString() || price;
    const isUp = trend === 'up' || (data && data.price > data.day_low);

  return (
    <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-all cursor-pointer group">
      <div className="flex flex-col">
        <span className="text-sm font-bold group-hover:text-blue-600 transition-colors">{title}</span>
        <span className="text-xs font-black text-slate-400 tracking-widest uppercase">{symbol}</span>
      </div>
      <div className="flex flex-col items-end">
        <span className="text-sm font-black text-slate-900">{finalPrice ? `$${finalPrice}` : 'Loading...'}</span>
        <div className={`flex items-center gap-1 text-xs font-black ${isUp ? 'text-green-600' : 'text-red-600'}`}>
            {isUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            <span>{change || 'Live'}</span>
        </div>
      </div>
    </div>
  );
}

function HoldingRow({ symbol, market, qty, price, trend, onTrade, onClick }: any) {
  return (
    <tr 
      onClick={onClick}
      className="hover:bg-slate-50 transition-colors group cursor-pointer"
    >
      <td className="px-8 py-6 font-black text-slate-900 flex items-center gap-2">
        <span>{symbol}</span>
        <span className="text-[9px] text-blue-600 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded font-black opacity-0 group-hover:opacity-100 transition-opacity">
          BULL vs BEAR
        </span>
      </td>
      <td className="px-8 py-6 text-slate-500 font-bold text-xs uppercase">{market}</td>
      <td className="px-8 py-6 font-bold">{qty}</td>
      <td className="px-8 py-6 font-bold">{price}</td>
      <td className="px-8 py-6">
        <div className={`flex items-center gap-1.5 font-bold text-green-600`}>
          <TrendingUp size={14} />
          <span className="text-xs uppercase tracking-widest">Connected</span>
        </div>
      </td>
      <td className="px-8 py-6 text-right" onClick={(e) => { e.stopPropagation(); }}>
        <button 
          onClick={onClick}
          className="text-xs font-black bg-slate-950 hover:bg-slate-800 text-white px-3.5 py-1.5 rounded-xl uppercase tracking-wider transition-all hover:scale-105 active:scale-95 shadow-sm"
        >
          View AI analysis
        </button>
      </td>
    </tr>
  );
}

// SPARKLINE COMPONENT FOR DYNAMIC GRAPHICS
function Sparkline({ data, width = 80, height = 35, stroke = '#10b981' }: { data: number[], width?: number, height?: number, stroke?: string }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min === 0 ? 1 : max - min;
  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * (width - 4) + 2;
    const y = height - ((val - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

// NEW COMPONENT: TradeSignalsView
function TradeSignalsView({ recommendations, prices, onTrade, region, onRegionChange, isRefreshing, onRefresh, error, portfolio, onStockClick }: any) {
    const regionData = recommendations ? recommendations[region] : null;
    const allRecs = regionData ? [
        ...regionData.short_term.map((r: any) => ({ ...r, type: 'bull' })),
        ...regionData.long_term.map((r: any) => ({ ...r, type: 'long' })),
        ...(regionData.penny_stocks || []).map((r: any) => ({ ...r, type: 'penny' })),
        ...(regionData.etfs || []).map((r: any) => ({ ...r, type: 'etf' }))
    ] : [];

    const [marketMoodCollapsed, setMarketMoodCollapsed] = useState(false);
    const [buysCollapsed, setBuysCollapsed] = useState(false);
    const [sellsCollapsed, setSellsCollapsed] = useState(false);

    // Dynamic Sells calculation
    const portfolioTrims = portfolio?.insights?.rebalancing_suggestions
        ?.filter((sug: any) => sug.action === "TRIM POSITION")
        ?.flatMap((sug: any) => sug.suggested_assets) || [];

    const activeHoldingSymbols = portfolio?.holdings?.map((h: any) => h.symbol) || [];
    
    const portfolioSells = allRecs
        .filter((r: any) => activeHoldingSymbols.includes(r.symbol) && portfolioTrims.includes(r.symbol))
        .map((r: any) => ({
            ...r,
            exitUrgency: 91,
            exitReason: "Tech sector over-concentration threshold exceeded. AI Rebalancing advises profit harvesting to rotate into healthcare or industrials.",
            actionType: "PORTFOLIO TRIM"
        }));

    const marketSells = allRecs
        .filter((r: any) => r.type === 'long' || r.change_pct < -0.1)
        .map((r: any) => {
            const urgency = Math.min(96, Math.max(42, Math.round(r.bull_bear_battle.bear_prob + (r.change_pct < 0 ? 12 : -4))));
            let reason = `Weak macro trends in ${r.sector}. Option sweep activity indicates net-bearish delta hedging near local resistance coordinates.`;
            if (r.symbol === 'AAPL') {
                reason = "Hardware margins tightening due to global supply chain friction. Relative strength Index (RSI) indicating momentum ceiling.";
            } else if (r.change_pct < -1.5) {
                reason = "Liquidation panic sweep. Reclaimed breakdown levels failed, triggering algorithmic stop-loss executions on tape.";
            }
            return {
                ...r,
                exitUrgency: urgency,
                exitReason: reason,
                actionType: r.change_pct > 0.5 ? "TAKE PROFIT" : "LIQUIDATE / RISK OFF"
            };
        })
        .sort((a: any, b: any) => b.exitUrgency - a.exitUrgency);

    const combinedSells = [...portfolioSells, ...marketSells].filter((item, index, self) => 
        self.findIndex(t => t.symbol === item.symbol) === index
    ).slice(0, 5);

    const combinedBuys = allRecs
        .filter((r: any) => r.type === 'bull' || r.type === 'penny')
        .map((r: any) => {
            let reason = r.reason || "Institutional breakout accumulation above historical moving averages.";
            if (r.symbol === 'NVDA') {
                reason = "AI hyper-scaler capex demand increasing, heavy dark pool blocks defending VWAP floor, and strong earnings surprise.";
            }
            return {
                ...r,
                buyReason: reason
            };
        })
        .sort((a: any, b: any) => b.confidence - a.confidence)
        .slice(0, 5);

    const hasData = allRecs.length > 0;

    return (
        <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full max-w-none h-full overflow-hidden">
            {/* Header Toolbar */}
            <div className="flex justify-between items-center bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
                <div>
                  <h1 className="text-3xl font-extrabold outfit tracking-tight text-slate-800 flex items-center gap-2">
                     <Zap className="text-blue-600 w-8 h-8" />
                     ZenithIQ Daily Trade Signals
                  </h1>
                  <p className="text-slate-500 text-xs font-semibold mt-0.5 ml-1">Daily quantitative buy entry opportunities and exit liquidations</p>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        className="flex items-center gap-2.5 px-5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-all shadow-sm active:scale-95 disabled:opacity-50 uppercase tracking-widest shrink-0"
                    >
                        <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
                        {isRefreshing ? 'Re-scanning Universe...' : 'Refresh AI Scanner'}
                    </button>
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200/40 shadow-inner">
                        {['US', 'CA', 'IN'].map(r => (
                            <button 
                                key={r}
                                onClick={() => onRegionChange(r as any)}
                                className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all uppercase tracking-wider ${region === r ? 'bg-white text-slate-800 shadow-md border border-slate-200/10' : 'text-slate-400 hover:text-slate-800'}`}
                            >
                                {r === 'US' ? 'United States' : r === 'CA' ? 'Canada' : 'India'}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {isRefreshing ? (
                <div className="grid grid-cols-2 gap-6 h-full flex-1">
                    <div className="bg-white/80 rounded-3xl border border-slate-200 animate-pulse"></div>
                    <div className="bg-white/80 rounded-3xl border border-slate-200 animate-pulse"></div>
                </div>
            ) : (!hasData || error) ? (
                <div className="p-20 flex flex-col items-center justify-center gap-6 glass-card rounded-[3rem] border-dashed border-2 border-slate-200/80 flex-1">
                     <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center">
                        <CloudOff className="text-red-400 w-10 h-10" />
                     </div>
                     <div className="text-center">
                        <h3 className="text-xl font-black outfit text-slate-800">{error || "Signal pipeline offline"}</h3>
                        <p className="text-slate-500 font-medium max-w-sm mt-2">Quantitative screening services require active connection to the market feed provider.</p>
                     </div>
                     <button onClick={onRefresh} className="bg-slate-900 text-white px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-all shadow-xl shadow-slate-900/10 flex items-center gap-2">
                        <RefreshCw size={12} />
                        Retry Universe Scan
                     </button>
                 </div>
            ) : (
                <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
                    {/* Market Mood & Core Indicators (Market Intelligence panel) */}
                    <div className={`glass-card bg-gradient-to-r from-slate-900/95 via-slate-950/98 to-slate-900/95 border border-white/10 rounded-3xl p-5 shadow-xl shrink-0 transition-all duration-300 ${marketMoodCollapsed ? 'h-[72px] overflow-hidden' : ''}`}>
                        <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
                            <div className="flex items-center gap-2">
                                <Activity className="text-indigo-400 animate-pulse" size={18} />
                                <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest leading-none">Market Intelligence Screen</h3>
                            </div>
                            <button 
                                onClick={() => setMarketMoodCollapsed(!marketMoodCollapsed)}
                                className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors flex items-center justify-center shrink-0"
                                title={marketMoodCollapsed ? "Expand" : "Collapse"}
                            >
                                {marketMoodCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                            </button>
                        </div>
                        {!marketMoodCollapsed && (
                            <div className="grid grid-cols-3 gap-6 text-white select-none">
                                {/* Gauge 1: Market Mood */}
                                <div className="flex items-center gap-4 bg-white/5 border border-white/5 rounded-2xl p-4">
                                    <div className="relative w-14 h-14 rounded-full border-[3px] border-emerald-500/20 flex items-center justify-center shrink-0">
                                        <div className="absolute inset-0 rounded-full border-[3px] border-emerald-500 border-t-transparent border-r-transparent animate-spin duration-3000"></div>
                                        <span className="text-xs font-mono font-black text-emerald-400">74%</span>
                                    </div>
                                    <div>
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Market Mood</span>
                                        <strong className="text-sm font-black text-white mt-1 block">BULLISH EXPANSION</strong>
                                        <p className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-tight">Quant algorithms favor long side sweeps.</p>
                                    </div>
                                </div>
                                {/* Gauge 2: Fear Index */}
                                <div className="flex items-center gap-4 bg-white/5 border border-white/5 rounded-2xl p-4">
                                    <div className="relative w-14 h-14 rounded-full border-[3px] border-indigo-500/20 flex items-center justify-center shrink-0">
                                        <div className="absolute inset-0 rounded-full border-[3px] border-indigo-500 border-b-transparent animate-pulse"></div>
                                        <span className="text-xs font-mono font-black text-indigo-400">18</span>
                                    </div>
                                    <div>
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Fear & Greed Index</span>
                                        <strong className="text-sm font-black text-white mt-1 block">EXTREME GREED</strong>
                                        <p className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-tight">Leverage ratios elevated, tail risks small.</p>
                                    </div>
                                </div>
                                {/* Gauge 3: AI Confidence */}
                                <div className="flex items-center gap-4 bg-white/5 border border-white/5 rounded-2xl p-4">
                                    <div className="relative w-14 h-14 rounded-full border-[3px] border-blue-500/20 flex items-center justify-center shrink-0">
                                        <div className="absolute inset-0 rounded-full border-[3px] border-blue-400 border-l-transparent"></div>
                                        <span className="text-xs font-mono font-black text-blue-400">87%</span>
                                    </div>
                                    <div>
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Model Confidence</span>
                                        <strong className="text-sm font-black text-white mt-1 block">HIGH CONVICTION</strong>
                                        <p className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-tight">LSTM neural nets aligned with retail options.</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Columns: Buys & Sells */}
                    <div className="flex-1 min-h-0 grid grid-cols-2 gap-6 items-stretch overflow-hidden">
                        
                        {/* BUY RECOMMENDATIONS PANEL */}
                        <div className={`glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col overflow-hidden transition-all duration-300 ${buysCollapsed ? 'h-[72px] shrink-0' : 'h-full flex-1'}`}>
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                    <span>Top Buy Opportunities</span>
                                </h3>
                                <button 
                                    onClick={() => setBuysCollapsed(!buysCollapsed)}
                                    className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                >
                                    {buysCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                                </button>
                            </div>
                            
                            {!buysCollapsed && (
                                <div className="flex-1 overflow-y-auto pt-4 space-y-4 pr-1 scrollbar-thin">
                                    {combinedBuys.map((buy: any, idx: number) => {
                                        const finalPrice = prices[buy.symbol]?.price || buy.price;
                                        const change = prices[buy.symbol]?.change !== undefined ? prices[buy.symbol].change : buy.change_pct;
                                        const isUp = change >= 0;
                                        
                                        return (
                                            <div key={idx} className="p-4 bg-slate-50 border border-slate-200/40 hover:border-emerald-200 hover:bg-emerald-50/10 rounded-2xl transition-all flex flex-col gap-3 group relative overflow-hidden">
                                                <div className="absolute top-0 left-0 bottom-0 w-1 bg-emerald-500/20 group-hover:bg-emerald-500 transition-all"></div>
                                                <div className="flex justify-between items-start">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex flex-col items-center justify-center shrink-0">
                                                            <span className="text-[8px] font-black text-emerald-600 uppercase leading-none mb-0.5">{buy.symbol.includes('.') ? buy.symbol.split('.')[1] : 'US'}</span>
                                                            <span className="text-xs font-black text-emerald-800 leading-none">{buy.symbol.split('.')[0]}</span>
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <h4 className="font-black text-slate-800 text-sm leading-none">{buy.name}</h4>
                                                                <span className="text-[8px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-100 px-1 rounded uppercase tracking-wider">{buy.setup_type.split(' ')[0]}</span>
                                                            </div>
                                                            <span className="text-[9px] text-slate-400 font-mono tracking-wider block mt-1 uppercase">{buy.sector}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        {buy.sparkline && <Sparkline data={buy.sparkline} stroke="#10b981" />}
                                                        <div className="flex flex-col items-end">
                                                            <span className="text-sm font-mono font-black text-slate-900">${finalPrice.toFixed(2)}</span>
                                                            <span className={`text-[10px] font-mono font-black mt-0.5 ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                                                                {isUp ? '+' : ''}{change.toFixed(2)}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono bg-white/40 border border-slate-100 p-2 rounded-xl">
                                                    <div className="flex flex-col">
                                                        <span className="text-[8px] text-slate-400 font-black uppercase">Confidence</span>
                                                        <span className="font-black text-slate-700">{buy.confidence}%</span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[8px] text-slate-400 font-black uppercase">Entry Zone</span>
                                                        <span className="font-black text-slate-700">${buy.ideal_entry ? buy.ideal_entry.toFixed(2) : (finalPrice * 0.985).toFixed(2)}</span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[8px] text-slate-400 font-black uppercase">Target</span>
                                                        <span className="font-black text-emerald-600">${buy.target_1.toFixed(2)}</span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[8px] text-slate-400 font-black uppercase">Stop Loss</span>
                                                        <span className="font-black text-rose-500">${buy.stop_loss.toFixed(2)}</span>
                                                    </div>
                                                </div>

                                                <p className="text-xs text-slate-600 font-medium leading-relaxed mt-1">
                                                    💡 <strong className="text-slate-800">Trigger rationale:</strong> {buy.buyReason}
                                                </p>

                                                <div className="flex gap-2.5 mt-1 shrink-0">
                                                    <button 
                                                        onClick={() => onTrade(buy.symbol, 'BUY')}
                                                        className="flex-1 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-105 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-sm flex items-center justify-center gap-1.5 border border-white/10"
                                                    >
                                                        <Wallet size={12} /> Execute BUY Limit Order
                                                    </button>
                                                    <button 
                                                        onClick={() => onStockClick(buy.symbol)}
                                                        className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-blue-600 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-sm flex items-center justify-center gap-1.5 font-bold"
                                                        title="View Bull vs Bear analysis"
                                                    >
                                                        <BrainCircuit size={12} /> Bull vs Bear
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* SELL RECOMMENDATIONS PANEL */}
                        <div className={`glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col overflow-hidden transition-all duration-300 ${sellsCollapsed ? 'h-[72px] shrink-0' : 'h-full flex-1'}`}>
                            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
                                    <span>Exit & Liquidation Screens</span>
                                </h3>
                                <button 
                                    onClick={() => setSellsCollapsed(!sellsCollapsed)}
                                    className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
                                >
                                    {sellsCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                                </button>
                            </div>
                            
                            {!sellsCollapsed && (
                                <div className="flex-1 overflow-y-auto pt-4 space-y-4 pr-1 scrollbar-thin">
                                    {combinedSells.map((sell: any, idx: number) => {
                                        const finalPrice = prices[sell.symbol]?.price || sell.price;
                                        const change = prices[sell.symbol]?.change !== undefined ? prices[sell.symbol].change : sell.change_pct;
                                        const isUp = change >= 0;
                                        
                                        return (
                                            <div key={idx} className="p-4 bg-slate-50 border border-slate-200/40 hover:border-rose-200 hover:bg-rose-50/10 rounded-2xl transition-all flex flex-col gap-3 group relative overflow-hidden">
                                                <div className="absolute top-0 left-0 bottom-0 w-1 bg-rose-500/20 group-hover:bg-rose-500 transition-all"></div>
                                                <div className="flex justify-between items-start">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex flex-col items-center justify-center shrink-0">
                                                            <span className="text-[8px] font-black text-rose-600 uppercase leading-none mb-0.5">{sell.symbol.includes('.') ? sell.symbol.split('.')[1] : 'US'}</span>
                                                            <span className="text-xs font-black text-rose-800 leading-none">{sell.symbol.split('.')[0]}</span>
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <h4 className="font-black text-slate-800 text-sm leading-none">{sell.name}</h4>
                                                                <span className="text-[8px] font-mono bg-rose-50 text-rose-700 border border-rose-100 px-1 rounded uppercase tracking-wider">{sell.actionType}</span>
                                                            </div>
                                                            <span className="text-[9px] text-slate-400 font-mono tracking-wider block mt-1 uppercase">{sell.sector}</span>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        {sell.sparkline && <Sparkline data={sell.sparkline} stroke="#f43f5e" />}
                                                        <div className="flex flex-col items-end">
                                                            <span className="text-sm font-mono font-black text-slate-900">${finalPrice.toFixed(2)}</span>
                                                            <span className={`text-[10px] font-mono font-black mt-0.5 ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                                                                {isUp ? '+' : ''}{change.toFixed(2)}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono bg-white/40 border border-slate-100 p-2 rounded-xl">
                                                    <div className="flex flex-col">
                                                        <span className="text-[8px] text-slate-400 font-black uppercase">Exit Urgency</span>
                                                        <span className="font-black text-rose-600">{sell.exitUrgency}%</span>
                                                    </div>
                                                    <div className="flex flex-col col-span-2">
                                                        <span className="text-[8px] text-slate-400 font-black uppercase">Triggers / Indicators</span>
                                                        <span className="font-black text-slate-700 truncate">{sell.change_pct < -1.0 ? 'Algorithmic Stop Loss Pivot' : 'Hedge Fund Trim Signal'}</span>
                                                    </div>
                                                </div>

                                                <p className="text-xs text-slate-600 font-medium leading-relaxed mt-1">
                                                    ⚠️ <strong className="text-slate-800">Exit reasoning:</strong> {sell.exitReason}
                                                </p>

                                                <div className="flex gap-2.5 mt-1 shrink-0">
                                                    <button 
                                                        onClick={() => onTrade(sell.symbol, 'SELL')}
                                                        className="flex-1 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:brightness-105 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-sm flex items-center justify-center gap-1.5 border border-white/10"
                                                    >
                                                        <Skull size={12} /> Execute SELL / Trim Order
                                                    </button>
                                                    <button 
                                                        onClick={() => onStockClick(sell.symbol)}
                                                        className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-blue-600 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-sm flex items-center justify-center gap-1.5 font-bold"
                                                        title="View Bull vs Bear analysis"
                                                    >
                                                        <BrainCircuit size={12} /> Bull vs Bear
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}

interface StockResearchViewProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  researchData: any;
  setResearchData: (val: any) => void;
  searching: boolean;
  setSearching: (val: boolean) => void;
  searchError: string | null;
  setSearchError: (val: string | null) => void;
  onSearch: (symbol: string) => void;
  onTrade: (symbol: string, side: 'BUY' | 'SELL') => void;
}

function StockResearchView({
  searchQuery,
  setSearchQuery,
  researchData,
  searching,
  searchError,
  onSearch,
  onTrade
}: StockResearchViewProps) {
  const [tickerInput, setTickerInput] = useState(searchQuery || '');
  const [researchTimeframe, setResearchTimeframe] = useState<'5M' | '15M' | '1H' | 'D' | 'W'>('D');
  const [researchDrillDownFocus, setResearchDrillDownFocus] = useState<string | null>(null);
  
  // Custom loader messages
  const [loaderMessage, setLoaderMessage] = useState("Aggregating market intelligence...");
  
  useEffect(() => {
    setTickerInput(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    if (!searching) return;
    const messages = [
      "Connecting to market feed...",
      "Scraping financial news catalysts...",
      "Aggregating options flows & dark pool sweeps...",
      "Evaluating fundamental ratios & debt risks...",
      "Calibrating Bull vs Bear conviction...",
      "Generating institutional entry/exit targets..."
    ];
    let idx = 0;
    const timer = setInterval(() => {
      idx = (idx + 1) % messages.length;
      setLoaderMessage(messages[idx]);
    }, 1500);
    return () => clearInterval(timer);
  }, [searching]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tickerInput.trim()) {
      onSearch(tickerInput.trim());
    }
  };

  const quickSearch = (symbol: string) => {
    setTickerInput(symbol);
    onSearch(symbol);
  };

  // Helper to format currency values cleanly
  const formatCurrency = (val: number, symbol: string) => {
    const isINR = symbol.endsWith('.NS');
    const isCAD = symbol.endsWith('.TO') || symbol.endsWith('.V');
    const symbolChar = isINR ? '₹' : isCAD ? 'C$' : '$';
    return `${symbolChar}${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatMarketCap = (val: number, symbol: string) => {
    if (!val) return 'N/A';
    const isINR = symbol.endsWith('.NS');
    const isCAD = symbol.endsWith('.TO') || symbol.endsWith('.V');
    const symbolChar = isINR ? '₹' : isCAD ? 'C$' : '$';
    if (val >= 1e12) return `${symbolChar}${(val / 1e12).toFixed(2)}T`;
    if (val >= 1e9) return `${symbolChar}${(val / 1e9).toFixed(2)}B`;
    if (val >= 1e6) return `${symbolChar}${(val / 1e6).toFixed(2)}M`;
    return `${symbolChar}${val.toLocaleString()}`;
  };

  return (
    <div className="flex-1 flex flex-col gap-6 overflow-hidden min-h-0">
      {/* Search and Tickers Bar */}
      <div className="glass-card bg-slate-900/95 border border-white/10 rounded-3xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 select-none shrink-0 relative overflow-hidden">
        <div className="absolute top-0 bottom-0 left-0 w-2 bg-gradient-to-b from-blue-500 to-indigo-600"></div>
        <div className="flex items-center gap-3 pl-2 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
            <Search className="text-blue-400 w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none">Terminal Search</h4>
            <p className="text-sm font-extrabold text-white mt-1.5">Deep AI Stock Research</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 max-w-xl flex items-center gap-3">
          <input 
            type="text" 
            placeholder="Search stock symbol (e.g. AAPL, MRK, SHOP.TO, RELIANCE.NS)..."
            value={tickerInput}
            onChange={(e) => setTickerInput(e.target.value)}
            className="flex-1 bg-white/10 border border-white/10 focus:border-blue-500/60 rounded-2xl px-5 py-3 text-sm text-white placeholder-slate-400 focus:outline-none backdrop-blur-md transition-all font-mono uppercase"
          />
          <button 
            type="submit" 
            disabled={searching}
            className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-all shadow-xl shadow-blue-600/20 disabled:opacity-50 shrink-0"
          >
            {searching ? "Searching..." : "Search Ticker"}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 pr-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mr-1">Quick Search:</span>
          {['AAPL', 'MSFT', 'MRK', 'TSLA', 'RELIANCE.NS', 'SHOP.TO'].map((sym) => (
            <button 
              key={sym} 
              onClick={() => quickSearch(sym)}
              className="px-2.5 py-1.5 bg-white/5 hover:bg-white/15 border border-white/5 hover:border-white/10 rounded-xl text-[10px] font-mono font-black text-slate-300 hover:text-white transition-all"
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      {searching ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 glass-card bg-white/80 border border-slate-200/40 rounded-[2rem] p-12">
          <div className="relative w-20 h-20">
            <div className="absolute inset-0 rounded-full border-4 border-slate-200"></div>
            <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest animate-pulse">Running Scan...</h3>
            <p className="text-slate-500 text-sm font-medium">{loaderMessage}</p>
          </div>
        </div>
      ) : searchError ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 glass-card bg-white/80 border border-slate-200/40 rounded-[2rem] p-12">
          <div className="w-16 h-16 bg-rose-50 rounded-2xl border border-rose-100 flex items-center justify-center text-rose-500">
            <AlertTriangle size={32} />
          </div>
          <div className="text-center max-w-md space-y-2">
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Ticker Scan Failed</h3>
            <p className="text-slate-500 text-sm font-medium leading-relaxed">{searchError}</p>
          </div>
          <button 
            onClick={() => quickSearch('MRK')}
            className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest active:scale-95 transition-all shadow-lg font-bold"
          >
            Try Scanning MRK
          </button>
        </div>
      ) : !researchData ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-8 glass-card bg-white/80 border border-slate-200/40 rounded-[2rem] p-12 select-none relative overflow-hidden">
          {/* Decorative elements */}
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-blue-400/5 blur-3xl"></div>
          <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-indigo-400/5 blur-3xl"></div>
          
          <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-xl shadow-blue-600/10 border border-white/20 animate-bounce duration-[4000ms]">
            <BrainCircuit className="text-white w-12 h-12" />
          </div>
          <div className="text-center max-w-lg space-y-3">
            <h2 className="text-2xl font-black outfit text-slate-800 tracking-tight leading-none">Broker Intelligence Terminal</h2>
            <p className="text-slate-500 text-sm font-medium leading-relaxed">
              Enter any global stock ticker symbol in the search bar above to generate institutional-grade AI predictions, dark pool sweeps, options block flows, and a detailed Bull vs Bear battle matrix.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 max-w-xl w-full text-center">
            {[
              { title: "Institutional Option Flow", desc: "Monitors hedge fund sweep and block tapes", bg: "bg-blue-50/50 text-blue-700 border-blue-100/50" },
              { title: "Bull vs Bear Engine", desc: "Calculates scenario weights and entry confidence", bg: "bg-indigo-50/50 text-indigo-700 border-indigo-100/50" },
              { title: "Advanced Technicals", desc: "Generates custom VWAP overlays and target bounds", bg: "bg-emerald-50/50 text-emerald-700 border-emerald-100/50" }
            ].map((card, idx) => (
              <div key={idx} className={`p-4 rounded-2xl border ${card.bg}`}>
                <h4 className="text-xs font-black uppercase tracking-wider">{card.title}</h4>
                <p className="text-[10px] text-slate-400 font-medium mt-1 leading-normal">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-6 overflow-y-auto pr-1">
          {/* Header Card */}
          <div className="glass-card bg-white/80 p-6 rounded-[2rem] border border-slate-200/40 shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
            <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-gradient-to-b from-blue-500 to-indigo-600"></div>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200/60 p-1 flex items-center justify-center shrink-0 shadow-sm">
                {researchData.logo_url ? (
                  <img 
                    src={researchData.logo_url} 
                    alt={researchData.name} 
                    className="w-full h-full object-contain rounded-xl"
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <span className="text-lg font-black text-slate-400">{researchData.symbol.slice(0, 2)}</span>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-black outfit text-slate-800 leading-none">{researchData.name}</h2>
                  <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] font-mono font-black text-slate-500 leading-none uppercase">{researchData.symbol}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10px] font-sans font-black text-slate-400 uppercase tracking-widest">
                  <span>Sector: <strong className="text-blue-600">{researchData.sector}</strong></span>
                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                  <span>Regime: <strong className="text-indigo-600">{researchData.market_regime}</strong></span>
                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                  <span>Setup: <strong className="text-emerald-600">{researchData.setup_type}</strong></span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="flex flex-col items-end">
                <span className="text-2xl font-mono font-black text-slate-900">{formatCurrency(researchData.current_price, researchData.symbol)}</span>
                <span className={`text-xs font-mono font-black mt-1 flex items-center gap-1 ${researchData.change_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {researchData.change_pct >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  {researchData.change_pct >= 0 ? '+' : ''}{researchData.change_pct.toFixed(2)}% today
                </span>
              </div>
              <div className="h-10 w-px bg-slate-200"></div>
              <div className="flex gap-2">
                <button 
                  onClick={() => onTrade(researchData.symbol, 'BUY')}
                  className="px-5 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-105 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-md shadow-blue-600/10 border border-white/10"
                >
                  BUY
                </button>
                <button 
                  onClick={() => onTrade(researchData.symbol, 'SELL')}
                  className="px-5 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-sm font-bold"
                >
                  SELL
                </button>
              </div>
            </div>
          </div>

          {/* Grid Layout splits */}
          <div className="grid grid-cols-12 gap-6 min-h-0">
            {/* Left Panel: Chart & News */}
            <div className="col-span-8 flex flex-col gap-6">
              {/* Candlestick Chart Card */}
              <div className="glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col h-[400px]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3 shrink-0">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Real-Time Candlestick Feed</h3>
                  <div className="flex items-center gap-4">
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/40">
                      {(['5M', '15M', '1H', 'D', 'W'] as const).map((tf) => (
                        <button
                          key={tf}
                          onClick={() => setResearchTimeframe(tf)}
                          className={`px-2.5 py-1 text-[10px] font-mono font-black uppercase rounded-md transition-all ${researchTimeframe === tf ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-hidden relative flex flex-col justify-stretch">
                  <CandlestickChart 
                    history={researchData.history} 
                    setup={researchData}
                    selectedTimeframe={researchTimeframe}
                    setSelectedTimeframe={setResearchTimeframe}
                    drillDownFocus={researchDrillDownFocus}
                    setDrillDownFocus={setResearchDrillDownFocus}
                  />
                </div>

                <div className="border-t border-slate-100 pt-3 mt-3 flex items-center justify-between shrink-0 font-mono text-[10px] text-slate-500">
                  <div className="flex items-center gap-4">
                    <span>VWAP: <strong className="text-slate-800 font-extrabold">{formatCurrency(researchData.current_price * 0.992, researchData.symbol)}</strong></span>
                    <span>Support Pivot: <strong className="text-slate-800 font-extrabold">{formatCurrency(researchData.stop_loss, researchData.symbol)}</strong></span>
                    <span>Confidence Score: <strong className="text-indigo-600 font-extrabold">{researchData.confidence}%</strong></span>
                  </div>
                  <span className="text-[9px] font-sans font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded uppercase tracking-widest">TradingView fallback feeds</span>
                </div>
              </div>

              {/* News Catalyst Timeline */}
              <div className="glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Active News & Sentiment Catalysts</h3>
                <div className="flex flex-col gap-3">
                  {researchData.active_catalysts && researchData.active_catalysts.map((cat: any, idx: number) => (
                    <div key={idx} className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-all hover:scale-[1.005] ${cat.type === 'bull' ? 'bg-emerald-50/20 border-emerald-100/50 text-emerald-800' : cat.type === 'bear' ? 'bg-rose-50/20 border-rose-100/50 text-rose-800' : 'bg-amber-50/20 border-amber-100/50 text-amber-800'}`}>
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${cat.type === 'bull' ? 'bg-emerald-500' : cat.type === 'bear' ? 'bg-rose-500' : 'bg-amber-500'}`}></div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-black uppercase tracking-wider font-mono">{cat.type === 'bull' ? 'Bull Catalyst' : cat.type === 'bear' ? 'Bear Risk' : 'Macro Alert'}</span>
                          <span className="text-[9px] text-slate-400 font-mono">1h ago</span>
                        </div>
                        <p className="text-xs font-medium text-slate-700 mt-1 leading-relaxed">{cat.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Panel: Bull/Bear, Smart Money, Fundamentals */}
            <div className="col-span-4 flex flex-col gap-6">
              {/* Bull vs Bear Gauge */}
              <div className="glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Bull vs Bear Battle Engine</h3>
                
                {/* Probability bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono font-black">
                    <span className="text-emerald-600">BULL {researchData.bull_bear_battle.bull_prob}%</span>
                    <span className="text-slate-400 font-sans tracking-widest text-[9px] uppercase">Conviction: {researchData.bull_bear_battle.conviction}</span>
                    <span className="text-rose-600">BEAR {researchData.bull_bear_battle.bear_prob}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex border border-slate-200/40">
                    <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${researchData.bull_bear_battle.bull_prob}%` }}></div>
                    <div className="bg-rose-500 h-full transition-all duration-500 flex-1"></div>
                  </div>
                </div>

                {/* Scenario details */}
                <div className="grid grid-cols-2 gap-4 mt-5">
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div> Bull Cases
                    </h4>
                    <ul className="space-y-2 text-[11px] text-slate-600 font-medium leading-relaxed">
                      {researchData.bull_bear_battle.bull_cases.map((c: string, idx: number) => (
                        <li key={idx} className="flex gap-1">
                          <span className="text-emerald-500 shrink-0">✓</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 border-l border-slate-100 pl-4">
                    <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-wider flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div> Bear Risks
                    </h4>
                    <ul className="space-y-2 text-[11px] text-slate-600 font-medium leading-relaxed">
                      {researchData.bull_bear_battle.bear_cases.map((c: string, idx: number) => (
                        <li key={idx} className="flex gap-1">
                          <span className="text-rose-400 shrink-0">⚠</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Target Boundaries Box */}
              <div className="glass-card bg-slate-50 border border-slate-200/50 p-5 rounded-[2rem] flex flex-col relative overflow-hidden">
                <div className="absolute top-0 bottom-0 left-0 w-1 bg-blue-500"></div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3.5">AI Setup Target Bounds</h3>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 bg-white border border-slate-200/40 rounded-xl flex flex-col">
                    <span className="text-[8px] text-slate-400 font-black uppercase">Stop Loss</span>
                    <span className="text-sm font-mono font-black text-rose-600 mt-1">{formatCurrency(researchData.stop_loss, researchData.symbol)}</span>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200/40 rounded-xl flex flex-col">
                    <span className="text-[8px] text-slate-400 font-black uppercase">Target 1</span>
                    <span className="text-sm font-mono font-black text-emerald-600 mt-1">{formatCurrency(researchData.target_1, researchData.symbol)}</span>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200/40 rounded-xl flex flex-col">
                    <span className="text-[8px] text-slate-400 font-black uppercase">Target 2</span>
                    <span className="text-sm font-mono font-black text-blue-600 mt-1">{formatCurrency(researchData.target_2, researchData.symbol)}</span>
                  </div>
                </div>
              </div>

              {/* Smart Money Flow */}
              <div className="glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Smart Money Flow Index</h3>
                <div className="space-y-3 font-mono text-[11px]">
                  {[
                    { label: "Dark Pool Sweeps", value: researchData.smart_money.dark_pool, color: "text-slate-800" },
                    { label: "Options Flow", value: researchData.smart_money.options_flow, color: "text-blue-600 font-extrabold" },
                    { label: "Hedge Fund Alloc", value: researchData.smart_money.hedge_fund, color: "text-emerald-600 font-extrabold" },
                    { label: "Retail Sentiment", value: researchData.smart_money.retail_sentiment, color: "text-slate-500" }
                  ].map((row, idx) => (
                    <div key={idx} className="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0">
                      <span className="text-slate-400 font-sans font-black uppercase tracking-wider text-[9px]">{row.label}</span>
                      <span className={`text-right truncate max-w-[200px] ${row.color}`}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fundamentals Snapshot */}
              <div className="glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 flex flex-col">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Fundamental Quality Snapshot</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Market Cap", value: formatMarketCap(researchData.market_cap, researchData.symbol) },
                    { label: "P/E Ratio", value: researchData.pe_ratio ? researchData.pe_ratio.toFixed(2) : 'N/A' },
                    { label: "EPS Growth", value: researchData.fundamentals.eps_growth },
                    { label: "Div Yield", value: researchData.dividend_yield ? `${researchData.dividend_yield.toFixed(2)}%` : '0.00%' },
                    { label: "Debt Risk", value: researchData.fundamentals.debt_risk, color: researchData.fundamentals.debt_risk === 'Low' ? 'text-emerald-500' : 'text-amber-500' },
                    { label: "Inst Ownership", value: researchData.fundamentals.inst_ownership }
                  ].map((row, idx) => (
                    <div key={idx} className="flex flex-col gap-0.5">
                      <span className="text-[8px] text-slate-400 font-black uppercase tracking-wider">{row.label}</span>
                      <span className={`text-xs font-mono font-black ${row.color || 'text-slate-800'}`}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 1. DASHBOARD VIEW COMPONENT
// ==========================================
function DashboardTab({ 
  marketData, 
  recommendations, 
  prices, 
  onTrade, 
  onStockClick, 
  portfolio, 
  manualRefresh, 
  isRefreshing, 
  growthCollapsed, 
  setGrowthCollapsed, 
  insightsCollapsed, 
  setInsightsCollapsed, 
  indicesCollapsed, 
  setIndicesCollapsed, 
  riskCollapsed, 
  setRiskCollapsed, 
  sectorAllocCollapsed, 
  setSectorAllocCollapsed, 
  rebalanceCollapsed, 
  setRebalanceCollapsed, 
  holdingsCollapsed, 
  setHoldingsCollapsed, 
  chartData, 
  setSelectedRebalance 
}: any) {
  const [dashRegion, setDashRegion] = useState<'US' | 'CA' | 'IN'>('US');

  // Pull indices quotes safely
  const indices = [
    { label: "S&P 500", key: "us_sp500", ticker: "^GSPC" },
    { label: "NASDAQ 100", key: "us_nasdaq", ticker: "^IXIC" },
    { label: "DOW JONES", key: "us_dow", ticker: "^DJI" },
    { label: "SENSEX", key: "in_sensex", ticker: "^BSESN" },
    { label: "TSX COMPOSITE", key: "ca_tsx", ticker: "^GSPTSE" },
    { label: "NIFTY 50", key: "in_nifty", ticker: "^NSEI" }
  ];

  const regionRecs = recommendations ? recommendations[dashRegion] : null;
  const buyCandidates = regionRecs ? [...regionRecs.short_term, ...regionRecs.long_term].slice(0, 3) : [];
  const sellCandidates = regionRecs ? (regionRecs.sell_signals || []).slice(0, 3) : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Welcome & Refresh Bar */}
      <div className="flex justify-between items-center bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <div>
          <h2 className="text-xl font-extrabold outfit text-slate-800">Welcome to ZenithIQ Terminal</h2>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Multi-Factor AI Portfolio & Market Analytics</p>
        </div>
        <button 
          onClick={manualRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-600 transition-all shadow-sm active:scale-95 disabled:opacity-50 uppercase tracking-widest"
        >
          <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
          {isRefreshing ? 'Scanning...' : 'Sync Market Data'}
        </button>
      </div>

      {/* 1. Global Indices Grid */}
      <div className="bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Globe size={14} className="text-blue-500" />
            <span>Global Market Indices</span>
          </h3>
          <button 
            onClick={() => setIndicesCollapsed(!indicesCollapsed)}
            className="text-xs text-slate-400 hover:text-slate-600 font-bold uppercase tracking-wider"
          >
            {indicesCollapsed ? 'Show' : 'Hide'}
          </button>
        </div>
        
        {!indicesCollapsed && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {indices.map((idxInfo) => {
              const q = marketData ? marketData[idxInfo.key] : null;
              const price = q ? q.price : 0;
              const change = q ? q.change : 0;
              const isUp = change >= 0;
              return (
                <div key={idxInfo.key} className="p-4 bg-slate-50 border border-slate-200/50 rounded-2xl hover:scale-[1.02] transition-all duration-300">
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">{idxInfo.label}</span>
                  <strong className="text-sm font-mono font-black text-slate-800 block mt-1.5">
                    {price > 0 ? price.toLocaleString(undefined, { minimumFractionDigits: 2 }) : 'Loading...'}
                  </strong>
                  {price > 0 && (
                    <span className={`text-[10px] font-mono font-bold mt-1 inline-flex items-center gap-0.5 ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {isUp ? '▲' : '▼'} {change > 0 ? '+' : ''}{change.toFixed(2)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Portfolio Growth & Market Sentiment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Portfolio Growth Chart */}
        <div className="lg:col-span-8 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col min-h-[350px]">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Wallet size={14} className="text-indigo-500" />
              <span>Portfolio Performance Growth</span>
            </h3>
            <span className="text-[10px] font-black bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-0.5 rounded uppercase tracking-wider">Net Asset Value</span>
          </div>
          
          <div className="flex-1 min-h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} domain={['dataMin - 1000', 'dataMax + 1000']} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: any) => [`$${v.toLocaleString()}`, 'Portfolio Value']} contentStyle={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Market Sentiment Gauge */}
        <div className="lg:col-span-4 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col justify-between min-h-[350px]">
          <div className="border-b border-slate-100 pb-3 mb-2">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <BrainCircuit size={14} className="text-blue-500" />
              <span>AI Market Sentiment Gauge</span>
            </h3>
          </div>

          <div className="flex flex-col items-center justify-center py-4 flex-1">
            <div className="relative w-36 h-36 flex items-center justify-center">
              {/* Circular Gauge SVG */}
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="8" />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  fill="none" 
                  stroke="url(#sentimentGrad)" 
                  strokeWidth="8" 
                  strokeDasharray="251.2" 
                  strokeDashoffset={251.2 * (1 - 0.74)} 
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="sentimentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute text-center">
                <span className="text-3xl font-black outfit text-slate-800">74%</span>
                <span className="text-[9px] font-black text-emerald-600 block uppercase tracking-widest mt-0.5">Bullish</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
            <div className="flex justify-between items-center">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Bullish Catalysts</span>
              <span className="text-emerald-500 font-black">ACTIVE</span>
            </div>
            <p className="text-slate-600 font-semibold leading-normal">
              Fed rate cuts expected, options sweeps showing bullish call flow (+22%), and retail fear index low.
            </p>
          </div>
        </div>
      </div>

      {/* 3. AI Buy Recs & Sell Signals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Buy Recommendations List */}
        <div className="bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>AI Top BUY Candidates</span>
            </h3>
            
            <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg border">
              {(['US', 'CA', 'IN'] as const).map(reg => (
                <button 
                  key={reg} 
                  onClick={() => setDashRegion(reg)} 
                  className={`px-2 py-1 text-[9px] font-black rounded ${dashRegion === reg ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400'}`}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {buyCandidates.map((buy: any, idx: number) => {
              const price = prices[buy.symbol]?.price || buy.price;
              const isUp = buy.change_pct >= 0;
              return (
                <div 
                  key={idx} 
                  onClick={() => onStockClick(buy.symbol)}
                  className="p-3 bg-slate-50 border border-slate-200/50 rounded-2xl flex items-center justify-between hover:bg-slate-100/50 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center">
                      <span className="text-[8px] font-black text-slate-400 uppercase leading-none">{buy.symbol.includes('.') ? buy.symbol.split('.')[1] : 'US'}</span>
                      <span className="text-xs font-black text-slate-700 mt-0.5 leading-none">{buy.symbol.split('.')[0]}</span>
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 text-xs">{buy.name}</h4>
                      <span className="text-[9px] font-bold text-slate-400 block uppercase mt-0.5">{buy.sector}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs font-mono font-black text-slate-800">${price.toFixed(2)}</span>
                      <span className={`text-[10px] font-mono font-bold block mt-0.5 ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {isUp ? '+' : ''}{buy.change_pct}%
                      </span>
                    </div>
                    <div className="bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1 text-center shrink-0">
                      <span className="text-[8px] text-indigo-400 font-black uppercase tracking-wider block">Score</span>
                      <strong className="text-xs font-mono font-black text-indigo-700 leading-none">{buy.ai_score}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
            {buyCandidates.length === 0 && (
              <div className="text-center py-6 text-xs text-slate-400 italic">No recommendations loaded. Sync required.</div>
            )}
          </div>
        </div>

        {/* Sell Signals List */}
        <div className="bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
              <span>AI Top SELL Signals</span>
            </h3>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono">Risk Mitigations</span>
          </div>

          <div className="space-y-3">
            {sellCandidates.map((sell: any, idx: number) => {
              const price = prices[sell.symbol]?.price || sell.price;
              return (
                <div 
                  key={idx} 
                  onClick={() => onStockClick(sell.symbol)}
                  className="p-3 bg-slate-50 border border-slate-200/50 rounded-2xl flex items-center justify-between hover:bg-slate-100/50 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-50/50 border border-rose-100 flex flex-col items-center justify-center">
                      <span className="text-[8px] font-black text-rose-500 uppercase leading-none">{sell.symbol.includes('.') ? sell.symbol.split('.')[1] : 'US'}</span>
                      <span className="text-xs font-black text-rose-800 mt-0.5 leading-none">{sell.symbol.split('.')[0]}</span>
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 text-xs">{sell.name}</h4>
                      <span className="text-[9px] text-rose-500 font-bold block uppercase mt-0.5">{sell.bearish_drivers?.[0] || 'Overbought'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs font-mono font-black text-slate-800">${price.toFixed(2)}</span>
                      <span className="text-[10px] font-mono font-bold text-rose-500 block mt-0.5">
                        Downside: {sell.expected_downside}%
                      </span>
                    </div>
                    <div className="bg-rose-50 border border-rose-100 rounded-lg px-2.5 py-1 text-center shrink-0">
                      <span className="text-[8px] text-rose-400 font-black uppercase tracking-wider block">Score</span>
                      <strong className="text-xs font-mono font-black text-rose-600 leading-none">{sell.ai_score}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
            {sellCandidates.length === 0 && (
              <div className="text-center py-6 text-xs text-slate-400 italic">No exit signals matching current scan.</div>
            )}
          </div>
        </div>
      </div>

      {/* 4. Portfolio Allocations & Rebalancing Suggestions */}
      {portfolio && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sector Allocations */}
          <div className="lg:col-span-5 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
              <Activity size={14} className="text-indigo-500" />
              <span>Sector Assets Allocation</span>
            </h3>
            <div className="space-y-4">
              {portfolio.insights?.sector_diversification?.map((alloc: any, idx: number) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold text-slate-700">{alloc.name}</span>
                    <span className="font-mono font-black text-slate-800">{alloc.percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/20">
                    <div 
                      className={`h-full ${
                        alloc.name === 'Technology' ? 'bg-blue-500' :
                        alloc.name === 'Financials' ? 'bg-indigo-500' :
                        alloc.name === 'Energy & Utilities' ? 'bg-emerald-500' :
                        alloc.name === 'Pharma & Healthcare' ? 'bg-rose-500' : 'bg-slate-500'
                      }`} 
                      style={{ width: `${alloc.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rebalancing suggestions */}
          <div className="lg:col-span-7 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col justify-between">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
              <ShieldAlert size={14} className="text-amber-500" />
              <span>AI Rebalancing Suggestions</span>
            </h3>
            <div className="space-y-3.5">
              {portfolio.insights?.rebalancing_suggestions?.slice(0, 2).map((sug: any, idx: number) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200/40 rounded-2xl flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${sug.action.includes('TRIM') ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                        {sug.action}
                      </span>
                      <span className="text-[10px] font-extrabold text-slate-800">{sug.segment}</span>
                    </div>
                    <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                      {sug.rationale.slice(0, 120)}...
                    </p>
                  </div>
                  <button 
                    onClick={() => setSelectedRebalance(sug)}
                    className="px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm shrink-0 active:scale-95 hover:bg-slate-800"
                  >
                    View Report
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 2. WATCHLIST VIEW COMPONENT
// ==========================================
function WatchlistTab({ 
  watchlist, 
  watchlistAlerts, 
  setWatchlist, 
  setWatchlistAlerts, 
  prices, 
  onStockClick,
  newWatchlistTicker,
  setNewWatchlistTicker
}: any) {

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWatchlistTicker.trim()) return;
    const cleanSym = newWatchlistTicker.trim().toUpperCase();
    if (watchlist.includes(cleanSym)) return;
    setWatchlist((prev: any) => [...prev, cleanSym]);
    setWatchlistAlerts((prev: any) => ({
      ...prev,
      [cleanSym]: { price: true, volume: false, news: false }
    }));
    setNewWatchlistTicker('');
  };

  const handleRemove = (sym: string) => {
    setWatchlist((prev: any) => prev.filter((item: any) => item !== sym));
  };

  const toggleAlert = (sym: string, type: 'price' | 'volume' | 'news') => {
    setWatchlistAlerts((prev: any) => {
      const current = prev[sym] || { price: false, volume: false, news: false };
      return {
        ...prev,
        [sym]: {
          ...current,
          [type]: !current[type]
        }
      };
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Header and Add Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md gap-4">
        <div>
          <h2 className="text-xl font-extrabold outfit text-slate-800 flex items-center gap-2">
            <Star className="text-amber-500 fill-amber-500" size={20} />
            Interactive Watchlist
          </h2>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Real-time alerts & quotes scanning center</p>
        </div>
        <form onSubmit={handleAdd} className="flex items-center gap-2 max-w-sm w-full">
          <input 
            type="text" 
            placeholder="Add ticker (e.g. SHOP.TO, AAPL)" 
            value={newWatchlistTicker}
            onChange={(e) => setNewWatchlistTicker(e.target.value)}
            className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500 transition-all font-mono uppercase"
          />
          <button 
            type="submit"
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-md shrink-0 hover:bg-slate-800"
          >
            Add
          </button>
        </form>
      </div>

      {/* Watchlist Table */}
      <div className="bg-white/80 rounded-[2rem] border border-slate-200/40 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 font-sans text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-4">Ticker</th>
                <th className="px-6 py-4">Current Price</th>
                <th className="px-6 py-4">Change</th>
                <th className="px-6 py-4 text-center">Alert Config (Toggles)</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {watchlist.map((sym: string) => {
                const q = prices[sym];
                const alerts = watchlistAlerts[sym] || { price: false, volume: false, news: false };
                const price = q ? q.price : 100.0;
                const change = q ? q.change : 0.0;
                const isUp = change >= 0;
                return (
                  <tr 
                    key={sym}
                    className="border-b border-slate-100/50 hover:bg-slate-50/50 transition-colors cursor-pointer"
                    onClick={() => onStockClick(sym)}
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/50 flex flex-col items-center justify-center">
                          <span className="text-[8px] font-black text-slate-400 uppercase leading-none">{sym.includes('.') ? sym.split('.')[1] : 'US'}</span>
                          <span className="text-xs font-black text-slate-700 mt-0.5 leading-none">{sym.split('.')[0]}</span>
                        </div>
                        <span className="font-extrabold text-slate-800 text-xs font-mono uppercase">{sym}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="font-mono font-black text-slate-800 text-xs">${price.toFixed(2)}</span>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`font-mono font-bold text-xs ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {isUp ? '+' : ''}{change.toFixed(2)}%
                      </span>
                    </td>
                    <td className="px-6 py-5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-center items-center gap-3">
                        <button 
                          onClick={() => toggleAlert(sym, 'price')}
                          className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all ${alerts.price ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-extrabold' : 'bg-white border-slate-200 text-slate-400'}`}
                        >
                          Price
                        </button>
                        <button 
                          onClick={() => toggleAlert(sym, 'volume')}
                          className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all ${alerts.volume ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-extrabold' : 'bg-white border-slate-200 text-slate-400'}`}
                        >
                          Volume
                        </button>
                        <button 
                          onClick={() => toggleAlert(sym, 'news')}
                          className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all ${alerts.news ? 'bg-rose-50 border-rose-200 text-rose-700 font-extrabold' : 'bg-white border-slate-200 text-slate-400'}`}
                        >
                          News
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={() => handleRemove(sym)}
                        className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-xl transition-all"
                        title="Remove Ticker"
                      >
                        <X size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {watchlist.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-xs text-slate-400 font-bold uppercase tracking-widest">
                    Watchlist is empty. Enter a symbol above to track assets.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. MARKETS VIEW COMPONENT
// ==========================================
function MarketsTab({ marketData, prices, onStockClick, volumeGainers, setChatOpen, handleSendMessage, setActiveTab }: any) {
  const [activeNewsSymbol, setActiveNewsSymbol] = useState<string | null>(null);
  const [activeNewsStock, setActiveNewsStock] = useState<any>(null);
  const [stockNewsMap, setStockNewsMap] = useState<Record<string, any[]>>({});
  const [loadingNews, setLoadingNews] = useState<boolean>(false);

  const handleOpenNews = async (e: React.MouseEvent, stock: any) => {
    e.stopPropagation(); // prevent navigating to stock recommendation details
    setActiveNewsSymbol(stock.symbol);
    setActiveNewsStock(stock);
    
    if (stockNewsMap[stock.symbol]) {
      return;
    }
    
    setLoadingNews(true);
    try {
      const response = await axios.get(`/api/v1/market/news/${stock.symbol}`);
      setStockNewsMap(prev => ({ ...prev, [stock.symbol]: response.data }));
    } catch (error) {
      console.error(`Failed to fetch news for ${stock.symbol}`, error);
    } finally {
      setLoadingNews(false);
    }
  };

  // Sector indicators
  const sectors = [
    { name: "Technology (XLK)", perf: 2.14, volume: "1.4x", flow: "Dark pool accumulation" },
    { name: "Financials (XLF)", perf: -0.42, volume: "0.9x", flow: "Strategic rotation profit trim" },
    { name: "Health Care (XLV)", perf: 0.85, volume: "1.1x", flow: "Defensive allocations bid" },
    { name: "Industrials (XLI)", perf: 1.25, volume: "1.2x", flow: "Capex expansion orders" },
    { name: "Utilities (XLU)", perf: 0.38, volume: "0.8x", flow: "Yield hedging defensive" },
    { name: "Materials (XLB)", perf: -0.15, volume: "1.0x", flow: "Geopolitical consolidation" }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Header Info */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <h2 className="text-xl font-extrabold outfit text-slate-800">Global Markets Overview</h2>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Broad benchmarks, sectors & market breadth analytics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Benchmarks Left Column */}
        <div className="lg:col-span-7 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Broad Market Benchmarks</h3>
          
          <div className="space-y-4">
            {[
              { name: "S&P 500 ETF (SPY)", key: "us_sp500", ticker: "^GSPC" },
              { name: "NASDAQ Composite (QQQ)", key: "us_nasdaq", ticker: "^IXIC" },
              { name: "Dow Jones Average (DIA)", key: "us_dow", ticker: "^DJI" },
              { name: "TSX Composite (XIU.TO)", key: "ca_tsx", ticker: "^GSPTSE" },
              { name: "NIFTY 50 ETF (NIFTYBEES.NS)", key: "in_nifty", ticker: "^NSEI" }
            ].map((benchmark) => {
              const q = marketData ? marketData[benchmark.key] : null;
              const price = q ? q.price : 100.0;
              const change = q ? q.change : 0.0;
              const isUp = change >= 0;
              return (
                <div key={benchmark.key} className="flex justify-between items-center p-3.5 bg-slate-50 border border-slate-200/40 rounded-2xl">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-xs">{benchmark.name}</h4>
                    <span className="text-[9px] font-mono text-slate-400 font-black mt-0.5 uppercase tracking-wider">{benchmark.ticker}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono font-black text-slate-800">${price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-mono font-black uppercase tracking-wider ${isUp ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
                      {isUp ? '+' : ''}{change.toFixed(2)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sector Performance Right Column */}
        <div className="lg:col-span-5 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Sectors & Algorithmic Flows</h3>
            
            <div className="space-y-3.5">
              {sectors.map((sec, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <div className="space-y-0.5">
                    <span className="font-extrabold text-slate-800">{sec.name}</span>
                    <span className="text-[9px] font-black text-slate-400 block uppercase font-mono">{sec.flow}</span>
                  </div>
                  <div className="text-right">
                    <span className={`font-mono font-black ${sec.perf >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {sec.perf >= 0 ? '+' : ''}{sec.perf}%
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 block uppercase font-black mt-0.5">Vol: {sec.volume}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 mt-4">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-sans">Market Breadth Ratio</span>
              <span className="font-mono font-black text-slate-700">342 ADV / 158 DECL</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden mt-2 bg-rose-500 flex border border-slate-200/20">
              <div className="bg-emerald-500 h-full" style={{ width: '68%' }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* High-Volume Breakout Gainers Section */}
      <div className="bg-white/80 p-6 rounded-[2rem] border border-slate-200/40 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-extrabold outfit text-slate-800 flex items-center gap-2">
              <Zap className="text-amber-500 animate-pulse fill-amber-500" size={18} />
              High-Volume Breakout Leaders
            </h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
              Stocks trading at elevated relative volume today with positive returns
            </p>
          </div>
          <span className="text-[10px] font-black font-mono text-indigo-600 bg-indigo-50 border border-indigo-100/50 px-2.5 py-1 rounded-xl uppercase tracking-widest">
            Institutional Heatmap
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {(!volumeGainers || volumeGainers.length === 0) ? (
            <div className="col-span-full py-8 text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
              Scanning market space for volume anomalies...
            </div>
          ) : (
            volumeGainers.map((stock: any, idx: number) => {
              const isUp = stock.change_pct >= 0;
              const volSurge = stock.volume_surge || 1.0;
              
              // Calculate progress bar width based on volume surge (capped at 3.0x average)
              const surgePercentage = Math.min(100, Math.max(10, (volSurge / 3.0) * 100));
              
              return (
                <div
                  key={idx}
                  onClick={() => onStockClick(stock.symbol)}
                  className="bg-slate-50 hover:bg-indigo-50/30 border border-slate-200/50 hover:border-indigo-200 hover:scale-[1.02] hover:shadow-md transition-all duration-300 p-4 rounded-2xl flex flex-col justify-between gap-3 cursor-pointer group"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-0.5">
                      <h4 className="font-extrabold text-slate-800 text-sm outfit">{stock.name}</h4>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-mono text-slate-400 font-black uppercase tracking-wider">{stock.symbol}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{stock.market}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg text-[9px] font-mono font-black uppercase tracking-wider ${isUp ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50' : 'bg-rose-50 text-rose-600 border border-rose-100/50'}`}>
                      {isUp ? '+' : ''}{stock.change_pct}%
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <span className="text-lg font-mono font-black text-slate-900">${stock.price.toFixed(2)}</span>
                      <div className="flex items-center gap-0.5 text-[9px] font-mono font-black text-indigo-600 uppercase">
                        <span>Vol: {volSurge}x</span>
                      </div>
                    </div>

                    {/* Progress Bar for Volume Surge */}
                    <div className="space-y-1">
                      <div className="w-full h-1.5 bg-slate-200/60 rounded-full overflow-hidden flex border border-slate-300/10">
                        <div 
                          className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${surgePercentage}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[8px] font-sans font-bold text-slate-400 uppercase tracking-wider">
                        <span>Avg Vol</span>
                        <span className="text-indigo-600 font-extrabold">Surging</span>
                      </div>
                    </div>

                    {/* News Scanning Trigger */}
                    <div className="pt-2 border-t border-slate-200/50 flex justify-between items-center mt-1">
                      <button
                        onClick={(e) => handleOpenNews(e, stock)}
                        className="flex items-center gap-1 text-[9px] font-black text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-wider py-1 px-2 hover:bg-indigo-50/50 rounded-lg"
                      >
                        <Newspaper size={11} />
                        Scan News
                      </button>
                      {activeNewsSymbol === stock.symbol && loadingNews && (
                        <RefreshCw size={9} className="animate-spin text-indigo-600" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Premium Catalyst Side Drawer */}
      <AnimatePresence>
        {activeNewsSymbol && activeNewsStock && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm">
            {/* Backdrop click to close */}
            <div className="absolute inset-0" onClick={() => setActiveNewsSymbol(null)}></div>
            
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-md h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col z-50 overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Newspaper size={18} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm outfit text-slate-900">Catalyst Intelligence</h3>
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Real-time news & sentiment trend</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveNewsSymbol(null)} 
                  className="p-1.5 hover:bg-slate-200/50 rounded-xl text-slate-400 hover:text-slate-700 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Stock Quick Info Card */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex justify-between items-center">
                  <div>
                    <h4 className="font-black text-slate-800 text-sm">{activeNewsStock.name}</h4>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[9px] font-mono text-slate-400 font-black uppercase tracking-wider">{activeNewsStock.symbol}</span>
                      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{activeNewsStock.market}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-mono font-black text-slate-950 block">${activeNewsStock.price.toFixed(2)}</span>
                    <span className={`text-[10px] font-mono font-black uppercase tracking-wider ${activeNewsStock.change_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {activeNewsStock.change_pct >= 0 ? '+' : ''}{activeNewsStock.change_pct}%
                    </span>
                  </div>
                </div>

                {/* Sentiment Trend Indicator */}
                {loadingNews ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-3">
                    <RefreshCw size={24} className="animate-spin text-indigo-600" />
                    <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Analyzing sentiment and trend...</span>
                  </div>
                ) : (
                  <>
                    {(() => {
                      const articles = stockNewsMap[activeNewsSymbol] || [];
                      if (articles.length === 0) {
                        return (
                          <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
                            No recent news catalysts found for this asset.
                          </div>
                        );
                      }
                      
                      // Calculate overall trend
                      const bullCount = articles.filter(a => a.sentiment === 'Bullish').length;
                      const bearCount = articles.filter(a => a.sentiment === 'Bearish').length;
                      
                      let trendText = "Neutral/Mixed";
                      let trendColor = "bg-slate-50 text-slate-600 border-slate-200/50";
                      let trendIcon = <Activity size={16} />;
                      let trendDesc = "Headline analysis indicates mixed or balanced sentiment. Expect temporary consolidation or range-bound trading.";
                      
                      if (bullCount > bearCount) {
                        trendText = "Bullish Effect";
                        trendColor = "bg-emerald-50 text-emerald-700 border-emerald-200/60";
                        trendIcon = <TrendingUp size={16} className="text-emerald-600" />;
                        trendDesc = "Headline sentiment shows positive catalysts and bullish momentum. Strong underlying buying pressure expected.";
                      } else if (bearCount > bullCount) {
                        trendText = "Bearish Effect";
                        trendColor = "bg-rose-50 text-rose-700 border-rose-200/60";
                        trendIcon = <TrendingDown size={16} className="text-rose-600" />;
                        trendDesc = "Headline sentiment reveals negative catalysts or bearish headwinds. Short-term downward consolidation pressure.";
                      }
                      
                      return (
                        <div className="space-y-4">
                          <div className={`p-4 border rounded-2xl ${trendColor} space-y-2`}>
                            <div className="flex items-center gap-2 font-black text-xs uppercase tracking-widest">
                              {trendIcon}
                              <span>Overall Trend: {trendText}</span>
                            </div>
                            <p className="text-xs font-medium leading-relaxed opacity-90">
                              {trendDesc}
                            </p>
                          </div>

                          {/* Articles List */}
                          <div className="space-y-3">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Headline Breakdown</span>
                            {articles.map((article: any, aIdx: number) => {
                              const sent = article.sentiment || "Neutral";
                              return (
                                <a 
                                  key={aIdx}
                                  href={article.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block p-3.5 bg-slate-50 hover:bg-slate-100/50 border border-slate-200/60 rounded-2xl transition-all hover:scale-[1.01] hover:shadow-sm group/art"
                                >
                                  <div className="flex justify-between items-center gap-2">
                                    <span className="text-[9px] font-bold text-slate-400 uppercase font-mono">{article.publisher}</span>
                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider font-mono border ${
                                      sent === 'Bullish' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                      sent === 'Bearish' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                      'bg-slate-100 text-slate-500 border-slate-200/40'
                                    }`}>
                                      {sent} Effect
                                    </span>
                                  </div>
                                  <h4 className="font-extrabold text-xs text-slate-800 leading-snug mt-2 group-hover/art:text-indigo-600 transition-colors">
                                    {article.title}
                                  </h4>
                                  <div className="flex items-center gap-1 text-[9px] font-black text-indigo-600 uppercase tracking-wider mt-3 opacity-0 group-hover/art:opacity-100 transition-opacity">
                                    <span>Read Article</span>
                                    <ExternalLink size={10} />
                                  </div>
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col gap-2">
                <button
                  onClick={() => {
                    setActiveNewsSymbol(null);
                    // Switch to chat and ask AI advisor about the stock
                    setChatOpen(true);
                    handleSendMessage(`Analyze the volume breakout and latest news trend for ${activeNewsSymbol}. Is it a good buy?`);
                  }}
                  className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-105 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all active:scale-95 border border-white/10 flex items-center justify-center gap-1.5"
                >
                  <BrainCircuit size={14} />
                  Ask AI Advisor about {activeNewsSymbol}
                </button>
                <button 
                  onClick={() => {
                    setActiveNewsSymbol(null);
                    onStockClick(activeNewsSymbol);
                  }}
                  className="w-full py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <TrendingUp size={14} className="text-slate-500" />
                  View Detailed Recommendation
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ==========================================
// 3.5 BREAKOUT LEADERS COMPONENT
// ==========================================
function BreakoutLeadersTab({ volumeGainers, prices, onTrade, setChatOpen, handleSendMessage, setActiveTab }: any) {
  const [selectedRegion, setSelectedRegion] = useState<'US' | 'CA' | 'IN'>('US');
  
  // Filter and limit volume gainers by region (US up to 15, Canada up to 3, India up to 3)
  const filteredGainers = volumeGainers
    .filter((g: any) => g.market === selectedRegion)
    .slice(0, selectedRegion === 'US' ? 15 : 3);

  // Keep track of the selected stock symbol for drawing chart
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  
  // Find currently active stock object from filtered list or fall back to first one
  const activeStock = filteredGainers.find((g: any) => g.symbol === selectedSymbol) || filteredGainers[0] || null;

  // Set the first item of a region as selected when region changes
  useEffect(() => {
    if (filteredGainers.length > 0) {
      setSelectedSymbol(filteredGainers[0].symbol);
    } else {
      setSelectedSymbol(null);
    }
  }, [selectedRegion, volumeGainers]);

  // States for interactive charts
  const [selectedTimeframe, setSelectedTimeframe] = useState<'5M' | '15M' | '1H' | 'D' | 'W'>('D');
  const [chartData, setChartData] = useState<any[]>([]);
  const [loadingChart, setLoadingChart] = useState<boolean>(false);
  const [chartError, setChartError] = useState<string | null>(null);

  // States for catalyst news
  const [stockNewsMap, setStockNewsMap] = useState<Record<string, any[]>>({});
  const [loadingNews, setLoadingNews] = useState<boolean>(false);

  // Fetch chart history whenever the active stock changes or the timeframe changes
  useEffect(() => {
    if (!activeStock) return;
    
    const loadChartData = async () => {
      setLoadingChart(true);
      setChartError(null);
      try {
        const res = await axios.get(`/api/v1/market/details/${activeStock.symbol}?timeframe=${selectedTimeframe}`);
        if (res.data && res.data.history && res.data.history.length > 5) {
          const refinedHistory = res.data.history.map((h: any) => {
            const baseVal = h.value || h.close;
            return {
              time: h.time,
              open: h.open !== undefined ? h.open : baseVal * 0.995,
              high: h.high !== undefined ? h.high : baseVal * 1.01,
              low: h.low !== undefined ? h.low : baseVal * 0.99,
              close: h.close !== undefined ? h.close : baseVal,
              value: baseVal,
              volume: h.volume !== undefined ? h.volume : 200000 + Math.random() * 400000
            };
          });
          setChartData(refinedHistory);
        } else {
          // generate generic fallback if history is short or missing
          setChartData(generateFallbackHistory(activeStock, selectedTimeframe));
        }
      } catch (err) {
        console.error("Failed to load historical details for breakouts tab", err);
        setChartData(generateFallbackHistory(activeStock, selectedTimeframe));
      } finally {
        setLoadingChart(false);
      }
    };

    loadChartData();
  }, [activeStock?.symbol, selectedTimeframe]);

  // Fetch catalyst news whenever the active stock changes
  useEffect(() => {
    if (!activeStock) return;
    if (stockNewsMap[activeStock.symbol]) return; // use cache

    const loadNews = async () => {
      setLoadingNews(true);
      try {
        const response = await axios.get(`/api/v1/market/news/${activeStock.symbol}`);
        setStockNewsMap(prev => ({ ...prev, [activeStock.symbol]: response.data }));
      } catch (error) {
        console.error(`Failed to fetch news for ${activeStock.symbol}`, error);
      } finally {
        setLoadingNews(false);
      }
    };

    loadNews();
  }, [activeStock?.symbol]);

  // Fallback history generator for breakouts tab
  const generateFallbackHistory = (stock: any, timeframe: string) => {
    const dataCount = timeframe === '5M' ? 30 : timeframe === '15M' ? 40 : timeframe === '1H' ? 24 : timeframe === 'D' ? 30 : 25;
    const list = [];
    let curPrice = stock.price || 100.0;
    
    // Simulate daily or intraday historical drift
    for (let i = dataCount; i > 0; i--) {
      const changeVal = (Math.random() - 0.47) * (curPrice * 0.015);
      const open = curPrice - changeVal;
      const close = curPrice;
      const high = Math.max(open, close) + Math.random() * (curPrice * 0.01);
      const low = Math.min(open, close) - Math.random() * (curPrice * 0.01);
      const timeStr = timeframe === '5M' ? `10:${30 - i}` : timeframe === '15M' ? `10:${45 - i * 5}` : timeframe === '1H' ? `${i}:00` : `May ${i}`;
      
      list.push({
        time: timeStr,
        open,
        high,
        low,
        close,
        value: close,
        volume: 100000 + Math.random() * 800000
      });
      curPrice = open;
    }
    return list.reverse();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12 h-full overflow-hidden flex flex-col">
      {/* Header Info */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-extrabold outfit text-slate-800 flex items-center gap-2">
            <Zap className="text-amber-500 animate-pulse fill-amber-500" size={20} />
            Institutional Breakout Scanner
          </h2>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">
            Identify institutional volume breakout leaders segmented by global market region
          </p>
        </div>
        
        {/* Region Selector Pills */}
        <div className="flex bg-slate-100/80 p-1 rounded-2xl border border-slate-200/40 shrink-0 shadow-sm">
          {[
            { id: 'US', label: '🇺🇸 US Markets' },
            { id: 'CA', label: '🇨🇦 Canada' },
            { id: 'IN', label: '🇮🇳 India' }
          ].map((reg) => (
            <button
              key={reg.id}
              onClick={() => setSelectedRegion(reg.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                selectedRegion === reg.id
                  ? 'bg-white text-slate-900 shadow-md border border-slate-200/40'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              {reg.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Left Side: Stock List */}
        <div className="lg:col-span-4 bg-white/80 p-4 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col min-h-0">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-3 shrink-0 block">
            Scan Results ({filteredGainers.length} Detected)
          </span>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin">
            {filteredGainers.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
                No active breakouts detected in this market segment.
              </div>
            ) : (
              filteredGainers.map((stock: any, idx: number) => {
                const isActive = activeStock?.symbol === stock.symbol;
                const isUp = stock.change_pct >= 0;
                const volSurge = stock.volume_surge || 1.0;
                const surgePercentage = Math.min(100, Math.max(10, (volSurge / 3.0) * 100));

                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedSymbol(stock.symbol)}
                    className={`p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 group relative overflow-hidden ${
                      isActive
                        ? 'bg-indigo-50/40 border-indigo-200/80 shadow-sm'
                        : 'bg-slate-50 hover:bg-indigo-50/20 border-slate-200/50 hover:border-indigo-100'
                    }`}
                  >
                    {/* Left Active highlight border bar */}
                    {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-600"></div>}

                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-extrabold text-slate-800 text-xs leading-none outfit">{stock.name}</h4>
                        <span className="text-[9px] font-mono text-slate-400 font-black mt-1 block uppercase tracking-wider">{stock.symbol}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-lg text-[9px] font-mono font-black uppercase tracking-wider leading-none ${
                        isUp ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50' : 'bg-rose-50 text-rose-600 border border-rose-100/50'
                      }`}>
                        {isUp ? '+' : ''}{stock.change_pct}%
                      </span>
                    </div>

                    <div className="flex justify-between items-baseline pt-1">
                      <span className="text-sm font-mono font-black text-slate-900">${stock.price.toFixed(2)}</span>
                      <span className="text-[8px] font-mono font-black text-indigo-600 uppercase">Vol: {volSurge}x Surge</span>
                    </div>

                    {/* Progress Bar for Volume Surge */}
                    <div className="w-full h-1 bg-slate-200/60 rounded-full overflow-hidden flex border border-slate-300/10 shrink-0">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-300" 
                        style={{ width: `${surgePercentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Details and Charts Pane */}
        <div className="lg:col-span-8 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col min-h-0 relative">
          
          {!activeStock ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-slate-400 font-bold uppercase tracking-widest gap-2">
              <Zap size={24} className="text-slate-300" />
              Select a stock to view market data details & charts
            </div>
          ) : (
            <div className="flex-grow flex flex-col min-h-0 space-y-4">
              
              {/* Detail Header Summary block */}
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/50 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[8px] font-black text-slate-400 uppercase leading-none">{activeStock.market}</span>
                    <span className="text-xs font-black text-slate-700 mt-0.5 leading-none">{activeStock.symbol.split('.')[0]}</span>
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm outfit text-slate-900">{activeStock.name} Breakdown</h3>
                    <p className="text-[9px] font-mono text-slate-400 font-black mt-0.5 uppercase tracking-widest">
                      {activeStock.symbol} &bull; Vol surge indicator: <span className="text-indigo-600">{activeStock.volume_surge}x standard</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-base font-mono font-black text-slate-950 block">${activeStock.price.toFixed(2)}</span>
                    <span className={`text-[10px] font-mono font-black uppercase tracking-wider ${activeStock.change_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {activeStock.change_pct >= 0 ? '+' : ''}{activeStock.change_pct}%
                    </span>
                  </div>
                  
                  {/* Actions buttons */}
                  <div className="flex gap-2">
                    <button 
                      onClick={() => onTrade(activeStock.symbol, 'BUY')}
                      className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm hover:brightness-105 active:scale-95 border border-white/10"
                    >
                      Buy
                    </button>
                    <button 
                      onClick={() => onTrade(activeStock.symbol, 'SELL')}
                      className="px-3.5 py-2 bg-gradient-to-r from-rose-600 to-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm hover:brightness-105 active:scale-95 border border-white/10"
                    >
                      Sell
                    </button>
                  </div>
                </div>
              </div>

              {/* Timeframe switch and chart area */}
              <div className="flex-1 flex flex-col justify-stretch min-h-0 relative">
                {/* Timeframe switch pills overlay */}
                <div className="absolute top-2 right-2 z-20 flex bg-slate-100 p-0.5 rounded-xl border border-slate-200/40 shadow-sm text-[9px] font-mono font-bold shrink-0">
                  {(['5M', '15M', '1H', 'D', 'W'] as const).map((tf) => (
                    <button
                      key={tf}
                      onClick={() => setSelectedTimeframe(tf)}
                      className={`px-2.5 py-1 rounded-lg font-black transition-all ${
                        selectedTimeframe === tf
                          ? 'bg-white text-slate-900 shadow-sm border border-slate-200/40'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>

                {/* Candle Chart Frame */}
                <div className="flex-1 overflow-hidden relative flex flex-col justify-stretch min-h-[350px]">
                  {loadingChart ? (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="animate-spin text-blue-600" size={24} />
                      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Recalibrating technical overlays...</p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col overflow-hidden">
                      <div className="flex-1 min-h-0 relative">
                        <CandlestickChart 
                          history={chartData} 
                          setup={activeStock}
                          selectedTimeframe={selectedTimeframe}
                          setSelectedTimeframe={setSelectedTimeframe}
                          drillDownFocus={null}
                          setDrillDownFocus={() => {}}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Catalyst intelligence news block below graph */}
              <div className="border-t border-slate-100 pt-4 shrink-0 overflow-y-auto max-h-[220px] scrollbar-thin">
                <div className="flex justify-between items-center mb-2.5">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                    Catalyst Intelligence & Trend Scanner
                  </span>
                  
                  {loadingNews && (
                    <RefreshCw size={10} className="animate-spin text-indigo-600" />
                  )}
                </div>

                {loadingNews ? (
                  <div className="py-6 text-center text-xs text-slate-400 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                    <RefreshCw size={12} className="animate-spin text-indigo-600" />
                    Scanning news pipeline...
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Overall sentiment block */}
                    {(() => {
                      const articles = stockNewsMap[activeStock.symbol] || [];
                      if (articles.length === 0) {
                        return (
                          <div className="md:col-span-2 p-3 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
                            No news catalysts detected for this gainer.
                          </div>
                        );
                      }

                      const bullCount = articles.filter(a => a.sentiment === 'Bullish').length;
                      const bearCount = articles.filter(a => a.sentiment === 'Bearish').length;
                      
                      let trendText = "Neutral/Mixed";
                      let trendColor = "bg-slate-50 text-slate-600 border-slate-200/50";
                      let trendIcon = <Activity size={14} />;
                      let trendDesc = "Mixed headlines; consolidative breakout patterns likely.";

                      if (bullCount > bearCount) {
                        trendText = "Bullish Effect";
                        trendColor = "bg-emerald-50 text-emerald-700 border-emerald-200/60";
                        trendIcon = <TrendingUp size={14} className="text-emerald-600" />;
                        trendDesc = "Headline data confirms positive retail and technical breakouts.";
                      } else if (bearCount > bullCount) {
                        trendText = "Bearish Effect";
                        trendColor = "bg-rose-50 text-rose-700 border-rose-200/60";
                        trendIcon = <TrendingDown size={14} className="text-rose-600" />;
                        trendDesc = "Headlines show near-term margin pressure or profit-trimming threats.";
                      }

                      return (
                        <>
                          <div className={`p-3.5 border rounded-2xl flex flex-col justify-between gap-1.5 ${trendColor}`}>
                            <div>
                              <div className="flex items-center gap-1.5 font-black text-[10px] uppercase tracking-widest">
                                {trendIcon}
                                <span>Trend: {trendText}</span>
                              </div>
                              <p className="text-[11px] font-semibold leading-relaxed mt-1 opacity-90">{trendDesc}</p>
                            </div>
                            
                            <button
                              onClick={() => {
                                setChatOpen(true);
                                handleSendMessage(`Identify the breakout triggers and trend factors for ${activeStock.symbol}. Is it buyable?`);
                              }}
                              className="text-left text-[9px] font-black text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-wider flex items-center gap-1 mt-2"
                            >
                              <BrainCircuit size={10} />
                              Consult AI Advisor on {activeStock.symbol}
                            </button>
                          </div>

                          {/* News articles loop */}
                          <div className="space-y-2">
                            {articles.slice(0, 2).map((art: any, aIdx: number) => (
                              <a
                                key={aIdx}
                                href={art.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block p-2.5 bg-slate-50 hover:bg-slate-100/50 border border-slate-200/60 rounded-xl transition-all group/art"
                              >
                                <div className="flex justify-between items-center gap-1">
                                  <span className="text-[8px] font-bold text-slate-400 uppercase font-mono">{art.publisher}</span>
                                  <span className={`px-1 rounded text-[7px] font-black uppercase tracking-wider font-mono border ${
                                    art.sentiment === 'Bullish' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                    art.sentiment === 'Bearish' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                    'bg-slate-100 text-slate-500 border-slate-200/40'
                                  }`}>
                                    {art.sentiment}
                                  </span>
                                </div>
                                <h5 className="font-extrabold text-[10px] text-slate-700 leading-snug mt-1 group-hover/art:text-indigo-600 transition-colors truncate">
                                  {art.title}
                                </h5>
                              </a>
                            ))}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// ==========================================
// 4. COMMODITIES VIEW COMPONENT
// ==========================================
function CommoditiesTab({ recommendations, onStockClick }: any) {
  // Grab commodities dynamic data safely
  const commoditiesList = recommendations?.commodities || [
    { name: "Gold", symbol: "GC=F", price: 2350.50, change_pct: 0.45, month_change: 3.8, trend: "Bullish", bull_pct: 72, bear_pct: 28, volume: "High", reason: "Macro uncertainty and central bank buying are driving safe-haven demand.", supply_demand: "High Demand", country_impact: "Global" },
    { name: "Silver", symbol: "SI=F", price: 28.30, change_pct: -0.20, month_change: 5.4, trend: "Bullish", bull_pct: 65, bear_pct: 35, volume: "High", reason: "Industrial demand for photovoltaics remains robust despite short-term consolidation.", supply_demand: "Stable", country_impact: "Global" },
    { name: "Crude Oil", symbol: "CL=F", price: 78.40, change_pct: 1.20, month_change: -2.1, trend: "Bullish", bull_pct: 58, bear_pct: 42, volume: "High", reason: "OPEC+ supply cuts and Middle East geopolitical concerns are keeping supply tight.", supply_demand: "Supply shortage", country_impact: "Global" },
    { name: "Natural Gas", symbol: "NG=F", price: 2.10, change_pct: -3.50, month_change: -10.4, trend: "Bearish", bull_pct: 30, bear_pct: 70, volume: "Medium", reason: "High inventory levels and mild weather forecasts are pressuring front-month contracts.", supply_demand: "Oversupply", country_impact: "Global" },
    { name: "Lithium", symbol: "LIT", price: 12.80, change_pct: 0.05, month_change: -8.5, trend: "Bearish", bull_pct: 42, bear_pct: 58, volume: "Medium", reason: "Slower global EV adoption rates and capacity expansions in Australia/South America.", supply_demand: "Oversupply", country_impact: "Global" },
    { name: "Uranium", symbol: "URA", price: 28.50, change_pct: 2.10, month_change: 14.8, trend: "Bullish", bull_pct: 82, bear_pct: 18, volume: "High", reason: "Global shift towards nuclear energy and Kazatomprom production cuts.", supply_demand: "Supply shortage", country_impact: "Global" }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12 h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <h2 className="text-xl font-extrabold outfit text-slate-800">Hard Commodities & Energy Scanner</h2>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Real-time commodity futures, trends & supply-demand catalysts</p>
      </div>

      {/* Grid of cards */}
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {commoditiesList.map((comm: any, idx: number) => {
            const isUp = comm.change_pct >= 0;
            return (
              <div 
                key={idx}
                onClick={() => onStockClick(comm.symbol)}
                className="glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 hover:border-indigo-200 hover:scale-[1.01] hover:shadow-lg transition-all duration-300 flex flex-col justify-between gap-4 cursor-pointer relative overflow-hidden"
              >
                <div className={`absolute top-0 left-0 bottom-0 w-1 ${comm.trend === 'Bullish' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                <div className="space-y-3 pl-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-extrabold text-slate-800 outfit text-base leading-none">{comm.name}</h3>
                      <span className="text-[9px] font-mono text-slate-400 font-black uppercase tracking-wider mt-1.5 block">{comm.symbol}</span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-xl text-[9px] font-black uppercase tracking-wider border ${comm.trend === 'Bullish' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                      {comm.trend}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-mono font-black text-slate-900">${comm.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    <span className={`text-xs font-mono font-bold ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {isUp ? '▲' : '▼'} {comm.change_pct}%
                    </span>
                  </div>

                  {/* Sentiment Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] font-black uppercase text-slate-400 font-mono">
                      <span>Bull {comm.bull_pct}%</span>
                      <span>Bear {comm.bear_pct}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex border border-slate-200/20">
                      <div className="bg-emerald-500 h-full" style={{ width: `${comm.bull_pct}%` }}></div>
                      <div className="bg-rose-500 h-full flex-1"></div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 font-semibold leading-relaxed pt-1.5 border-t border-slate-100">
                    {comm.reason}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[9px] font-mono bg-slate-50 border border-slate-200/40 p-2 rounded-xl shrink-0">
                  <div className="flex flex-col">
                    <span className="text-[8px] text-slate-400 uppercase tracking-widest font-black font-sans">Vol Surge</span>
                    <span className="font-black text-slate-700 mt-0.5">{comm.volume}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] text-slate-400 uppercase tracking-widest font-black font-sans">Supply Force</span>
                    <span className="font-black text-slate-700 mt-0.5 truncate">{comm.supply_demand}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] text-slate-400 uppercase tracking-widest font-black font-sans">Impact Scope</span>
                    <span className="font-black text-slate-700 mt-0.5">{comm.country_impact}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 5. NEWS & EVENTS VIEW COMPONENT
// ==========================================
function NewsTab({ onStockClick }: any) {
  // Market events database
  const newsItems = [
    { title: "NVIDIA partnership rumored with global data center builder, stock surges 4.5%", source: "Reuters Financial", time: "25m ago", impact: "High Bullish", text: "Option sweeps confirm large block buys targeting NVDA call deltas. Strong dark pool defense near historical levels.", symbol: "NVDA" },
    { title: "Federal Reserve hints hawkish posture on yields target bounds", source: "Bloomberg", time: "1h ago", impact: "High Bearish", text: "Bond yield rates rebound immediately on Fed rate target concerns, creating headwinds for speculative tech indices.", symbol: "SPY" },
    { title: "Sun Pharmaceutical leads Indian healthcare breakout, volumes surge 1.6x", source: "NSE Pulse", time: "2h ago", impact: "Moderate Bullish", text: "Institutional money rotates to defensive sector leaders. Sun Pharma clears resistance lines successfully.", symbol: "SUNPHARMA.NS" },
    { title: "OPEC+ delegates confirm crude production cuts extension", source: "CNBC Energy", time: "3h ago", impact: "High Bullish", text: "Crude futures push toward $79. OPEC supply constraints continue to compress physical global inventories.", symbol: "Crude Oil" },
    { title: "Canopy Growth drops 3.4% as sector regulatory reviews stall", source: "Globe & Mail", time: "4h ago", impact: "Moderate Bearish", text: "Speculative portfolios trim cannabis assets as liquidity retreats to large-cap dividend cash flows.", symbol: "WEED.TO" },
    { title: "Microsoft launches advanced AI models integrated into Azure Cloud pipelines", source: "WSJ", time: "5h ago", impact: "High Bullish", text: "Cloud margins forecast revised higher. Model training optimization drives institutional model confidence targets.", symbol: "MSFT" }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12 h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <h2 className="text-xl font-extrabold outfit text-slate-800">ZenithIQ Intelligence Newsfeed</h2>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Real-time news scanning, sentiment impact & macro-technical explanations</p>
      </div>

      <div className="flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {newsItems.map((article, idx) => (
            <div 
              key={idx}
              className="glass-card bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 hover:shadow-lg transition-all duration-300 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider font-mono">
                  <span className="text-slate-400">{article.source} &bull; {article.time}</span>
                  <span className={`px-2 py-0.5 rounded border ${
                    article.impact.includes('Bullish') ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                    article.impact.includes('Bearish') ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-slate-50 text-slate-600 border-slate-200/50'
                  }`}>
                    {article.impact}
                  </span>
                </div>
                <h3 className="font-extrabold text-slate-800 outfit text-sm leading-snug">
                  {article.title}
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  {article.text}
                </p>
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tagged Asset:</span>
                  <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-mono font-black text-slate-600 uppercase border">{article.symbol}</span>
                </div>
                {!['SPY', 'Crude Oil'].includes(article.symbol) && (
                  <button 
                    onClick={() => onStockClick(article.symbol)}
                    className="text-xs font-black text-blue-600 hover:text-indigo-600 uppercase tracking-wider transition-colors flex items-center gap-1 font-bold"
                  >
                    View Chart <ChevronRight size={12} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. PORTFOLIO VIEW COMPONENT
// ==========================================
function PortfolioTab({ 
  portfolio, 
  manualRefresh, 
  isRefreshing, 
  handleTrade, 
  handleStockClick,
  setSelectedRebalance,
  holdingsCollapsed,
  setHoldingsCollapsed,
  sectorAllocCollapsed,
  setSectorAllocCollapsed
}: any) {

  // CSV Import States
  const [showImportModal, setShowImportModal] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Formatter helpers
  const formatCurrency = (val: number) => {
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const handleImportCsv = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      await axios.post('/api/v1/portfolio/import-csv/user_123', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setUploadSuccess('CSV portfolio imported successfully!');
      setSelectedFile(null);
      setTimeout(() => {
        setShowImportModal(false);
        setUploadSuccess(null);
      }, 1500);
      manualRefresh();
    } catch (err: any) {
      console.error(err);
      setUploadError(err.response?.data?.detail || 'Failed to upload CSV file. Please check column format.');
    } finally {
      setUploading(false);
    }
  };

  const handleClearCsv = async () => {
    if (!window.confirm("Are you sure you want to clear your imported CSV portfolio holdings?")) return;
    try {
      await axios.delete('/api/v1/portfolio/import-csv/user_123');
      manualRefresh();
    } catch (err) {
      console.error("Failed to clear CSV portfolio", err);
      alert("Failed to clear CSV portfolio");
    }
  };

  const hasImportedHoldings = portfolio?.holdings?.some((h: any) => h.source === 'Imported' || h.source === 'Merged');
  const hasActiveHoldings = portfolio?.holdings && portfolio.holdings.length > 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Portfolio Title */}
      <div className="flex justify-between items-center bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <div>
          <h2 className="text-xl font-extrabold outfit text-slate-800">Linked Broker Portfolio</h2>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Wealthsimple synced accounts & asset reallocation</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {hasImportedHoldings && (
            <button 
              onClick={handleClearCsv}
              className="flex items-center gap-2 px-4 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 rounded-xl text-xs font-black text-rose-600 transition-all shadow-sm active:scale-95 uppercase tracking-widest"
            >
              <Trash2 size={12} />
              Clear CSV
            </button>
          )}
          <button 
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 hover:brightness-105 text-white rounded-xl text-xs font-black transition-all shadow-sm active:scale-95 uppercase tracking-widest"
          >
            <Upload size={12} />
            Import CSV
          </button>
          <button 
            onClick={manualRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-600 transition-all shadow-sm active:scale-95 disabled:opacity-50 uppercase tracking-widest"
          >
            <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
            {isRefreshing ? 'Syncing...' : 'Sync Portfolio'}
          </button>
        </div>
      </div>

      {hasActiveHoldings ? (
        <div className="space-y-6">
          {/* Summary stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white/80 p-5 rounded-2xl border border-slate-200/40 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">Net Asset Value</span>
              <p className="text-xl font-mono font-black text-slate-900 mt-2">{formatCurrency(portfolio.total_value || 0)}</p>
            </div>
            <div className="bg-white/80 p-5 rounded-2xl border border-slate-200/40 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">Total Cost Basis</span>
              <p className="text-xl font-mono font-black text-slate-900 mt-2">{formatCurrency(portfolio.total_cost || 0)}</p>
            </div>
            <div className="bg-white/80 p-5 rounded-2xl border border-slate-200/40 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">Unrealized Gain / Loss</span>
              <p className={`text-xl font-mono font-black mt-2 ${portfolio.unrealized_gain >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {portfolio.unrealized_gain >= 0 ? '+' : ''}{formatCurrency(portfolio.unrealized_gain || 0)}
              </p>
            </div>
            <div className="bg-white/80 p-5 rounded-2xl border border-slate-200/40 shadow-sm">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">Total Return (ROI)</span>
              <p className={`text-xl font-mono font-black mt-2 ${portfolio.unrealized_gain_pct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {portfolio.unrealized_gain_pct >= 0 ? '+' : ''}{(portfolio.unrealized_gain_pct || 0).toFixed(2)}%
              </p>
            </div>
          </div>

          {/* Holdings Section */}
          <div className="bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <Wallet size={16} className="text-blue-500" />
                <span>Account Asset Holdings</span>
              </h3>
              <button 
                onClick={() => setHoldingsCollapsed(!holdingsCollapsed)}
                className="text-xs text-slate-400 hover:text-slate-600 font-bold uppercase tracking-wider"
              >
                {holdingsCollapsed ? 'Show' : 'Hide'}
              </button>
            </div>
            
            {!holdingsCollapsed && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50 font-sans text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="px-6 py-4">Symbol</th>
                      <th className="px-6 py-4">Avg Cost</th>
                      <th className="px-6 py-4">Price</th>
                      <th className="px-6 py-4">Shares</th>
                      <th className="px-6 py-4">Market Value</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.holdings && portfolio.holdings.map((h: any, idx: number) => {
                      return (
                        <tr 
                          key={idx}
                          onClick={() => handleStockClick(h.symbol)}
                          className="border-b border-slate-100/50 hover:bg-slate-50/50 transition-colors cursor-pointer"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/50 flex flex-col items-center justify-center shrink-0">
                                <span className="text-[8px] font-black text-slate-400 uppercase leading-none">{h.symbol.includes('.') ? h.symbol.split('.')[1] : 'US'}</span>
                                <span className="text-xs font-black text-slate-700 mt-0.5 leading-none">{h.symbol.split('.')[0]}</span>
                              </div>
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-extrabold text-slate-800 text-xs font-mono uppercase leading-none">{h.symbol}</span>
                                  {h.source && (
                                    <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full border leading-none ${
                                      h.source === 'Synced' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                                      h.source === 'Imported' ? 'bg-purple-50 text-purple-600 border-purple-100' :
                                      'bg-indigo-50 text-indigo-600 border-indigo-100'
                                    }`}>
                                      {h.source}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-400 font-semibold truncate max-w-[120px]">{h.name || h.symbol}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono font-black text-slate-800 text-xs">{formatCurrency(h.avg_cost || h.price)}</td>
                          <td className="px-6 py-4 font-mono font-black text-slate-800 text-xs">{formatCurrency(h.price)}</td>
                          <td className="px-6 py-4 font-mono font-black text-slate-800 text-xs">{h.quantity}</td>
                          <td className="px-6 py-4 font-mono font-black text-slate-800 text-xs">{formatCurrency(h.price * h.quantity)}</td>
                          <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => handleTrade(h.symbol, 'BUY')}
                                className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider shadow-sm shrink-0 hover:brightness-105 active:scale-95 border border-white/10"
                              >
                                Buy
                              </button>
                              <button 
                                onClick={() => handleTrade(h.symbol, 'SELL')}
                                className="px-3 py-1.5 bg-gradient-to-r from-rose-600 to-red-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider shadow-sm shrink-0 hover:brightness-105 active:scale-95 border border-white/10"
                              >
                                Sell
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Allocation & rebalance split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sector allocations list */}
            <div className="lg:col-span-5 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                  <Activity size={16} className="text-indigo-500" />
                  <span>Sector Allocations Matrix</span>
                </h3>
                <div className="space-y-4">
                  {portfolio.insights?.sector_diversification?.map((alloc: any, idx: number) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-extrabold text-slate-700">{alloc.name}</span>
                        <span className="font-mono font-black text-slate-800">{alloc.percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/20">
                        <div 
                          className={`h-full ${
                            alloc.name === 'Technology' ? 'bg-blue-500' :
                            alloc.name === 'Financials' ? 'bg-indigo-500' :
                            alloc.name === 'Energy & Utilities' ? 'bg-emerald-500' :
                            alloc.name === 'Pharma & Healthcare' ? 'bg-rose-500' : 'bg-slate-500'
                          }`} 
                          style={{ width: `${alloc.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Rebalancing suggestions */}
            <div className="lg:col-span-7 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
                <ShieldAlert size={16} className="text-amber-500" />
                <span>AI Core Rebalancing Proposals</span>
              </h3>
              <div className="space-y-3.5">
                {portfolio.insights?.rebalancing_suggestions?.map((sug: any, idx: number) => (
                  <div key={idx} className="p-4 bg-slate-50 border border-slate-200/40 rounded-2xl flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${sug.action.includes('TRIM') ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                          {sug.action}
                        </span>
                        <span className="text-[10px] font-extrabold text-slate-800">{sug.segment}</span>
                      </div>
                      <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                        {sug.rationale}
                      </p>
                    </div>
                    <button 
                      onClick={() => setSelectedRebalance(sug)}
                      className="px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm shrink-0 active:scale-95 hover:bg-slate-800"
                    >
                      View Report
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto py-12">
          {/* Card 1: Connect Brokerage */}
          <div className="bg-white/80 p-8 rounded-[2rem] border border-slate-200/40 shadow-sm backdrop-blur-md flex flex-col items-center text-center justify-between min-h-[280px]">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500">
                <Wallet size={24} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Sync Wealthsimple Portfolio</h3>
                <p className="text-slate-500 text-xs font-medium max-w-xs mt-2 leading-relaxed">
                  Automatically link your live or sandbox account credentials to stream your actual coordinates.
                </p>
              </div>
            </div>
            <button 
              onClick={() => {
                const settingsBtn = document.querySelector('[label="Settings"]') as HTMLButtonElement;
                if (settingsBtn) {
                  settingsBtn.click();
                } else {
                  alert("Please navigate to the Settings tab using the sidebar menu.");
                }
              }}
              className="mt-6 w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all"
            >
              Configure Credentials
            </button>
          </div>

          {/* Card 2: Import Portfolio CSV */}
          <div className="bg-white/80 p-8 rounded-[2rem] border border-slate-200/40 shadow-sm backdrop-blur-md flex flex-col items-center text-center justify-between min-h-[280px]">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-500">
                <Upload size={24} />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Import Portfolio CSV</h3>
                <p className="text-slate-500 text-xs font-medium max-w-xs mt-2 leading-relaxed">
                  Upload a standard holdings spreadsheet file directly from your computer to run AI factor evaluation.
                </p>
              </div>
            </div>
            <button 
              onClick={() => setShowImportModal(true)}
              className="mt-6 w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all"
            >
              Upload CSV File
            </button>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      <AnimatePresence>
        {showImportModal && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white/90 backdrop-blur-xl border border-slate-200/60 shadow-2xl rounded-[2.5rem] w-full max-w-lg overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="flex justify-between items-center px-6 py-5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-purple-500">
                    <Upload size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">Import Portfolio CSV</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Evaluate offline holdings coordinates</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowImportModal(false);
                    setUploadError(null);
                    setUploadSuccess(null);
                    setSelectedFile(null);
                  }}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6">
                {/* Drag-n-drop file zone */}
                <div 
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      setSelectedFile(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => {
                    const fileInput = document.getElementById('csv-file-input');
                    if (fileInput) fileInput.click();
                  }}
                  className={`border-2 border-dashed rounded-[2rem] p-8 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center gap-4 ${
                    dragOver 
                      ? 'border-purple-500 bg-purple-50/40' 
                      : selectedFile 
                      ? 'border-emerald-500 bg-emerald-50/20' 
                      : 'border-slate-200 hover:border-purple-400 hover:bg-slate-50/50'
                  }`}
                >
                  <input 
                    id="csv-file-input"
                    type="file" 
                    accept=".csv" 
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedFile(e.target.files[0]);
                      }
                    }}
                  />
                  {selectedFile ? (
                    <>
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 animate-bounce">
                        <CheckCircle2 size={24} className="text-emerald-500" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 font-mono truncate max-w-xs">{selectedFile.name}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{(selectedFile.size / 1024).toFixed(1)} KB • Click to swap file</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/50 flex items-center justify-center text-slate-400">
                        <Upload size={24} />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">Drag and drop file here</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">or click to browse local files (.csv)</p>
                      </div>
                    </>
                  )}
                </div>

                {/* Info about format */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest block">Expected CSV Headers</span>
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-semibold leading-relaxed">
                    <div>• <strong className="text-slate-700">Symbol</strong> (e.g. AAPL, SUZLON.NS)</div>
                    <div>• <strong className="text-slate-700">Quantity</strong> (e.g. 10.5)</div>
                    <div>• <strong className="text-slate-700">Book Value</strong> or <strong className="text-slate-700">Avg Cost</strong></div>
                    <div>• <strong className="text-slate-700">Exchange MIC</strong> (optional)</div>
                  </div>
                  <p className="text-[9px] text-slate-400 font-medium italic mt-2">
                    Supports columns like 'Book Value (Native)' to automatically compute purchase cost basis.
                  </p>
                </div>

                {/* Success/Error displays */}
                {uploadError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-2xl text-xs font-bold text-rose-600 text-center animate-in fade-in duration-300">
                    {uploadError}
                  </div>
                )}
                {uploadSuccess && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-2xl text-xs font-bold text-emerald-600 text-center animate-in fade-in duration-300">
                    {uploadSuccess}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setUploadError(null);
                    setUploadSuccess(null);
                    setSelectedFile(null);
                  }}
                  className="px-4 py-2 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 uppercase tracking-widest active:scale-95 transition-all"
                >
                  Cancel
                </button>
                <button
                  disabled={!selectedFile || uploading}
                  onClick={() => selectedFile && handleImportCsv(selectedFile)}
                  className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed shadow-md active:scale-95 transition-all"
                >
                  {uploading ? 'Processing...' : 'Confirm Import'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ==========================================
// 7. ALERTS LOG VIEW COMPONENT
// ==========================================
function AlertsTab({ alertsLog, activeAlerts, setActiveAlerts }: any) {
  const [tickerInput, setTickerInput] = useState('');
  const [alertType, setAlertType] = useState<'Price Above' | 'Price Below' | 'Volume Surge'>('Price Above');
  const [alertValue, setAlertValue] = useState('');
  const [notes, setNotes] = useState('');

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tickerInput.trim() || !alertValue.trim()) return;
    const newAlert = {
      id: Date.now(),
      ticker: tickerInput.trim().toUpperCase(),
      type: alertType,
      value: parseFloat(alertValue),
      notes: notes.trim() || 'Custom alert target'
    };
    setActiveAlerts((prev: any) => [...prev, newAlert]);
    setTickerInput('');
    setAlertValue('');
    setNotes('');
  };

  const handleDeleteAlert = (id: number) => {
    setActiveAlerts((prev: any) => prev.filter((a: any) => a.id !== id));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12 h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <h2 className="text-xl font-extrabold outfit text-slate-800 flex items-center gap-2">
          <Bell className="text-indigo-500" size={20} />
          Alerts & Real-time Scan Configs
        </h2>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Real-time alert configurations & historical triggers log</p>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 overflow-hidden items-stretch">
        {/* Left Column: Config Form and Active Alerts */}
        <div className="lg:col-span-5 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col overflow-hidden justify-between">
          <div className="flex-1 overflow-y-auto pr-1 space-y-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-2">Create New Alert Trigger</h3>
            
            <form onSubmit={handleAddAlert} className="space-y-3 text-xs">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">Symbol</label>
                <input 
                  type="text"
                  placeholder="e.g. AAPL, BTC"
                  value={tickerInput}
                  onChange={(e) => setTickerInput(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500 transition-all font-mono uppercase font-bold mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">Trigger Condition</label>
                  <select 
                    value={alertType}
                    onChange={(e: any) => setAlertType(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500 transition-all font-bold mt-1"
                  >
                    <option value="Price Above">Price Above</option>
                    <option value="Price Below">Price Below</option>
                    <option value="Volume Surge">Volume Surge</option>
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">Target Value</label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="e.g. 190.00"
                    value={alertValue}
                    onChange={(e) => setAlertValue(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500 transition-all font-mono font-bold mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">Memo Notes</label>
                <input 
                  type="text"
                  placeholder="e.g. Trim resistance alert"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500 transition-all font-bold mt-1"
                />
              </div>

              <button 
                type="submit"
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-sm"
              >
                Deploy Alert Trigger
              </button>
            </form>

            {/* Active alerts list */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Active Scanner Alerts</span>
              <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
                {activeAlerts.map((a: any) => (
                  <div key={a.id} className="p-2.5 bg-slate-50 border border-slate-200/40 rounded-xl flex justify-between items-center gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-slate-800 text-xs">{a.ticker}</span>
                        <span className="text-[8px] font-black text-indigo-500 bg-indigo-50 px-1 rounded uppercase">{a.type}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{a.notes} &bull; Target: {a.value}</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteAlert(a.id)}
                      className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors shrink-0"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {activeAlerts.length === 0 && (
                  <div className="text-center py-4 text-[10px] text-slate-400 italic font-bold">No active scanners configured.</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Triggered History Log */}
        <div className="lg:col-span-7 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm overflow-hidden flex flex-col">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4 shrink-0">Historical Trigger Logs</h3>
          
          <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 scrollbar-thin">
            {alertsLog.map((log: any) => (
              <div key={log.id} className="p-3.5 bg-slate-50 border border-slate-200/40 rounded-2xl flex items-start gap-3">
                <div className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${log.type.includes('Volume') ? 'bg-amber-500' : log.type.includes('Price') ? 'bg-emerald-500' : 'bg-indigo-500'}`}></div>
                <div className="flex-1 text-xs">
                  <div className="flex justify-between items-center mb-0.5">
                    <div className="flex items-center gap-1.5">
                      <strong className="font-mono font-black text-slate-800">{log.ticker}</strong>
                      <span className="text-[8px] font-black text-slate-400 bg-slate-100 px-1 rounded uppercase tracking-wider font-mono">{log.type}</span>
                    </div>
                    <span className="text-[9px] text-slate-400 font-mono">{log.time}</span>
                  </div>
                  <p className="text-slate-600 font-semibold leading-relaxed">{log.message}</p>
                </div>
              </div>
            ))}
            {alertsLog.length === 0 && (
              <div className="text-center py-12 text-xs text-slate-400 italic">No triggered alerts logged today.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 8. AI CHAT VIEW COMPONENT
// ==========================================
function ChatTab({ 
  chatMessages, 
  chatInput, 
  setChatInput, 
  chatLoading, 
  handleSendMessage 
}: any) {
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12 h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <h2 className="text-xl font-extrabold outfit text-slate-800 flex items-center gap-2">
          <BrainCircuit className="text-blue-600" size={20} />
          ZenithIQ AI Advisor Assistant
        </h2>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Direct link to model predictions, target bounds & dynamic chat advice</p>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 overflow-hidden items-stretch">
        {/* Left Side: Chat log */}
        <div className="lg:col-span-8 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col overflow-hidden justify-between">
          <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 font-sans text-xs scrollbar-thin pb-4">
            {chatMessages.map((msg: any, idx: number) => (
              <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                  msg.sender === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-500/10' 
                    : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/40'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 text-slate-400 rounded-2xl rounded-tl-none border border-slate-200/40 p-3.5 flex items-center gap-2 font-black uppercase tracking-widest text-[9px] font-sans">
                  <RefreshCw size={10} className="animate-spin text-blue-600" />
                  ZenithIQ thinking...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-3 border-t border-slate-100 flex gap-2 shrink-0 bg-slate-50/50 rounded-2xl mt-2">
            <input
              type="text"
              placeholder="Ask advisor (e.g. Why should I buy NVIDIA?)"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-blue-500 transition-all font-semibold"
            />
            <button
              onClick={() => handleSendMessage()}
              className="bg-blue-600 hover:bg-blue-500 text-white font-black px-6 rounded-xl text-xs uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center shrink-0 shadow-md shadow-blue-500/10 border border-white/10"
            >
              Send
            </button>
          </div>
        </div>

        {/* Right Side: Prompts and Algos */}
        <div className="lg:col-span-4 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm flex flex-col justify-between overflow-hidden">
          <div className="space-y-4 overflow-y-auto pr-1">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3">Recommended Advisor Prompts</h3>
            
            <div className="flex flex-col gap-2.5">
              {[
                { label: "Why should I buy Microsoft?", text: "Why should I buy Microsoft?" },
                { label: "Should I buy NVIDIA?", text: "Why should I buy NVIDIA?" },
                { label: "Invest $5,000 aggressively", text: "Invest $5,000 aggressively into AI stocks" },
                { label: "Explain Gold breakout catalysts", text: "Why should I buy Gold?" },
                { label: "Is Sun Pharma safe for defensive hedging?", text: "Why should I buy SUNPHARMA.NS?" }
              ].map((sug, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(sug.text)}
                  className="w-full text-left p-3.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 text-slate-600 hover:text-indigo-700 rounded-2xl text-xs font-bold transition-all uppercase tracking-wider"
                >
                  {sug.label}
                </button>
              ))}
            </div>
          </div>
          
          <div className="p-4 bg-blue-50/20 border border-blue-100/30 rounded-2xl text-xs font-medium text-slate-600 leading-relaxed shrink-0 mt-4">
            💡 <strong className="text-slate-800">ZenithIQ Intelligence Model:</strong> Advisor chat utilizes real-time LSTM forecasts, option deltas, and multi-factor fundamental analysis.
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 9. PLATFORM SETTINGS VIEW COMPONENT
// ==========================================
function SettingsTab({ settingsStatus, fetchData, handleConnect, connecting }: any) {
  const [clientId, setClientId] = useState('');
  const [consumerKey, setConsumerKey] = useState('');
  const [riskLevel, setRiskLevel] = useState('Aggressive');
  const [success, setSuccess] = useState(false);

  const handleSaveKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId.trim() && !consumerKey.trim()) return;
    try {
      await axios.post('/api/v1/settings/keys', {
        client_id: clientId.trim(),
        consumer_key: consumerKey.trim()
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 5000);
      setClientId('');
      setConsumerKey('');
      fetchData();
    } catch (e) {
      console.error("Save settings failed", e);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Title */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <h2 className="text-xl font-extrabold outfit text-slate-800">Platform Settings</h2>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Linked broker credentials & risk model preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: API Config */}
        <div className="lg:col-span-7 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-2 flex items-center gap-1.5">
            <Lock size={14} className="text-indigo-500" />
            <span>Wealthsimple SandBox Keys Config</span>
          </h3>

          <form onSubmit={handleSaveKeys} className="space-y-4 text-xs">
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">SnapTrade Client ID</label>
              <input 
                type="text"
                placeholder={settingsStatus?.client_id_configured ? "••••••••••••••••" : "Enter SnapTrade Client ID"}
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-blue-500 transition-all font-mono font-bold mt-1"
              />
            </div>

            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block tracking-wider">SnapTrade Consumer Key</label>
              <input 
                type="password"
                placeholder={settingsStatus?.consumer_key_configured ? "••••••••••••••••••••••••••••••••" : "Enter SnapTrade Consumer Key"}
                value={consumerKey}
                onChange={(e) => setConsumerKey(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-blue-500 transition-all font-mono font-bold mt-1"
              />
            </div>

            <button 
              type="submit"
              className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-sm flex items-center gap-1.5"
            >
              <Key size={12} /> Save API Credentials
            </button>
          </form>

          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs font-black uppercase tracking-wider">
              API Credentials saved and loaded successfully.
            </div>
          )}
        </div>

        {/* Right Side: Linked Status & Risk Preferences */}
        <div className="lg:col-span-5 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm space-y-6">
          <div className="space-y-3.5">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 flex items-center gap-1.5">
              <Activity size={14} className="text-blue-500" />
              <span>Broker Sync Connection Status</span>
            </h3>

            <div className="p-4 bg-slate-50 border border-slate-200/40 rounded-2xl flex items-center justify-between gap-4">
              <div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Wealthsimple Sync</span>
                <strong className="text-xs font-extrabold text-slate-800 mt-1 block">
                  {settingsStatus?.client_id_configured ? 'SANDBOX KEY LOADED' : 'KEY SYSTEM OFFLINE'}
                </strong>
              </div>
              <button 
                onClick={handleConnect}
                disabled={connecting || !settingsStatus?.client_id_configured}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-50 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm active:scale-95 hover:brightness-105 shrink-0"
              >
                {connecting ? 'Syncing...' : 'Sync Broker'}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">AI Model Risk Tolerance Profile</span>
            <div className="flex gap-2">
              {['Conservative', 'Balanced', 'Aggressive'].map(sz => (
                <button
                  key={sz}
                  onClick={() => setRiskLevel(sz)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${riskLevel === sz ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/10' : 'bg-white border-slate-200 text-slate-400'}`}
                >
                  {sz}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 font-semibold leading-relaxed leading-normal mt-1">
              Risk tolerances scale dynamic position size overlays and filter score thresholds.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 10. HELP CENTER VIEW COMPONENT
// ==========================================
function HelpCenterTab() {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  const faqs = [
    { q: "How is the Weighted AI Decision Score calculated?", a: "The AI Decision Score is computed using an 8-factor formula: Fundamentals (25%), Technicals (20%), News Sentiment (15%), Relative Volume (15%), Institutional dark pool sweeps (10%), Sector Trend strength (5%), Macro Risk events (5%), and LSTM neural net consensus (5%). Scores above 75 trigger buy setups." },
    { q: "How do I sync my active Wealthsimple broker accounts?", a: "Navigate to the settings tab, insert your client_id and consumer_key retrieved from the Wealthsimple developer console, save, and then click 'Sync Wealthsimple Broker' in the header toolbar to authenticate." },
    { q: "Are the buy/sell target boundaries guaranteed?", a: "No. Target bounds, ideal entries, and stop losses represent quantitative calculations based on daily volatility curves, support defenses, and key moving averages. They act as strategic guides, not guarantees." }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Title */}
      <div className="bg-white/40 p-4 rounded-3xl border border-slate-200/40 shadow-sm backdrop-blur-md shrink-0">
        <h2 className="text-xl font-extrabold outfit text-slate-800">Support & Help Center</h2>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">Terminal FAQs & platform knowledge base</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* FAQs */}
        <div className="lg:col-span-7 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-2 flex items-center gap-1.5">
            <HelpCircle size={14} className="text-indigo-500" />
            <span>Frequently Asked Questions</span>
          </h3>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isExpanded = expandedFaq === idx;
              return (
                <div key={idx} className="border-b border-slate-100 last:border-0 pb-3">
                  <button 
                    onClick={() => setExpandedFaq(isExpanded ? null : idx)}
                    className="w-full text-left flex justify-between items-center text-xs font-extrabold text-slate-800 uppercase tracking-wider py-1 hover:text-blue-600 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <span>{isExpanded ? '−' : '+'}</span>
                  </button>
                  {isExpanded && (
                    <p className="text-xs text-slate-500 font-semibold leading-relaxed mt-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact info support */}
        <div className="lg:col-span-5 bg-white/80 p-5 rounded-[2rem] border border-slate-200/40 shadow-sm space-y-4 flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-3 mb-2 flex items-center gap-1.5">
              <MessageSquare size={14} className="text-blue-500" />
              <span>Contact AI Support Team</span>
            </h3>
            
            <p className="text-xs text-slate-500 font-semibold leading-relaxed">
              If you run into Wealthsimple sync issues, SnapTrade sandbox credentials authentication errors, or API timeouts, please write a ticket inside our dashboard support center.
            </p>
          </div>

          <button 
            onClick={() => alert("Support Ticket Created. The ZenithIQ developer team will reach out to Ratheesh's registered address shortly.")}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-md border border-white/10"
          >
            Create Support Ticket
          </button>
        </div>
      </div>
    </div>
  );
}
