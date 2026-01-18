import React, { useState } from 'react';
import { Scale, Ruler, Calendar } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AvatarUpload } from '@/components/profile/AvatarUpload';

export const ProfilePersonalView: React.FC = () => {
  const { userProfile, updateProfile, goBack } = useApp();
  
  const [formData, setFormData] = useState({
    name: userProfile?.name || '',
    age: userProfile?.age || 0,
    weight: userProfile?.weight || 0,
    height: userProfile?.height || 0,
    avatarUrl: userProfile?.avatarUrl || '',
  });

  const handleSave = () => {
    updateProfile(formData);
    goBack();
  };

  const handleAvatarUpload = (url: string) => {
    setFormData(d => ({ ...d, avatarUrl: url }));
    // Also update immediately in profile
    updateProfile({ avatarUrl: url });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header title="Datos Personales" showBack />

      <div className="px-4 py-4 space-y-4">
        {/* Avatar Upload Section */}
        <FitnessCard variant="large" className="animate-slide-up">
          <div className="flex flex-col items-center gap-4">
            <AvatarUpload
              currentUrl={formData.avatarUrl}
              onUpload={handleAvatarUpload}
              size="lg"
            />
            <p className="text-sm text-muted-foreground">
              Toca para cambiar tu foto de perfil
            </p>
          </div>
        </FitnessCard>

        <FitnessCard variant="large" className="animate-slide-up stagger-1">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Nombre</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(d => ({ ...d, name: e.target.value }))}
                className="rounded-2xl h-12"
                placeholder="Tu nombre"
              />
            </div>
          </div>
        </FitnessCard>

        <FitnessCard variant="large" className="animate-slide-up stagger-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Calendar className="text-primary" size={20} />
            </div>
            <label className="font-medium text-foreground">Edad</label>
          </div>
          <Input
            type="number"
            value={formData.age}
            onChange={(e) => setFormData(d => ({ ...d, age: parseInt(e.target.value) || 0 }))}
            className="h-14 text-2xl font-semibold text-center rounded-2xl"
            min={14}
            max={100}
          />
          <p className="text-center text-sm text-muted-foreground mt-2">años</p>
        </FitnessCard>

        <FitnessCard variant="large" className="animate-slide-up stagger-3">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Scale className="text-primary" size={20} />
            </div>
            <label className="font-medium text-foreground">Peso</label>
          </div>
          <Input
            type="number"
            value={formData.weight}
            onChange={(e) => setFormData(d => ({ ...d, weight: parseFloat(e.target.value) || 0 }))}
            className="h-14 text-2xl font-semibold text-center rounded-2xl"
            min={30}
            max={300}
            step={0.1}
          />
          <p className="text-center text-sm text-muted-foreground mt-2">kg</p>
        </FitnessCard>

        <FitnessCard variant="large" className="animate-slide-up stagger-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Ruler className="text-primary" size={20} />
            </div>
            <label className="font-medium text-foreground">Altura</label>
          </div>
          <Input
            type="number"
            value={formData.height}
            onChange={(e) => setFormData(d => ({ ...d, height: parseInt(e.target.value) || 0 }))}
            className="h-14 text-2xl font-semibold text-center rounded-2xl"
            min={100}
            max={250}
          />
          <p className="text-center text-sm text-muted-foreground mt-2">cm</p>
        </FitnessCard>

        <Button 
          onClick={handleSave}
          className="w-full h-14 rounded-2xl mt-6"
        >
          Guardar Cambios
        </Button>
      </div>
    </div>
  );
};
