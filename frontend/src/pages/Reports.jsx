import React from 'react';
import { FileText } from 'lucide-react';

const Reports = () => {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-slate-800/20 backdrop-blur-sm border border-slate-700/50 rounded-3xl">
      <div className="w-20 h-20 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 border border-emerald-500/20">
        <FileText className="w-10 h-10 text-emerald-400" />
      </div>
      <h1 className="text-3xl font-bold text-white mb-2">Analytics & Reports</h1>
      <p className="text-slate-400 max-w-md">Generate comprehensive GST-ready financial reports, analyze your recovery rates, and track overall pharmacy performance.</p>
    </div>
  );
};
export default Reports;
