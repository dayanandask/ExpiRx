import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  FileText, TrendingUp, TrendingDown, IndianRupee, ShoppingBag,
  Package, AlertTriangle, RefreshCw, BarChart2, Calendar
} from 'lucide-react';
import { getInventory, getAlerts, getDeadStock, getMyOrders } from '../utils/medicineApi';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  PieChart, Pie, Legend
} from 'recharts';

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#6366f1', '#14b8a6'];

const Reports = () => {
  const [inventory, setInventory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [deadStock, setDeadStock] = useState({ totalValueAtRisk: 0, items: [] });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30d');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [inv, al, ds, ord] = await Promise.all([
      getInventory(),
      getAlerts(),
      getDeadStock(true),
      getMyOrders().catch(() => [])
    ]);
    setInventory(Array.isArray(inv) ? inv : []);
    setAlerts(Array.isArray(al) ? al : []);
    setDeadStock(ds);
    setOrders(Array.isArray(ord) ? ord : []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Derived stats filtered by dateRange
  const filterByRange = (items, dateField = 'createdAt') => {
    if (dateRange === 'all') return items;
    const now = new Date();
    let days = 30;
    if (dateRange === '7d') days = 7;
    if (dateRange === '90d') days = 90;
    const cutoff = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
    return items.filter(item => new Date(item[dateField]) >= cutoff);
  };

  const filteredOrders = filterByRange(orders, 'createdAt');
  const filteredAlerts = filterByRange(alerts, 'createdAt');

  const totalInventoryValue = inventory.reduce((s, i) => s + (i.price * i.quantity), 0);
  const expiringItems = inventory.filter(i => {
    const days = Math.ceil((new Date(i.expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
    return days <= 90 && days >= 0;
  }).length;
  const completedOrders = filteredOrders.filter(o => o.status === 'DELIVERED' || o.status === 'RELEASED');
  const totalRevenue = completedOrders.reduce((s, o) => s + (o.totalAmount || 0) * 0.98, 0);
  const platformFees = completedOrders.reduce((s, o) => s + (o.totalAmount || 0) * 0.02, 0);

  // Category breakdown for bar chart
  const categoryMap = {};
  inventory.forEach(item => {
    const cat = item.manufacturer || 'Unknown';
    categoryMap[cat] = (categoryMap[cat] || 0) + (item.price * item.quantity);
  });
  const categoryData = Object.entries(categoryMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, value]) => ({ name: name.substring(0, 12), value: Math.round(value) }));

  // Status breakdown for pie chart
  const statusData = [
    { name: 'Good Stock (>90d)', value: inventory.filter(i => Math.ceil((new Date(i.expiryDate) - new Date()) / 86400000) > 90).length },
    { name: 'Warning (30-90d)', value: inventory.filter(i => { const d = Math.ceil((new Date(i.expiryDate) - new Date()) / 86400000); return d > 30 && d <= 90; }).length },
    { name: 'Critical (<30d)', value: inventory.filter(i => { const d = Math.ceil((new Date(i.expiryDate) - new Date()) / 86400000); return d >= 0 && d <= 30; }).length },
    { name: 'Expired', value: inventory.filter(i => Math.ceil((new Date(i.expiryDate) - new Date()) / 86400000) < 0).length },
  ].filter(d => d.value > 0);

  const StatCard = ({ label, value, sub, icon: Icon, color, trend }) => (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center`}>
          <Icon className={`w-5 h-5 text-${color}-400`} />
        </div>
        {trend && (
          <span className={`text-xs font-semibold px-2 py-1 rounded-lg ${trend > 0 ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-sm text-slate-400 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-slate-600 mt-1">{sub}</p>}
    </motion.div>
  );

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm">
          <p className="text-white font-semibold">{label}</p>
          <p className="text-emerald-400">₹{payload[0].value?.toLocaleString('en-IN')}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-semibold text-lg">Performance Analytics</h2>
          <p className="text-slate-400 text-sm mt-0.5">A comprehensive financial and inventory health report</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchAll} className="p-2 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-emerald-400 transition-colors">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="flex gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
            {['7d', '30d', '90d', 'all'].map(r => (
              <button
                key={r}
                onClick={() => setDateRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${dateRange === r ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
        </div>
      ) : (
        <>
          {/* KPI Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Inventory Value" value={`₹${(totalInventoryValue / 1000).toFixed(1)}K`} icon={Package} color="blue" sub={`${inventory.length} unique items`} />
            <StatCard label="Marketplace Revenue" value={`₹${totalRevenue.toFixed(0)}`} icon={IndianRupee} color="emerald" sub={`${completedOrders.length} completed orders`} trend={completedOrders.length > 0 ? 12 : null} />
            <StatCard label="Dead Stock Risk" value={`₹${(deadStock.totalValueAtRisk || 0).toLocaleString('en-IN')}`} icon={TrendingDown} color="rose" sub={`${deadStock.items?.length || 0} non-moving items`} />
            <StatCard label="Platform Fees Paid" value={`₹${platformFees.toFixed(0)}`} icon={BarChart2} color="amber" sub="2% on escrow transactions" />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Bar Chart */}
            <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
              <h3 className="text-white font-semibold mb-1">Inventory Value by Manufacturer</h3>
              <p className="text-slate-400 text-sm mb-6">Top 6 manufacturers by stock value (₹)</p>
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={categoryData} barSize={32}>
                    <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {categoryData.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[220px] text-slate-500 text-sm">
                  Add inventory to see breakdown
                </div>
              )}
            </div>

            {/* Pie Chart */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
              <h3 className="text-white font-semibold mb-1">Stock Health Distribution</h3>
              <p className="text-slate-400 text-sm mb-4">Expiry status breakdown</p>
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusData.map((_, index) => (
                        <Cell key={index} fill={['#10b981', '#f59e0b', '#ef4444', '#6b7280'][index % 4]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [value + ' items', name]} />
                    <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 11 }}>{v}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[220px] text-slate-500 text-sm">
                  No inventory data
                </div>
              )}
            </div>
          </div>

          {/* Summary Table */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-700/50">
              <h3 className="text-white font-semibold">Quick Summary</h3>
            </div>
            <div className="divide-y divide-slate-700/30">
              {[
                { label: 'Total Inventory Items', value: inventory.length, unit: 'items' },
                { label: 'Expiring within 90 days', value: expiringItems, unit: 'items', highlight: expiringItems > 0 },
                { label: 'Active Alerts', value: alerts.length, unit: 'alerts', highlight: alerts.length > 0 },
                { label: 'Dead Stock Items', value: deadStock.items?.length || 0, unit: 'items', highlight: (deadStock.items?.length || 0) > 0 },
                { label: 'Marketplace Transactions', value: orders.length, unit: 'orders' },
                { label: 'Total Revenue Recovered', value: `₹${totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, unit: '' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between px-6 py-4">
                  <span className="text-slate-400 text-sm">{row.label}</span>
                  <span className={`text-sm font-semibold ${row.highlight ? 'text-amber-400' : 'text-white'}`}>
                    {row.value} {row.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Reports;
