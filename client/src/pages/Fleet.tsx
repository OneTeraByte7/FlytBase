import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Battery, Clock, MapPin, Wrench, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { Drone } from '../types';
import { wsService } from '../services/websocket';

const Fleet = () => {
  const [drones, setDrones] = useState<Drone[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadDrones();

    wsService.on('DRONE_STATUS_UPDATE', handleDroneUpdate);
    wsService.on('DRONE_LOCATION_UPDATE', handleLocationUpdate);

    return () => {
      wsService.off('DRONE_STATUS_UPDATE', handleDroneUpdate);
      wsService.off('DRONE_LOCATION_UPDATE', handleLocationUpdate);
    };
  }, []);

  const loadDrones = async () => {
    try {
      const data = await api.getDrones();
      setDrones(data);
    } catch (error) {
      console.error('Failed to load drones:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDroneUpdate = (drone: Drone) => {
    setDrones(prev => prev.map(d => d.id === drone.id ? drone : d));
  };

  const handleLocationUpdate = ({ id, location }: any) => {
    setDrones(prev => prev.map(d => d.id === id ? { ...d, location } : d));
  };

  const filteredDrones = filter === 'all' 
    ? drones 
    : drones.filter(d => d.status === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-16 h-16 border-4 border-tactical-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="mb-8"
      >
        <h1 className="text-4xl font-display mb-2 text-glow-tactical">FLEET MANAGEMENT</h1>
        <p className="text-concrete-400">Monitor and manage drone inventory</p>
      </motion.div>

      {/* Filter Tabs */}
      <div className="flex gap-4 mb-8 overflow-x-auto">
        <FilterTab label="All Units" value="all" active={filter === 'all'} onClick={() => setFilter('all')} count={drones.length} />
        <FilterTab label="Available" value="available" active={filter === 'available'} onClick={() => setFilter('available')} count={drones.filter(d => d.status === 'available').length} />
        <FilterTab label="In Mission" value="in-mission" active={filter === 'in-mission'} onClick={() => setFilter('in-mission')} count={drones.filter(d => d.status === 'in-mission').length} />
        <FilterTab label="Charging" value="charging" active={filter === 'charging'} onClick={() => setFilter('charging')} count={drones.filter(d => d.status === 'charging').length} />
        <FilterTab label="Maintenance" value="maintenance" active={filter === 'maintenance'} onClick={() => setFilter('maintenance')} count={drones.filter(d => d.status === 'maintenance').length} />
      </div>

      {/* Drones Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredDrones.map((drone, idx) => (
          <DroneCard key={drone.id} drone={drone} delay={idx * 0.05} />
        ))}
      </div>

      {filteredDrones.length === 0 && (
        <div className="text-center py-20 text-concrete-500">
          <p className="font-display text-lg">No drones found in this category</p>
        </div>
      )}
    </div>
  );
};

const FilterTab = ({ label, value, active, onClick, count }: any) => {
  return (
    <button
      onClick={onClick}
      className={`px-6 py-3 font-display text-sm tracking-wider whitespace-nowrap transition-all ${
        active
          ? 'bg-tactical-600/20 text-tactical-400 border-b-2 border-tactical-500'
          : 'text-concrete-400 hover:text-concrete-200 border-b-2 border-transparent'
      }`}
    >
      {label} <span className="text-xs opacity-60">({count})</span>
    </button>
  );
};

const DroneCard = ({ drone, delay }: { drone: Drone; delay: number }) => {
  const getBatteryColor = (level: number) => {
    if (level > 60) return 'text-tactical-400';
    if (level > 30) return 'text-warning-400';
    return 'text-danger-500';
  };

  const getStatusInfo = (status: string) => {
    const configs = {
      available: { color: 'tactical', label: 'AVAILABLE', icon: null },
      'in-mission': { color: 'warning', label: 'IN MISSION', icon: null },
      charging: { color: 'blue', label: 'CHARGING', icon: Battery },
      maintenance: { color: 'danger', label: 'MAINTENANCE', icon: Wrench }
    };
    return configs[status as keyof typeof configs] || configs.available;
  };

  const statusInfo = getStatusInfo(drone.status);

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay }}
      className="metric-card scan-line hover:border-tactical-500/50 transition-all cursor-pointer group"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="text-lg font-display text-tactical-400 mb-1">{drone.name}</div>
          <div className="text-xs text-concrete-500">{drone.id}</div>
        </div>
        <div className={`status-dot status-${drone.status}`} />
      </div>

      {/* Model */}
      <div className="mb-4 pb-4 border-b border-concrete-700/50">
        <div className="text-sm text-concrete-400">{drone.model}</div>
        <div className="text-xs text-concrete-600 mt-1">
          Max Alt: {drone.maxAltitude}m • Max Speed: {drone.maxSpeed} km/h
        </div>
      </div>

      {/* Status Badge */}
      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded mb-4 text-xs font-display bg-${statusInfo.color}-600/20 text-${statusInfo.color}-400 border border-${statusInfo.color}-500/30`}>
        {statusInfo.icon && <statusInfo.icon className="w-3 h-3" />}
        {statusInfo.label}
      </div>

      {/* Metrics */}
      <div className="space-y-3">
        {/* Battery */}
        <div>
          <div className="flex items-center justify-between mb-2 text-xs">
            <div className="flex items-center gap-2 text-concrete-400">
              <Battery className="w-4 h-4" />
              Battery
            </div>
            <span className={`font-display ${getBatteryColor(drone.battery)}`}>
              {drone.battery}%
            </span>
          </div>
          <div className="relative h-2 bg-concrete-800 rounded-full overflow-hidden">
            <div
              className={`absolute left-0 top-0 h-full transition-all ${
                drone.battery > 60 ? 'bg-tactical-500' : 
                drone.battery > 30 ? 'bg-warning-500' : 'bg-danger-500'
              }`}
              style={{ width: `${drone.battery}%` }}
            />
          </div>
        </div>

        {/* Flight Hours */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-concrete-400">
            <Clock className="w-4 h-4" />
            Flight Hours
          </div>
          <span className="font-display text-concrete-200">{drone.flightHours}h</span>
        </div>

        {/* Location */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-concrete-400">
            <MapPin className="w-4 h-4" />
            Location
          </div>
          <span className="font-display text-concrete-200">{drone.site}</span>
        </div>

        {/* Last Maintenance */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-concrete-400">
            <Wrench className="w-4 h-4" />
            Last Service
          </div>
          <span className="font-display text-concrete-200">
            {new Date(drone.lastMaintenance).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Alerts */}
      {drone.battery < 30 && (
        <div className="mt-4 pt-4 border-t border-danger-500/30 flex items-center gap-2 text-danger-400 text-xs">
          <AlertTriangle className="w-4 h-4" />
          <span className="font-display">Low battery warning</span>
        </div>
      )}

      {drone.flightHours > 350 && (
        <div className="mt-4 pt-4 border-t border-warning-500/30 flex items-center gap-2 text-warning-400 text-xs">
          <AlertTriangle className="w-4 h-4" />
          <span className="font-display">Maintenance due soon</span>
        </div>
      )}
    </motion.div>
  );
};

export default Fleet;