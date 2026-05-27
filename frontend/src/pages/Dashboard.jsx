import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { 
  Package, AlertTriangle, TrendingUp, IndianRupee, Clock, CheckCircle, 
  ArrowRight, ShieldAlert, ShoppingBag
} from 'lucide-react';
import { getInventory, getAlerts, getDeadStock, createMarketplaceListing } from '../utils/medicineApi';
import { Link, useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();
  const [inventory, setInventory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [deadStockData, setDeadStockData] = useState({ totalValueAtRisk: 0, items: [] });
  const [loading, setLoading] = useState(true);

  // Listing modal state
  const [listMedicine, setListMedicine] = useState(null);
  const [listDiscountPrice, setListDiscountPrice] = useState(0);
  const [listQuantity, setListQuantity] = useState(1);
  const [listingInProgress, setListingInProgress] = useState(false);
  const [listMessage, setListMessage] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [invData, alertsData, deadData] = await Promise.all([
        getInventory(),
        getAlerts(),
        getDeadStock(true)
      ]);
      setInventory(Array.isArray(invData) ? invData : []);
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
      setDeadStockData(deadData || { totalValueAtRisk: 0, items: [] });
    } catch (e) {
      console.error("Dashboard fetch error", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // stats calculation
  const stats = useMemo(() => {
    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    const expiringSoon = inventory.filter(m => {
      const exp = new Date(m.expiryDate);
      return exp > now && exp <= thirtyDaysLater;
    });

    const expiringValue = expiringSoon.reduce((sum, m) => sum + (m.price * m.quantity), 0);
    
    return [
      { label: 'Expiring in 30 days', value: `₹${expiringValue.toLocaleString('en-IN')}`, trend: `${expiringSoon.length} SKUs affected`, color: 'rose', icon: AlertTriangle },
      { label: 'Dead stock value', value: `₹${deadStockData.totalValueAtRisk.toLocaleString('en-IN')}`, trend: `${deadStockData.items?.length || 0} items stagnant`, color: 'amber', icon: ShieldAlert },
      { label: 'Recovered this month', value: '₹0', trend: '↑ ₹0 vs last month', color: 'emerald', icon: IndianRupee },
      { label: 'Total SKUs', value: inventory.length.toString(), trend: `${inventory.filter(m => m.quantity < 10).length} low stock`, color: 'blue', icon: Package }
    ];
  }, [inventory, deadStockData]);

  // Chart Expiry Ranges (0-30, 31-60, 61-90 days)
  const chartData = useMemo(() => {
    const now = new Date();
    const d30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const d60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const d90 = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    let v30 = 0;
    let v60 = 0;
    let v90 = 0;

    inventory.forEach((m) => {
      const exp = new Date(m.expiryDate);
      const val = m.price * m.quantity;
      if (exp > now && exp <= d30) {
        v30 += val;
      } else if (exp > d30 && exp <= d60) {
        v60 += val;
      } else if (exp > d60 && exp <= d90) {
        v90 += val;
      }
    });

    return [
      { name: '0-30 Days', value: v30, color: '#ef4444' }, 
      { name: '31-60 Days', value: v60, color: '#f59e0b' }, 
      { name: '61-90 Days', value: v90, color: '#10b981' }  
    ];
  }, [inventory]);

  const totalAtRisk = useMemo(() => {
    return chartData.reduce((sum, item) => sum + item.value, 0);
  }, [chartData]);

  const urgentItems = useMemo(() => {
    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    return inventory
      .filter(m => {
        const exp = new Date(m.expiryDate);
        return exp > now && exp <= sevenDaysLater;
      })
      .map(m => {
        const days = Math.ceil((new Date(m.expiryDate) - now) / (1000 * 60 * 60 * 24));
        return {
          id: m.id,
          name: m.name,
          qty: m.quantity,
          price: m.price,
          expiry: `${days} days left`,
          unit: m.unit || 'Strips'
        };
      });
  }, [inventory]);

  const handleOpenListModal = (item) => {
    setListMedicine(item);
    setListDiscountPrice(Math.round(item.price * 0.7)); // Default 30% discount
    setListQuantity(item.qty);
    setListMessage('');
  };

  const handleCreateListing = async () => {
    if (!listMedicine) return;
    setListingInProgress(true);
    const res = await createMarketplaceListing({
      medicineId: listMedicine.id,
      discountPrice: parseFloat(listDiscountPrice),
      quantity: parseInt(listQuantity)
    });
    setListingInProgress(false);
    if (res.success) {
      setListMessage('🎉 Success! listed on marketplace.');
      setTimeout(() => {
        setListMedicine(null);
        fetchData();
      }, 1500);
    } else {
      setListMessage(`❌ Error: ${res.message}`);
    }
  };

  const colorMap = {
    rose: {
      glow: 'bg-rose-500/5 group-hover:bg-rose-500/10',
      iconBg: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
      shadow: 'hover:shadow-rose-500/5'
    },
    amber: {
      glow: 'bg-amber-500/5 group-hover:bg-amber-500/10',
      iconBg: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
      shadow: 'hover:shadow-amber-500/5'
    },
    emerald: {
      glow: 'bg-emerald-500/5 group-hover:bg-emerald-500/10',
      iconBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      shadow: 'hover:shadow-emerald-500/5'
    },
    blue: {
      glow: 'bg-blue-500/5 group-hover:bg-blue-500/10',
      iconBg: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
      shadow: 'hover:shadow-blue-500/5'
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Welcome & Date header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Good morning, Pharmacist</h1>
          <p className="text-slate-400 mt-1 flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-emerald-400" />
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex gap-2">
          <Link 
            to="/inventory" 
            className="flex items-center gap-2 px-4 py-2.5 bg-card hover:bg-slate-800/80 border border-white/5 text-slate-200 hover:text-white rounded-xl text-sm font-semibold transition-all shadow-md"
          >
            Manage Inventory
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          const colors = colorMap[stat.color] || colorMap.blue;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`relative bg-card/60 backdrop-blur-xl border border-white/5 rounded-2xl p-5 flex items-center justify-between overflow-hidden group hover:border-white/10 transition-all duration-300 shadow-xl ${colors.shadow}`}
            >
              {/* Subtle ambient glow in card */}
              <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full blur-2xl transition-all duration-500 pointer-events-none ${colors.glow}`} />
              
              <div className="relative z-10">
                <p className="text-sm font-medium text-slate-400">{stat.label}</p>
                <h3 className="text-2xl font-bold text-white mt-1.5">{stat.value}</h3>
                <span className="text-xs text-slate-500 mt-1 block font-medium">{stat.trend}</span>
              </div>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border relative z-10 ${colors.iconBg}`}>
                <Icon className="w-6 h-6" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom section Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Urgent Expiries */}
        <div className="lg:col-span-2 bg-card/40 backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-bold text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                Urgent — Expires Within 7 Days
              </h3>
              <Link to="/alerts" className="text-emerald-400 hover:text-emerald-300 text-xs font-semibold hover:underline">
                View All
              </Link>
            </div>
            
            <div className="space-y-3">
              {urgentItems.length > 0 ? (
                urgentItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3.5 bg-dark/40 border border-white/5 rounded-xl">
                    <div>
                      <h4 className="text-sm font-semibold text-white">{item.name}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{item.qty} {item.unit} at risk</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs bg-rose-500/10 text-rose-400 px-2.5 py-1 rounded-full font-bold border border-rose-500/20">
                        {item.expiry}
                      </span>
                      <button 
                        onClick={() => handleOpenListModal(item)}
                        className="px-3.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-50 text-emerald-400 hover:text-emerald-950 rounded-lg text-xs font-bold border border-emerald-500/20 transition-all"
                      >
                        List
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <CheckCircle className="w-12 h-12 text-emerald-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-300">No urgent expiries!</p>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">Your current stocks are healthy and safe.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Expiry Breakdown Chart */}
        <div className="bg-card/40 backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-white font-bold text-lg">Expiry value — next 90 days</h3>
            <p className="text-slate-400 text-xs mt-0.5">Value profile of stocks approaching expiry</p>
            
            <div className="h-44 mt-6">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barSize={36}>
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-modal border border-white/10 p-2 rounded-xl text-xs shadow-2xl">
                            <p className="text-white font-semibold">{payload[0].payload.name}</p>
                            <p className="text-emerald-400 font-bold mt-0.5">₹{payload[0].value.toLocaleString('en-IN')}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="border-t border-white/5 pt-4 flex items-center justify-between mt-4">
            <span className="text-xs text-slate-400 font-medium">Total value at risk</span>
            <span className="text-sm font-extrabold text-white">₹{totalAtRisk.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* List Modal */}
      {listMedicine && (
        <div className="fixed inset-0 bg-dark/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-modal border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="text-white font-bold text-lg mb-4">List on B2B Marketplace</h3>
            <div className="space-y-4">
              <div>
                <span className="text-xs text-slate-400 block">Medicine Name</span>
                <span className="text-white font-semibold">{listMedicine.name}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Listed Quantity</label>
                  <input
                    type="number"
                    max={listMedicine.qty}
                    min={1}
                    value={listQuantity}
                    onChange={(e) => setListQuantity(e.target.value)}
                    className="w-full bg-dark border border-white/5 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-white/10 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Discount Price (INR)</label>
                  <input
                    type="number"
                    value={listDiscountPrice}
                    onChange={(e) => setListDiscountPrice(e.target.value)}
                    className="w-full bg-dark border border-white/5 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-white/10 transition-colors"
                  />
                </div>
              </div>
              {listMessage && <p className="text-xs text-center font-semibold mt-2 text-emerald-400">{listMessage}</p>}
              <div className="flex gap-2 justify-end mt-4">
                <button
                  onClick={() => setListMedicine(null)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateListing}
                  disabled={listingInProgress}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
                >
                  {listingInProgress ? 'Listing...' : 'Confirm List'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Dashboard;
