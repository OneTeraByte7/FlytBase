import { Drone, Mission, Survey, Analytics } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

class ApiService {
  // Drones
  async getDrones(): Promise<Drone[]> {
    const res = await fetch(`${API_BASE}/drones`);
    let data = null as any;
    try {
      data = await res.json();
    } catch (e) {
      console.error('getDrones: failed to parse JSON', e);
      return [];
    }
    if (!Array.isArray(data)) {
      console.error('getDrones: expected array, status:', res.status, 'body:', data);
      return [];
    }
    return data;
  }

  async getDrone(id: string): Promise<Drone> {
    const res = await fetch(`${API_BASE}/drones/${id}`);
    return res.json();
  }

  async updateDroneStatus(id: string, status: Drone['status']): Promise<Drone> {
    const res = await fetch(`${API_BASE}/drones/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    return res.json();
  }

  // Missions
  async getMissions(): Promise<Mission[]> {
    const res = await fetch(`${API_BASE}/missions`);
    let data = null as any;
    try {
      data = await res.json();
    } catch (e) {
      console.error('getMissions: failed to parse JSON', e);
      return [];
    }
    if (!Array.isArray(data)) {
      console.error('getMissions: expected array, status:', res.status, 'body:', data);
      return [];
    }
    return data;
  }

  async getMission(id: string): Promise<Mission> {
    const res = await fetch(`${API_BASE}/missions/${id}`);
    return res.json();
  }

  async createMission(mission: Partial<Mission>): Promise<Mission> {
    const res = await fetch(`${API_BASE}/missions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mission)
    });
    return res.json();
  }

  async startMission(id: string): Promise<Mission> {
    const res = await fetch(`${API_BASE}/missions/${id}/start`, {
      method: 'POST'
    });
    return res.json();
  }

  async pauseMission(id: string): Promise<Mission> {
    const res = await fetch(`${API_BASE}/missions/${id}/pause`, {
      method: 'POST'
    });
    return res.json();
  }

  async resumeMission(id: string): Promise<Mission> {
    const res = await fetch(`${API_BASE}/missions/${id}/resume`, {
      method: 'POST'
    });
    return res.json();
  }

  async abortMission(id: string): Promise<Mission> {
    const res = await fetch(`${API_BASE}/missions/${id}/abort`, {
      method: 'POST'
    });
    return res.json();
  }

  async deleteMission(id: string): Promise<void> {
    await fetch(`${API_BASE}/missions/${id}`, {
      method: 'DELETE'
    });
  }

  // Surveys
  async getSurveys(filters?: Record<string, string>): Promise<Survey[]> {
    const params = new URLSearchParams(filters);
    const url = `${API_BASE}/surveys${params ? `?${params}` : ''}`;
    const res = await fetch(url);
    const data = await res.json().catch(() => null);
    if (!Array.isArray(data)) {
      console.error('getSurveys: expected array, got', data);
      return [];
    }
    return data;
  }

  async getSurvey(id: string): Promise<Survey> {
    const res = await fetch(`${API_BASE}/surveys/${id}`);
    return res.json();
  }

  // Analytics
  async getAnalytics(): Promise<Analytics> {
    const res = await fetch(`${API_BASE}/analytics`);
    let data = null as any;
    try {
      data = await res.json();
    } catch (e) {
      console.error('getAnalytics: failed to parse JSON', e);
      return null as any;
    }
    // Expect an object with fleet/missions/surveys
    if (!data || typeof data !== 'object' || !data.fleet) {
      console.error('getAnalytics: unexpected response, status:', res.status, 'body:', data);
      return null as any;
    }
    return data;
  }

  async getFleetHealth(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/analytics/fleet-health`);
    return res.json();
  }

  // Machine Learning
  async getPredictiveMaintenance(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/ml/predictive-maintenance`);
      if (!res.ok) {
        console.warn('getPredictiveMaintenance: non-OK response', res.status);
        return { predictions: [], statistics: null };
      }
      const data = await res.json().catch(() => null);
      if (!data) {
        console.warn('getPredictiveMaintenance: failed to parse JSON');
        return { predictions: [], statistics: null };
      }
      return data;
    } catch (err) {
      console.warn('getPredictiveMaintenance: network/error', err);
      return { predictions: [], statistics: null };
    }
  }

  async getFlightOptimization(area: any, overlap: number, coverageRequirement?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/ml/flight-optimization`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ area, overlap, coverageRequirement })
    });
    return res.json();
  }

  async compareFlightParams(userParams: any, area: any, overlap: number): Promise<any> {
    const res = await fetch(`${API_BASE}/ml/flight-optimization/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userParams, area, overlap })
    });
    return res.json();
  }
}

export const api = new ApiService();