import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, Plus, Search, Filter, RefreshCw, Edit, Trash2, 
  ChevronUp, ChevronDown, AlertTriangle, CheckCircle, Clock,
  Calendar, Barcode, Building2, X, Camera, Send
} from 'lucide-react';
import { getInventory, addMedicine, deleteMedicine } from '../utils/medicineApi';
import AddMedicineModal from '../components/AddMedicineModal';
import BarcodeScanner from '../components/BarcodeScanner';

const getDaysUntilExpiry = (expiryDate) => {
  const today = new Date();
  const expiry = new Date(expiryDate);
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
};

const getExpiryStatus = (days) => {
  if (days < 0) return { label: 'Expired', color: 'rose', bg: 'bg-rose-500/10', border: 'border-rose-500/30', text: 'text-rose-400' };
  if (days <= 30) return { label: 'Critical', color: 'rose', bg: 'bg-rose-500/10', border: 'border-rose-500/30', text: 'text-rose-400' };
  if (days <= 90) return { label: 'Warning', color: 'amber', bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400' };
  return { label: 'Good', color: 'emerald', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400' };
};

const Inventory = () => {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, critical, warning, good
  const [sortField, setSortField] = useState('expiryDate');
  const [sortDir, setSortDir] = useState('asc');
  const [showAddModal, setShowAddModal] = useState(false);

  // Scanner & Ingestion States
  const [showScanner, setShowScanner] = useState(false);
  const [scanMode, setScanMode] = useState('modal'); // 'modal' | 'direct'
  const [scannedMedicine, setScannedMedicine] = useState(null);
  const [scanStatus, setScanStatus] = useState(null);
  const [manualBarcode, setManualBarcode] = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    const data = await getInventory();
    setInventory(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const handleAddMedicine = async (formData) => {
    const result = await addMedicine(formData);
    if (result.success) {
      setShowAddModal(false);
      setScannedMedicine(null);
      fetchInventory();
    } else {
      alert(result.message);
    }
  };

  const handleMedicineFound = async (scannedData) => {
    setScanStatus(null);
    if (scanMode === 'direct') {
      setScanStatus(`Processing ingestion for: ${scannedData.name || 'Unknown Product'}...`);
      const payload = {
        name: scannedData.name && scannedData.name !== 'Unknown' ? scannedData.name : `Product (${scannedData.barcode || 'Scanned SKU'})`,
        manufacturer: scannedData.manufacturer && scannedData.manufacturer !== 'Unknown' ? scannedData.manufacturer : 'Generic Labs',
        batchNumber: scannedData.batchNumber || `BAT-${scannedData.barcode || Math.floor(Math.random() * 1000000)}`,
        expiryDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 120 days from now (safe stock)
        quantity: 50,
        unit: scannedData.unit || 'Strips',
        price: scannedData.price || 120.0
      };
      
      const res = await addMedicine(payload);
      if (res.success) {
        setScanStatus(`✅ Successfully added ${payload.name} (Qty: 50, Expiry: 120d) directly to inventory!`);
        fetchInventory();
      } else {
        setScanStatus(`❌ Failed to add directly: ${res.message || 'Error occurred'}`);
      }
    } else {
      // Open Prefill Modal
      setScannedMedicine({
        name: scannedData.name !== 'Unknown' ? scannedData.name : '',
        manufacturer: scannedData.manufacturer !== 'Unknown' ? scannedData.manufacturer : '',
        batchNumber: scannedData.batchNumber || `BAT-${scannedData.barcode || ''}`,
        expiryDate: scannedData.expiryDate ? new Date(scannedData.expiryDate).toISOString().split('T')[0] : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        quantity: 50,
        unit: scannedData.unit || 'Strips',
        price: scannedData.price || 120.0
      });
      setShowAddModal(true);
    }
  };

  const handleManualBarcodeSubmit = async (e) => {
    e.preventDefault();
    if (!manualBarcode.trim()) return;
    setManualLoading(true);
    setScanStatus(null);
    try {
      const { fetchMedicineByBarcode } = await import('../utils/medicineApi');
      const result = await fetchMedicineByBarcode(manualBarcode);
      if (result.success) {
        handleMedicineFound(result);
      } else {
        handleMedicineFound({ name: 'Unknown', manufacturer: 'Unknown', barcode: manualBarcode });
      }
    } catch (err) {
      console.error(err);
      setScanStatus('❌ Network lookup failed.');
    } finally {
      setManualLoading(false);
      setManualBarcode('');
    }
  };

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtered = inventory
    .filter(item => {
      const days = getDaysUntilExpiry(item.expiryDate);
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.manufacturer?.toLowerCase().includes(search.toLowerCase()) ||
        item.batchNumber?.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === 'all' ||
        (filter === 'critical' && days <= 30) ||
        (filter === 'warning' && days > 30 && days <= 90) ||
        (filter === 'good' && days > 90);
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      let av = a[sortField], bv = b[sortField];
      if (sortField === 'expiryDate') { av = new Date(av); bv = new Date(bv); }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const stats = {
    total: inventory.length,
    critical: inventory.filter(i => getDaysUntilExpiry(i.expiryDate) <= 30).length,
    warning: inventory.filter(i => { const d = getDaysUntilExpiry(i.expiryDate); return d > 30 && d <= 90; }).length,
    good: inventory.filter(i => getDaysUntilExpiry(i.expiryDate) > 90).length,
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronUp className="w-3 h-3 opacity-30" />;
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-emerald-400" /> : <ChevronDown className="w-3 h-3 text-emerald-400" />;
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Items', value: stats.total, icon: Package, color: 'blue' },
          { label: 'Critical (≤30d)', value: stats.critical, icon: AlertTriangle, color: 'rose' },
          { label: 'Warning (≤90d)', value: stats.warning, icon: Clock, color: 'amber' },
          { label: 'Good Stock', value: stats.good, icon: CheckCircle, color: 'emerald' },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 flex items-center gap-4`}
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
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search medicines, batch..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 w-64"
            />
          </div>
          <div className="flex gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
            {['all', 'critical', 'warning', 'good'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                  filter === f ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchInventory}
            className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-emerald-400 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setScannedMedicine(null);
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl text-sm font-semibold hover:-translate-y-0.5 transition-all shadow-lg shadow-emerald-500/25"
          >
            <Plus className="w-4 h-4" />
            Add Medicine
          </button>
          <button
            onClick={() => setShowScanner(!showScanner)}
            className={`flex items-center gap-2 px-4 py-2.5 border rounded-xl text-sm font-semibold transition-all shadow-sm ${
              showScanner 
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' 
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Barcode className="w-4 h-4" />
            {showScanner ? 'Hide Scanner' : 'Scan Barcode'}
          </button>
        </div>
      </div>

      {/* Scanner Panel */}
      <AnimatePresence>
        {showScanner && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              
              {/* Left Column: Camera Scanner */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-700/50 pb-3">
                  <h3 className="text-white font-bold text-sm flex items-center gap-2">
                    <Camera className="w-4 h-4 text-emerald-400" />
                    Barcode Camera Ingestion
                  </h3>
                  <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg p-1">
                    <button
                      onClick={() => setScanMode('modal')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                        scanMode === 'modal' ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Prefill Modal
                    </button>
                    <button
                      onClick={() => setScanMode('direct')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                        scanMode === 'direct' ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Add Directly
                    </button>
                  </div>
                </div>

                <div className="relative border border-slate-700/30 rounded-xl overflow-hidden bg-slate-900/50 p-4">
                  <BarcodeScanner onMedicineFound={handleMedicineFound} />
                </div>
              </div>

              {/* Right Column: Manual Barcode / Batch Input and Logs */}
              <div className="space-y-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-white font-bold text-sm border-b border-slate-700/50 pb-3 flex items-center gap-2">
                    <Barcode className="w-4 h-4 text-emerald-400" />
                    Manual Barcode / SKU Ingest
                  </h3>
                  
                  <form onSubmit={handleManualBarcodeSubmit} className="mt-4 flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter Barcode Number..."
                      value={manualBarcode}
                      onChange={e => setManualBarcode(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={manualLoading}
                      className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm flex items-center gap-2 transition-all"
                    >
                      <Send className="w-4 h-4" />
                      Ingest
                    </button>
                  </form>
                </div>

                <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 p-4 flex-1 mt-4 min-h-[120px] flex flex-col justify-between">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                    Ingestion Logs & Alerts
                  </span>
                  <div className="flex-1 flex items-center justify-center">
                    {scanStatus ? (
                      <p className="text-sm font-semibold text-center text-slate-200">
                        {scanStatus}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 text-center">
                        Scan a barcode or type a number above to add medicine.
                      </p>
                    )}
                  </div>
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-2 px-6 py-3 border-b border-slate-700/50 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          {[
            { label: 'Medicine', field: 'name', cols: 3 },
            { label: 'Batch', field: 'batchNumber', cols: 2 },
            { label: 'Manufacturer', field: 'manufacturer', cols: 2 },
            { label: 'Qty', field: 'quantity', cols: 1 },
            { label: 'Price', field: 'price', cols: 1 },
            { label: 'Expiry', field: 'expiryDate', cols: 2 },
            { label: 'Status', field: 'status', cols: 1 },
          ].map(col => (
            <div
              key={col.field}
              className={`col-span-${col.cols} flex items-center gap-1 cursor-pointer hover:text-white transition-colors select-none`}
              onClick={() => col.field !== 'status' && handleSort(col.field)}
            >
              {col.label}
              {col.field !== 'status' && <SortIcon field={col.field} />}
            </div>
          ))}
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-slate-400 font-medium">No medicines found</p>
            <p className="text-slate-600 text-sm mt-1">Try adjusting your search or filters</p>
          </div>
        ) : (
          <AnimatePresence>
            {filtered.map((item, idx) => {
              const days = getDaysUntilExpiry(item.expiryDate);
              const status = getExpiryStatus(days);
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.03 }}
                  className="grid grid-cols-12 gap-2 px-6 py-4 border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors items-center"
                >
                  <div className="col-span-3">
                    <p className="font-semibold text-white text-sm">{item.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.unit}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-xs font-mono bg-slate-700/50 px-2 py-1 rounded-lg text-slate-300">
                      {item.batchNumber || '—'}
                    </span>
                  </div>
                  <div className="col-span-2 text-sm text-slate-300 truncate">{item.manufacturer || '—'}</div>
                  <div className="col-span-1">
                    <span className={`text-sm font-bold ${item.quantity <= 10 ? 'text-rose-400' : 'text-white'}`}>
                      {item.quantity}
                    </span>
                  </div>
                  <div className="col-span-1 text-sm text-slate-300">₹{item.price?.toFixed(0)}</div>
                  <div className="col-span-2">
                    <p className="text-sm text-slate-300">{new Date(item.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                    <p className={`text-xs mt-0.5 ${status.text}`}>
                      {days < 0 ? `${Math.abs(days)}d ago` : `${days}d left`}
                    </p>
                  </div>
                  <div className="col-span-1">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-lg border ${status.bg} ${status.border} ${status.text}`}>
                      {status.label}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Add Medicine Modal */}
      {showAddModal && (
        <AddMedicineModal
          medicine={scannedMedicine}
          onConfirm={handleAddMedicine}
          onCancel={() => {
            setShowAddModal(false);
            setScannedMedicine(null);
          }}
        />
      )}
    </div>
  );
};

export default Inventory;
