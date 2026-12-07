import React from 'react';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Info,
  ShieldAlert,
  Flame,
  Layers,
  ShieldCheck,
} from 'lucide-react';

export default function FinancialInsights({ insights = [], isLoading = false }) {
  const getInsightIcon = (type, severity, id) => {
    if (id?.includes('deficit') || severity === 'high') {
      return <ShieldAlert className="w-5 h-5 text-rose-500" />;
    }
    if (id?.includes('surge') || severity === 'medium') {
      return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    }
    if (type === 'positive' || id?.includes('savings')) {
      return <CheckCircle2 className="w-5 h-5 text-[#fff21a]" />;
    }
    if (id?.includes('peak')) {
      return <Flame className="w-5 h-5 text-rose-400" />;
    }
    return <Info className="w-5 h-5 text-[#a66bff]" />;
  };

  const getCardStyle = (type, severity, id) => {
    if (id?.includes('deficit') || severity === 'high') {
      return 'border-rose-500/30 bg-[#242424] text-rose-400';
    }
    if (id?.includes('surge') || severity === 'medium') {
      return 'border-[#fff21a]/30 bg-[#242424] text-[#fff21a]';
    }
    if (type === 'positive') {
      return 'border-[#a66bff]/40 bg-[#242424] text-[#a66bff]';
    }
    return 'border-white/10 bg-[#242424] text-white';
  };

  const getSeverityBadge = (severity, type) => {
    if (severity === 'high') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/30">
          Action Advised
        </span>
      );
    }
    if (severity === 'medium') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#fff21a]/15 text-[#fff21a] border border-[#fff21a]/30">
          Advisory
        </span>
      );
    }
    if (type === 'positive') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
          Healthy Benchmark
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/10 text-[#A3A3A3] border border-white/10">
        Statistical Observation
      </span>
    );
  };

  return (
    <div className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-5 shadow-xs space-y-4">
      {/* Header with Explicit Rule-Based Statistical Label */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Rule-Based Statistical Observations & Alerts
            </h3>
            <p className="text-[11px] text-[#A3A3A3]">
              Deterministic mathematical analysis generated from your active ledger records
            </p>
          </div>
        </div>

        <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[#242424] border border-white/10 text-[10px] font-bold text-[#A3A3A3] self-start sm:self-auto">
          <ShieldCheck className="w-3.5 h-3.5 text-[#a66bff]" />
          <span>Deterministic Audit (Not ML Predictions)</span>
        </div>
      </div>

      {/* Insights List / Cards */}
      {isLoading ? (
        <div className="py-8 text-center text-xs text-[#A3A3A3]">
          Evaluating mathematical ledger patterns...
        </div>
      ) : !insights || insights.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#A3A3A3]">
          No statistical alerts found for this reporting period.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {insights.map((item, idx) => {
            const cardStyle = getCardStyle(item.type, item.severity, item.id);
            return (
              <div
                key={item.id || idx}
                className={`p-4 rounded-xl border transition-all duration-200 flex items-start space-x-3.5 ${cardStyle}`}
              >
                <div className="p-2 rounded-xl bg-white/5 border border-white/10 flex-shrink-0 mt-0.5">
                  {getInsightIcon(item.type, item.severity, item.id)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-xs font-bold text-white truncate">
                      {item.title}
                    </h4>
                    {getSeverityBadge(item.severity, item.type)}
                  </div>

                  <p className="text-xs text-[#A3A3A3] leading-relaxed">
                    {item.message}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
