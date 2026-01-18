import React, { useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { MealType } from '@/types/fitness';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Flame, Beef, Wheat, Droplet } from 'lucide-react';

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

export const MealHistoryView: React.FC = () => {
  const { mealEntries, getFoodById, goBack } = useApp();

  // Group meals by date (excluding today)
  const mealsByDate = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    
    const grouped: Record<string, typeof mealEntries> = {};
    
    mealEntries
      .filter(meal => meal.date !== today) // Exclude today's meals
      .forEach(meal => {
        if (!grouped[meal.date]) {
          grouped[meal.date] = [];
        }
        grouped[meal.date].push(meal);
      });

    // Sort dates descending (most recent first)
    const sortedDates = Object.keys(grouped).sort((a, b) => 
      new Date(b).getTime() - new Date(a).getTime()
    );

    return sortedDates.map(date => ({
      date,
      meals: grouped[date],
    }));
  }, [mealEntries]);

  const getDayNutrition = (meals: typeof mealEntries) => {
    return meals.reduce((acc, meal) => {
      const food = getFoodById(meal.foodId);
      if (food) {
        acc.calories += food.calories * meal.quantity;
        acc.protein += food.protein * meal.quantity;
        acc.carbs += food.carbs * meal.quantity;
        acc.fat += food.fat * meal.quantity;
      }
      return acc;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = parseISO(dateStr);
      if (!isValid(date)) return dateStr;
      return format(date, "EEEE, d 'de' MMMM", { locale: es });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header 
        title="Historial de Comidas" 
        showBack
        onBack={goBack}
      />

      <div className="px-4 py-4 space-y-4">
        {mealsByDate.length === 0 ? (
          <FitnessCard className="animate-slide-up">
            <div className="text-center py-8">
              <Calendar className="mx-auto mb-4 text-muted-foreground" size={48} />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Sin historial
              </h3>
              <p className="text-muted-foreground text-sm">
                Aquí aparecerá tu historial de comidas de días anteriores.
                El historial se guarda por 30 días.
              </p>
            </div>
          </FitnessCard>
        ) : (
          mealsByDate.map(({ date, meals }, index) => {
            const nutrition = getDayNutrition(meals);
            
            // Group meals by type for this date
            const mealsByType = meals.reduce((acc, meal) => {
              if (!acc[meal.mealType]) acc[meal.mealType] = [];
              acc[meal.mealType].push(meal);
              return acc;
            }, {} as Record<MealType, typeof meals>);

            return (
              <FitnessCard 
                key={date} 
                className={`animate-slide-up stagger-${Math.min(index + 1, 5)}`}
              >
                {/* Date Header */}
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-foreground capitalize">
                    {formatDate(date)}
                  </h3>
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <Flame size={14} className="text-accent" />
                    {Math.round(nutrition.calories)} kcal
                  </span>
                </div>

                {/* Nutrition Summary */}
                <div className="flex gap-4 mb-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Beef size={12} /> {Math.round(nutrition.protein)}g
                  </span>
                  <span className="flex items-center gap-1">
                    <Wheat size={12} /> {Math.round(nutrition.carbs)}g
                  </span>
                  <span className="flex items-center gap-1">
                    <Droplet size={12} /> {Math.round(nutrition.fat)}g
                  </span>
                </div>

                {/* Meals by Type */}
                <div className="space-y-3">
                  {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map(mealType => {
                    const typeMeals = mealsByType[mealType] || [];
                    if (typeMeals.length === 0) return null;

                    const mealCalories = typeMeals.reduce((sum, meal) => {
                      const food = getFoodById(meal.foodId);
                      return sum + (food ? food.calories * meal.quantity : 0);
                    }, 0);

                    return (
                      <div key={mealType} className="border-t border-border pt-3 first:border-0 first:pt-0">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-foreground flex items-center gap-2">
                            <span>{mealTypeIcons[mealType]}</span>
                            {mealTypeLabels[mealType]}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {Math.round(mealCalories)} kcal
                          </span>
                        </div>
                        <div className="space-y-1">
                          {typeMeals.map(meal => {
                            const food = getFoodById(meal.foodId);
                            if (!food) return null;
                            return (
                              <div key={meal.id} className="text-xs text-muted-foreground pl-6">
                                {food.name} ({meal.quantity} × {food.servingSize})
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </FitnessCard>
            );
          })
        )}
      </div>
    </div>
  );
};
