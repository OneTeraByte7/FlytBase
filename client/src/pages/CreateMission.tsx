import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Settings, Crosshair } from 'lucide-react';
import { api } from '../services/api';
import { Drone } from '../types';
import { Link } from 'react-router-dom';

const CreateMission = () => {
  const navigate = useNavigate();
  const [drones, setDrones] = useState<Drone[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    droneId: '',
    pattern: 'crosshatch',
    altitude: 120,
    speed: 45,
    overlap: 75,
    lat: 40.7128,
    lng: -74.0060,
    photoInterval: 2,
    videoQuality: '4K',
    sensors: ['RGB', 'Thermal']
  });

  useEffect(() => {
    loadDrones();
  }, []);

  const loadDrones = async () => {
    const data = await api.getDrones();
    setDrones(data.filter(d => d.status === 'available'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const mission = {
        name: formData.name,
        droneId: formData.droneId,
        pattern: formData.pattern as any,
        altitude: formData.altitude,
        speed: formData.speed,
        overlap: formData.overlap,
        area: {
          center: { lat: formData.lat, lng: formData.lng },
          bounds: [
            { lat: formData.lat + 0.002, lng: formData.lng - 0.002 },
            { lat: formData.lat - 0.002, lng: formData.lng - 0.002 },
            { lat: formData.lat - 0.002, lng: formData.lng + 0.002 },
            { lat: formData.lat + 0.002, lng: formData.lng + 0.002 }
          ]
        },
        parameters: {
          photoInterval: formData.photoInterval,
          videoQuality: formData.videoQuality,
          sensors: formData.sensors
        }
      };
      await api.createMission(mission);
      navigate('/missions');
    } catch (error) {
      console.error('Failed to create mission:', error);
      alert('Failed to create mission');
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <Link to="/missions" className="inline-flex items-center gap-2 text-concrete-400 hover:text-tactical-400 mb-6 transition">
          <ArrowLeft className="w-4 h-4" />
          <span className="font-display text-sm">Back to Missions</span>
        </Link>

        <h1 className="text-4xl font-display mb-2 text-glow-tactical">CREATE MISSION</h1>
        <p className="text-concrete-400 mb-8">Configure a new autonomous survey operation</p>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="metric-card">
          <div className="flex items-center gap-3 mb-6">
            <Settings className="w-5 h-5 text-tactical-500" />
            <h2 className="text-xl font-display text-tactical-400">BASIC CONFIGURATION</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Mission Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 bg-concrete-800 border border-concrete-700 rounded text-concrete-100 focus:border-tactical-500 focus:outline-none transition"
                placeholder="e.g., Infrastructure Inspection Q1"
              />
            </div>

            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Select Drone *</label>
              <select
                required
                value={formData.droneId}
                onChange={e => setFormData({ ...formData, droneId: e.target.value })}
                className="w-full px-4 py-3 bg-concrete-800 border border-concrete-700 rounded text-concrete-100 focus:border-tactical-500 focus:outline-none transition"
              >
                <option value="">Choose available drone...</option>
                {drones.map(drone => (
                  <option key={drone.id} value={drone.id}>{drone.name} ({drone.model}) - {drone.battery}%</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Flight Pattern *</label>
              <div className="grid grid-cols-3 gap-3">
                {['crosshatch', 'perimeter', 'grid'].map(pattern => (
                  <button
                    key={pattern}
                    type="button"
                    onClick={() => setFormData({ ...formData, pattern })}
                    className={`p-4 border-2 rounded transition-all ${
                      formData.pattern === pattern
                        ? 'border-tactical-500 bg-tactical-600/20 text-tactical-400'
                        : 'border-concrete-700 bg-concrete-800/50 text-concrete-400 hover:border-concrete-600'
                    }`}
                  >
                    <Crosshair className="w-6 h-6 mx-auto mb-2" />
                    <div className="text-sm font-display capitalize">{pattern}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="metric-card">
          <div className="flex items-center gap-3 mb-6">
            <MapPin className="w-5 h-5 text-tactical-500" />
            <h2 className="text-xl font-display text-tactical-400">SURVEY AREA</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={formData.lat}
                onChange={e => setFormData({ ...formData, lat: parseFloat(e.target.value) })}
                className="w-full px-4 py-3 bg-concrete-800 border border-concrete-700 rounded text-concrete-100 focus:border-tactical-500 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={formData.lng}
                onChange={e => setFormData({ ...formData, lng: parseFloat(e.target.value) })}
                className="w-full px-4 py-3 bg-concrete-800 border border-concrete-700 rounded text-concrete-100 focus:border-tactical-500 focus:outline-none transition"
              />
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="metric-card">
          <h2 className="text-xl font-display text-tactical-400 mb-6">FLIGHT PARAMETERS</h2>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Altitude (m)</label>
              <input
                type="number"
                min="50"
                max="500"
                value={formData.altitude}
                onChange={e => setFormData({ ...formData, altitude: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-concrete-800 border border-concrete-700 rounded text-concrete-100 focus:border-tactical-500 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Speed (km/h)</label>
              <input
                type="number"
                min="20"
                max="80"
                value={formData.speed}
                onChange={e => setFormData({ ...formData, speed: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-concrete-800 border border-concrete-700 rounded text-concrete-100 focus:border-tactical-500 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm text-concrete-400 mb-2 font-display">Overlap (%)</label>
              <input
                type="number"
                min="50"
                max="90"
                value={formData.overlap}
                onChange={e => setFormData({ ...formData, overlap: parseInt(e.target.value) })}
                className="w-full px-4 py-3 bg-concrete-800 border border-concrete-700 rounded text-concrete-100 focus:border-tactical-500 focus:outline-none transition"
              />
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="flex gap-4">
          <button type="submit" className="btn-primary flex-1 py-4">
            CREATE MISSION
          </button>
          <Link to="/missions" className="btn-secondary py-4 px-8">
            CANCEL
          </Link>
        </motion.div>
      </form>
    </div>
  );
};

export default CreateMission;