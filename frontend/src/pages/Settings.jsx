import React from 'react';
import { Settings as SettingsIcon } from 'lucide-react';

const Settings = () => {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-slate-800/20 backdrop-blur-sm border border-slate-700/50 rounded-3xl">
      <div className="w-20 h-20 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 border border-emerald-500/20">
        <SettingsIcon className="w-10 h-10 text-emerald-400" />
      </div>
      <h1 className="text-3xl font-bold text-white mb-2">Pharmacy Settings</h1>
      <p className="text-slate-400 max-w-md">Configure your profile, manage API integrations, and fine-tune your marketplace preferences.</p>
    </div>
  );
};
export default Settings;
