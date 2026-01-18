import { Exercise, Food, Program, NutritionTargets, MealEntry } from '@/types/fitness';

// Exercise Library
export const exerciseLibrary: Exercise[] = [
  // Chest
  { id: 'ex-1', name: 'Press de Banca', muscleGroup: 'chest', equipment: 'Barra' },
  { id: 'ex-2', name: 'Press Inclinado Mancuernas', muscleGroup: 'chest', equipment: 'Mancuernas' },
  { id: 'ex-3', name: 'Aperturas con Mancuernas', muscleGroup: 'chest', equipment: 'Mancuernas' },
  { id: 'ex-4', name: 'Flexiones', muscleGroup: 'chest', equipment: 'Peso corporal' },
  { id: 'ex-5', name: 'Cruces en Polea', muscleGroup: 'chest', equipment: 'Polea' },
  
  // Back
  { id: 'ex-6', name: 'Dominadas', muscleGroup: 'back', equipment: 'Barra' },
  { id: 'ex-7', name: 'Remo con Barra', muscleGroup: 'back', equipment: 'Barra' },
  { id: 'ex-8', name: 'Remo con Mancuerna', muscleGroup: 'back', equipment: 'Mancuerna' },
  { id: 'ex-9', name: 'Jalón al Pecho', muscleGroup: 'back', equipment: 'Polea' },
  { id: 'ex-10', name: 'Peso Muerto', muscleGroup: 'back', equipment: 'Barra' },
  
  // Shoulders
  { id: 'ex-11', name: 'Press Militar', muscleGroup: 'shoulders', equipment: 'Barra' },
  { id: 'ex-12', name: 'Elevaciones Laterales', muscleGroup: 'shoulders', equipment: 'Mancuernas' },
  { id: 'ex-13', name: 'Elevaciones Frontales', muscleGroup: 'shoulders', equipment: 'Mancuernas' },
  { id: 'ex-14', name: 'Pájaros', muscleGroup: 'shoulders', equipment: 'Mancuernas' },
  { id: 'ex-15', name: 'Face Pull', muscleGroup: 'shoulders', equipment: 'Polea' },
  
  // Biceps
  { id: 'ex-16', name: 'Curl con Barra', muscleGroup: 'biceps', equipment: 'Barra' },
  { id: 'ex-17', name: 'Curl Martillo', muscleGroup: 'biceps', equipment: 'Mancuernas' },
  { id: 'ex-18', name: 'Curl Concentrado', muscleGroup: 'biceps', equipment: 'Mancuerna' },
  { id: 'ex-19', name: 'Curl en Polea', muscleGroup: 'biceps', equipment: 'Polea' },
  
  // Triceps
  { id: 'ex-20', name: 'Extensión de Tríceps', muscleGroup: 'triceps', equipment: 'Polea' },
  { id: 'ex-21', name: 'Press Francés', muscleGroup: 'triceps', equipment: 'Barra EZ' },
  { id: 'ex-22', name: 'Fondos en Paralelas', muscleGroup: 'triceps', equipment: 'Paralelas' },
  { id: 'ex-23', name: 'Patada de Tríceps', muscleGroup: 'triceps', equipment: 'Mancuerna' },
  
  // Legs
  { id: 'ex-24', name: 'Sentadilla', muscleGroup: 'legs', equipment: 'Barra' },
  { id: 'ex-25', name: 'Prensa de Piernas', muscleGroup: 'legs', equipment: 'Máquina' },
  { id: 'ex-26', name: 'Extensión de Cuádriceps', muscleGroup: 'legs', equipment: 'Máquina' },
  { id: 'ex-27', name: 'Curl Femoral', muscleGroup: 'legs', equipment: 'Máquina' },
  { id: 'ex-28', name: 'Zancadas', muscleGroup: 'legs', equipment: 'Mancuernas' },
  { id: 'ex-29', name: 'Elevación de Talones', muscleGroup: 'legs', equipment: 'Máquina' },
  { id: 'ex-30', name: 'Hip Thrust', muscleGroup: 'legs', equipment: 'Barra' },
  
  // Core
  { id: 'ex-31', name: 'Plancha', muscleGroup: 'core', equipment: 'Peso corporal' },
  { id: 'ex-32', name: 'Crunch Abdominal', muscleGroup: 'core', equipment: 'Peso corporal' },
  { id: 'ex-33', name: 'Elevación de Piernas', muscleGroup: 'core', equipment: 'Peso corporal' },
  { id: 'ex-34', name: 'Russian Twist', muscleGroup: 'core', equipment: 'Peso corporal' },
  { id: 'ex-35', name: 'Ab Wheel', muscleGroup: 'core', equipment: 'Rueda abdominal' },
  
  // Cardio
  { id: 'ex-36', name: 'Cinta de Correr', muscleGroup: 'cardio', equipment: 'Máquina' },
  { id: 'ex-37', name: 'Bicicleta Estática', muscleGroup: 'cardio', equipment: 'Máquina' },
  { id: 'ex-38', name: 'Elíptica', muscleGroup: 'cardio', equipment: 'Máquina' },
  { id: 'ex-39', name: 'Remo', muscleGroup: 'cardio', equipment: 'Máquina' },
  { id: 'ex-40', name: 'Saltos de Cuerda', muscleGroup: 'cardio', equipment: 'Cuerda' },
];

// Food Database
export const foodDatabase: Food[] = [
  // Proteins
  { id: 'food-1', name: 'Pechuga de Pollo', calories: 165, protein: 31, carbs: 0, fat: 3.6, servingSize: '100g', category: 'protein' },
  { id: 'food-2', name: 'Huevos', calories: 155, protein: 13, carbs: 1.1, fat: 11, servingSize: '2 unidades', category: 'protein' },
  { id: 'food-3', name: 'Salmón', calories: 208, protein: 20, carbs: 0, fat: 13, servingSize: '100g', category: 'protein' },
  { id: 'food-4', name: 'Atún en Lata', calories: 116, protein: 26, carbs: 0, fat: 1, servingSize: '100g', category: 'protein' },
  { id: 'food-5', name: 'Carne de Res Magra', calories: 250, protein: 26, carbs: 0, fat: 15, servingSize: '100g', category: 'protein' },
  { id: 'food-6', name: 'Tofu', calories: 76, protein: 8, carbs: 1.9, fat: 4.8, servingSize: '100g', category: 'protein' },
  { id: 'food-7', name: 'Proteína Whey', calories: 120, protein: 24, carbs: 3, fat: 1.5, servingSize: '30g', category: 'protein' },
  
  // Carbs
  { id: 'food-8', name: 'Arroz Blanco', calories: 130, protein: 2.7, carbs: 28, fat: 0.3, servingSize: '100g cocido', category: 'carbs' },
  { id: 'food-9', name: 'Pasta Integral', calories: 131, protein: 5.3, carbs: 25, fat: 1.1, servingSize: '100g cocida', category: 'carbs' },
  { id: 'food-10', name: 'Avena', calories: 389, protein: 17, carbs: 66, fat: 7, servingSize: '100g', category: 'carbs' },
  { id: 'food-11', name: 'Pan Integral', calories: 247, protein: 13, carbs: 41, fat: 4.2, servingSize: '100g', category: 'carbs' },
  { id: 'food-12', name: 'Patata', calories: 77, protein: 2, carbs: 17, fat: 0.1, servingSize: '100g', category: 'carbs' },
  { id: 'food-13', name: 'Batata', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, servingSize: '100g', category: 'carbs' },
  
  // Vegetables
  { id: 'food-14', name: 'Brócoli', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, servingSize: '100g', category: 'vegetables' },
  { id: 'food-15', name: 'Espinacas', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, servingSize: '100g', category: 'vegetables' },
  { id: 'food-16', name: 'Zanahoria', calories: 41, protein: 0.9, carbs: 10, fat: 0.2, servingSize: '100g', category: 'vegetables' },
  { id: 'food-17', name: 'Pimiento', calories: 31, protein: 1, carbs: 6, fat: 0.3, servingSize: '100g', category: 'vegetables' },
  { id: 'food-18', name: 'Tomate', calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, servingSize: '100g', category: 'vegetables' },
  
  // Fruits
  { id: 'food-19', name: 'Plátano', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, servingSize: '1 unidad', category: 'fruits' },
  { id: 'food-20', name: 'Manzana', calories: 52, protein: 0.3, carbs: 14, fat: 0.2, servingSize: '1 unidad', category: 'fruits' },
  { id: 'food-21', name: 'Naranja', calories: 47, protein: 0.9, carbs: 12, fat: 0.1, servingSize: '1 unidad', category: 'fruits' },
  { id: 'food-22', name: 'Fresas', calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3, servingSize: '100g', category: 'fruits' },
  { id: 'food-23', name: 'Arándanos', calories: 57, protein: 0.7, carbs: 14, fat: 0.3, servingSize: '100g', category: 'fruits' },
  
  // Dairy
  { id: 'food-24', name: 'Yogur Griego', calories: 100, protein: 17, carbs: 6, fat: 0.7, servingSize: '170g', category: 'dairy' },
  { id: 'food-25', name: 'Leche Desnatada', calories: 42, protein: 4.3, carbs: 5, fat: 0.1, servingSize: '100ml', category: 'dairy' },
  { id: 'food-26', name: 'Queso Cottage', calories: 98, protein: 11, carbs: 3.4, fat: 4.3, servingSize: '100g', category: 'dairy' },
  { id: 'food-27', name: 'Queso Fresco', calories: 174, protein: 11, carbs: 2.5, fat: 13, servingSize: '100g', category: 'dairy' },
  
  // Snacks
  { id: 'food-28', name: 'Almendras', calories: 579, protein: 21, carbs: 22, fat: 50, servingSize: '100g', category: 'snacks' },
  { id: 'food-29', name: 'Mantequilla de Maní', calories: 588, protein: 25, carbs: 20, fat: 50, servingSize: '100g', category: 'snacks' },
  { id: 'food-30', name: 'Chocolate Negro 85%', calories: 599, protein: 7.8, carbs: 46, fat: 43, servingSize: '100g', category: 'snacks' },
  
  // Beverages
  { id: 'food-31', name: 'Café Negro', calories: 2, protein: 0.3, carbs: 0, fat: 0, servingSize: '240ml', category: 'beverages' },
  { id: 'food-32', name: 'Té Verde', calories: 2, protein: 0, carbs: 0.5, fat: 0, servingSize: '240ml', category: 'beverages' },
];

// Initial Programs
export const initialPrograms: Program[] = [
  {
    id: 'prog-1',
    name: 'Push Pull Legs',
    description: 'Rutina clásica de 3 días enfocada en movimientos de empuje, tirón y piernas',
    isActive: true,
    createdAt: new Date().toISOString(),
    workouts: [
      {
        id: 'w-1',
        name: 'Push Day',
        exercises: [
          { id: 'we-1', exerciseId: 'ex-1', sets: 4, reps: '8-10', weight: 60, notes: '' },
          { id: 'we-2', exerciseId: 'ex-2', sets: 3, reps: '10-12', weight: 22, notes: '' },
          { id: 'we-3', exerciseId: 'ex-11', sets: 4, reps: '8-10', weight: 40, notes: '' },
          { id: 'we-4', exerciseId: 'ex-12', sets: 3, reps: '12-15', weight: 10, notes: '' },
          { id: 'we-5', exerciseId: 'ex-20', sets: 3, reps: '12-15', weight: 25, notes: '' },
        ],
      },
      {
        id: 'w-2',
        name: 'Pull Day',
        exercises: [
          { id: 'we-6', exerciseId: 'ex-6', sets: 4, reps: '6-10', weight: 0, notes: 'Peso corporal' },
          { id: 'we-7', exerciseId: 'ex-7', sets: 4, reps: '8-10', weight: 60, notes: '' },
          { id: 'we-8', exerciseId: 'ex-9', sets: 3, reps: '10-12', weight: 50, notes: '' },
          { id: 'we-9', exerciseId: 'ex-15', sets: 3, reps: '12-15', weight: 20, notes: '' },
          { id: 'we-10', exerciseId: 'ex-16', sets: 3, reps: '10-12', weight: 25, notes: '' },
        ],
      },
      {
        id: 'w-3',
        name: 'Leg Day',
        exercises: [
          { id: 'we-11', exerciseId: 'ex-24', sets: 4, reps: '6-8', weight: 80, notes: '' },
          { id: 'we-12', exerciseId: 'ex-25', sets: 4, reps: '10-12', weight: 120, notes: '' },
          { id: 'we-13', exerciseId: 'ex-27', sets: 3, reps: '10-12', weight: 40, notes: '' },
          { id: 'we-14', exerciseId: 'ex-30', sets: 3, reps: '10-12', weight: 60, notes: '' },
          { id: 'we-15', exerciseId: 'ex-29', sets: 4, reps: '12-15', weight: 80, notes: '' },
        ],
      },
    ],
  },
];

// Default nutrition targets
export const defaultNutritionTargets: NutritionTargets = {
  calories: 2200,
  protein: 150,
  carbs: 250,
  fat: 70,
};

// Sample meal entries for today
export const sampleMeals: MealEntry[] = [
  { id: 'meal-1', foodId: 'food-10', quantity: 0.5, mealType: 'breakfast', date: new Date().toISOString().split('T')[0] },
  { id: 'meal-2', foodId: 'food-19', quantity: 1, mealType: 'breakfast', date: new Date().toISOString().split('T')[0] },
  { id: 'meal-3', foodId: 'food-1', quantity: 1.5, mealType: 'lunch', date: new Date().toISOString().split('T')[0] },
  { id: 'meal-4', foodId: 'food-8', quantity: 1.5, mealType: 'lunch', date: new Date().toISOString().split('T')[0] },
  { id: 'meal-5', foodId: 'food-14', quantity: 1, mealType: 'lunch', date: new Date().toISOString().split('T')[0] },
];

// Muscle group labels in Spanish
export const muscleGroupLabels: Record<string, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  legs: 'Piernas',
  core: 'Core',
  cardio: 'Cardio',
  full_body: 'Cuerpo Completo',
};

// Food category labels in Spanish
export const foodCategoryLabels: Record<string, string> = {
  protein: 'Proteínas',
  carbs: 'Carbohidratos',
  vegetables: 'Vegetales',
  fruits: 'Frutas',
  dairy: 'Lácteos',
  snacks: 'Snacks',
  beverages: 'Bebidas',
  custom: 'Personalizados',
};
