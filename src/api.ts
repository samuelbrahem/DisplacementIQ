import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export async function fetchCities() {
  const { data } = await api.get('/cities');
  return data;
}

export async function fetchDashboard(citySlug: string) {
  const { data } = await api.get(`/dashboard/${citySlug}`);
  return data;
}

export async function fetchTrends(citySlug: string) {
  const { data } = await api.get(`/trends/${citySlug}`);
  return data;
}

export async function fetchWages(citySlug: string) {
  const { data } = await api.get(`/wages/${citySlug}`);
  return data;
}

export async function fetchOccupations() {
  const { data } = await api.get('/occupations');
  return data;
}

export async function fetchJobs(params?: Record<string, string>) {
  const { data } = await api.get('/jobs', { params });
  return data;
}

export async function triggerJobFetch() {
  const { data } = await api.post('/jobs/fetch');
  return data;
}

export async function fetchRetraining(params?: Record<string, string>) {
  const { data } = await api.get('/retraining', { params });
  return data;
}

export async function fetchAlerts(citySlug: string) {
  const { data } = await api.get(`/alerts/${citySlug}`);
  return data;
}
