import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Wrench, AlertTriangle, TrendingUp, Clock, Activity } from 'lucide-react';
import { api } from '../services/api';

interface MaintenancePrediction {
  droneId: string;
  droneName: string;
  maintenanceScore: number;
  riskLevel: string;
  riskColor: string;
  riskLabel: string;
  daysUntilMaintenance: number;
  recommendations: Array<{
    type: string;
    priority: string;
    description: string;
  }>;
  metrics: {
    flightHours: number;
    batteryHealth: number;
    daysSinceMaintenance: number;
  };
}

const statColorClasses = {
  tactical: 'text-tactical-400 border-tactical-500/30',
  warning: 'text-warning-400 border-warning-500/30',
  danger: 'text-danger-500 border-danger-500/30',
  blue: 'text-blue-400 border-blue-500/30'
} as const;
type StatColor = keyof typeof statColorClasses;

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  total?: number;
  suffix?: string;
  color: StatColor;
  delay: number;
}

const PredictiveMaintenance = () => {
  const [predictions, setPredictions] = useState<MaintenancePrediction[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPredictions();
  }, []);

  const loadPredictions = async () => {
    try {
      const data = await api.getPredictiveMaintenance();
      setPredictions(Array.isArray(data?.predictions) ? data.predictions : []);
      setStatistics(data?.statistics ?? null);
    } catch (error) {
      console.error('Failed to load predictions:', error);
      setPredictions([]);
      setStatistics(null);
    } finally {
      setLoading(false);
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
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3 mb-2">
          <TrendingUp className="w-8 h-8 text-tactical-500" />
          <h1 className="text-4xl font-display text-glow-tactical">AI-POWERED MAINTENANCE</h1>
        </div>
        <p className="text-concrete-400">Machine learning predictions for fleet maintenance</p>
      </motion.div>

      {/* Statistics Grid */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={AlertTriangle}
            label="Urgent Actions"
            value={statistics.urgentCount}
            total={statistics.total}
            color="danger"
            delay={0}
          />
          <StatCard
            icon={Activity}
            label="Avg Risk Score"
            value={statistics.avgScore}
            suffix="/100"
            color="warning"
            delay={0.1}
          />
          <StatCard
            icon={Wrench}
            label="Critical Status"
            value={statistics.critical}
            total={statistics.total}
            color="danger"
            delay={0.2}
          />
          <StatCard
            icon={TrendingUp}
            label="Healthy Drones"
            value={statistics.healthyCount}
            total={statistics.total}
            color="tactical"
            delay={0.3}
          />
        </div>
      )}

      {/* Predictions List */}
      <div className="space-y-6">
        {predictions.length === 0 ? (
          <div className="p-6 bg-concrete-900 rounded text-concrete-400">No maintenance predictions available.</div>
        ) : (
          predictions.map((prediction, idx) => (
            <PredictionCard key={prediction.droneId} prediction={prediction} delay={idx * 0.05} />
          ))
        )}
      </div>
    </div>
  );
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  total,
  suffix = '',
  color,
  delay
}: StatCardProps) => {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay }}
      className={`metric-card tactical-border ${statColorClasses[color]}`}
    >
      <div className="flex items-start justify-between mb-4">
        <Icon className={`w-6 h-6 ${statColorClasses[color].split(' ')[0]}`} />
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

const PredictionCard = ({ prediction, delay }: { prediction: MaintenancePrediction; delay: number }) => {
  const riskColorClasses = {
    critical: { bg: 'bg-danger-600/20', text: 'text-danger-400', border: 'border-danger-500/30' },
    high: { bg: 'bg-warning-600/20', text: 'text-warning-400', border: 'border-warning-500/30' },
    medium: { bg: 'bg-blue-600/20', text: 'text-blue-400', border: 'border-blue-500/30' },
    low: { bg: 'bg-tactical-600/20', text: 'text-tactical-400', border: 'border-tactical-500/30' }
  };

  const colors = riskColorClasses[prediction.riskLevel as keyof typeof riskColorClasses] || riskColorClasses.low;

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay }}
      className="metric-card scan-line"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-xl font-display text-tactical-400">{prediction.droneName}</h3>
            <span className={`px-3 py-1 text-xs font-display ${colors.bg} ${colors.text} border ${colors.border} rounded uppercase`}>
              {prediction.riskLabel}
            </span>
          </div>
          <div className="text-sm text-concrete-500">{prediction.droneId}</div>
        </div>

        <div className="text-right">
          <div className={`text-4xl font-display ${colors.text}`}>
            {prediction.maintenanceScore}
          </div>
          <div className="text-xs text-concrete-500 mt-1">Risk Score</div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-4 gap-4 mb-6 pb-6 border-b border-concrete-700/50">
        <div>
          <div className="text-xs text-concrete-500 mb-1">Flight Hours</div>
          <div className="text-lg font-display text-concrete-200">{prediction.metrics.flightHours}h</div>
        </div>
        <div>
          <div className="text-xs text-concrete-500 mb-1">Battery Health</div>
          <div className="text-lg font-display text-concrete-200">{prediction.metrics.batteryHealth}%</div>
        </div>
        <div>
          <div className="text-xs text-concrete-500 mb-1">Days Since Service</div>
          <div className="text-lg font-display text-concrete-200">{prediction.metrics.daysSinceMaintenance}d</div>
        </div>
        <div>
          <div className="text-xs text-concrete-500 mb-1">Service Due</div>
          <div className={`text-lg font-display ${prediction.daysUntilMaintenance === 0 ? 'text-danger-400' : 'text-concrete-200'}`}>
            {prediction.daysUntilMaintenance === 0 ? 'NOW' : `${prediction.daysUntilMaintenance}d`}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Wrench className="w-4 h-4 text-tactical-500" />
          <h4 className="text-sm font-display text-tactical-400">RECOMMENDED ACTIONS</h4>
        </div>
        <div className="space-y-2">
          {prediction.recommendations.map((rec, idx) => (
            <div
              key={idx}
              className={`p-3 rounded border ${
                rec.priority === 'high'
                  ? 'bg-danger-600/10 border-danger-500/30 text-danger-400'
                  : rec.priority === 'medium'
                  ? 'bg-warning-600/10 border-warning-500/30 text-warning-400'
                  : 'bg-tactical-600/10 border-tactical-500/30 text-tactical-400'
              }`}
            >
              <div className="flex items-start gap-2">
                {rec.priority === 'high' && <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                {rec.priority === 'medium' && <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                <div className="flex-1">
                  <div className="text-xs font-display uppercase mb-1 opacity-75">
                    {rec.type} - {rec.priority} priority
                  </div>
                  <div className="text-sm">{rec.description}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default PredictiveMaintenance;