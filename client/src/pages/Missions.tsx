import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Play, Pause, Square, Eye, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { Mission, Drone } from '../types';
import { wsService } from '../services/websocket';

const Missions = () => {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [drones, setDrones] = useState<Drone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    wsService.on('MISSION_PROGRESS_UPDATE', handleMissionUpdate);
    wsService.on('MISSION_STARTED', handleMissionUpdate);
    wsService.on('MISSION_PAUSED', handleMissionUpdate);
    wsService.on('MISSION_RESUMED', handleMissionUpdate);
    wsService.on('MISSION_ABORTED', handleMissionUpdate);
    wsService.on('MISSION_CREATED', loadData);

    return () => {
      wsService.off('MISSION_PROGRESS_UPDATE', handleMissionUpdate);
      wsService.off('MISSION_STARTED', handleMissionUpdate);
      wsService.off('MISSION_PAUSED', handleMissionUpdate);
      wsService.off('MISSION_RESUMED', handleMissionUpdate);
      wsService.off('MISSION_ABORTED', handleMissionUpdate);
      wsService.off('MISSION_CREATED', loadData);
    };
  }, []);

  const loadData = async () => {
    try {
      const [missionsData, dronesData] = await Promise.all([
        api.getMissions(),
        api.getDrones()
      ]);
      setMissions(missionsData);
      setDrones(dronesData);
    } catch (error) {
      console.error('Failed to load missions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMissionUpdate = (mission: Mission) => {
    setMissions(prev => prev.map(m => m.id === mission.id ? mission : m));
  };

  const handleStart = async (id: string) => {
    try {
      await api.startMission(id);
    } catch (error) {
      console.error('Failed to start mission:', error);
    }
  };

  const handlePause = async (id: string) => {
    try {
      await api.pauseMission(id);
    } catch (error) {
      console.error('Failed to pause mission:', error);
    }
  };

  const handleResume = async (id: string) => {
    try {
      await api.resumeMission(id);
    } catch (error) {
      console.error('Failed to resume mission:', error);
    }
  };

  const handleAbort = async (id: string) => {
    if (!confirm('Are you sure you want to abort this mission?')) return;
    try {
      await api.abortMission(id);
    } catch (error) {
      console.error('Failed to abort mission:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this mission?')) return;
    try {
      await api.deleteMission(id);
      setMissions(prev => prev.filter(m => m.id !== id));
    } catch (error) {
      console.error('Failed to delete mission:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-16 h-16 border-4 border-tactical-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <h1 className="text-4xl font-display mb-2 text-glow-tactical">MISSION CONTROL</h1>
          <p className="text-concrete-400">Plan and monitor autonomous drone operations</p>
        </motion.div>
        <Link to="/missions/create" className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Create Mission
        </Link>
      </div>

      <div className="space-y-6">
        {missions.length === 0 ? (
          <div className="metric-card text-center py-20">
            <p className="text-concrete-500 font-display mb-4">No missions created yet</p>
            <Link to="/missions/create" className="btn-primary inline-flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Create Your First Mission
            </Link>
          </div>
        ) : (
          missions.map((mission, idx) => {
            const drone = drones.find(d => d.id === mission.droneId);
            return (
              <MissionCard
                key={mission.id}
                mission={mission}
                drone={drone}
                delay={idx * 0.05}
                onStart={handleStart}
                onPause={handlePause}
                onResume={handleResume}
                onAbort={handleAbort}
                onDelete={handleDelete}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

const MissionCard = ({ mission, drone, delay, onStart, onPause, onResume, onAbort, onDelete }: any) => {
  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'concrete',
      'in-progress': 'warning',
      paused: 'blue',
      completed: 'tactical',
      aborted: 'danger'
    };
    return colors[status as keyof typeof colors] || 'concrete';
  };

  const statusColor = getStatusColor(mission.status);

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay }}
      className="metric-card scan-line"
    >
      <div className="flex items-start justify-between mb-6">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-xl font-display text-tactical-400">{mission.name}</h3>
            <span className={`px-3 py-1 text-xs font-display bg-${statusColor}-600/20 text-${statusColor}-400 border border-${statusColor}-500/30 rounded uppercase`}>
              {mission.status}
            </span>
          </div>
          <div className="text-sm text-concrete-500">
            {drone?.name} ({drone?.model}) • {mission.pattern} pattern • Altitude: {mission.altitude}m
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link to={`/missions/${mission.id}`} className="btn-secondary !px-3 !py-2">
            <Eye className="w-4 h-4" />
          </Link>
          
          {mission.status === 'pending' && (
            <button onClick={() => onStart(mission.id)} className="btn-primary !px-3 !py-2">
              <Play className="w-4 h-4" />
            </button>
          )}
          
          {mission.status === 'in-progress' && (
            <>
              <button onClick={() => onPause(mission.id)} className="btn-secondary !px-3 !py-2">
                <Pause className="w-4 h-4" />
              </button>
              <button onClick={() => onAbort(mission.id)} className="btn-danger !px-3 !py-2">
                <Square className="w-4 h-4" />
              </button>
            </>
          )}
          
          {mission.status === 'paused' && (
            <>
              <button onClick={() => onResume(mission.id)} className="btn-primary !px-3 !py-2">
                <Play className="w-4 h-4" />
              </button>
              <button onClick={() => onAbort(mission.id)} className="btn-danger !px-3 !py-2">
                <Square className="w-4 h-4" />
              </button>
            </>
          )}
          
          {(mission.status === 'completed' || mission.status === 'aborted') && (
            <button onClick={() => onDelete(mission.id)} className="btn-secondary !px-3 !py-2">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {(mission.status === 'in-progress' || mission.status === 'paused') && (
        <>
          <div className="relative h-3 bg-concrete-800 rounded-full overflow-hidden mb-4">
            <motion.div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-warning-600 to-warning-400"
              initial={{ width: 0 }}
              animate={{ width: `${mission.progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>

          <div className="grid grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-concrete-500 text-xs mb-1">Progress</div>
              <div className="font-display text-warning-400">{Math.round(mission.progress)}%</div>
            </div>
            <div>
              <div className="text-concrete-500 text-xs mb-1">Elapsed</div>
              <div className="font-display text-concrete-200">{Math.round(mission.elapsedTime)}m</div>
            </div>
            <div>
              <div className="text-concrete-500 text-xs mb-1">Remaining</div>
              <div className="font-display text-concrete-200">
                ~{Math.max(0, mission.estimatedDuration - Math.round(mission.elapsedTime))}m
              </div>
            </div>
            <div>
              <div className="text-concrete-500 text-xs mb-1">Waypoints</div>
              <div className="font-display text-concrete-200">{mission.waypoints.length}</div>
            </div>
          </div>
        </>
      )}

      {mission.status === 'completed' && (
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-concrete-500 text-xs mb-1">Duration</div>
            <div className="font-display text-tactical-400">{Math.round(mission.elapsedTime)}m</div>
          </div>
          <div>
            <div className="text-concrete-500 text-xs mb-1">Waypoints</div>
            <div className="font-display text-concrete-200">{mission.waypoints.length}</div>
          </div>
          <div>
            <div className="text-concrete-500 text-xs mb-1">Pattern</div>
            <div className="font-display text-concrete-200">{mission.pattern}</div>
          </div>
          <div>
            <div className="text-concrete-500 text-xs mb-1">Status</div>
            <div className="font-display text-tactical-400">SUCCESS</div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default Missions;