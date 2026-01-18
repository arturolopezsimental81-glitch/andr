import React, { useState, useMemo } from 'react';
import { Search, Plus, Check, ScanLine, Info } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { foodCategoryLabels } from '@/data/seedData';
import { FoodCategory, MealType, Food } from '@/types/fitness';
import { cn } from '@/lib/utils';
import { BarcodeScanner } from '@/components/barcode/BarcodeScanner';

const mealTypes: { id: MealType; label: string }[] = [
  { id: 'breakfast', label: 'Desayuno' },
  { id: 'lunch', label: 'Almuerzo' },
  { id: 'dinner', label: 'Cena' },
  { id: 'snack', label: 'Snack' },
];

export const FoodLogView: React.FC = () => {
  const { getAllFoods, logMeal, addCustomFood, goBack, pendingMealType, clearPendingMealType } = useApp();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | 'all'>('all');
  // Use pendingMealType if set, otherwise default to lunch
  const [selectedMealType, setSelectedMealType] = useState<MealType>(pendingMealType || 'lunch');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [showCustomFood, setShowCustomFood] = useState(false);
  const [showMicronutrients, setShowMicronutrients] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  
  // Custom food form
  const [customForm, setCustomForm] = useState({
    name: '',
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    servingSize: '100g',
    category: 'custom' as FoodCategory,
  });
  
  // Clear pending meal type when component unmounts
  React.useEffect(() => {
    return () => {
      if (pendingMealType) {
        clearPendingMealType();
      }
    };
  }, [pendingMealType, clearPendingMealType]);

  const allFoods = getAllFoods();
  const categories = Object.keys(foodCategoryLabels) as FoodCategory[];

  const filteredFoods = useMemo(() => {
    return allFoods.filter(food => {
      const matchesSearch = food.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || food.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [allFoods, search, selectedCategory]);

  const handleAddFood = () => {
    if (!selectedFood) return;
    
    logMeal({
      foodId: selectedFood.id,
      quantity,
      mealType: selectedMealType,
      date: new Date().toISOString().split('T')[0],
    });
    
    setSelectedFood(null);
    setQuantity(1);
    goBack(); // Volver a la vista de nutrición después de añadir
  };

  const handleAddCustomFood = () => {
    if (!customForm.name.trim()) return;
    
    addCustomFood({
      name: customForm.name.trim(),
      calories: customForm.calories,
      protein: customForm.protein,
      carbs: customForm.carbs,
      fat: customForm.fat,
      servingSize: customForm.servingSize,
      category: customForm.category,
    });

    setCustomForm({
      name: '',
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      servingSize: '100g',
      category: 'custom',
    });
    setShowCustomFood(false);
  };

  const handleBarcodeScan = (result: string) => {
    console.log('Received barcode scan result:', result);
    try {
      const data = JSON.parse(result);
      console.log('Parsed barcode data:', data);
      
      // Ensure we get numeric values
      const calories = typeof data.calories === 'number' ? data.calories : parseInt(data.calories) || 0;
      const protein = typeof data.protein === 'number' ? data.protein : parseFloat(data.protein) || 0;
      const carbs = typeof data.carbs === 'number' ? data.carbs : parseFloat(data.carbs) || 0;
      const fat = typeof data.fat === 'number' ? data.fat : parseFloat(data.fat) || 0;
      
      console.log('Parsed macros:', { calories, protein, carbs, fat });
      
      // Check if nutrition data is incomplete
      const isIncomplete = data.hasIncompleteData || (calories === 0 && protein === 0 && carbs === 0 && fat === 0);
      
      setCustomForm({
        name: data.brand ? `${data.name} (${data.brand})` : data.name,
        calories,
        protein,
        carbs,
        fat,
        servingSize: data.servingSize || '100g',
        category: 'custom',
      });
      setShowBarcodeScanner(false);
      setShowCustomFood(true);
      
      // Show warning if data is incomplete
      if (isIncomplete) {
        toast.warning('Datos nutricionales incompletos. Por favor, ingresa los valores manualmente.', {
          duration: 5000,
        });
      }
    } catch (e) {
      console.error('Error parsing barcode data:', e);
      toast.error('Error al procesar los datos del producto');
    }
  };

  return (
    <div className="min-h-screen bg-background pb-48">
      <Header title="Registrar Comida" showBack />

      <div className="px-4 py-4 space-y-4">
        {/* Meal Type Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {mealTypes.map(type => (
            <button
              key={type.id}
              onClick={() => setSelectedMealType(type.id)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                selectedMealType === type.id 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-secondary text-foreground"
              )}
            >
              {type.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <Input
            placeholder="Buscar alimentos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-12 h-12 rounded-2xl"
          />
        </div>

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
              selectedCategory === 'all' 
                ? "bg-accent text-accent-foreground" 
                : "bg-secondary text-foreground"
            )}
          >
            Todos
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors",
                selectedCategory === cat 
                  ? "bg-accent text-accent-foreground" 
                  : "bg-secondary text-foreground"
              )}
            >
              {foodCategoryLabels[cat]}
            </button>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setShowCustomFood(true)}
            className="flex items-center gap-2 p-3 rounded-2xl border border-dashed border-border hover:bg-secondary/50 transition-colors"
          >
            <Plus className="text-primary" size={18} />
            <span className="text-sm font-medium text-foreground">Crear alimento</span>
          </button>
          <button
            onClick={() => setShowBarcodeScanner(true)}
            className="flex items-center gap-2 p-3 rounded-2xl border border-dashed border-border hover:bg-secondary/50 transition-colors"
          >
            <ScanLine className="text-accent" size={18} />
            <span className="text-sm font-medium text-foreground">Escanear</span>
          </button>
        </div>

        {/* Barcode Scanner */}
        <BarcodeScanner
          isOpen={showBarcodeScanner}
          onClose={() => setShowBarcodeScanner(false)}
          onScan={handleBarcodeScan}
        />

        {/* Food List */}
        <div className="space-y-2">
          {filteredFoods.map((food, i) => (
            <button
              key={food.id}
              onClick={() => {
                setSelectedFood(food);
                setQuantity(1);
              }}
              className={cn(
                "w-full flex items-center gap-3 p-4 rounded-2xl border transition-all text-left animate-fade-in",
                selectedFood?.id === food.id 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:bg-secondary/50"
              )}
              style={{ animationDelay: `${i * 0.02}s` }}
            >
              <div className="flex-1">
                <p className="font-medium text-foreground">{food.name}</p>
                <p className="text-xs text-muted-foreground">
                  {food.calories} kcal • P: {food.protein}g • C: {food.carbs}g • G: {food.fat}g
                </p>
                <p className="text-xs text-muted-foreground">{food.servingSize}</p>
              </div>
              {selectedFood?.id === food.id && (
                <Check size={20} className="text-primary" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Food Bottom Sheet */}
      {selectedFood && (
        <>
          {/* Overlay backdrop - click to dismiss */}
          <div 
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setSelectedFood(null)}
          />
          <div className="fixed bottom-20 left-0 right-0 px-4 py-4 pb-4 bg-card border-t border-border animate-slide-in-bottom shadow-lg rounded-t-3xl z-50">
          <div className="max-w-xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-foreground">{selectedFood.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedFood.servingSize}</p>
              </div>
              <button
                onClick={() => setShowMicronutrients(true)}
                className="p-2 hover:bg-secondary rounded-xl transition-colors"
              >
                <Info size={20} className="text-muted-foreground" />
              </button>
            </div>

            <div className="flex items-center gap-4 mb-4">
              <label className="text-sm text-muted-foreground">Cantidad:</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQuantity(Math.max(0.5, quantity - 0.5))}
                  className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center font-bold"
                >
                  -
                </button>
                <Input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                  className="w-20 h-10 text-center rounded-xl"
                  step={0.5}
                  min={0.5}
                />
                <button
                  onClick={() => setQuantity(quantity + 0.5)}
                  className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-xs mb-4">
              <div className="p-2 bg-secondary rounded-xl">
                <p className="font-semibold text-foreground">{Math.round(selectedFood.calories * quantity)}</p>
                <p className="text-muted-foreground">kcal</p>
              </div>
              <div className="p-2 bg-secondary rounded-xl">
                <p className="font-semibold text-foreground">{Math.round(selectedFood.protein * quantity)}g</p>
                <p className="text-muted-foreground">Prot</p>
              </div>
              <div className="p-2 bg-secondary rounded-xl">
                <p className="font-semibold text-foreground">{Math.round(selectedFood.carbs * quantity)}g</p>
                <p className="text-muted-foreground">Carb</p>
              </div>
              <div className="p-2 bg-secondary rounded-xl">
                <p className="font-semibold text-foreground">{Math.round(selectedFood.fat * quantity)}g</p>
                <p className="text-muted-foreground">Grasa</p>
              </div>
            </div>

            <Button 
              onClick={handleAddFood}
              className="w-full h-12 rounded-2xl bg-action hover:bg-action/90 text-action-foreground font-semibold btn-tap"
            >
              <Check size={18} className="mr-2" />
              Guardar Alimento
            </Button>
          </div>
        </div>
        </>
      )}

      {/* Custom Food Dialog */}
      <Dialog open={showCustomFood} onOpenChange={setShowCustomFood}>
        <DialogContent className="rounded-3xl mx-4 max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crear Alimento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Nombre</label>
              <Input
                placeholder="Nombre del alimento"
                value={customForm.name}
                onChange={(e) => setCustomForm(f => ({ ...f, name: e.target.value }))}
                className="rounded-2xl h-12"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Tamaño de porción</label>
              <Input
                placeholder="Ej: 100g, 1 unidad..."
                value={customForm.servingSize}
                onChange={(e) => setCustomForm(f => ({ ...f, servingSize: e.target.value }))}
                className="rounded-2xl h-12"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Calorías</label>
                <Input
                  type="number"
                  value={customForm.calories}
                  onChange={(e) => setCustomForm(f => ({ ...f, calories: parseInt(e.target.value) || 0 }))}
                  className="rounded-2xl h-12"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Proteína (g)</label>
                <Input
                  type="number"
                  value={customForm.protein}
                  onChange={(e) => setCustomForm(f => ({ ...f, protein: parseInt(e.target.value) || 0 }))}
                  className="rounded-2xl h-12"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Carbos (g)</label>
                <Input
                  type="number"
                  value={customForm.carbs}
                  onChange={(e) => setCustomForm(f => ({ ...f, carbs: parseInt(e.target.value) || 0 }))}
                  className="rounded-2xl h-12"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Grasa (g)</label>
                <Input
                  type="number"
                  value={customForm.fat}
                  onChange={(e) => setCustomForm(f => ({ ...f, fat: parseInt(e.target.value) || 0 }))}
                  className="rounded-2xl h-12"
                />
              </div>
            </div>
            <Button 
              onClick={handleAddCustomFood}
              className="w-full h-12 rounded-2xl"
              disabled={!customForm.name.trim()}
            >
              Crear Alimento
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Micronutrients Dialog */}
      <Dialog open={showMicronutrients} onOpenChange={setShowMicronutrients}>
        <DialogContent className="rounded-3xl mx-4 max-w-md">
          <DialogHeader>
            <DialogTitle>Información Nutricional</DialogTitle>
          </DialogHeader>
          {selectedFood && (
            <div className="py-4">
              <h3 className="font-semibold text-foreground mb-4">{selectedFood.name}</h3>
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Calorías</span>
                  <span className="font-medium text-foreground">{selectedFood.calories} kcal</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Proteína</span>
                  <span className="font-medium text-foreground">{selectedFood.protein}g</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Carbohidratos</span>
                  <span className="font-medium text-foreground">{selectedFood.carbs}g</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border">
                  <span className="text-muted-foreground">Grasa</span>
                  <span className="font-medium text-foreground">{selectedFood.fat}g</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-muted-foreground">Porción</span>
                  <span className="font-medium text-foreground">{selectedFood.servingSize}</span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
