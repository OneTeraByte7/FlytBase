import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Fleet from './pages/Fleet';
import Missions from './pages/Missions';
import MissionDetail from './pages/MissionDetail';
import CreateMission from './pages/CreateMission';
import Surveys from './pages/Surveys';
import Analytics from './pages/Analytics';
import PredictiveMaintenance from './pages/PredictiveMaintenance';
import { wsService } from './services/websocket';

function App() {
  useEffect(() => {
    wsService.connect();
    return () => wsService.disconnect();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="fleet" element={<Fleet />} />
          <Route path="missions" element={<Missions />} />
          <Route path="missions/create" element={<CreateMission />} />
          <Route path="missions/:id" element={<MissionDetail />} />
          <Route path="surveys" element={<Surveys />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="maintenance" element={<PredictiveMaintenance />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;