import { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Users, Briefcase, Clock, LayoutDashboard, Zap, Wifi, WifiOff, Calculator, Camera, FileText, Mail, Bot, UserCog, DollarSign, Bell, TrendingUp, Brain, StickyNote, Timer, BellDot, FolderOpen, Home } from 'lucide-react';

const isMobileDevice = () => {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  return /android|iphone|ipad|ipod|iemobile|blackberry|opera mini/i.test(ua);
};

const Layout = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Load high contrast preference
    const stored = localStorage.getItem('highContrast');
    const saved = stored === 'true';

    // Default ON for mobile if not set yet
    const shouldDefaultOn = stored === null && isMobileDevice();
    const initial = shouldDefaultOn ? true : saved;
    setHighContrast(initial);
    if (initial) document.documentElement.classList.add('high-contrast');
    if (shouldDefaultOn) localStorage.setItem('highContrast', 'true');

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const toggleHighContrast = () => {
    const next = !highContrast;
    setHighContrast(next);
    localStorage.setItem('highContrast', String(next));
    document.documentElement.classList.toggle('high-contrast', next);
  };

  const navItems = [
    // BIZNES
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', section: 'biznes' },
    { to: '/clients', icon: Users, label: 'Klienci', section: 'biznes' },
    { to: '/projects', icon: Briefcase, label: 'Projekty', section: 'biznes' },
    { to: '/workhours', icon: Clock, label: 'Godziny pracy', section: 'biznes' },
    
    // ZARZĄDZANIE
    { to: '/employees', icon: UserCog, label: 'Pracownicy', section: 'zarządzanie' },
    { to: '/finances', icon: DollarSign, label: 'Finanse', section: 'zarządzanie' },
    { to: '/reminders', icon: Bell, label: 'Przypomnienia', section: 'zarządzanie' },
    
    // KOMUNIKACJA
    { to: '/mail', icon: Mail, label: 'Poczta', section: 'komunikacja' },
    { to: '/reports', icon: FileText, label: 'Raporty', section: 'komunikacja' },
    
    // AI I ANALITYKA
    { to: '/ai-assistant', icon: Bot, label: 'Asystent AI', section: 'ai' },
    { to: '/ai-analyst', icon: Brain, label: 'Analityk AI', section: 'ai' },
    { to: '/market-intelligence', icon: TrendingUp, label: 'Inteligencja Rynkowa', section: 'ai' },
    
    // NARZĘDZIA
    { to: '/calculators', icon: Calculator, label: 'Kalkulatory', section: 'narzędzia' },
    { to: '/photos', icon: Camera, label: 'Zdjęcia', section: 'narzędzia' },
    { to: '/notes', icon: StickyNote, label: 'Notatnik', section: 'narzędzia' },
    { to: '/time-center', icon: Timer, label: 'Centrum Czasu', section: 'narzędzia' },
    { to: '/notifications', icon: BellDot, label: 'Powiadomienia', section: 'narzędzia' },
    { to: '/my-files', icon: FolderOpen, label: 'Moje Pliki', section: 'narzędzia' },

    // DOM
    { to: '/home', icon: Home, label: 'Dom', section: 'dom' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header - Premium Czarno-Złoty */}
      <header className="bg-card border-b border-border sticky top-0 z-50" style={{boxShadow: '0 4px 12px rgba(0,0,0,0.3)'}}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Zap className="h-10 w-10 text-primary" style={{filter: 'drop-shadow(0 0 8px rgba(212, 175, 55, 0.5))'}} />
              <div className="flex flex-col">
                <h1 className="text-2xl font-bold text-gold-gradient leading-tight">Elektro S&J</h1>
                <p className="text-xs text-muted-foreground font-medium">Elektron A.I. 2025</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={toggleHighContrast}
                className={`px-3 py-1 rounded-md border text-sm transition-colors ${highContrast ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground/90 hover:bg-muted/70'}`}
                title="Wysoki kontrast"
              >
                {highContrast ? 'Wysoki kontrast: ON' : 'Wysoki kontrast: OFF'}
              </button>
              {isOnline ? (
                <div className="flex items-center space-x-2 text-accent text-sm">
                  <Wifi className="h-4 w-4" />
                  <span className="hidden sm:inline">Online</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-orange-500 text-sm font-medium px-3 py-1 rounded-full border border-orange-500/30" style={{backgroundColor: 'rgba(249, 115, 22, 0.1)'}}>
                  <WifiOff className="h-4 w-4" />
                  <span>Tryb offline</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar Navigation - Premium Dark */}
        <aside className="w-64 bg-card border-r border-border min-h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto">
          <nav className="p-4 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-primary text-primary-foreground font-semibold glow-gold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`
                }
              >
                <item.icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Main Content - Dark Background */}
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
