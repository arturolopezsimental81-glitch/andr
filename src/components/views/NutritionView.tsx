import React, { useState, useRef } from 'react';
import { Plus, Flame, Beef, Wheat, Droplet, Trash2, History, Sparkles, Loader2, ChevronRight, ChevronDown, Utensils, Zap } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MealType } from '@/types/fitness';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { getAuthToken } from '@/hooks/useAuthSession';
import { useMealSuggestionsCache } from '@/hooks/useMealSuggestionsCache';

const mealTypeLabels: Record<MealType, string> = {
  breakfast: 'Desayuno',
  lunch: 'Almuerzo',
  dinner: 'Cena',
  snack: 'Snack',
};

const mealTypeIcons: Record<MealType, string> = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack: '🍎',
};

interface MealSuggestion {
  name: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
}

const SUGGEST_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/suggest-meals`;

export const NutritionView: React.FC = () => {
  const { 
    getTodaysNutrition, 
    getTodaysMeals, 
    nutritionTargets, 
    getFoodById,
    deleteMeal,
    updateNutritionTargets,
    navigate,
    userProfile,
    setPendingMealType,
  } = useApp();

  const [showEditTargets, setShowEditTargets] = useState(false);
  const [editTargets, setEditTargets] = useState(nutritionTargets);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<MealType>('lunch');
  const [fromCache, setFromCache] = useState(false);
  
  const { getCached, setCache, lastCacheHit } = useMealSuggestionsCache();

  const nutrition = getTodaysNutrition();
  const todaysMeals = getTodaysMeals();

  const remainingMacros = {
    calories: Math.max(0, nutritionTargets.calories - nutrition.calories),
    protein: Math.max(0, nutritionTargets.protein - nutrition.protein),
    carbs: Math.max(0, nutritionTargets.carbs - nutrition.carbs),
    fat: Math.max(0, nutritionTargets.fat - nutrition.fat),
  };

  const calorieProgress = Math.min(100, (nutrition.calories / nutritionTargets.calories) * 100);
  const proteinProgress = Math.min(100, (nutrition.protein / nutritionTargets.protein) * 100);
  const carbsProgress = Math.min(100, (nutrition.carbs / nutritionTargets.carbs) * 100);
  const fatProgress = Math.min(100, (nutrition.fat / nutritionTargets.fat) * 100);

  // Group meals by type
  const mealsByType = todaysMeals.reduce((acc, meal) => {
    if (!acc[meal.mealType]) acc[meal.mealType] = [];
    acc[meal.mealType].push(meal);
    return acc;
  }, {} as Record<MealType, typeof todaysMeals>);

  // Get today's food names for AI context
  const todaysFoodNames = todaysMeals.map(meal => {
    const food = getFoodById(meal.foodId);
    return food?.name;
  }).filter(Boolean);

  const handleSaveTargets = () => {
    updateNutritionTargets(editTargets);
    setShowEditTargets(false);
  };

  const fetchSuggestions = async (mealType: MealType) => {
    setSelectedMealType(mealType);
    setShowSuggestions(true);
    setFromCache(false);
    
    // Check cache first
    const cached = getCached(mealType, remainingMacros);
    if (cached) {
      setSuggestions(cached);
      setFromCache(true);
      return;
    }
    
    setIsLoadingSuggestions(true);
    
    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Debes iniciar sesión para usar esta función');
      }

      const response = await fetch(SUGGEST_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          remainingMacros,
          mealType,
          userProfile,
          todaysMeals: todaysFoodNames,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 429) {
          toast.error('Límite de solicitudes excedido. Intenta en unos minutos.');
          return;
        }
        if (response.status === 402) {
          toast.error('Créditos agotados. Contacta al administrador.');
          return;
        }
        throw new Error(error.error || 'Error al obtener sugerencias');
      }

      const data = await response.json();
      const newSuggestions = data.suggestions || [];
      setSuggestions(newSuggestions);
      
      // Cache the results
      if (newSuggestions.length > 0) {
        setCache(mealType, remainingMacros, newSuggestions);
      }
    } catch (error) {
      console.error('Meal suggestions error:', error);
      toast.error(error instanceof Error ? error.message : 'Error al obtener sugerencias');
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header 
        title="Nutrición"
        rightAction={
          <button
            onClick={() => navigate('meal-history')}
            className="p-2 hover:bg-secondary/50 rounded-xl transition-colors"
            title="Ver historial"
          >
            <History size={20} className="text-foreground" />
          </button>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {/* Calories Overview */}
        <FitnessCard variant="large" className="animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">Hoy</h2>
            <span className="text-sm text-muted-foreground">
              {Math.round(remainingMacros.calories)} kcal restantes
            </span>
          </div>

          <div className="flex items-center gap-6 mb-6">
            <ProgressRing progress={calorieProgress} size={100} strokeWidth={10} color="hsl(var(--accent))">
              <div className="text-center">
                <Flame className="text-accent mx-auto mb-1" size={20} />
                <p className="text-lg font-bold text-foreground">{Math.round(nutrition.calories)}</p>
              </div>
            </ProgressRing>

            <div className="flex-1 space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Beef size={14} /> Proteína
                  </span>
                  <span className="font-medium text-foreground">
                    {Math.round(nutrition.protein)}g / {nutritionTargets.protein}g
                  </span>
                </div>
                <Progress value={proteinProgress} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Wheat size={14} /> Carbos
                  </span>
                  <span className="font-medium text-foreground">
                    {Math.round(nutrition.carbs)}g / {nutritionTargets.carbs}g
                  </span>
                </div>
                <Progress value={carbsProgress} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Droplet size={14} /> Grasa
                  </span>
                  <span className="font-medium text-foreground">
                    {Math.round(nutrition.fat)}g / {nutritionTargets.fat}g
                  </span>
                </div>
                <Progress value={fatProgress} className="h-2" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button 
              onClick={() => navigate('food-log')}
              className="h-12 rounded-2xl"
            >
              <Plus size={18} className="mr-2" />
              Registrar
            </Button>
            <Button 
              onClick={() => fetchSuggestions('lunch')}
              variant="outline"
              className="h-12 rounded-2xl border-accent/30 hover:bg-accent/10"
              disabled={isLoadingSuggestions}
            >
              {isLoadingSuggestions ? (
                <Loader2 size={18} className="mr-2 animate-spin" />
              ) : (
                <Sparkles size={18} className="mr-2 text-accent" />
              )}
              Sugerencias AI
            </Button>
          </div>
        </FitnessCard>

        {/* AI Suggestions Section */}
        {showSuggestions && (
          <FitnessCard className="animate-fade-in border-accent/20 bg-accent/5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Sparkles size={16} className="text-accent" />
                Ideas para {mealTypeLabels[selectedMealType]}
              </h3>
              <button 
                onClick={() => setShowSuggestions(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Cerrar
              </button>
            </div>

            {/* Meal Type Selector */}
            <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-none">
              {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map(type => (
                <button
                  key={type}
                  onClick={() => fetchSuggestions(type)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                    selectedMealType === type
                      ? "bg-accent text-accent-foreground"
                      : "bg-secondary text-foreground"
                  )}
                >
                  {mealTypeIcons[type]} {mealTypeLabels[type]}
                </button>
              ))}
            </div>

            {isLoadingSuggestions ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Analizando tus macros...</p>
                </div>
              </div>
            ) : suggestions.length > 0 ? (
              <div className="space-y-3">
                {suggestions.map((suggestion, i) => (
                  <div
                    key={`${suggestion.name}-${i}`}
                    className="p-4 rounded-2xl bg-card border border-border animate-fade-in"
                    style={{ animationDelay: `${i * 0.05}s` }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center flex-shrink-0">
                        <Utensils size={18} className="text-accent" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-foreground">{suggestion.name}</h4>
                        <p className="text-xs text-muted-foreground mb-2">{suggestion.description}</p>
                        <div className="flex gap-3 text-xs">
                          <span className="text-accent">{suggestion.calories} kcal</span>
                          <span className="text-muted-foreground">P: {suggestion.protein}g</span>
                          <span className="text-muted-foreground">C: {suggestion.carbs}g</span>
                          <span className="text-muted-foreground">G: {suggestion.fat}g</span>
                        </div>
                        {suggestion.ingredients?.length > 0 && (
                          <p className="text-xs text-muted-foreground mt-2">
                            📝 {suggestion.ingredients.slice(0, 4).join(', ')}
                            {suggestion.ingredients.length > 4 && '...'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <p className="text-xs text-center text-muted-foreground pt-2 flex items-center justify-center gap-1">
                  {fromCache && <Zap size={12} className="text-accent" />}
                  {fromCache ? '⚡ Desde caché' : '💡 Basado en tus'} {Math.round(remainingMacros.calories)} kcal restantes
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay sugerencias disponibles
              </p>
            )}
          </FitnessCard>
        )}

        {/* Meals by Type */}
        {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mealType, i) => {
          const meals = mealsByType[mealType] || [];
          const mealCalories = meals.reduce((sum, meal) => {
            const food = getFoodById(meal.foodId);
            return sum + (food ? food.calories * meal.quantity : 0);
          }, 0);

          return (
            <FitnessCard 
              key={mealType} 
              className={cn("animate-slide-up", `stagger-${i + 1}`)}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{mealTypeIcons[mealType]}</span>
                  <h3 className="font-semibold text-foreground">{mealTypeLabels[mealType]}</h3>
                </div>
                <span className="text-sm text-muted-foreground">{Math.round(mealCalories)} kcal</span>
              </div>

              {meals.length === 0 ? (
                <button
                  onClick={() => {
                    setPendingMealType(mealType);
                    navigate('food-log');
                  }}
                  className="w-full py-3 border border-dashed border-border rounded-xl text-muted-foreground text-sm hover:bg-secondary/50 transition-colors"
                >
                  <Plus size={16} className="inline mr-1" />
                  Añadir alimentos
                </button>
              ) : (
                <div className="space-y-2">
                  {meals.map(meal => {
                    const food = getFoodById(meal.foodId);
                    if (!food) return null;
                    return (
                      <div key={meal.id} className="flex items-center justify-between py-2">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground">{food.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {meal.quantity} × {food.servingSize} • {Math.round(food.calories * meal.quantity)} kcal
                          </p>
                        </div>
                        <button
                          onClick={() => deleteMeal(meal.id)}
                          className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} className="text-muted-foreground hover:text-destructive" />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    onClick={() => {
                      setPendingMealType(mealType);
                      navigate('food-log');
                    }}
                    className="w-full py-2 text-primary text-sm font-medium hover:bg-primary/5 rounded-lg transition-colors"
                  >
                    <Plus size={14} className="inline mr-1" />
                    Añadir más
                  </button>
                </div>
              )}
            </FitnessCard>
          );
        })}
      </div>

      {/* Edit Targets Dialog */}
      <Dialog open={showEditTargets} onOpenChange={setShowEditTargets}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle>Objetivos Nutricionales</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Calorías (kcal)</label>
              <Input
                type="number"
                value={editTargets.calories}
                onChange={(e) => setEditTargets(t => ({ ...t, calories: parseInt(e.target.value) || 0 }))}
                className="rounded-2xl h-12"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Proteína (g)</label>
              <Input
                type="number"
                value={editTargets.protein}
                onChange={(e) => setEditTargets(t => ({ ...t, protein: parseInt(e.target.value) || 0 }))}
                className="rounded-2xl h-12"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Carbohidratos (g)</label>
              <Input
                type="number"
                value={editTargets.carbs}
                onChange={(e) => setEditTargets(t => ({ ...t, carbs: parseInt(e.target.value) || 0 }))}
                className="rounded-2xl h-12"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Grasa (g)</label>
              <Input
                type="number"
                value={editTargets.fat}
                onChange={(e) => setEditTargets(t => ({ ...t, fat: parseInt(e.target.value) || 0 }))}
                className="rounded-2xl h-12"
              />
            </div>
            <Button 
              onClick={handleSaveTargets}
              className="w-full h-12 rounded-2xl"
            >
              Guardar Cambios
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
