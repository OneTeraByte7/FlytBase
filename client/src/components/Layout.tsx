import { Outlet, NavLink } from 'react-router-dom';
import { Activity, Plane, Map, FileText, BarChart3, Radio, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

const Layout = () => {
  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-64 glass-panel border-r border-concrete-700/50 p-6 flex flex-col h-screen sticky top-0"
      >
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-2">
            <Radio className="w-8 h-8 text-tactical-500 animate-pulse" />
            <h1 className="text-xl font-display text-tactical-500 tracking-wider text-glow-tactical">
              Garud Netram
            </h1>
          </div>
          <div className="text-xs text-concrete-400 font-display tracking-widest">
            DRONE COMMAND CENTER
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem to="/dashboard" icon={Activity} label="Dashboard" />
          <NavItem to="/fleet" icon={Plane} label="Fleet" />
          <NavItem to="/missions" icon={Map} label="Missions" />
          <NavItem to="/maintenance" icon={TrendingUp} label="AI Maintenance" />
          <NavItem to="/surveys" icon={FileText} label="Surveys" />
          <NavItem to="/analytics" icon={BarChart3} label="Analytics" />
        </nav>

        <div className="mt-auto pt-6 border-t border-concrete-700/50">
          <div className="flex items-center gap-2 text-xs">
            <div className="status-dot status-available"></div>
            <span className="text-concrete-400 font-display">SYSTEM OPERATIONAL</span>
          </div>
          <div className="mt-2 text-xs text-concrete-500 font-mono">
            v2.4.1 | SECURE
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

const NavItem = ({ to, icon: Icon, label }: { to: string; icon: any; label: string }) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 rounded transition-all duration-200 font-display text-sm tracking-wider ${
          isActive
            ? 'bg-tactical-600/20 text-tactical-400 border border-tactical-500/30'
            : 'text-concrete-400 hover:text-concrete-200 hover:bg-concrete-800/50'
        }`
      }
    >
      <Icon className="w-5 h-5" />
      <span>{label}</span>
    </NavLink>
  );
};

export default Layout;