import { getDrones, getMissions, getSurveys, getMissionById, getSurveyById } from './db.js';

// Adapter: export functions that mirror the previous in-memory API but use DB
export async function fetchDrones() {
  return await getDrones();
}

export async function fetchDroneById(id) {
  return await getDrones().then(rows => rows.find(r => r.id === id));
}

export async function fetchMissions() {
  return await getMissions();
}

export async function fetchMissionById(id) {
  return await getMissionById(id);
}

export async function fetchSurveys() {
  return await getSurveys();
}

export async function fetchSurveyById(id) {
  return await getSurveyById(id);
}
