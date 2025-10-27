import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getCurrentUser } from '@/App';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, 
  Building2, 
  Store, 
  Package, 
  ClipboardList, 
  DollarSign, 
  TrendingUp, 
  Bell, 
  LogOut, 
  ChefHat,
  Menu,
  X
} from 'lucide-react';

const Layout = ({ children, onLogout }) => {
  const location = useLocation();
  const user = getCurrentUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Building2, label: 'Master UPC', path: '/upcs' },
    { icon: Store, label: 'Master Counter', path: '/counters' },
    { icon: Package, label: 'Master Items', path: '/items' },
    { icon: ClipboardList, label: 'Stock Requests', path: '/stock-requests' },
    { icon: DollarSign, label: 'Laporan Keuangan', path: '/financial' },
    { icon: TrendingUp, label: 'Laporan Performa', path: '/performance' },
  ];

  return (
    <div className="min-h-screen" style={{background: 'linear-gradient(135deg, #FFF5E6 0%, #FFE4CC 100%)'}}>
      {/* Top Navigation */}
      <nav className="glass-effect sticky top-0 z-50 shadow-lg">
        <div className="px-4 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                data-testid="sidebar-toggle"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-[#FF6B35]/10 transition-colors"
              >
                {sidebarOpen ? <X className="w-6 h-6 text-[#2D1B12]" /> : <Menu className="w-6 h-6 text-[#2D1B12]" />}
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF9B66] flex items-center justify-center shadow-md">
                  <ChefHat className="w-6 h-6 text-white" />
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-xl font-bold text-[#2D1B12]">Krenchise</h1>
                  <p className="text-xs text-[#8B4513]">Fried Chicken</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button className="p-2 rounded-lg hover:bg-[#FF6B35]/10 transition-colors relative" data-testid="notifications-button">
                <Bell className="w-5 h-5 text-[#2D1B12]" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-[#FF6B35] rounded-full"></span>
              </button>
              <div className="hidden sm:flex items-center space-x-3 px-4 py-2 rounded-xl bg-white/60 backdrop-blur-sm">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FF6B35] to-[#FF9B66] flex items-center justify-center text-white font-semibold text-sm">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2D1B12]">{user?.name}</p>
                  <p className="text-xs text-[#8B4513]">{user?.role?.replace('_', ' ')}</p>
                </div>
              </div>
              <Button
                data-testid="logout-button"
                onClick={onLogout}
                variant="ghost"
                className="text-[#FF6B35] hover:bg-[#FF6B35]/10"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed lg:sticky top-16 left-0 h-[calc(100vh-4rem)] w-64 
          glass-effect shadow-xl z-40 overflow-y-auto
          transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <nav className="p-4 space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-testid={`nav-${item.path.substring(1) || 'dashboard'}`}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center space-x-3 px-4 py-3 rounded-xl
                    font-medium transition-all
                    ${isActive 
                      ? 'bg-gradient-to-r from-[#FF6B35] to-[#FF9B66] text-white shadow-lg' 
                      : 'text-[#6B4423] hover:bg-white/60 hover:text-[#FF6B35]'
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-8">
          <div className="max-w-7xl mx-auto fade-in">
            {children}
          </div>
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
    </div>
  );
};

export default Layout;
