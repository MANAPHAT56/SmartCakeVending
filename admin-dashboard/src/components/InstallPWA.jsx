import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const InstallPWA = () => {
  const [supportsPWA, setSupportsPWA] = useState(false);
  const [promptInstall, setPromptInstall] = useState(null);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const handlePrompt = e => {
      e.preventDefault();
      setSupportsPWA(true);
      setPromptInstall(e);
    };

    if (window.deferredPrompt) {
      setSupportsPWA(true);
      setPromptInstall(window.deferredPrompt);
    }

    window.addEventListener("beforeinstallprompt", handlePrompt);
    return () => window.removeEventListener("beforeinstallprompt", handlePrompt);
  }, []);

  const onClick = evt => {
    evt.preventDefault();
    if (!promptInstall) {
      return;
    }
    promptInstall.prompt();
    promptInstall.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('User accepted the install prompt');
      } else {
        console.log('User dismissed the install prompt');
      }
      setSupportsPWA(false);
    });
  };

  if (!supportsPWA || isDismissed) {
    return null;
  }

  return (
    <div className="fixed top-4 left-4 right-4 z-[100] flex justify-center pointer-events-none">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl rounded-2xl p-4 flex items-center justify-between gap-4 pointer-events-auto transition-transform animate-in slide-in-from-top-10 duration-500">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 shrink-0 bg-white rounded-xl shadow-sm border border-zinc-100 dark:border-zinc-800 overflow-hidden flex items-center justify-center p-1">
            <img src="/logo-v1.png" alt="App Logo" className="w-full h-full object-contain rounded-lg" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">ติดตั้งแอปลงเครื่อง</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">เพิ่มลงในหน้าจอหลักเพื่อความรวดเร็ว</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsDismissed(true)}
            className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <button 
            onClick={onClick}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-xl shadow-md shadow-amber-500/20 transition-all active:scale-95"
          >
            ติดตั้ง
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstallPWA;
