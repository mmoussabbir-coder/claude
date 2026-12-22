import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './fonts.css';
import './index.css';
import './styles.css';
import { getLang } from './game/i18n';
import { hydrateDisplaySettings, hydratePlatformSaves, isElectronEnv } from './game/platform';

function clearLocalGameSaves(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('gravity_protocol_')) keys.push(k);
      }
      for (const k of keys) localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  window.location.reload();
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    const isEn = getLang() === 'en';
    return (
      <main className="fixed inset-0 flex items-center justify-center bg-[#090c1c] text-[#edf6ff] p-6">
        <div className="max-w-md w-full rounded-xl border border-[#32467a] bg-[#0e1430] p-6 text-center shadow-2xl">
          <h1 className="text-xl font-bold tracking-wide mb-2">Gravity Protocol</h1>
          <p className="text-sm text-[#a8b8e0] mb-6">
            {isEn
              ? 'An unexpected display issue interrupted startup.'
              : "Un incident d'affichage inattendu a interrompu le démarrage."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#061224] font-semibold text-sm cursor-pointer hover:brightness-110"
            >
              {isEn ? 'Reload' : 'Recharger'}
            </button>
            <button
              type="button"
              onClick={clearLocalGameSaves}
              className="px-4 py-2 rounded-lg border border-[#3b528c] bg-[#141d42] text-[#d6e4ff] font-medium text-sm cursor-pointer hover:bg-[#1a2654]"
            >
              {isEn ? 'Reset local saves' : 'Réinitialiser les sauvegardes locales'}
            </button>
          </div>
        </div>
      </main>
    );
  }
}

async function boot() {
  if (isElectronEnv()) {
    try {
      await hydratePlatformSaves();
      await hydrateDisplaySettings();
    } catch {
      // Keep booting even if platform save hydration fails
    }
  }
  const rootEl = document.getElementById('root');
  if (!rootEl) return;
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}

void boot();
