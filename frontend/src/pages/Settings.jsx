import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import {
  User, Building2, Save, RefreshCw, CheckCircle2, Sliders, Check, Link as LinkIcon, Mail, ShieldAlert
} from 'lucide-react';

const Settings = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const [user, setUser] = useState({ name: '', email: '', role: '', pharmacyId: '' });
  const [pharmacy, setPharmacy] = useState({
    name: 'HealthPlus Pharmacy',
    gstin: '29AAAAA1111A1Z1',
    licenseNumber: 'DL-12345/2024',
    address: '12th Main Road, Indiranagar',
    city: 'Bangalore'
  });
  
  // Custom system thresholds
  const [alertThreshold, setAlertThreshold] = useState(90);
  const [radiusLimit, setRadiusLimit] = useState(15);
  const [notifyMatches, setNotifyMatches] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // New Profile Sections States
  const [secondaryEmail, setSecondaryEmail] = useState('billing@healthplus.com');
  const [integrationStore, setIntegrationStore] = useState('apollo'); // apollo, medplus, custom
  const [isStoreConnected, setIsStoreConnected] = useState(true);
  const [connectingStore, setConnectingStore] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
        if (parsed.pharmacy) {
          setPharmacy(parsed.pharmacy);
        }
      } catch (e) {
        console.error('Error parsing user data', e);
      }
    }
  }, []);

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    // Simulate saving changes
    setTimeout(() => {
      setSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 1000);
  };

  const handleConnectStore = () => {
    setConnectingStore(true);
    setTimeout(() => {
      setConnectingStore(false);
      setIsStoreConnected(true);
    }, 1200);
  };

  const handleDisconnectStore = () => {
    setIsStoreConnected(false);
  };

  const tabItems = [
    { id: 'profile', label: 'Pharmacist Profile', icon: User, desc: 'Personal & pharmacy store identity' },
    { id: 'account', label: 'Account & Store Integration', icon: Building2, desc: 'Emails & sync connections' },
    { id: 'preferences', label: 'Alerts & Marketplace', icon: Sliders, desc: 'Warning thresholds & radii' }
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-white font-bold text-2xl tracking-tight">Account Settings</h2>
        <p className="text-slate-400 text-sm mt-0.5">Manage your credentials, storefront details, and matching preferences.</p>
      </div>

      {saveSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl text-sm font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-5 h-5 animate-pulse" />
          Settings saved successfully!
        </motion.div>
      )}

      {/* Grid Layout: Left Tabs Navigation, Right Active Form */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        
        {/* Left Side Tabs */}
        <div className="md:col-span-1 bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-3.5 space-y-1">
          {tabItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSearchParams({ tab: tab.id })}
                className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition-all relative ${
                  isActive 
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold' 
                    : 'border border-transparent text-slate-400 hover:text-white hover:bg-slate-700/30'
                }`}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeTabIndicator" 
                    className="absolute left-0 top-3 bottom-3 w-1 bg-emerald-500 rounded-full" 
                  />
                )}
                <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                <div>
                  <span className="text-sm block">{tab.label}</span>
                  <span className="text-[10px] text-slate-500 font-medium block mt-0.5 leading-normal">{tab.desc}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Side active tab contents */}
        <div className="md:col-span-3">
          <form onSubmit={handleSave} className="space-y-6">
            
            {activeTab === 'profile' && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 space-y-6"
              >
                <div>
                  <h3 className="text-white font-bold text-lg flex items-center gap-2">
                    <User className="w-5 h-5 text-emerald-400" />
                    Personal Profile & Store Details
                  </h3>
                  <p className="text-slate-400 text-xs mt-1">Provide your pharmacist profile identity and physical store location metadata.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Full Name</label>
                    <input
                      type="text"
                      value={user.name}
                      onChange={e => setUser({...user, name: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Access Role</label>
                    <div className="w-full bg-slate-900/40 border border-slate-700/40 rounded-xl px-4 py-2.5 text-sm text-slate-400 select-none">
                      <span className="inline-block text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded uppercase">
                        {user.role || 'PHARMACIST'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-700/50">
                  <h4 className="text-white font-bold text-sm flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    Store Details
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Pharmacy Business Name</label>
                      <input
                        type="text"
                        value={pharmacy.name}
                        onChange={e => setPharmacy({...pharmacy, name: e.target.value})}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">GSTIN</label>
                      <input
                        type="text"
                        value={pharmacy.gstin}
                        disabled
                        className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Drug License</label>
                      <input
                        type="text"
                        value={pharmacy.licenseNumber}
                        disabled
                        className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Street Address</label>
                      <input
                        type="text"
                        value={pharmacy.address}
                        onChange={e => setPharmacy({...pharmacy, address: e.target.value})}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">City</label>
                      <input
                        type="text"
                        value={pharmacy.city}
                        onChange={e => setPharmacy({...pharmacy, city: e.target.value})}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl text-sm font-semibold hover:-translate-y-0.5 transition-all shadow-lg shadow-emerald-500/25 disabled:opacity-50"
                  >
                    {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'account' && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 space-y-6"
              >
                <div>
                  <h3 className="text-white font-bold text-lg flex items-center gap-2">
                    <Mail className="w-5 h-5 text-emerald-400" />
                    Account Credentials & Store Integration
                  </h3>
                  <p className="text-slate-400 text-xs mt-1">Configure your login credentials, notification mails, and linked EHR systems.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Primary Email Address</label>
                      <input
                        type="email"
                        value={user.email}
                        disabled
                        className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Secondary Email Address</label>
                      <input
                        type="email"
                        value={secondaryEmail}
                        onChange={e => setSecondaryEmail(e.target.value)}
                        placeholder="billing@pharmacy.com"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-900/40 rounded-2xl border border-slate-700/40 p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white uppercase tracking-wider">Connect Your Store</span>
                        {isStoreConnected ? (
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1">
                            <Check className="w-3 h-3" /> Connected
                          </span>
                        ) : (
                          <span className="text-[10px] bg-slate-700 text-slate-400 font-bold px-2 py-0.5 rounded">
                            Not Linked
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        Sync inventory and alerts automatically from your main pharmacy software.
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <select
                        value={integrationStore}
                        onChange={e => setIntegrationStore(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none flex-1"
                      >
                        <option value="apollo">Apollo Pharmacy ERP</option>
                        <option value="medplus">MedPlus POS Sync</option>
                        <option value="custom">Custom EHR API</option>
                      </select>
                      
                      {isStoreConnected ? (
                        <button
                          type="button"
                          onClick={handleDisconnectStore}
                          className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 rounded-xl text-xs font-bold transition-all"
                        >
                          Disconnect
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleConnectStore}
                          disabled={connectingStore}
                          className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-md shadow-emerald-500/10"
                        >
                          {connectingStore ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <>
                              <LinkIcon className="w-3 h-3" />
                              Link Store
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl text-sm font-semibold hover:-translate-y-0.5 transition-all shadow-lg shadow-emerald-500/25 disabled:opacity-50"
                  >
                    {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'preferences' && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 space-y-6"
              >
                <div>
                  <h3 className="text-white font-bold text-lg flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-emerald-400" />
                    Marketplace & Alert Configurations
                  </h3>
                  <p className="text-slate-400 text-xs mt-1">Configure warning threshold days for expiring medicine alerts and geo radius match limitations.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-slate-400 font-semibold">Expiry Warning Threshold ({alertThreshold} days)</label>
                        <span className="text-xs text-slate-500">Flags stock under this count</span>
                      </div>
                      <input
                        type="range"
                        min="30"
                        max="180"
                        step="15"
                        value={alertThreshold}
                        onChange={e => setAlertThreshold(parseInt(e.target.value))}
                        className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                      <div className="flex justify-between text-[10px] text-slate-600 mt-1 font-mono">
                        <span>30d</span>
                        <span>90d</span>
                        <span>180d</span>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs text-slate-400 font-semibold">Search Radius Match ({radiusLimit} km)</label>
                        <span className="text-xs text-slate-500">Limits B2B listings suggestions</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="50"
                        step="5"
                        value={radiusLimit}
                        onChange={e => setRadiusLimit(parseInt(e.target.value))}
                        className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                      <div className="flex justify-between text-[10px] text-slate-600 mt-1 font-mono">
                        <span>5 km</span>
                        <span>25 km</span>
                        <span>50 km</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 flex flex-col justify-center bg-slate-900/30 rounded-2xl border border-slate-700/30 p-5">
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={notifyMatches}
                        onChange={e => setNotifyMatches(e.target.checked)}
                        className="w-4.5 h-4.5 rounded border-slate-700 text-emerald-500 bg-slate-900 focus:ring-0 mt-0.5 cursor-pointer accent-emerald-500"
                      />
                      <div>
                        <span className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
                          Enable Saved Searches Email Alerts
                        </span>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Receive direct dashboard card alerts when other partner pharmacies list items matching your saved search criteria.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl text-sm font-semibold hover:-translate-y-0.5 transition-all shadow-lg shadow-emerald-500/25 disabled:opacity-50"
                  >
                    {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </button>
                </div>
              </motion.div>
            )}

          </form>
        </div>

      </div>
    </div>
  );
};

export default Settings;
