import type { Lead } from '../types/lead';
import { apiGet } from './api';

export const listLeads = () => apiGet<Lead[]>('/leads');
