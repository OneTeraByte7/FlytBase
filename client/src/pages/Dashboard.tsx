import { useEffect, useState, ElementType } from 'react';
import { motion } from 'framer-motion';
import { Plane, Activity, MapPin, Clock, AlertTriangle, Zap } from 'lucide-react';
import { api } from '../services/api';
import { Analytics, Mission, Drone } from '../types';
import { wsService } from '../services/websocket';

const Dashboard = () => {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [drones, setDrones] = useState<Drone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    wsService.on('MISSION_PROGRESS_UPDATE', handleMissionUpdate);
    wsService.on('DRONE_STATUS_UPDATE', loadData);

    return () => {
      wsService.off('MISSION_PROGRESS_UPDATE', handleMissionUpdate);
      wsService.off('DRONE_STATUS_UPDATE', loadData);
    };
  }, []);

  const loadData = async () => {
    try {
      const [analyticsData, missionsData, dronesData] = await Promise.all([
        api.getAnalytics(),
        api.getMissions(),
        api.getDrones()
      ]);
      setAnalytics(analyticsData);
      setMissions(missionsData);
      setDrones(dronesData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMissionUpdate = (mission: Mission) => {
    setMissions(prev => prev.map(m => m.id === mission.id ? mission : m));
  };

  if (loading || !analytics) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-tactical-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-concrete-400 font-display">INITIALIZING SYSTEMS...</p>
        </div>
      </div>
    );
  }

  const activeMissions = missions.filter(m => m.status === 'in-progress');

  // Safe defaults in case analytics shape is missing fields
  const fleet = analytics?.fleet ?? { total: 0, available: 0, inMission: 0, charging: 0, maintenance: 0, avgBattery: 0 };
  const missionsStats = analytics?.missions ?? { active: 0, pending: 0, completed: 0, total: 0 };
  const surveysStats = analytics?.surveys ?? { completed: 0, totalFlightHours: 0, totalDistance: 0, totalCoverage: 0 };

  return (
    <div className="p-8">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="mb-8"
      >
        <h1 className="text-4xl font-display mb-2 text-glow-tactical">COMMAND CENTER</h1>
        <p className="text-concrete-400">Real-time operational overview</p>
      </motion.div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          icon={Plane}
          label="Active Drones"
          value={fleet.available}
          total={fleet.total}
          color="tactical"
          delay={0}
        />
        <MetricCard
          icon={Activity}
          label="Live Missions"
          value={missionsStats.active}
          total={missionsStats.total}
          color="warning"
          delay={0.1}
        />
        <MetricCard
          icon={MapPin}
          label="Surveys Complete"
          value={surveysStats.completed}
          suffix=" ops"
          color="tactical"
          delay={0.2}
        />
        <MetricCard
          icon={Clock}
          label="Flight Hours"
          value={surveysStats.totalFlightHours}
          suffix=" hrs"
          color="blue"
          delay={0.3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Missions */}
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="metric-card"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-display text-tactical-400">ACTIVE MISSIONS</h2>
            <Activity className="w-5 h-5 text-tactical-500 animate-pulse" />
          </div>

          {activeMissions.length === 0 ? (
            <div className="text-center py-12 text-concrete-500">
              <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-display">No active missions</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeMissions.map(mission => {
                const drone = drones.find(d => d.id === mission.droneId);
                return (
                  <div key={mission.id} className="glass-panel p-4 border border-tactical-500/20">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="font-display text-sm text-tactical-400 mb-1">
                          {mission.name}
                        </div>
                        <div className="text-xs text-concrete-500">
                          {drone?.name} • {mission.pattern}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-display text-warning-400">
                          {Math.round(mission.progress)}%
                        </div>
                      </div>
                    </div>
                    
                    <div className="relative h-2 bg-concrete-800 rounded-full overflow-hidden">
                      <motion.div
                        className="absolute left-0 top-0 h-full bg-gradient-to-r from-tactical-600 to-tactical-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${mission.progress}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>

                    <div className="flex items-center justify-between mt-3 text-xs text-concrete-500">
                      <span>{Math.round(mission.elapsedTime)}m elapsed</span>
                      <span>~{mission.estimatedDuration - Math.round(mission.elapsedTime)}m remaining</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Fleet Status */}
        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="metric-card"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-display text-tactical-400">FLEET STATUS</h2>
            <Zap className="w-5 h-5 text-warning-400" />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <StatusBox label="Available" count={fleet.available} status="available" />
            <StatusBox label="In Mission" count={fleet.inMission} status="in-mission" />
            <StatusBox label="Charging" count={fleet.charging} status="charging" />
            <StatusBox label="Maintenance" count={fleet.maintenance} status="maintenance" />
          </div>

          <div className="glass-panel p-4 border border-concrete-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-concrete-400">Average Battery</span>
              <span className="text-2xl font-display text-tactical-400">
                {fleet.avgBattery}%
              </span>
            </div>
            <div className="relative h-3 bg-concrete-800 rounded-full overflow-hidden">
              <div
                className="absolute left-0 top-0 h-full bg-gradient-to-r from-tactical-600 to-tactical-400"
                style={{ width: `${fleet.avgBattery}%` }}
              />
            </div>
          </div>

          {fleet.avgBattery < 40 && (
            <div className="mt-4 flex items-center gap-2 text-warning-400 text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-display">Low fleet battery warning</span>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

type MetricColor = 'tactical' | 'warning' | 'blue';

interface MetricCardProps {
  icon: ElementType;
  label: string;
  value: number | string;
  total?: number;
  suffix?: string;
  color?: MetricColor;
  delay?: number;
}

const MetricCard = ({ icon: Icon, label, value, total, suffix = '', color = 'tactical', delay }: MetricCardProps) => {
  const colorClasses: Record<MetricColor, string> = {
    tactical: 'text-tactical-400 border-tactical-500/30',
    warning: 'text-warning-400 border-warning-500/30',
    blue: 'text-blue-400 border-blue-500/30'
  };

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay }}
      className={`metric-card tactical-border ${colorClasses[color]}`}
    >
      <div className="flex items-start justify-between mb-4">
        <Icon className={`w-6 h-6 ${colorClasses[color].split(' ')[0]}`} />
        <div className="text-right">
          <div className="text-3xl font-display text-glow">
            {value}{suffix}
          </div>
          {total && (
            <div className="text-xs text-concrete-500 mt-1">of {total}</div>
          )}
        </div>
      </div>
      <div className="text-sm text-concrete-400 font-display tracking-wider">{label}</div>
    </motion.div>
  );
};

const StatusBox = ({ label, count, status }: any) => {
  return (
    <div className="glass-panel p-3 border border-concrete-700">
      <div className="flex items-center gap-2 mb-2">
        <div className={`status-dot status-${status}`} />
        <span className="text-xs text-concrete-500">{label}</span>
      </div>
      <div className="text-2xl font-display text-concrete-100">{count}</div>
    </div>
  );
};

export default Dashboard;