import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import { ArrowLeft } from 'lucide-react';
import { api } from '../services/api';
import { Mission, Drone } from '../types';
import { wsService } from '../services/websocket';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const MissionDetail = () => {
  const { id } = useParams();
  const [mission, setMission] = useState<Mission | null>(null);
  const [drone, setDrone] = useState<Drone | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) loadMission(id);

    const handleUpdate = (updated: Mission) => {
      if (updated.id === id) setMission(updated);
    };

    wsService.on('MISSION_PROGRESS_UPDATE', handleUpdate);
    wsService.on('MISSION_STARTED', handleUpdate);
    wsService.on('MISSION_PAUSED', handleUpdate);

    return () => {
      wsService.off('MISSION_PROGRESS_UPDATE', handleUpdate);
      wsService.off('MISSION_STARTED', handleUpdate);
      wsService.off('MISSION_PAUSED', handleUpdate);
    };
  }, [id]);

  const loadMission = async (missionId: string) => {
    try {
      const missionData = await api.getMission(missionId);
      const droneData = await api.getDrone(missionData.droneId);
      setMission(missionData);
      setDrone(droneData);
    } catch (error) {
      console.error('Failed to load mission:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !mission) {
    return <div className="flex items-center justify-center h-screen">
      <div className="w-16 h-16 border-4 border-tactical-500 border-t-transparent rounded-full animate-spin"></div>
    </div>;
  }

  // Safely resolve area center and waypoints (handle DB shapes and missing fields)
  const missionWithLegacyArea = mission as Mission & { area_json?: Mission['area'] | null };
  const resolvedArea = missionWithLegacyArea.area || missionWithLegacyArea.area_json || null;
  const center: [number, number] = resolvedArea && resolvedArea.center && resolvedArea.center.lat !== undefined
    ? [resolvedArea.center.lat, resolvedArea.center.lng]
    : (Array.isArray(mission.waypoints) && mission.waypoints.length > 0
      ? [mission.waypoints[0].lat || 0, mission.waypoints[0].lng || 0]
      : [0, 0]);

  let waypoints: [number, number][] = [];
  try {
    const rawWps = mission.waypoints || mission.waypoints_json || [];
    const wpArray = typeof rawWps === 'string' ? JSON.parse(rawWps) : rawWps;
    if (Array.isArray(wpArray)) waypoints = wpArray.map((w: any) => [w.lat || 0, w.lng || 0]);
  } catch (e) {
    waypoints = [];
  }

  return (
    <div className="p-8">
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <Link to="/missions" className="inline-flex items-center gap-2 text-concrete-400 hover:text-tactical-400 mb-6 transition">
          <ArrowLeft className="w-4 h-4" />
          <span className="font-display text-sm">Back to Missions</span>
        </Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-4xl font-display mb-2 text-glow-tactical">{mission.name}</h1>
            <p className="text-concrete-400">{drone?.name} • {mission.pattern} pattern</p>
          </div>
          <span className={`px-4 py-2 font-display text-sm bg-${mission.status === 'in-progress' ? 'warning' : 'tactical'}-600/20 text-${mission.status === 'in-progress' ? 'warning' : 'tactical'}-400 border border-${mission.status === 'in-progress' ? 'warning' : 'tactical'}-500/30 rounded uppercase`}>
            {mission.status}
          </span>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="metric-card h-[500px]">
            <h2 className="text-xl font-display text-tactical-400 mb-4">FLIGHT PATH</h2>
            <MapContainer center={center} zoom={14} style={{ height: 'calc(100% - 40px)', width: '100%' }} className="rounded">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {waypoints.length > 0 && <Polyline positions={waypoints} color="#22c55e" weight={3} opacity={0.7} />}
              {Array.isArray(mission.waypoints) && mission.waypoints.map((wp, idx) => (
                <Marker key={idx} position={[wp.lat || 0, wp.lng || 0]}>
                  <Popup>Waypoint {idx + 1}<br />Alt: {wp.alt || 0}m</Popup>
                </Marker>
              ))}
            </MapContainer>
          </motion.div>

          {mission.status === 'in-progress' && (
            <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="metric-card">
              <h2 className="text-xl font-display text-tactical-400 mb-4">MISSION PROGRESS</h2>
              <div className="relative h-4 bg-concrete-800 rounded-full overflow-hidden mb-4">
                <motion.div className="absolute left-0 top-0 h-full bg-gradient-to-r from-warning-600 to-warning-400" animate={{ width: `${mission.progress}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-3xl font-display text-warning-400">{Math.round(mission.progress)}%</div>
                  <div className="text-xs text-concrete-500 mt-1">Complete</div>
                </div>
                <div>
                  <div className="text-3xl font-display text-concrete-200">{Math.round(mission.elapsedTime)}m</div>
                  <div className="text-xs text-concrete-500 mt-1">Elapsed</div>
                </div>
                <div>
                  <div className="text-3xl font-display text-concrete-200">~{Math.max(0, mission.estimatedDuration - Math.round(mission.elapsedTime))}m</div>
                  <div className="text-xs text-concrete-500 mt-1">Remaining</div>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        <div className="space-y-6">
          <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="metric-card">
            <h2 className="text-xl font-display text-tactical-400 mb-4">PARAMETERS</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-concrete-500">Altitude</span><span className="font-display text-concrete-200">{mission.altitude}m</span></div>
              <div className="flex justify-between"><span className="text-concrete-500">Speed</span><span className="font-display text-concrete-200">{mission.speed} km/h</span></div>
              <div className="flex justify-between"><span className="text-concrete-500">Overlap</span><span className="font-display text-concrete-200">{mission.overlap}%</span></div>
              <div className="flex justify-between"><span className="text-concrete-500">Pattern</span><span className="font-display text-concrete-200">{mission.pattern}</span></div>
              <div className="flex justify-between"><span className="text-concrete-500">Waypoints</span><span className="font-display text-concrete-200">{mission.waypoints.length}</span></div>
            </div>
          </motion.div>

          <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="metric-card">
            <h2 className="text-xl font-display text-tactical-400 mb-4">SENSORS</h2>
            <div className="flex flex-wrap gap-2">
              {mission.parameters.sensors.map(sensor => (
                <span key={sensor} className="px-3 py-1 text-xs font-display bg-tactical-600/20 text-tactical-400 border border-tactical-500/30 rounded">
                  {sensor}
                </span>
              ))}
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-concrete-500">Photo Interval</span><span className="font-display text-concrete-200">{mission.parameters.photoInterval}s</span></div>
              <div className="flex justify-between"><span className="text-concrete-500">Video Quality</span><span className="font-display text-concrete-200">{mission.parameters.videoQuality}</span></div>
            </div>
          </motion.div>

          {drone && (
            <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="metric-card">
              <h2 className="text-xl font-display text-tactical-400 mb-4">DRONE STATUS</h2>
              <div className="space-y-3">
                <div><div className="text-xs text-concrete-500 mb-1">Drone</div><div className="font-display text-concrete-200">{drone.name}</div></div>
                <div><div className="text-xs text-concrete-500 mb-1">Battery</div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-concrete-800 rounded-full overflow-hidden">
                      <div className="h-full bg-tactical-500" style={{ width: `${drone.battery}%` }} />
                    </div>
                    <span className="font-display text-tactical-400">{drone.battery}%</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-concrete-500 mb-1">Location</div>
                  <div className="font-display text-concrete-200 text-xs">{drone.location && typeof drone.location.lat === 'number' ? `${drone.location.lat.toFixed(4)}, ${drone.location.lng.toFixed(4)}` : 'Unknown'}</div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MissionDetail;