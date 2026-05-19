import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BellRing, AlertTriangle, CheckCheck, Clock, RefreshCw,
  Trash2, ShoppingBag, Filter, ChevronRight, X
} from 'lucide-react';
import { getAlerts, markAlertAsRead } from '../utils/medicineApi';
import { useNavigate } from 'react-router-dom';

const getDaysUntilExpiry = (expiryDate) => {
  const today = new Date();
  const expiry = new Date(expiryDate);
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
};

const AlertCard = ({ alert, onDismiss }) => {
  const [dismissing, setDismissing] = useState(false);
  const days = getDaysUntilExpiry(alert.expiryDate || alert.medicine?.expiryDate);
  const isExpired = days < 0;
  const isCritical = days >= 0 && days <= 30;

  const color = alert.type === 'SAVED_SEARCH_MATCH' ? 'blue'
    : isExpired ? 'rose'
    : isCritical ? 'rose'
    : 'amber';

  const handleDismiss = async () => {
    setDismissing(true);
    await onDismiss(alert.id);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0, marginBottom: 0 }}
      className={`bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 flex items-start gap-4 hover:border-${color}-500/30 transition-all`}
    >
      <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center flex-shrink-0 mt-0.5`}>
        {alert.type === 'SAVED_SEARCH_MATCH'
          ? <ShoppingBag className={`w-5 h-5 text-${color}-400`} />
          : <BellRing className={`w-5 h-5 text-${color}-400`} />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-xs font-bold uppercase tracking-wider text-${color}-400 bg-${color}-500/10 px-2 py-0.5 rounded-lg`}>
            {alert.type === 'SAVED_SEARCH_MATCH' ? '🔔 Stock Alert' : isExpired ? '💀 Expired' : isCritical ? '⚠️ Critical' : '⏰ Warning'}
          </span>
          {!alert.isRead && (
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          )}
        </div>
        <p className="text-white font-semibold text-sm">{alert.message}</p>
        {alert.medicine?.name && (
          <p className="text-slate-400 text-xs mt-1 truncate">
            Medicine: {alert.medicine.name}
            {days !== null && !isNaN(days) && (
              <span className={`ml-2 font-semibold text-${color}-400`}>
                ({isExpired ? `${Math.abs(days)}d expired` : `${days}d left`})
              </span>
            )}
          </p>
        )}
        <p className="text-slate-600 text-xs mt-1">
          {new Date(alert.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
      </div>

      <button
        onClick={handleDismiss}
        disabled={dismissing}
        className="flex-shrink-0 p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all disabled:opacity-50"
        title="Dismiss"
      >
        {dismissing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
      </button>
    </motion.div>
  );
};

const ExpiryAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    const data = await getAlerts();
    setAlerts(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const handleDismiss = async (id) => {
    const { markAlertAsRead } = await import('../utils/medicineApi');
    const res = await markAlertAsRead(id);
    if (res.success || res.id) {
      setAlerts(prev => prev.filter(a => a.id !== id));
    }
  };

  const filtered = alerts.filter(a => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !a.isRead;
    if (filter === 'marketplace') return a.type === 'SAVED_SEARCH_MATCH';
    if (filter === 'expiry') return a.type !== 'SAVED_SEARCH_MATCH';
    return true;
  });

  const unreadCount = alerts.filter(a => !a.isRead).length;
  const expiryCount = alerts.filter(a => a.type !== 'SAVED_SEARCH_MATCH').length;
  const marketCount = alerts.filter(a => a.type === 'SAVED_SEARCH_MATCH').length;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Alerts', value: alerts.length, icon: BellRing, color: 'blue' },
          { label: 'Unread', value: unreadCount, icon: AlertTriangle, color: 'rose' },
          { label: 'Expiry Alerts', value: expiryCount, icon: Clock, color: 'amber' },
          { label: 'Market Alerts', value: marketCount, icon: ShoppingBag, color: 'emerald' },
        ].map(stat => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 flex items-center gap-4"
          >
            <div className={`w-12 h-12 rounded-xl bg-${stat.color}-500/10 border border-${stat.color}-500/20 flex items-center justify-center`}>
              <stat.icon className={`w-6 h-6 text-${stat.color}-400`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-xs text-slate-400">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
          {['all', 'unread', 'expiry', 'marketplace'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-xs font-medium capitalize transition-all ${
                filter === f ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-400 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={fetchAlerts}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-emerald-400 text-sm transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Alert List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center bg-slate-800/30 border border-slate-700/30 rounded-2xl"
        >
          <CheckCheck className="w-14 h-14 text-emerald-500/30 mb-4" />
          <p className="text-white font-semibold text-lg">All clear!</p>
          <p className="text-slate-400 text-sm mt-1">No alerts match your current filter.</p>
        </motion.div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filtered.map(alert => (
              <AlertCard key={alert.id} alert={alert} onDismiss={handleDismiss} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default ExpiryAlerts;
