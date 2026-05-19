import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Archive, TrendingDown, AlertTriangle, PackageX, ShoppingBag,
  RefreshCw, IndianRupee, Clock, ArrowUpRight, Filter
} from 'lucide-react';
import { getDeadStock, createMarketplaceListing } from '../utils/medicineApi';
import { useNavigate } from 'react-router-dom';

const getDaysOld = (date) => {
  return Math.floor((new Date() - new Date(date)) / (1000 * 60 * 60 * 24));
};

const DeadStock = () => {
  const [data, setData] = useState({ totalValueAtRisk: 0, items: [] });
  const [loading, setLoading] = useState(true);
  const [listingId, setListingId] = useState(null);
  const [listPrice, setListPrice] = useState('');
  const [listQty, setListQty] = useState('');
  const [listMsg, setListMsg] = useState('');
  const [listLoading, setListLoading] = useState(false);
  const navigate = useNavigate();

  const fetchDeadStock = useCallback(async () => {
    setLoading(true);
    const res = await getDeadStock(true);
    setData(res);
    setLoading(false);
  }, []);

  useEffect(() => { fetchDeadStock(); }, [fetchDeadStock]);

  const handleOpenList = (item) => {
    setListingId(item.id);
    setListPrice(Math.round(item.price * 0.6));
    setListQty(item.quantity);
    setListMsg('');
  };

  const handleSubmitListing = async () => {
    setListLoading(true);
    const res = await createMarketplaceListing({
      medicineId: listingId,
      discountPrice: parseFloat(listPrice),
      quantity: parseInt(listQty),
    });
    setListLoading(false);
    if (res.success) {
      setListMsg('✅ Listed! Head to Marketplace to track it.');
      setListingId(null);
      fetchDeadStock();
    } else {
      setListMsg(`❌ ${res.message}`);
    }
  };

  const totalItems = data.items?.length || 0;
  const totalValue = data.totalValueAtRisk || 0;
  const avgDaysOld = totalItems > 0
    ? Math.round(data.items.reduce((s, i) => s + getDaysOld(i.createdAt || i.expiryDate), 0) / totalItems)
    : 0;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Dead Stock Items', value: totalItems, icon: PackageX, color: 'rose', suffix: '' },
          { label: 'Capital at Risk', value: `₹${totalValue.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`, icon: IndianRupee, color: 'amber', suffix: '' },
          { label: 'Avg Days Stagnant', value: avgDaysOld, icon: Clock, color: 'slate', suffix: 'd' },
          { label: 'Recoverable (60%)', value: `₹${(totalValue * 0.6).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`, icon: TrendingDown, color: 'emerald', suffix: '' },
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
              <p className="text-2xl font-bold text-white">{stat.value}{stat.suffix}</p>
              <p className="text-xs text-slate-400">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Header Row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-semibold">Non-Moving Inventory</h2>
          <p className="text-slate-400 text-sm mt-0.5">Items with zero sales movement — push to marketplace to recover capital</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchDeadStock}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-emerald-400 text-sm transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={() => navigate('/marketplace')}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl text-sm font-semibold hover:-translate-y-0.5 transition-all shadow-lg shadow-emerald-500/25"
          >
            <ShoppingBag className="w-4 h-4" />
            Browse Marketplace
          </button>
        </div>
      </div>

      {/* List msg */}
      {listMsg && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className={`px-5 py-3 rounded-xl text-sm font-medium ${listMsg.startsWith('✅') ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'}`}>
          {listMsg}
        </motion.div>
      )}

      {/* Dead Stock Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
        </div>
      ) : (data.items?.length === 0) ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 bg-slate-800/30 border border-slate-700/30 rounded-2xl text-center">
          <Archive className="w-14 h-14 text-emerald-500/30 mb-4" />
          <p className="text-white font-semibold text-lg">Great news! No dead stock.</p>
          <p className="text-slate-400 text-sm mt-1">All your inventory is actively moving.</p>
        </motion.div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {data.items.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="bg-slate-800/50 border border-slate-700/50 hover:border-rose-500/30 rounded-2xl p-5 transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-lg uppercase">
                        Dead Stock
                      </span>
                    </div>
                    <h3 className="text-white font-semibold">{item.name}</h3>
                    <p className="text-slate-400 text-sm mt-1">
                      Batch: <span className="text-slate-300">{item.batchNumber || '—'}</span>
                      {item.manufacturer && <> · {item.manufacturer}</>}
                    </p>
                    <div className="flex gap-4 mt-3 text-sm">
                      <span className="text-slate-400">Qty: <strong className="text-white">{item.quantity} {item.unit}</strong></span>
                      <span className="text-slate-400">MRP: <strong className="text-white">₹{item.price}</strong></span>
                      <span className="text-amber-400 font-semibold">
                        At Risk: ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Liquidate Panel */}
                  {listingId === item.id ? (
                    <div className="flex flex-col gap-2 min-w-[220px]">
                      <input
                        type="number"
                        value={listPrice}
                        onChange={e => setListPrice(e.target.value)}
                        placeholder="Discount Price (₹)"
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                      <input
                        type="number"
                        value={listQty}
                        onChange={e => setListQty(e.target.value)}
                        placeholder="Quantity to list"
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={handleSubmitListing}
                          disabled={listLoading}
                          className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50"
                        >
                          {listLoading ? 'Listing...' : 'Confirm List'}
                        </button>
                        <button
                          onClick={() => setListingId(null)}
                          className="px-3 py-2 bg-slate-700 text-slate-300 text-sm rounded-xl hover:bg-slate-600 transition-all"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleOpenList(item)}
                      className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-rose-500 to-rose-600 text-white text-sm font-semibold rounded-xl hover:-translate-y-0.5 transition-all shadow-lg shadow-rose-500/20 whitespace-nowrap self-start"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                      Liquidate Now
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default DeadStock;
