import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingBag, Bell, Settings, LogOut, PackageSearch,
  ShieldPlus, Activity, FileText, Sun, Moon, User, Check, X, BellRing, Sparkles
} from 'lucide-react';
import { getAlerts, markAlertAsRead } from '../utils/medicineApi';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState({ name: 'Guest Pharmacist', email: 'pharmacist@medshelf.com', role: 'Pharmacist' });
  const [alerts, setAlerts] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [theme, setTheme] = useState('dark');

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Load user info
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error('Error parsing user data', e);
      }
    }
  }, []);

  // Fetch alerts
  const fetchAlerts = async () => {
    try {
      const data = await getAlerts();
      if (Array.isArray(data)) {
        setAlerts(data);
      }
    } catch (e) {
      console.error('Failed to fetch alerts', e);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 15000);
    return () => clearInterval(interval);
  }, []);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Theme Toggle Handler
  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    const root = document.documentElement;
    if (newTheme === 'light') {
      root.classList.add('light-mode-active');
    } else {
      root.classList.remove('light-mode-active');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/auth');
  };

  const handleDismissAlert = async (id, e) => {
    e.stopPropagation();
    const res = await markAlertAsRead(id);
    if (res.success || res.id) {
      setAlerts(prev => prev.filter(a => a.id !== id));
    }
  };

  // Sidebar items excluding settings
  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/inventory', icon: PackageSearch, label: 'Inventory' },
    { path: '/alerts', icon: Bell, label: 'Expiry Alerts' },
    { path: '/deadstock', icon: Activity, label: 'Dead Stock' },
    { path: '/marketplace', icon: ShoppingBag, label: 'Marketplace' },
    { path: '/reports', icon: FileText, label: 'Reports' },
  ];

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const unreadAlerts = alerts.filter(a => !a.isRead);

  return (
    <div className={`flex h-screen overflow-hidden transition-colors duration-300 ${
      theme === 'light' ? 'bg-slate-50 text-slate-800' : 'bg-slate-900 text-slate-200'
    }`}>
      {/* Sidebar */}
      <aside className={`w-64 border-r flex flex-col transition-all ${
        theme === 'light' 
          ? 'bg-white border-slate-200/80 shadow-md shadow-slate-100' 
          : 'bg-slate-800/80 backdrop-blur-xl border-slate-700/50'
      }`}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <ShieldPlus className="w-6 h-6 text-white" />
          </div>
          <span className={`text-xl font-bold tracking-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>MedShelf</span>
        </div>

        <div className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold' 
                    : theme === 'light'
                      ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                      : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-500' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className={`p-4 border-t ${theme === 'light' ? 'border-slate-200' : 'border-slate-700/50'}`}>
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-2 ${theme === 'light' ? 'bg-slate-100/50' : 'bg-slate-900/50'}`}>
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-sm font-bold text-white shadow">
              {getInitials(user.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold truncate ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>{user.name}</p>
              <p className="text-xs text-slate-500 truncate">{user.role}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
              theme === 'light' ? 'text-slate-600 hover:bg-slate-100 hover:text-rose-600' : 'text-slate-400 hover:bg-slate-700/50 hover:text-rose-400'
            }`}
          >
            <LogOut className="w-5 h-5" />
            <span className="font-semibold">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className={`h-20 flex items-center justify-between px-8 border-b z-20 ${
          theme === 'light' 
            ? 'bg-white border-slate-200' 
            : 'bg-slate-800/30 backdrop-blur-md border-slate-700/50'
        }`}>
          <div>
            <h2 className={`text-2xl font-bold tracking-tight ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
              {location.pathname === '/' ? 'Dashboard' : navItems.find(i => i.path === location.pathname)?.label || 'Settings'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">Manage your inventory and marketplace.</p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Notification Bell Dropdown Wrapper */}
            <div className="relative" ref={notifRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2.5 rounded-full border transition-all relative ${
                  theme === 'light' 
                    ? 'bg-slate-100 border-slate-200 text-slate-600 hover:text-emerald-500 hover:bg-slate-200/50' 
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-emerald-400 hover:border-slate-600'
                }`}
              >
                <Bell className="w-5 h-5" />
                {unreadAlerts.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-slate-900 animate-pulse"></span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {showNotifications && (
                <div className={`absolute right-0 mt-3 w-80 rounded-2xl border shadow-xl z-50 overflow-hidden ${
                  theme === 'light' 
                    ? 'bg-white border-slate-200 text-slate-800' 
                    : 'bg-slate-800 border-slate-700 text-slate-200 shadow-slate-955/50'
                }`}>
                  <div className={`px-4 py-3.5 border-b flex items-center justify-between ${
                    theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/40 border-slate-700'
                  }`}>
                    <span className="text-sm font-bold flex items-center gap-1.5">
                      <BellRing className="w-4 h-4 text-emerald-500" />
                      Notifications
                    </span>
                    {unreadAlerts.length > 0 && (
                      <span className="text-xs bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded-full font-bold">
                        {unreadAlerts.length} new
                      </span>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-700/20">
                    {alerts.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 text-xs">
                        No new notifications. All clear!
                      </div>
                    ) : (
                      alerts.map((alert) => (
                        <div 
                          key={alert.id} 
                          className={`p-4 flex items-start gap-3 transition-colors ${
                            !alert.isRead 
                              ? theme === 'light' ? 'bg-emerald-50/20' : 'bg-emerald-500/5'
                              : ''
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-300 line-clamp-2 leading-relaxed">
                              {alert.message}
                            </p>
                            <span className="text-[10px] text-slate-500 mt-1 block">
                              {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <button 
                            onClick={(e) => handleDismissAlert(alert.id, e)}
                            className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  
                  <Link 
                    to="/alerts" 
                    onClick={() => setShowNotifications(false)}
                    className={`block py-2.5 text-center text-xs font-semibold border-t hover:underline ${
                      theme === 'light' ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-900/40 border-slate-700 text-slate-400'
                    }`}
                  >
                    View all alerts
                  </Link>
                </div>
              )}
            </div>

            {/* Profile Avatar Dropdown Wrapper */}
            <div className="relative" ref={profileRef}>
              <button 
                onClick={() => setShowProfile(!showProfile)}
                className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-400 to-emerald-600 flex items-center justify-center font-bold text-white shadow-md shadow-emerald-500/10 hover:scale-105 active:scale-95 transition-all"
              >
                {getInitials(user.name)}
              </button>

              {/* Profile Popover Dropdown */}
              {showProfile && (
                <div className={`absolute right-0 mt-3 w-72 rounded-2xl border shadow-xl z-50 overflow-hidden ${
                  theme === 'light' 
                    ? 'bg-white border-slate-200 text-slate-800' 
                    : 'bg-slate-800 border-slate-700 text-slate-200'
                }`}>
                  {/* Account Header */}
                  <div className={`p-4 border-b flex items-center gap-3 ${
                    theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/40 border-slate-700'
                  }`}>
                    <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-white shadow-sm">
                      {getInitials(user.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                  </div>

                  {/* Settings Options */}
                  <div className="p-2 space-y-1">
                    <Link
                      to="/settings?tab=profile"
                      onClick={() => setShowProfile(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        theme === 'light' ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-700/50'
                      }`}
                    >
                      <User className="w-4 h-4 text-slate-500" />
                      Pharmacist Profile
                    </Link>

                    <Link
                      to="/settings?tab=account"
                      onClick={() => setShowProfile(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        theme === 'light' ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-700/50'
                      }`}
                    >
                      <Settings className="w-4 h-4 text-slate-500" />
                      Account & Permissions
                    </Link>

                    {/* Theme Switcher Toggle */}
                    <div className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl ${
                      theme === 'light' ? 'hover:bg-slate-100' : 'hover:bg-slate-700/50'
                    }`}>
                      <div className="flex items-center gap-3">
                        {theme === 'dark' ? <Moon className="w-4 h-4 text-emerald-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                        <span className="text-sm font-medium">Light Mode</span>
                      </div>
                      <button 
                        onClick={toggleTheme}
                        className="w-10 h-6 bg-slate-700 rounded-full p-1 transition-colors relative flex items-center"
                        style={{ backgroundColor: theme === 'light' ? '#10b981' : '#475569' }}
                      >
                        <div 
                          className="w-4 h-4 bg-white rounded-full transition-all shadow-sm"
                          style={{ 
                            transform: theme === 'light' ? 'translateX(16px)' : 'translateX(0px)' 
                          }}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Logout Button */}
                  <div className={`p-2 border-t ${theme === 'light' ? 'border-slate-100' : 'border-slate-700/50'}`}>
                    <button 
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-500 hover:bg-rose-500/10 transition-all text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout Session
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        
        {/* Page Content */}
        <div className="flex-1 overflow-auto p-8 relative">
           {/* Ambient Background Glows */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/5 rounded-full blur-[150px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[150px] pointer-events-none" />
          
          <div className="relative z-10 h-full">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
