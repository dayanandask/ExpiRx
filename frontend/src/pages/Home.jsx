import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldPlus, ArrowRight, BarChart3, TrendingUp, AlertTriangle, CheckCircle2, ShoppingCart, RefreshCw, ScanBarcode, ShieldCheck, ClipboardList, Link2, Hash, Camera, Globe } from 'lucide-react';

const Home = () => {
  return (
    <div className="min-h-screen bg-dark text-slate-200 overflow-hidden relative">
      {/* Ambient Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/20 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-600/20 rounded-full blur-[150px] pointer-events-none" />

      {/* Navigation */}
      <nav className="relative z-10 px-4 md:px-12 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/favicon.png" alt="MedShelf Logo" className="w-10 h-10 drop-shadow-md rounded-xl hover:scale-105 transition-transform" />
          <span className="text-2xl font-bold tracking-tight text-white hidden sm:block">MedShelf</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/auth" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">
            Login
          </Link>
          <Link to="/auth" className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center justify-center px-4 pt-12 md:pt-20 pb-20 md:pb-32 text-center max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs md:text-sm font-semibold mb-6 md:mb-8 mx-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            The Future of Pharmacy Inventory
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-6 md:mb-8 leading-tight">
            Stop losing money on <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-400 to-blue-500">
              expired medicines.
            </span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-slate-400 mb-10 md:mb-12 max-w-2xl mx-auto leading-relaxed px-2">
            MedShelf is an intelligent B2B marketplace and inventory manager that helps pharmacies turn dead stock into revenue before it expires.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto px-4">
            <Link to="/auth" className="w-full sm:w-auto px-8 py-4 bg-white text-slate-900 hover:bg-slate-100 rounded-xl text-base font-bold transition-all shadow-xl hover:-translate-y-1 flex items-center justify-center gap-2">
              Start Free Trial <ArrowRight className="w-5 h-5" />
            </Link>
            <a href="#how-it-works" className="w-full sm:w-auto px-8 py-4 bg-card hover:bg-slate-800/80 border border-white/5 text-white rounded-xl text-base font-bold transition-all shadow-lg hover:-translate-y-1 text-center">
              How it works
            </a>
          </div>
        </motion.div>

        {/* Dashboard Preview Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-16 md:mt-20 w-full max-w-4xl mx-auto rounded-2xl border border-white/10 bg-card/50 backdrop-blur-xl p-1 md:p-2 shadow-2xl relative hidden sm:block"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-dark via-transparent to-transparent z-10 pointer-events-none rounded-2xl" />
          <div className="rounded-xl overflow-hidden border border-white/5 bg-dark">
            <div className="h-8 bg-card flex items-center px-4 gap-2 border-b border-white/5">
              <div className="w-3 h-3 rounded-full bg-rose-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
            </div>
            <div className="p-4 md:p-6 grid grid-cols-4 gap-4 opacity-80">
              <div className="col-span-1 h-full bg-card rounded-lg border border-white/5 hidden md:block" />
              <div className="col-span-4 md:col-span-3 space-y-4">
                <div className="flex gap-4 overflow-hidden">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="min-w-[100px] flex-1 h-20 md:h-24 bg-card rounded-xl border border-white/5 p-3 md:p-4 flex flex-col justify-between">
                      <div className="w-6 h-6 md:w-8 md:h-8 rounded bg-slate-800" />
                      <div className="w-12 md:w-16 h-2 rounded bg-slate-700" />
                    </div>
                  ))}
                </div>
                <div className="h-32 md:h-48 bg-card rounded-xl border border-white/5" />
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* How It Works Section */}
      <section id="how-it-works" className="relative z-10 py-20 bg-dark/80 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">How MedShelf Works</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Three simple steps to optimize your inventory and eliminate waste.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 relative">
            {/* Connecting line for desktop */}
            <div className="hidden md:block absolute top-12 left-[15%] right-[15%] h-0.5 bg-gradient-to-r from-emerald-500/0 via-emerald-500/20 to-blue-500/0 z-0" />
            
            <StepCard 
              num="1"
              icon={<CheckCircle2 className="w-8 h-8 text-emerald-400" />}
              title="Track Inventory"
              desc="Upload your stocks. Our system monitors expiry dates and stock levels automatically."
            />
            <StepCard 
              num="2"
              icon={<AlertTriangle className="w-8 h-8 text-amber-400" />}
              title="Get Early Alerts"
              desc="Receive notifications 90, 60, and 30 days before items expire so you have time to act."
            />
            <StepCard 
              num="3"
              icon={<RefreshCw className="w-8 h-8 text-blue-400" />}
              title="Liquidate & Recover"
              desc="List soon-to-expire items on the B2B marketplace at a discount to recover your capital."
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 py-20 bg-card/30 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Everything you need to manage stock</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Powerful tools designed specifically for modern pharmacies.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <FeatureCard 
              icon={<AlertTriangle className="w-6 h-6 text-rose-400" />}
              title="Smart Expiry Alerts"
              desc="Get notified automatically when medicines are nearing their expiration date."
              color="rose"
            />
            <FeatureCard 
              icon={<TrendingUp className="w-6 h-6 text-emerald-400" />}
              title="B2B Marketplace"
              desc="List short-expiry medicines at a discount to other pharmacies."
              color="emerald"
            />
            <FeatureCard 
              icon={<BarChart3 className="w-6 h-6 text-blue-400" />}
              title="Predictive Analytics"
              desc="Understand your stock movement patterns to avoid over-ordering."
              color="blue"
            />
            <FeatureCard 
              icon={<ScanBarcode className="w-6 h-6 text-violet-400" />}
              title="Barcode scanning"
              desc="Add stock in seconds by scanning barcodes. Batch numbers and expiry dates captured automatically."
              color="violet"
            />
            <FeatureCard 
              icon={<ShieldCheck className="w-6 h-6 text-emerald-400" />}
              title="Escrow protection"
              desc="Every B2B transaction is protected by escrow. Funds release only after delivery is confirmed by both parties."
              color="emerald"
            />
            <FeatureCard 
              icon={<ClipboardList className="w-6 h-6 text-rose-400" />}
              title="Dead stock reports"
              desc="Weekly reports showing which items are stagnant, their total value, and the best action to recover capital."
              color="rose"
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-24 bg-dark border-t border-white/5">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-10">Ready to stop the waste?</h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/auth" className="w-full sm:w-auto px-8 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center shadow-lg shadow-emerald-500/20 hover:-translate-y-0.5">
              Sign Up <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
            <Link to="/auth" className="w-full sm:w-auto px-8 py-3 bg-card border border-white/10 hover:bg-slate-800/80 text-slate-300 hover:text-white rounded-xl text-sm font-semibold transition-all">
              Already have an account? Login
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-8 border-t border-white/5 bg-[#0a0f16]">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <img src="/favicon.png" alt="MedShelf Logo" className="w-8 h-8 drop-shadow-md rounded-lg hover:scale-105 transition-transform" />
            <span className="text-white font-bold tracking-tight">MedShelf</span>
          </div>
          <p className="text-slate-500 text-sm">© {new Date().getFullYear()} MedShelf. All rights reserved.</p>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <a href="#" className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 font-medium"><Hash className="w-4 h-4" /> X</a>
            <a href="#" className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 font-medium"><Camera className="w-4 h-4" /> Instagram</a>
            <a href="#" className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 font-medium"><Globe className="w-4 h-4" /> Google</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

const StepCard = ({ num, icon, title, desc }) => (
  <div className="relative z-10 flex flex-col items-center text-center">
    <div className="w-24 h-24 rounded-full bg-dark border-4 border-card shadow-xl flex items-center justify-center mb-6 relative">
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/5 to-white/10" />
      <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-sm shadow-lg">
        {num}
      </div>
      {icon}
    </div>
    <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
    <p className="text-slate-400 leading-relaxed px-4">{desc}</p>
  </div>
);

const FeatureCard = ({ icon, title, desc, color }) => {
  const colorMap = {
    rose: 'bg-rose-500/10 border-rose-500/20 group-hover:shadow-rose-500/10',
    emerald: 'bg-emerald-500/10 border-emerald-500/20 group-hover:shadow-emerald-500/10',
    blue: 'bg-blue-500/10 border-blue-500/20 group-hover:shadow-blue-500/10',
    violet: 'bg-violet-500/10 border-violet-500/20 group-hover:shadow-violet-500/10',
  };

  return (
    <div className={`p-6 md:p-8 rounded-2xl bg-card border border-white/5 transition-all duration-300 hover:-translate-y-2 group hover:border-white/10 hover:shadow-xl`}>
      <div className={`w-12 h-12 md:w-14 md:h-14 rounded-xl flex items-center justify-center mb-5 md:mb-6 border ${colorMap[color]}`}>
        {icon}
      </div>
      <h3 className="text-lg md:text-xl font-bold text-white mb-2 md:mb-3">{title}</h3>
      <p className="text-sm md:text-base text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
};

export default Home;
