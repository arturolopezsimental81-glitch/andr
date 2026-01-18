import React, { useState } from 'react';
import { TrendingUp, Award, Target, Zap, Medal, Star, Crown, Flame, Shield, Gem, Trophy, Rocket, Swords, Lock, Dumbbell, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { Progress } from '@/components/ui/progress';
import { useAchievements, Achievement } from '@/hooks/useAchievements';
import { cn } from '@/lib/utils';

interface RankTier {
  name: string;
  minPoints: number;
  color: string;
  bgColor: string;
  icon: React.ReactNode;
  badge: string;
}

const RANK_TIERS: RankTier[] = [
  { name: 'Novato', minPoints: 0, color: 'text-muted-foreground', bgColor: 'bg-muted/20', icon: <Shield className="w-6 h-6" />, badge: '🔰' },
  { name: 'Iniciado', minPoints: 500, color: 'text-emerald-500', bgColor: 'bg-emerald-500/20', icon: <Zap className="w-6 h-6" />, badge: '⚡' },
  { name: 'Guerrero', minPoints: 1200, color: 'text-blue-500', bgColor: 'bg-blue-500/20', icon: <Swords className="w-6 h-6" />, badge: '⚔️' },
  { name: 'Intermedio', minPoints: 2500, color: 'text-primary', bgColor: 'bg-primary/20', icon: <Medal className="w-6 h-6" />, badge: '💪' },
  { name: 'Atleta', minPoints: 4000, color: 'text-purple-500', bgColor: 'bg-purple-500/20', icon: <Rocket className="w-6 h-6" />, badge: '🚀' },
  { name: 'Avanzado', minPoints: 6500, color: 'text-progress', bgColor: 'bg-progress/20', icon: <Flame className="w-6 h-6" />, badge: '🔥' },
  { name: 'Élite', minPoints: 10000, color: 'text-amber-500', bgColor: 'bg-amber-500/20', icon: <Star className="w-6 h-6" />, badge: '⭐' },
  { name: 'Campeón', minPoints: 15000, color: 'text-orange-500', bgColor: 'bg-orange-500/20', icon: <Trophy className="w-6 h-6" />, badge: '🏆' },
  { name: 'Leyenda', minPoints: 25000, color: 'text-rose-500', bgColor: 'bg-rose-500/20', icon: <Gem className="w-6 h-6" />, badge: '💎' },
  { name: 'Maestro', minPoints: 40000, color: 'text-accent', bgColor: 'bg-accent/20', icon: <Crown className="w-6 h-6" />, badge: '👑' },
];

const calculatePoints = (stats: { totalWorkouts: number; streakDays: number; totalVolume: number }) => {
  const workoutPoints = stats.totalWorkouts * 50;
  const streakPoints = stats.streakDays * 10;
  const volumePoints = Math.floor(stats.totalVolume / 100);
  return {
    total: workoutPoints + streakPoints + volumePoints,
    breakdown: { workouts: workoutPoints, streak: streakPoints, volume: volumePoints }
  };
};

// Tier styling for achievements
const tierStyles = {
  bronze: {
    bg: 'bg-gradient-to-br from-amber-700/30 to-amber-900/30',
    border: 'border-amber-600/40',
    glow: 'shadow-amber-500/20',
    text: 'text-amber-500',
  },
  silver: {
    bg: 'bg-gradient-to-br from-slate-400/30 to-slate-600/30',
    border: 'border-slate-400/40',
    glow: 'shadow-slate-400/20',
    text: 'text-slate-400',
  },
  gold: {
    bg: 'bg-gradient-to-br from-yellow-400/30 to-amber-500/30',
    border: 'border-yellow-400/40',
    glow: 'shadow-yellow-400/30',
    text: 'text-yellow-500',
  },
  platinum: {
    bg: 'bg-gradient-to-br from-cyan-400/30 to-blue-500/30',
    border: 'border-cyan-400/40',
    glow: 'shadow-cyan-400/30',
    text: 'text-cyan-400',
  },
};

const categoryIcons = {
  workouts: <Dumbbell size={14} />,
  streak: <Flame size={14} />,
  volume: <Target size={14} />,
  nutrition: <Award size={14} />,
  special: <Trophy size={14} />,
};

const categoryColors = {
  workouts: 'text-primary bg-primary/20',
  streak: 'text-orange-500 bg-orange-500/20',
  volume: 'text-emerald-500 bg-emerald-500/20',
  nutrition: 'text-amber-500 bg-amber-500/20',
  special: 'text-purple-500 bg-purple-500/20',
};

export const RankingView: React.FC = () => {
  const { userProfile, getUserStats } = useApp();
  const { achievements, unlockedCount, totalCount, getProgressToNext } = useAchievements();
  const [showAllRanks, setShowAllRanks] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);

  const stats = getUserStats();
  const points = calculatePoints(stats);
  const totalPoints = points.total;
  const hasData = stats.totalWorkouts > 0;

  const workoutsGoal = userProfile?.trainingDays || 5;
  const consistency = workoutsGoal > 0 ? Math.min(100, Math.round((stats.workoutsThisWeek / workoutsGoal) * 100)) : 0;

  const currentTier = RANK_TIERS.reduce((acc, tier) => 
    totalPoints >= tier.minPoints ? tier : acc, RANK_TIERS[0]
  );
  
  const nextTier = RANK_TIERS.find(t => t.minPoints > totalPoints);
  const progressToNext = nextTier 
    ? ((totalPoints - currentTier.minPoints) / (nextTier.minPoints - currentTier.minPoints)) * 100
    : 100;

  const unlockedAchievements = achievements.filter(a => a.unlocked);
  const lockedAchievements = achievements.filter(a => !a.unlocked);

  // Get next achievements to unlock
  const nextToUnlock = ['workouts', 'streak', 'volume'].map(cat => 
    getProgressToNext(cat as Achievement['category'])
  ).filter(Boolean);

  const statCards = [
    { label: 'Carga Total', value: stats.totalVolume >= 1000 ? `${(stats.totalVolume / 1000).toFixed(1)}T` : `${stats.totalVolume}kg`, icon: <Zap size={18} className="text-primary" /> },
    { label: 'Consistencia', value: `${consistency}%`, icon: <Target size={18} className="text-progress" /> },
    { label: 'Racha', value: `${stats.streakDays}d`, icon: <TrendingUp size={18} className="text-emerald-500" /> },
  ];

  // Empty state
  if (!hasData) {
    return (
      <div className="min-h-screen bg-background pb-8">
        <Header title="Ranking y Logros" showBack />
        <div className="px-4 py-4">
          <FitnessCard variant="large" className="animate-slide-up">
            <div className="text-center py-8">
              <div className="text-7xl mb-4 animate-pulse">🔰</div>
              <h3 className="text-xl font-semibold text-foreground mb-2">Comienza tu camino</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Completa tu primer entrenamiento para desbloquear rangos y logros
              </p>
              <div className="flex justify-center gap-2 mb-4">
                {['🎯', '🔥', '💪', '⭐', '👑'].map((emoji, i) => (
                  <span key={i} className="text-2xl opacity-30 grayscale">{emoji}</span>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">0 / {totalCount}</span> logros
              </p>
            </div>
          </FitnessCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      <Header title="Ranking y Logros" showBack />

      <div className="px-4 py-4 space-y-6">
        {/* Current Rank Card - Hero */}
        <div className="relative">
          <FitnessCard variant="large" className="animate-slide-up overflow-hidden">
            <div className={`absolute inset-0 ${currentTier.bgColor} opacity-60`} />
            
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-white/5 to-transparent rounded-bl-full" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-white/5 to-transparent rounded-tr-full" />
            
            <div className="relative">
              <div className="flex items-center gap-4 mb-4">
                <div className="text-5xl">{currentTier.badge}</div>
                <div className="flex-1">
                  <h2 className={`text-2xl font-bold ${currentTier.color}`}>{currentTier.name}</h2>
                  <p className="text-muted-foreground text-sm">{totalPoints.toLocaleString()} puntos</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-foreground">{unlockedCount}</div>
                  <div className="text-xs text-muted-foreground">logros</div>
                </div>
              </div>

              {nextTier && (
                <div className="mt-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground flex items-center gap-1">
                      Próximo: <span className="text-foreground font-medium">{nextTier.name}</span> {nextTier.badge}
                    </span>
                    <span className="text-foreground font-medium">
                      {(nextTier.minPoints - totalPoints).toLocaleString()} pts
                    </span>
                  </div>
                  <div className="relative h-3 bg-secondary/50 rounded-full overflow-hidden backdrop-blur-sm">
                    <div 
                      className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out ${currentTier.bgColor.replace('/20', '')}`}
                      style={{ width: `${progressToNext}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </FitnessCard>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          {statCards.map((stat, i) => (
            <FitnessCard 
              key={stat.label} 
              className="animate-slide-up text-center"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className="flex justify-center mb-2">{stat.icon}</div>
              <p className="text-lg font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </FitnessCard>
          ))}
        </div>

        {/* Next Achievements to Unlock */}
        {nextToUnlock.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-3 px-1 flex items-center gap-2">
              <Target size={16} />
              Próximos Logros
            </h3>
            <div className="space-y-2">
              {nextToUnlock.map((progress) => progress && (
                <FitnessCard key={progress.achievement.id} className="animate-fade-in">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center text-2xl border",
                      tierStyles[progress.achievement.tier].bg,
                      tierStyles[progress.achievement.tier].border
                    )}>
                      {progress.achievement.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn(
                          "text-xs px-2 py-0.5 rounded-full flex items-center gap-1",
                          categoryColors[progress.achievement.category]
                        )}>
                          {categoryIcons[progress.achievement.category]}
                        </span>
                        <p className="font-medium text-foreground truncate">
                          {progress.achievement.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={progress.progress} className="h-2 flex-1" />
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {progress.current >= 1000 
                            ? `${(progress.current/1000).toFixed(1)}k` 
                            : progress.current} / {progress.required >= 1000 
                              ? `${(progress.required/1000).toFixed(0)}k` 
                              : progress.required}
                        </span>
                      </div>
                    </div>
                  </div>
                </FitnessCard>
              ))}
            </div>
          </div>
        )}

        {/* Unlocked Achievements - Showcase */}
        {unlockedAchievements.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-foreground mb-3 px-1 flex items-center gap-2">
              <Trophy size={16} className="text-primary" />
              Logros Desbloqueados ({unlockedAchievements.length})
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {unlockedAchievements.map((achievement, index) => (
                <button
                  key={achievement.id}
                  onClick={() => setSelectedAchievement(achievement)}
                  className={cn(
                    "aspect-square rounded-xl border p-2 flex flex-col items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95",
                    tierStyles[achievement.tier].bg,
                    tierStyles[achievement.tier].border,
                    "shadow-lg",
                    tierStyles[achievement.tier].glow
                  )}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <span className="text-2xl mb-1">{achievement.icon}</span>
                  <span className={cn("text-[10px] font-medium text-center line-clamp-1", tierStyles[achievement.tier].text)}>
                    {achievement.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Locked Achievements */}
        {lockedAchievements.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-3 px-1 flex items-center gap-2">
              <Lock size={16} />
              Por Desbloquear ({lockedAchievements.length})
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {lockedAchievements.map((achievement) => (
                <button
                  key={achievement.id}
                  onClick={() => setSelectedAchievement(achievement)}
                  className="aspect-square rounded-xl border border-border/30 p-2 flex flex-col items-center justify-center bg-secondary/30 opacity-50 hover:opacity-70 transition-opacity"
                >
                  <span className="text-2xl mb-1 grayscale">{achievement.icon}</span>
                  <span className="text-[10px] font-medium text-muted-foreground text-center line-clamp-1">
                    {achievement.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Ranking Breakdown */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3 px-1">
            Componentes del Ranking
          </h3>
          <div className="space-y-3">
            <RankingBar label="Entrenamientos" value={Math.min(100, (stats.totalWorkouts / 50) * 100)} points={points.breakdown.workouts} color="primary" />
            <RankingBar label="Racha" value={Math.min(100, (stats.streakDays / 30) * 100)} points={points.breakdown.streak} color="progress" />
            <RankingBar label="Volumen Total" value={Math.min(100, (stats.totalVolume / 50000) * 100)} points={points.breakdown.volume} color="amber" />
          </div>
        </div>

        {/* All Ranks - Collapsible */}
        <FitnessCard 
          variant="interactive"
          onClick={() => setShowAllRanks(!showAllRanks)}
          className="animate-fade-in"
        >
          <div className="flex items-center gap-3">
            <Crown className="text-accent" size={20} />
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Todos los Rangos</h3>
              <p className="text-xs text-muted-foreground">
                {RANK_TIERS.findIndex(t => t.name === currentTier.name) + 1} de {RANK_TIERS.length} desbloqueados
              </p>
            </div>
            {showAllRanks ? <ChevronUp size={20} className="text-muted-foreground" /> : <ChevronDown size={20} className="text-muted-foreground" />}
          </div>
        </FitnessCard>

        {showAllRanks && (
          <div className="space-y-2 animate-fade-in">
            {RANK_TIERS.map((tier) => {
              const isCurrentTier = tier.name === currentTier.name;
              const isUnlocked = totalPoints >= tier.minPoints;
              
              return (
                <div 
                  key={tier.name}
                  className={cn(
                    "flex items-center justify-between py-3 px-4 rounded-xl transition-all",
                    isCurrentTier ? tier.bgColor : isUnlocked ? 'bg-secondary/50' : 'bg-secondary/20 opacity-50'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{tier.badge}</span>
                    <div>
                      <p className={cn("font-medium", isCurrentTier ? tier.color : isUnlocked ? 'text-foreground' : 'text-muted-foreground')}>
                        {tier.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{tier.minPoints.toLocaleString()} pts</p>
                    </div>
                  </div>
                  {isCurrentTier && (
                    <span className="text-xs font-medium text-primary bg-primary/20 px-2 py-1 rounded-full">Actual</span>
                  )}
                  {!isUnlocked && <span className="text-sm">🔒</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Achievement Detail Modal */}
      {selectedAchievement && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedAchievement(null)}
        >
          <div 
            className={cn(
              "w-full max-w-sm rounded-3xl p-6 border-2 animate-scale-in",
              selectedAchievement.unlocked 
                ? cn(tierStyles[selectedAchievement.tier].bg, tierStyles[selectedAchievement.tier].border)
                : "bg-secondary border-border"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div className={cn(
                "text-6xl mb-4",
                !selectedAchievement.unlocked && "grayscale opacity-50"
              )}>
                {selectedAchievement.icon}
              </div>
              <h3 className={cn(
                "text-xl font-bold mb-2",
                selectedAchievement.unlocked ? "text-foreground" : "text-muted-foreground"
              )}>
                {selectedAchievement.name}
              </h3>
              <p className="text-muted-foreground text-sm mb-4">
                {selectedAchievement.description}
              </p>
              
              {/* Category badge */}
              <div className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm mb-4",
                categoryColors[selectedAchievement.category]
              )}>
                {categoryIcons[selectedAchievement.category]}
                <span className="capitalize">{selectedAchievement.category === 'workouts' ? 'Entrenamientos' : selectedAchievement.category === 'streak' ? 'Racha' : 'Volumen'}</span>
              </div>

              {/* Tier */}
              <div className={cn(
                "text-xs uppercase tracking-wide font-semibold",
                tierStyles[selectedAchievement.tier].text
              )}>
                {selectedAchievement.tier === 'bronze' ? '🥉 Bronce' : 
                 selectedAchievement.tier === 'silver' ? '🥈 Plata' :
                 selectedAchievement.tier === 'gold' ? '🥇 Oro' : '💎 Platino'}
              </div>

              {!selectedAchievement.unlocked && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
                    <Lock size={14} />
                    Requisito: {selectedAchievement.requirement.toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const RankingBar: React.FC<{
  label: string;
  value: number;
  points: number;
  color: 'primary' | 'progress' | 'amber' | 'emerald';
}> = ({ label, value, points, color }) => {
  const colorClasses = {
    primary: 'bg-primary',
    progress: 'bg-progress',
    amber: 'bg-amber-500',
    emerald: 'bg-emerald-500',
  };

  return (
    <FitnessCard className="animate-fade-in">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">+{points} pts</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div 
          className={cn("h-full rounded-full transition-all duration-700", colorClasses[color])}
          style={{ width: `${value}%` }}
        />
      </div>
    </FitnessCard>
  );
};
