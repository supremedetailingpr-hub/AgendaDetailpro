
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  CalendarDays, 
  Briefcase, 
  Menu, 
  X,
  Settings,
  FileStack,
  Receipt,
  Wallet,
  Sparkles,
  LogOut
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Sparkles, label: 'Asistente IA', path: '/ai-helper' },
    { icon: CalendarDays, label: 'Agenda', path: '/calendar' },
    { icon: Receipt, label: 'Facturas', path: '/invoices' }, 
    { icon: FileStack, label: 'Cotizaciones', path: '/quotes' },
    { icon: Wallet, label: 'Gastos', path: '/expenses' },
    { icon: Users, label: 'Clientes', path: '/clients' },
    { icon: Briefcase, label: 'Servicios', path: '/services' },
  ];

  const handleLogout = () => {
    if (window.confirm('¿Cerrar sesión?')) {
      logout();
      navigate('/login');
    }
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row print:bg-white">
      <header className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center sticky top-0 z-50 print:hidden h-16">
        <Link to="/" className="text-xl font-bold text-petronas-400">DetailPro</Link>
        <button onClick={toggleSidebar} className="p-1 rounded hover:bg-slate-800">
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 transform transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0 print:hidden flex flex-col
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-800 hidden md:block">
          <h1 className="text-2xl font-bold text-petronas-400">DetailPro</h1>
          <p className="text-xs text-slate-400 mt-1">Gestión de Servicios</p>
        </div>

        <nav className="p-4 space-y-2 flex-1 overflow-y-auto no-scrollbar">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                  ${isActive 
                    ? 'bg-petronas-900/50 text-petronas-400 border-l-4 border-petronas-400' 
                    : 'hover:bg-slate-800 text-slate-300 hover:text-white'}
                `}
              >
                <item.icon size={20} />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-1 bg-slate-950/20">
          <div className="px-4 py-2 mb-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Sesión</p>
            <p className="text-sm font-medium text-slate-300 truncate">{user?.name}</p>
          </div>
          <button 
            onClick={() => { navigate('/settings'); setIsSidebarOpen(false); }}
            className={`flex items-center gap-3 px-4 py-3 w-full rounded-lg transition-colors ${location.pathname === '/settings' ? 'text-petronas-400 bg-slate-800' : 'text-slate-400 hover:text-white'}`}
          >
            <Settings size={20} />
            <span className="text-sm font-medium">Configuración</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut size={20} />
            <span className="text-sm font-medium">Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-y-auto h-[calc(100dvh-4rem)] md:h-screen print:h-auto print:overflow-visible">
        {children}
      </main>

      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden print:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}
    </div>
  );
};

export default Layout;
