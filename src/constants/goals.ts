/**
 * Goals & Experience Constants
 * 
 * Shared between Onboarding and ProfileGoalsView for consistency.
 * These match the database enum values in profiles table.
 */

export const experienceLevels = [
  { id: 'beginner', label: 'Principiante', description: 'Nuevo en el gimnasio o menos de 6 meses' },
  { id: 'intermediate', label: 'Intermedio', description: '6 meses - 2 años de experiencia' },
  { id: 'advanced', label: 'Avanzado', description: 'Más de 2 años entrenando' },
] as const;

export const goals = [
  { id: 'lose_weight', label: 'Perder peso', icon: '🔥' },
  { id: 'build_muscle', label: 'Ganar músculo', icon: '💪' },
  { id: 'maintain', label: 'Mantenerme', icon: '⚖️' },
  { id: 'improve_health', label: 'Mejorar salud', icon: '❤️' },
  { id: 'build_strength', label: 'Aumentar fuerza', icon: '🏋️' },
  { id: 'improve_endurance', label: 'Mejorar resistencia', icon: '🏃' },
] as const;

export type ExperienceLevel = typeof experienceLevels[number]['id'];
export type FitnessGoal = typeof goals[number]['id'];
