export function calculateBaseline({ height, weight, age, sex }) {
  const h = Number(height) || 0, w = Number(weight) || 0, years = Number(age) || 0;
  if (!h || !w) return { error: 'Please enter height and weight.' };
  if (h < 100 || h > 250) return { error: 'Enter a height between 100 and 250 cm.' };
  if (w < 25 || w > 300) return { error: 'Enter a weight between 25 and 300 kg.' };
  if (!years) return { error: 'Please enter your age.' };
  if (years < 13 || years > 100) return { error: 'Enter an age between 13 and 100.' };
  return { bmi: w / Math.pow(h / 100, 2), calories: Math.round(10 * w + 6.25 * h - 5 * years + (sex === 'female' ? -161 : 5)) };
}

export function recommendActivity(lifestyle, freeTime) {
  let suggestion = { title: 'Try a short mobility flow', reason: 'A gentle routine to get started', link: 'courses.html' };
  if (lifestyle === 'sedentary') {
    if (freeTime <= 10) suggestion = { title: 'Desk reset — 8 min', reason: 'Quick mobility to relieve tightness from sitting', link: 'courses.html' };
    else if (freeTime <= 20) suggestion = { title: 'Mobility flow — 15 min', reason: 'A short flow to restore movement', link: 'courses.html' };
    else suggestion = { title: 'Strength foundations', reason: 'Build consistency and strength with guided progressions', link: 'courses.html' };
  } else if (lifestyle === 'light') {
    if (freeTime <= 10) suggestion = { title: 'Quick core — 10 min', reason: 'Short core work to boost posture and energy', link: 'courses.html' };
    else if (freeTime <= 30) suggestion = { title: 'Mobility + strength combo — 20 min', reason: 'Balanced session for movement and strength', link: 'courses.html' };
    else suggestion = { title: 'Guided course: Build strength', reason: 'Step-by-step course to progress safely', link: 'courses.html' };
  } else if (lifestyle === 'active') {
    if (freeTime <= 20) suggestion = { title: 'Quick strength circuit — 15 min', reason: 'High-impact short session to keep momentum', link: 'courses.html' };
    else suggestion = { title: 'Strength foundations + conditioning', reason: 'A focused session for measurable gains', link: 'courses.html' };
  } else if (lifestyle === 'very') suggestion = { title: 'Advanced conditioning or multi-week course', reason: 'Longer sessions to push progress', link: 'courses.html' };
  return suggestion;
}

export const estimateWaterMl = (weightKg, exerciseMin) => Math.round(weightKg * 35 + (exerciseMin / 30) * 350);
export const estimateOneRepMax = (weight, reps) => reps === 1 ? weight : weight * (1 + reps / 30);
const macroSplits = { balanced: { protein: .3, carbs: .4, fat: .3 }, lose: { protein: .35, carbs: .35, fat: .3 }, build: { protein: .3, carbs: .45, fat: .25 } };
export function calculateMacros(calories, goal) {
  const split = macroSplits[goal] || macroSplits.balanced;
  return { protein: Math.round(calories * split.protein / 4), carbs: Math.round(calories * split.carbs / 4), fat: Math.round(calories * split.fat / 9), split };
}
const breathingPatterns = { box: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4], ['Hold', 4]], '478': [['Breathe in', 4], ['Hold', 7], ['Breathe out', 8]], calm: [['Breathe in', 4], ['Breathe out', 6]] };
export function buildTimerPhases({ mode, work, rest, rounds, pattern }) {
  const phases = [];
  if (mode === 'breathing') {
    for (let round = 1; round <= rounds; round++) for (const [label, seconds] of breathingPatterns[pattern]) phases.push({ label, seconds, round });
    return phases;
  }
  for (let round = 1; round <= rounds; round++) {
    phases.push({ label: 'Work', seconds: work, round });
    if (rest > 0 && round < rounds) phases.push({ label: 'Rest', seconds: rest, round });
  }
  return phases;
}
