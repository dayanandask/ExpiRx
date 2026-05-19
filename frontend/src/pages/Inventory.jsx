import React from 'react';
import { Package } from 'lucide-react';

const Inventory = () => {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-slate-800/20 backdrop-blur-sm border border-slate-700/50 rounded-3xl">
      <div className="w-20 h-20 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 border border-emerald-500/20">
        <Package className="w-10 h-10 text-emerald-400" />
      </div>
      <h1 className="text-3xl font-bold text-white mb-2">Inventory Management</h1>
      <p className="text-slate-400 max-w-md">Manage your complete pharmacy catalog, add new stock, and track current quantities across all your batches.</p>
    </div>
  );
};
export default Inventory;
