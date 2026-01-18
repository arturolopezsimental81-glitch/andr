import React from 'react';
import { Check, Star, Zap, BarChart3, Users, Sparkles, Brain, Camera, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { toast } from 'sonner';

const premiumFeatures = [
  { icon: <BarChart3 size={20} />, label: 'Estadísticas avanzadas' },
  { icon: <Users size={20} />, label: 'Programas ilimitados' },
  { icon: <Zap size={20} />, label: 'Rutinas personalizadas por IA' },
  { icon: <Sparkles size={20} />, label: 'AI Coach personal' },
  { icon: <Sparkles size={20} />, label: 'Body Scan con IA' },
  { icon: <Sparkles size={20} />, label: 'Sin anuncios' },
];

export const ProfileSubscriptionView: React.FC = () => {
  const { userProfile, goBack } = useApp();
  
  // Use the unified premium status hook
  const { 
    isPremium, 
    daysRemaining, 
    expiresAt, 
    isLoading, 
    activatePremium, 
    deactivatePremium 
  } = usePremiumStatus(userProfile?.id || null);

  // Format the renewal date
  const getExpiryDate = () => {
    if (!expiresAt) return null;
    return new Date(expiresAt).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const handleUpgrade = async () => {
    const success = await activatePremium();
    if (success) {
      toast.success('¡Premium activado!', {
        description: 'Disfruta de todas las funciones premium por 30 días',
      });
    } else {
      toast.error('Error al activar premium');
    }
  };

  const handleCancel = async () => {
    const confirmed = window.confirm('¿Estás seguro de que quieres cancelar tu suscripción premium?');
    if (confirmed) {
      const success = await deactivatePremium();
      if (success) {
        toast.success('Suscripción cancelada');
      } else {
        toast.error('Error al cancelar');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header title="Suscripción" showBack />
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title="Suscripción" showBack />

      <div className="px-4 py-4 space-y-6">
        {/* Current Plan */}
        <FitnessCard variant="large" className="animate-slide-up">
          <div className="text-center">
            <div className={cn(
              "w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4",
              isPremium ? "bg-accent/20" : "bg-secondary"
            )}>
              <Star 
                size={32} 
                className={isPremium ? "text-accent" : "text-muted-foreground"}
                fill={isPremium ? "currentColor" : "none"}
              />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-1">
              {isPremium ? 'Plan Premium' : 'Plan Gratuito'}
            </h2>
            <p className="text-muted-foreground text-sm">
              {isPremium 
                ? `${daysRemaining} días restantes`
                : 'Actualiza para desbloquear todas las funciones'
              }
            </p>
          </div>
        </FitnessCard>

        {/* Premium Features */}
        <div className="animate-slide-up stagger-1">
          <h3 className="text-lg font-semibold text-foreground mb-4">Funciones Premium</h3>
          <FitnessCard variant="large">
            <div className="space-y-4">
              {premiumFeatures.map((feature, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center",
                    isPremium ? "bg-accent/10 text-accent" : "bg-secondary text-muted-foreground"
                  )}>
                    {feature.icon}
                  </div>
                  <span className="font-medium text-foreground">{feature.label}</span>
                  {isPremium && (
                    <Check size={18} className="ml-auto text-success" />
                  )}
                </div>
              ))}
            </div>
          </FitnessCard>
        </div>

        {/* Upgrade Button */}
        {!isPremium && (
          <div className="animate-slide-up stagger-2">
            <FitnessCard variant="large" className="bg-gradient-to-br from-accent/10 to-primary/10 border-accent/30">
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground mb-1">€9.99<span className="text-lg font-normal text-muted-foreground">/mes</span></p>
                <p className="text-sm text-muted-foreground mb-4">Cancela cuando quieras</p>
                <Button 
                  onClick={handleUpgrade}
                  className="w-full h-12 rounded-2xl bg-accent hover:bg-accent/90 text-accent-foreground font-semibold"
                >
                  <Star size={18} className="mr-2" fill="currentColor" />
                  Activar Premium
                </Button>
              </div>
            </FitnessCard>
          </div>
        )}

        {isPremium && (
          <div className="text-center animate-fade-in">
            <p className="text-sm text-muted-foreground">
              Tu suscripción expira el {getExpiryDate()}
            </p>
            <button 
              onClick={handleCancel}
              className="text-sm text-destructive mt-2 hover:underline active:opacity-70 transition-opacity"
            >
              Cancelar suscripción
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
