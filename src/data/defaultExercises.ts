import type { Exercise } from '../types';

export const DEFAULT_EXERCISES: Exercise[] = [
  // Göğüs
  { id: 'chest-bench-press', name: 'Bench Press', category: 'Göğüs' },
  { id: 'chest-incline-db-press', name: 'Incline Dumbbell Press', category: 'Göğüs' },
  { id: 'chest-cable-fly', name: 'Cable Fly', category: 'Göğüs' },
  { id: 'chest-dips', name: 'Göğüs Dips', category: 'Göğüs' },
  { id: 'chest-pec-deck', name: 'Pec Deck Fly', category: 'Göğüs' },
  { id: 'chest-pushup', name: 'Şınav (Push-Up)', category: 'Göğüs' },

  // Sırt
  { id: 'back-barbell-row', name: 'Barbell Row', category: 'Sırt' },
  { id: 'back-lat-pulldown', name: 'Lat Pulldown', category: 'Sırt' },
  { id: 'back-pullup', name: 'Barfiks (Pull-Up)', category: 'Sırt' },
  { id: 'back-seated-row', name: 'Seated Cable Row', category: 'Sırt' },
  { id: 'back-deadlift', name: 'Deadlift', category: 'Sırt' },
  { id: 'back-single-arm-row', name: 'One-Arm Dumbbell Row', category: 'Sırt' },

  // Bacak
  { id: 'legs-squat', name: 'Barbell Squat', category: 'Bacak' },
  { id: 'legs-rdl', name: 'Romanian Deadlift', category: 'Bacak' },
  { id: 'legs-press', name: 'Leg Press', category: 'Bacak' },
  { id: 'legs-extension', name: 'Leg Extension', category: 'Bacak' },
  { id: 'legs-curl', name: 'Hamstring Curl', category: 'Bacak' },
  { id: 'legs-calf-raise', name: 'Calf Raise', category: 'Bacak' },

  // Omuz
  { id: 'shoulder-ohp', name: 'Overhead Press', category: 'Omuz' },
  { id: 'shoulder-lateral-raise', name: 'Lateral Raise', category: 'Omuz' },
  { id: 'shoulder-db-press', name: 'Dumbbell Shoulder Press', category: 'Omuz' },
  { id: 'shoulder-face-pull', name: 'Face Pull', category: 'Omuz' },
  { id: 'shoulder-rear-delt', name: 'Rear Delt Fly', category: 'Omuz' },
  { id: 'shoulder-arnold-press', name: 'Arnold Press', category: 'Omuz' },

  // Kol
  { id: 'arms-barbell-curl', name: 'Barbell Curl', category: 'Kol' },
  { id: 'arms-hammer-curl', name: 'Hammer Curl', category: 'Kol' },
  { id: 'arms-triceps-pushdown', name: 'Triceps Pushdown', category: 'Kol' },
  { id: 'arms-skull-crusher', name: 'Skull Crusher', category: 'Kol' },
  { id: 'arms-preacher-curl', name: 'Preacher Curl', category: 'Kol' },
  { id: 'arms-overhead-ext', name: 'Overhead Triceps Extension', category: 'Kol' },
];
