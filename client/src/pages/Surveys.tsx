import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Calendar, MapPin, Clock, Image } from 'lucide-react';
import { api } from '../services/api';
import { Survey } from '../types';

const Surveys = () => {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSurveys();
  }, []);

  const loadSurveys = async () => {
    try {
      const data = await api.getSurveys();
      setSurveys(data);
    } catch (error) {
      console.error('Failed to load surveys:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">
      <div className="w-16 h-16 border-4 border-tactical-500 border-t-transparent rounded-full animate-spin"></div>
    </div>;
  }

  return (
    <div className="p-8">
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-8">
        <h1 className="text-4xl font-display mb-2 text-glow-tactical">SURVEY REPORTS</h1>
        <p className="text-concrete-400">Historical survey data and analytics</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {surveys.map((survey, idx) => (
          <SurveyCard key={survey.id} survey={survey} delay={idx * 0.05} />
        ))}
      </div>
    </div>
  );
};

const SurveyCard = ({ survey, delay }: { survey: Survey; delay: number }) => {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay }}
      className="metric-card hover:border-tactical-500/50 transition-all cursor-pointer"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-display text-tactical-400 mb-1">{survey.name}</h3>
          <div className="flex items-center gap-2 text-xs text-concrete-500">
            <Calendar className="w-3 h-3" />
            {new Date(survey.date).toLocaleDateString()}
          </div>
        </div>
        <span className="px-3 py-1 text-xs font-display bg-tactical-600/20 text-tactical-400 border border-tactical-500/30 rounded">
          {survey.status}
        </span>
      </div>

      <div className="flex items-center gap-2 text-sm text-concrete-400 mb-4 pb-4 border-b border-concrete-700/50">
        <MapPin className="w-4 h-4" />
        {survey.site}
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="flex items-center gap-2 text-concrete-500 mb-1">
            <Clock className="w-3 h-3" />
            Duration
          </div>
          <div className="font-display text-concrete-200">{survey.duration} min</div>
        </div>
        <div>
          <div className="flex items-center gap-2 text-concrete-500 mb-1">
            <MapPin className="w-3 h-3" />
            Distance
          </div>
          <div className="font-display text-concrete-200">{survey.distance} km</div>
        </div>
        <div>
          <div className="text-concrete-500 mb-1">Coverage</div>
          <div className="font-display text-concrete-200">{survey.coverage} ha</div>
        </div>
        <div>
          <div className="flex items-center gap-2 text-concrete-500 mb-1">
            <Image className="w-3 h-3" />
            Images
          </div>
          <div className="font-display text-concrete-200">{survey.imagesCollected}</div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-concrete-700/50">
        <div className="flex items-center justify-between text-xs">
          <span className="text-concrete-500">Pattern: {survey.pattern}</span>
          {survey.anomaliesDetected > 0 && (
            <span className="px-2 py-1 bg-warning-600/20 text-warning-400 border border-warning-500/30 rounded">
              {survey.anomaliesDetected} anomalies
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default Surveys;