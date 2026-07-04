import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RiskPanel() {
  const [collapsed, setCollapsed] = useState(false);
  const risks = [
    { label: 'Overall Risk', value: 'Moderate', color: 'text-amber-600', bg: 'bg-amber-50', icon: <AlertTriangle size={16} /> },
    { label: 'Volatility', value: 'High', color: 'text-red-600', bg: 'bg-red-50', icon: <ShieldAlert size={16} /> },
    { label: 'Diversification', value: 'Strong', color: 'text-emerald-600', bg: 'bg-emerald-50', icon: <CheckCircle size={16} /> },
  ];

  return (
    <div className={`glass-card rounded-3xl p-8 transition-all duration-300 ${collapsed ? 'h-[72px] overflow-hidden' : 'h-full flex flex-col'}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-bold text-lg outfit flex items-center gap-2 text-slate-900">
          <ShieldAlert className="text-blue-600" size={24} />
          Risk Intelligence
        </h3>
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center shrink-0"
          title={collapsed ? "Expand" : "Collapse"}
        >
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      </div>
      
      {!collapsed && (
        <>
          <div className="space-y-4 flex-1">
            {risks.map((risk, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-white/50">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${risk.bg} ${risk.color}`}>
                    {risk.icon}
                  </div>
                  <span className="text-sm font-bold text-slate-500 uppercase tracking-widest">{risk.label}</span>
                </div>
                <span className={`text-sm font-black ${risk.color}`}>{risk.value}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-8 border-t border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs text-slate-400 font-black uppercase tracking-widest">Active Protection</span>
              <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">ENABLED</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden shadow-inner">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: '82%' }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-600"
              ></motion.div>
            </div>
            <p className="text-[11px] text-slate-400 mt-3 font-bold text-center leading-relaxed">82% of your global assets are secured by autonomous risk-mitigation rules.</p>
          </div>
        </>
      )}
    </div>
  );
}
