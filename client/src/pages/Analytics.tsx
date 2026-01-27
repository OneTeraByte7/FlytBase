import { useEffect, useState, type FC, type ComponentType, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Activity, MapPin, Clock } from 'lucide-react';
import { api } from '../services/api';
import { Analytics as AnalyticsType } from '../types';

const Analytics = () => {
  const [analytics, setAnalytics] = useState<AnalyticsType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const data = await api.getAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !analytics) {
    return <div className="flex items-center justify-center h-screen">
      <div className="w-16 h-16 border-4 border-tactical-500 border-t-transparent rounded-full animate-spin"></div>
    </div>;
  }

  const siteData = Object.entries(analytics.siteStats).map(([site, stats]) => ({
    site,
    surveys: stats.count,
    coverage: Math.round(stats.coverage * 10) / 10,
    distance: Math.round(stats.distance * 10) / 10
  }));

  const fleetData = [
    { name: 'Available', value: analytics.fleet.available, color: '#22c55e' },
    { name: 'In Mission', value: analytics.fleet.inMission, color: '#f59e0b' },
    { name: 'Charging', value: analytics.fleet.charging, color: '#3b82f6' },
    { name: 'Maintenance', value: analytics.fleet.maintenance, color: '#ef4444' }
  ];

  return (
    <div className="p-8">
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-8">
        <h1 className="text-4xl font-display mb-2 text-glow-tactical">ANALYTICS DASHBOARD</h1>
        <p className="text-concrete-400">Organization-wide insights and metrics</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <MetricCard icon={Activity} label="Total Surveys" value={analytics.surveys.completed} color="tactical" />
        <MetricCard icon={Clock} label="Flight Hours" value={analytics.surveys.totalFlightHours} color="warning" />
        <MetricCard icon={MapPin} label="Coverage" value={`${analytics.surveys.totalCoverage} ha`} color="blue" />
        <MetricCard icon={TrendingUp} label="Distance" value={`${analytics.surveys.totalDistance} km`} color="tactical" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="metric-card">
          <h2 className="text-xl font-display text-tactical-400 mb-6">FLEET DISTRIBUTION</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={fleetData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {fleetData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#383838', border: '1px solid #515151' }} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="metric-card">
          <h2 className="text-xl font-display text-tactical-400 mb-6">SITE PERFORMANCE</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={siteData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#515151" />
              <XAxis dataKey="site" tick={{ fill: '#a4a4a4', fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
              <YAxis tick={{ fill: '#a4a4a4' }} />
              <Tooltip contentStyle={{ backgroundColor: '#383838', border: '1px solid #515151' }} />
              <Bar dataKey="surveys" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="metric-card lg:col-span-2">
          <h2 className="text-xl font-display text-tactical-400 mb-6">DRONE UTILIZATION</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.droneUtilization}>
              <CartesianGrid strokeDasharray="3 3" stroke="#515151" />
              <XAxis dataKey="name" tick={{ fill: '#a4a4a4', fontSize: 11 }} />
              <YAxis tick={{ fill: '#a4a4a4' }} />
              <Tooltip contentStyle={{ backgroundColor: '#383838', border: '1px solid #515151' }} />
              <Bar dataKey="flightHours" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </div>
  );
};

type MetricCardColor = 'tactical' | 'warning' | 'blue';

interface MetricCardProps {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: ReactNode;
  color: MetricCardColor;
}

const MetricCard: FC<MetricCardProps> = ({ icon: Icon, label, value, color }) => {
  const colorClasses: Record<MetricCardColor, string> = {
    tactical: 'text-tactical-400',
    warning: 'text-warning-400',
    blue: 'text-blue-400'
  };

  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="metric-card">
      <Icon className={`w-6 h-6 ${colorClasses[color]} mb-4`} />
      <div className="text-3xl font-display text-glow mb-2">{value}</div>
      <div className="text-sm text-concrete-400 font-display tracking-wider">{label}</div>
    </motion.div>
  );
};

export default Analytics;