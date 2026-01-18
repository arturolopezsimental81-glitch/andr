import React, { useState } from 'react';
import { MessageCircle, Mail, FileText, ExternalLink, Search, HelpCircle } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Input } from '@/components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    id: '1',
    question: '¿Cómo creo una rutina de entrenamiento?',
    answer: 'Ve a la sección de Rutinas desde el menú inferior, toca el botón "+" y selecciona "Nueva Rutina". Podrás añadir ejercicios y configurar series/repeticiones. También puedes usar el generador IA para crear una rutina personalizada automáticamente.',
  },
  {
    id: '2',
    question: '¿Cómo inicio una sesión de entrenamiento?',
    answer: 'Desde la pantalla de Rutinas, selecciona la rutina que deseas realizar y toca "Iniciar Sesión". Podrás marcar sets como completados, ajustar pesos y usar el timer de descanso.',
  },
  {
    id: '3',
    question: '¿Cómo funciona el Body Scan?',
    answer: 'El Body Scan utiliza la cámara de tu dispositivo para analizar tu composición corporal. Para mejores resultados: usa ropa ajustada, buena iluminación natural, y asegúrate de que tu cuerpo completo sea visible (de cabeza a rodillas).',
  },
  {
    id: '4',
    question: '¿Qué es el ranking por grupos musculares?',
    answer: 'El sistema de ranking evalúa el desarrollo de cada grupo muscular basándose en tu volumen de entrenamiento, progresión de cargas y consistencia. Te ayuda a identificar qué músculos necesitan más atención.',
  },
  {
    id: '5',
    question: '¿Cómo escaneo alimentos?',
    answer: 'En la sección de Nutrición, toca "Escanear Código". Apunta la cámara al código de barras del producto y la app buscará automáticamente su información nutricional.',
  },
  {
    id: '6',
    question: '¿Cómo funciona el AI Coach?',
    answer: 'El AI Coach analiza tus datos de entrenamiento, nutrición y body scans para darte recomendaciones personalizadas. Puedes chatear con él para obtener consejos sobre tu rutina, alimentación o progreso.',
  },
  {
    id: '7',
    question: '¿Qué incluye Premium?',
    answer: 'Premium incluye: análisis IA post-entrenamiento, sugerencias de comidas personalizadas, generación ilimitada de rutinas con IA, Body Scan avanzado, y acceso a todas las funciones sin restricciones.',
  },
  {
    id: '8',
    question: '¿Mis datos están seguros?',
    answer: 'Sí, tu privacidad es importante. Tus datos se almacenan de forma segura en la nube y nunca compartimos información personal con terceros. Puedes exportar o eliminar tus datos en cualquier momento desde Configuración.',
  },
  {
    id: '9',
    question: '¿Cómo configuro las notificaciones?',
    answer: 'Ve a Configuración y activa "Notificaciones". Recibirás recordatorios del timer de descanso, alertas de sesión activa si sales de la app, y recordatorios diarios de entrenamiento.',
  },
  {
    id: '10',
    question: '¿Puedo cambiar las unidades de peso?',
    answer: 'Sí, en Configuración puedes cambiar entre kilogramos (kg) y libras (lb). Todos tus datos se convertirán automáticamente.',
  },
];

export const HelpView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleContact = (method: 'email' | 'chat') => {
    if (method === 'email') {
      window.open('mailto:soporte@bodestat.com?subject=Ayuda%20con%20BodeStat', '_blank');
    } else {
      window.open('https://bodestat.com/chat', '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24 safe-area-inset">
      <Header title="Ayuda" showBack />

      <div className="px-4 py-4 space-y-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <Input
            placeholder="Buscar ayuda..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 rounded-2xl"
          />
        </div>

        {/* Contact Options */}
        <div className="grid grid-cols-2 gap-3">
          <FitnessCard 
            variant="interactive" 
            onClick={() => handleContact('email')}
            className="animate-slide-up"
          >
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-2">
                <Mail className="text-primary" size={24} />
              </div>
              <p className="font-medium text-foreground text-sm">Email</p>
              <p className="text-xs text-muted-foreground">soporte@bodestat.com</p>
            </div>
          </FitnessCard>

          <FitnessCard 
            variant="interactive" 
            onClick={() => handleContact('chat')}
            className="animate-slide-up stagger-1"
          >
            <div className="flex flex-col items-center text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-progress/10 flex items-center justify-center mb-2">
                <MessageCircle className="text-progress" size={24} />
              </div>
              <p className="font-medium text-foreground text-sm">Chat</p>
              <p className="text-xs text-muted-foreground">Respuesta rápida</p>
            </div>
          </FitnessCard>
        </div>

        {/* FAQs */}
        <div>
          <p className="text-sm font-medium text-muted-foreground px-1 mb-3">
            Preguntas Frecuentes
          </p>
          <FitnessCard className="animate-fade-in p-0">
            <Accordion type="single" collapsible className="w-full">
              {filteredFaqs.map((faq) => (
                <AccordionItem 
                  key={faq.id} 
                  value={faq.id}
                  className="border-b border-border/50 last:border-0"
                >
                  <AccordionTrigger className="px-4 py-4 text-left text-sm font-medium text-foreground hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4 text-sm text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </FitnessCard>

          {filteredFaqs.length === 0 && (
            <div className="text-center py-8">
              <HelpCircle className="mx-auto text-muted-foreground mb-2" size={32} />
              <p className="text-muted-foreground">No se encontraron resultados</p>
              <p className="text-sm text-muted-foreground mt-1">Intenta con otras palabras</p>
            </div>
          )}
        </div>

        {/* Documentation Link */}
        <FitnessCard 
          variant="interactive"
          onClick={() => window.open('https://docs.bodestat.com', '_blank')}
          className="animate-fade-in"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
              <FileText size={20} />
            </div>
            <div className="flex-1">
              <p className="font-medium text-foreground">Documentación</p>
              <p className="text-sm text-muted-foreground">Guías y tutoriales detallados</p>
            </div>
            <ExternalLink size={18} className="text-muted-foreground" />
          </div>
        </FitnessCard>
      </div>
    </div>
  );
};
