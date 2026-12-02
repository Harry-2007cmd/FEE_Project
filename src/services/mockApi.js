import { trainers } from '../data/trainers-data.js';
import { courses } from '../data/courses-data.js';

const delay = ms => new Promise(resolve => window.setTimeout(resolve, ms));
const failIfRequested = what => { if (new URLSearchParams(window.location.search).has('mockfail')) throw new Error(`Could not load ${what}.`); };
export async function getCoaches() { await delay(450); failIfRequested('coaches'); return trainers; }
export async function getCourses() { await delay(450); failIfRequested('courses'); return courses; }
export async function bookCoach(name) { await delay(600); if (new URLSearchParams(window.location.search).has('mockfail')) throw new Error('Request could not be sent.'); return { coach: name, status: 'requested' }; }
