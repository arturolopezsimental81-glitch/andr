import React, { useState, useRef, useEffect } from 'react';
import { Brain, TrendingUp, AlertCircle, CheckCircle, ChevronRight, Zap, Target, Dumbbell, Send, Bot, User, Loader2, Star, Lock } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { getAuthToken } from '@/hooks/useAuthSession';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Insight {
  id: string;
  type: 'positive' | 'warning' | 'suggestion' | 'neutral';
  category: string;
  title: string;
  description: string;
  metric?: string;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-coach`;

export const AICoachView: React.FC = () => {
  const { goBack, userProfile, getUserStats, getTodaysNutrition, nutritionTargets, getCompletedSessions, navigate } = useApp();
  const isPremium = userProfile?.subscription === 'premium';
  const [activeTab, setActiveTab] = useState<'chat' | 'insights'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: `¡Hey${userProfile?.name ? ` ${userProfile.name}` : ''}! 👋 Soy Coach B, tu compañero de entrenamiento.\n\n¿Qué te trae por aquí hoy?`,
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Get real stats for insights
  const stats = getUserStats();
  const nutrition = getTodaysNutrition();
  const completedSessions = getCompletedSessions();
  const hasData = stats.totalWorkouts > 0;

  // Generate real insights based on user data
  const generateInsights = (): Insight[] => {
    const insights: Insight[] = [];
    
    if (!hasData) {
      insights.push({
        id: 'no-data',
        type: 'neutral',
        category: 'Inicio',
        title: 'Comienza tu viaje',
        description: 'Completa tu primer entrenamiento para recibir insights personalizados basados en tu actividad.',
      });
      return insights;
    }

    // Workout consistency insight
    const workoutsGoal = userProfile?.trainingDays || 5;
    const consistencyPercent = Math.round((stats.workoutsThisWeek / workoutsGoal) * 100);
    
    if (consistencyPercent >= 100) {
      insights.push({
        id: 'consistency-good',
        type: 'positive',
        category: 'Consistencia',
        title: '¡Objetivo semanal cumplido!',
        description: `Has completado ${stats.workoutsThisWeek} entrenamientos esta semana, alcanzando tu objetivo.`,
        metric: `${stats.workoutsThisWeek}/${workoutsGoal}`,
      });
    } else if (consistencyPercent >= 50) {
      insights.push({
        id: 'consistency-progress',
        type: 'suggestion',
        category: 'Consistencia',
        title: 'Vas por buen camino',
        description: `Llevas ${stats.workoutsThisWeek} entrenamientos esta semana. Te faltan ${workoutsGoal - stats.workoutsThisWeek} para tu objetivo.`,
        metric: `${stats.workoutsThisWeek}/${workoutsGoal}`,
      });
    } else if (stats.workoutsThisWeek > 0) {
      insights.push({
        id: 'consistency-low',
        type: 'warning',
        category: 'Consistencia',
        title: 'Aumenta la frecuencia',
        description: `Solo has entrenado ${stats.workoutsThisWeek} vez esta semana. Intenta alcanzar tu objetivo de ${workoutsGoal} sesiones.`,
        metric: `${stats.workoutsThisWeek}/${workoutsGoal}`,
      });
    }

    // Streak insight
    if (stats.streakDays >= 7) {
      insights.push({
        id: 'streak',
        type: 'positive',
        category: 'Racha',
        title: `¡${stats.streakDays} días de racha!`,
        description: 'Excelente consistencia. Mantén el impulso para maximizar tus resultados.',
        metric: `${stats.streakDays}d`,
      });
    } else if (stats.streakDays >= 3) {
      insights.push({
        id: 'streak-building',
        type: 'positive',
        category: 'Racha',
        title: 'Racha en construcción',
        description: `Llevas ${stats.streakDays} días seguidos. ¡Sigue así para crear el hábito!`,
        metric: `${stats.streakDays}d`,
      });
    }

    // Nutrition insight (only if they have logged meals today)
    const proteinProgress = (nutrition.protein / nutritionTargets.protein) * 100;
    if (nutrition.calories > 0) {
      if (proteinProgress >= 90) {
        insights.push({
          id: 'protein-good',
          type: 'positive',
          category: 'Nutrición',
          title: 'Proteína en objetivo',
          description: 'Estás alcanzando tu meta de proteína diaria. Esto es clave para la recuperación muscular.',
          metric: `${Math.round(nutrition.protein)}g`,
        });
      } else if (proteinProgress < 50 && nutrition.calories > nutritionTargets.calories * 0.5) {
        insights.push({
          id: 'protein-low',
          type: 'warning',
          category: 'Nutrición',
          title: 'Aumenta la proteína',
          description: `Solo llevas ${Math.round(nutrition.protein)}g de proteína. Considera añadir fuentes proteicas.`,
          metric: `${Math.round(proteinProgress)}%`,
        });
      }
    }

    // Volume insight
    if (stats.totalVolume > 0) {
      insights.push({
        id: 'volume',
        type: 'positive',
        category: 'Progreso',
        title: 'Volumen acumulado',
        description: `Has levantado ${stats.totalVolume >= 1000 ? `${(stats.totalVolume / 1000).toFixed(1)}T` : `${stats.totalVolume}kg`} en total. Cada repetición cuenta.`,
        metric: stats.totalVolume >= 1000 ? `${(stats.totalVolume / 1000).toFixed(1)}T` : `${stats.totalVolume}kg`,
      });
    }

    return insights;
  };

  const insights = generateInsights();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    const trimmedInput = inputValue.trim();
    if (!trimmedInput || isTyping) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmedInput,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    let assistantContent = '';

    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Debes iniciar sesión para usar el coach');
      }

      const messagesToSend = [...messages.slice(1), userMessage].map(m => ({
        role: m.role,
        content: m.content,
      }));

      // Build clean profile with only valid values to avoid validation errors
      const cleanProfile: Record<string, unknown> = {};
      if (userProfile?.name) cleanProfile.name = userProfile.name;
      if (userProfile?.goal) cleanProfile.goal = userProfile.goal;
      if (userProfile?.experience) cleanProfile.experience = userProfile.experience;
      if (userProfile?.trainingDays && userProfile.trainingDays >= 1 && userProfile.trainingDays <= 7) {
        cleanProfile.trainingDays = userProfile.trainingDays;
      }
      if (userProfile?.weight && userProfile.weight >= 20) cleanProfile.weight = userProfile.weight;
      if (userProfile?.height && userProfile.height >= 50) cleanProfile.height = userProfile.height;
      if (userProfile?.focusAreas?.length) cleanProfile.focusAreas = userProfile.focusAreas;

      // Build clean stats with only non-zero values
      const cleanStats: Record<string, number> = {};
      if (stats?.totalWorkouts && stats.totalWorkouts > 0) cleanStats.totalWorkouts = stats.totalWorkouts;
      if (stats?.workoutsThisWeek && stats.workoutsThisWeek > 0) cleanStats.workoutsThisWeek = stats.workoutsThisWeek;
      if (stats?.streakDays && stats.streakDays > 0) cleanStats.streakDays = stats.streakDays;
      if (stats?.totalVolume && stats.totalVolume > 0) cleanStats.totalVolume = stats.totalVolume;

      const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ 
          messages: messagesToSend,
          userProfile: Object.keys(cleanProfile).length > 0 ? cleanProfile : undefined,
          stats: Object.keys(cleanStats).length > 0 ? cleanStats : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al conectar con el coach');
      }

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantContent += content;
              setMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === 'assistant' && last.id.startsWith('stream-')) {
                  return prev.map((m, i) => 
                    i === prev.length - 1 ? { ...m, content: assistantContent } : m
                  );
                }
                return [...prev, {
                  id: 'stream-' + Date.now().toString(),
                  role: 'assistant',
                  content: assistantContent,
                  timestamp: new Date(),
                }];
              });
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }
    } catch (error) {
      console.error('AI Coach error:', error);
      toast.error(error instanceof Error ? error.message : 'Error al conectar con el coach');
      
      // Add error message
      setMessages(prev => [...prev, {
        id: 'error-' + Date.now().toString(),
        role: 'assistant',
        content: 'Lo siento, hubo un problema al procesar tu mensaje. Por favor, intenta de nuevo.',
        timestamp: new Date(),
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickPrompts = [
    '¿Cómo voy? 📊',
    'Estoy estancado 😤',
    'Qué como hoy? 🍗',
    'Motívame 🔥',
  ];

  // Premium gate
  if (!isPremium) {
    return (
      <div className="min-h-screen bg-background pb-24 safe-area-inset">
        <Header title="AI Coach" showBack />
        <div className="px-4 py-8 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center mb-6">
            <Lock className="text-accent" size={40} />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Función Premium</h2>
          <p className="text-muted-foreground mb-6 max-w-xs">
            El AI Coach personal está disponible exclusivamente para usuarios Premium.
          </p>
          <FitnessCard variant="large" className="w-full max-w-sm bg-gradient-to-br from-accent/10 to-primary/10 border-accent/30">
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground mb-1">€9.99<span className="text-lg font-normal text-muted-foreground">/mes</span></p>
              <p className="text-sm text-muted-foreground mb-4">Desbloquea todas las funciones</p>
              <Button 
                onClick={() => navigate('profile-subscription')}
                className="w-full h-12 rounded-2xl bg-accent hover:bg-accent/90 text-accent-foreground font-semibold"
              >
                <Star size={18} className="mr-2" fill="currentColor" />
                Activar Premium
              </Button>
            </div>
          </FitnessCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col safe-area-inset">
      <Header title="AI Coach" showBack />

      {/* Tab Selector */}
      <div className="px-4 py-2">
        <div className="flex bg-secondary rounded-2xl p-1">
          <button
            onClick={() => setActiveTab('chat')}
            className={cn(
              "flex-1 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2",
              activeTab === 'chat' ? "bg-card shadow-soft text-foreground" : "text-muted-foreground"
            )}
          >
            <Bot size={16} />
            Chat
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={cn(
              "flex-1 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2",
              activeTab === 'insights' ? "bg-card shadow-soft text-foreground" : "text-muted-foreground"
            )}
          >
            <Brain size={16} />
            Insights
          </button>
        </div>
      </div>

      {activeTab === 'chat' ? (
        <>
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-72">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex gap-3 animate-fade-in",
                  message.role === 'user' ? "flex-row-reverse" : ""
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                  message.role === 'assistant' ? "bg-gradient-to-br from-primary to-progress" : "bg-secondary"
                )}>
                  {message.role === 'assistant' ? (
                    <Bot size={16} className="text-primary-foreground" />
                  ) : (
                    <User size={16} className="text-foreground" />
                  )}
                </div>
                <div className={cn(
                  "max-w-[80%] rounded-2xl px-4 py-3",
                  message.role === 'assistant' ? "bg-card border border-border" : "bg-primary text-primary-foreground"
                )}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  <p className={cn(
                    "text-[10px] mt-1",
                    message.role === 'assistant' ? "text-muted-foreground" : "text-primary-foreground/70"
                  )}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            
            {isTyping && messages[messages.length - 1]?.role !== 'assistant' && (
              <div className="flex gap-3 animate-fade-in">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-progress flex items-center justify-center">
                  <Bot size={16} className="text-primary-foreground" />
                </div>
                <div className="bg-card border border-border rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts - Above input */}
          {messages.length <= 2 && (
            <div className="fixed bottom-36 left-0 right-0 px-4 z-[60]">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none max-w-xl mx-auto">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => setInputValue(prompt)}
                    className="flex-shrink-0 px-4 py-2 rounded-full bg-secondary text-foreground text-sm hover:bg-secondary/80 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area - Fixed above bottom nav */}
          <div className="fixed bottom-20 left-0 right-0 px-4 py-3 border-t border-border bg-background z-[60]">
            <div className="flex gap-2 max-w-xl mx-auto">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Pregunta a tu coach..."
                className="flex-1 h-12 rounded-2xl bg-card border-border"
                disabled={isTyping}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isTyping}
                className="h-12 w-12 rounded-2xl bg-primary hover:bg-primary/90 p-0"
              >
                {isTyping ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Send size={20} />
                )}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-4 pb-24 space-y-6">
          {/* AI Status */}
          <FitnessCard variant="large" className="animate-slide-up">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-progress flex items-center justify-center">
                <Brain className="text-primary-foreground" size={28} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Análisis</h2>
                <p className="text-sm text-muted-foreground">
                  {hasData ? `Basado en ${stats.totalWorkouts} entrenamientos` : 'Sin datos aún'}
                </p>
              </div>
            </div>

            <div className="p-4 bg-secondary/50 rounded-xl">
              <p className="text-sm text-foreground leading-relaxed">
                {hasData ? (
                  <>
                    <span className="font-medium">Resumen:</span> {' '}
                    {stats.workoutsThisWeek > 0 
                      ? `Has entrenado ${stats.workoutsThisWeek} veces esta semana. `
                      : 'No has entrenado esta semana aún. '
                    }
                    {stats.streakDays > 0 && `Llevas una racha de ${stats.streakDays} días. `}
                    {nutrition.calories > 0 
                      ? `Hoy has consumido ${Math.round(nutrition.calories)} kcal.`
                      : 'Registra tus comidas para un análisis nutricional.'
                    }
                  </>
                ) : (
                  'Completa tu primer entrenamiento y registra tus comidas para recibir un análisis personalizado de tu progreso.'
                )}
              </p>
            </div>
          </FitnessCard>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard 
              icon={<Dumbbell size={18} />}
              label="Entrenamientos" 
              value={stats.totalWorkouts.toString()}
              change={0}
              delay={0}
            />
            <StatCard 
              icon={<Target size={18} />}
              label="Proteína Hoy" 
              value={nutrition.calories > 0 ? `${Math.round(nutrition.protein)}g` : '--'}
              change={0}
              delay={0.1}
            />
            <StatCard 
              icon={<Zap size={18} />}
              label="Racha" 
              value={stats.streakDays > 0 ? `${stats.streakDays}d` : '0d'}
              change={0}
              delay={0.2}
            />
            <StatCard 
              icon={<CheckCircle size={18} />}
              label="Esta Semana" 
              value={`${stats.workoutsThisWeek}/${userProfile?.trainingDays || 5}`}
              change={0}
              delay={0.3}
            />
          </div>

          {/* Insights */}
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-3 px-1">
              Insights
            </h3>
            <div className="space-y-3">
              {insights.length > 0 ? (
                insights.map((insight, i) => (
                  <InsightCard key={insight.id} insight={insight} delay={i * 0.05} />
                ))
              ) : (
                <FitnessCard className="animate-fade-in">
                  <div className="text-center py-6">
                    <AlertCircle className="mx-auto text-muted-foreground mb-2" size={24} />
                    <p className="text-sm text-muted-foreground">
                      Sin insights disponibles. Entrena y registra comidas para recibir recomendaciones.
                    </p>
                  </div>
                </FitnessCard>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  change: number;
  delay: number;
}> = ({ icon, label, value, change, delay }) => (
  <FitnessCard 
    className="animate-slide-up"
    style={{ animationDelay: `${delay}s` }}
  >
    <div className="flex items-center gap-2 mb-2 text-primary">
      {icon}
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
    <p className="text-xl font-bold text-foreground">{value}</p>
    {change !== 0 && (
      <div className={`flex items-center gap-0.5 text-xs ${
        change > 0 ? 'text-success' : 'text-destructive'
      }`}>
        <TrendingUp size={12} className={change < 0 ? 'rotate-180' : ''} />
        {change > 0 ? '+' : ''}{change}%
      </div>
    )}
  </FitnessCard>
);

const InsightCard: React.FC<{ insight: Insight; delay: number }> = ({ insight, delay }) => {
  const icons = {
    positive: <CheckCircle size={18} className="text-success" />,
    warning: <AlertCircle size={18} className="text-accent" />,
    suggestion: <TrendingUp size={18} className="text-primary" />,
    neutral: <Brain size={18} className="text-muted-foreground" />,
  };

  const bgColors = {
    positive: 'bg-success/10',
    warning: 'bg-accent/10',
    suggestion: 'bg-primary/10',
    neutral: 'bg-secondary',
  };

  return (
    <FitnessCard 
      className="animate-slide-up"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex gap-3">
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', bgColors[insight.type])}>
          {icons[insight.type]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs text-muted-foreground">{insight.category}</span>
            {insight.metric && (
              <span className={cn(
                'text-xs font-medium px-1.5 py-0.5 rounded',
                insight.type === 'positive' ? 'bg-success/10 text-success' :
                insight.type === 'warning' ? 'bg-accent/10 text-accent' :
                insight.type === 'suggestion' ? 'bg-primary/10 text-primary' :
                'bg-secondary text-muted-foreground'
              )}>
                {insight.metric}
              </span>
            )}
          </div>
          <h4 className="font-medium text-foreground text-sm">{insight.title}</h4>
          <p className="text-xs text-muted-foreground mt-1">{insight.description}</p>
        </div>
      </div>
    </FitnessCard>
  );
};
