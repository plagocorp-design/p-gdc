import React, { useEffect, useState } from 'react';
import PublicView from './components/PublicView';
import Dashboard from './components/Admin/Dashboard';
import EventEditor from './components/Admin/EventEditor';
import Button from './components/Button';
import { AuthService, DataService } from './services/firebase';
import { EventConfig } from './types';

function App() {
  const [view, setView] = useState<'public' | 'login' | 'dashboard' | 'editor'>('loading');
  const [currentConfig, setCurrentConfig] = useState<EventConfig | null>(null);
  const [loginPass, setLoginPass] = useState('');
  
  // Custom Hook-like logic for URL Params to handle "Routerless" SPA
  useEffect(() => {
    const checkRoute = async () => {
      const params = new URLSearchParams(window.location.search);
      const slug = params.get('slug');
      const adminMode = params.get('admin');

      if (slug && !adminMode) {
        // Public View Mode
        const config = await DataService.getEventConfig(slug);
        if (config) {
          setCurrentConfig(config);
          setView('public');
        } else {
          alert('Evento no encontrado (404)');
          setView('login'); // Fallback to admin login/home
        }
      } else {
        // Admin Mode Entry
        // Check if already authenticated via Firebase session
        const user = AuthService.getCurrentUser();
        if (user) {
          setView('dashboard');
        } else {
          setView('login');
        }
      }
    };
    checkRoute();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await AuthService.login(loginPass);
    if (success) {
      setView('dashboard');
    } else {
      alert('Código incorrecto');
    }
  };

  const handleSelectEvent = async (slug: string) => {
    setView('loading');
    const config = await DataService.getEventConfig(slug);
    if(config) {
        setCurrentConfig(config);
        setView('editor');
    } else {
        setView('dashboard');
    }
  };

  if (view === 'loading') {
    return <div className="h-screen flex items-center justify-center text-gray-500">Cargando...</div>;
  }

  if (view === 'public' && currentConfig) {
    return <PublicView config={currentConfig} />;
  }

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
         <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
            <h1 className="text-2xl font-bold mb-6 text-center text-blue-900">GDC Administración</h1>
            <form onSubmit={handleLogin} className="space-y-4">
                <input 
                  type="password" 
                  placeholder="Código de Acceso" 
                  className="w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                  value={loginPass}
                  onChange={e => setLoginPass(e.target.value)}
                />
                <Button type="submit" className="w-full">Entrar</Button>
            </form>
         </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">GDC Platform</h1>
          {view === 'editor' && (
            <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">Editando: {currentConfig?.slug}</span>
          )}
        </div>
      </header>

      <main className="py-6">
        {view === 'dashboard' && (
          <Dashboard 
            onSelectEvent={handleSelectEvent} 
            onCreateEvent={DataService.createEvent}
          />
        )}

        {view === 'editor' && currentConfig && (
          <div className="max-w-7xl mx-auto px-4">
            <EventEditor 
              initialConfig={currentConfig} 
              onBack={() => setView('dashboard')} 
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;