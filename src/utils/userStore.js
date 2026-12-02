const normaliseEmail = (email = '') => email.trim().toLowerCase();
const readUsers = () => { try { return JSON.parse(localStorage.getItem('flexformUsers') || '{}'); } catch { return {}; } };
export function setStoredName(email, name) { const users = readUsers(); users[normaliseEmail(email)] = name.trim(); try { localStorage.setItem('flexformUsers', JSON.stringify(users)); } catch {} }
export function renameStoredEmail(oldEmail, newEmail) {
  const from = normaliseEmail(oldEmail), to = normaliseEmail(newEmail); if (!from || from === to) return;
  const users = readUsers(); if (users[from] !== undefined && users[to] === undefined) users[to] = users[from]; delete users[from];
  try { localStorage.setItem('flexformUsers', JSON.stringify(users)); } catch {}
  ['savedCoaches','bookedCoaches','courseProgress','weeklyGoal','planner','lessonProgress','weightLog','plan'].forEach(kind => {
    const key = `flexform:${from}:${kind}`; const value = localStorage.getItem(key);
    if (value !== null) { localStorage.setItem(`flexform:${to}:${kind}`,value); localStorage.removeItem(key); }
  });
}
