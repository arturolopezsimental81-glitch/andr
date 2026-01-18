import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, X } from 'lucide-react';
import { Achievement } from '@/hooks/useAchievements';

interface AchievementToastProps {
  achievement: Achievement | null;
  onClose: () => void;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ achievement, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (achievement) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onClose, 300);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [achievement, onClose]);

  const tierColors = {
    bronze: 'from-amber-600 to-amber-800',
    silver: 'from-slate-400 to-slate-600',
    gold: 'from-yellow-400 to-amber-500',
    platinum: 'from-cyan-300 to-blue-500',
  };

  const tierGlow = {
    bronze: 'shadow-amber-500/30',
    silver: 'shadow-slate-400/30',
    gold: 'shadow-yellow-400/50',
    platinum: 'shadow-cyan-400/50',
  };

  return (
    <AnimatePresence>
      {isVisible && achievement && (
        <motion.div
          initial={{ opacity: 0, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.9 }}
          className="fixed top-4 left-4 right-4 z-[100] flex justify-center pointer-events-none"
        >
          <div 
            className={`
              bg-gradient-to-r ${tierColors[achievement.tier]} 
              rounded-2xl p-4 shadow-2xl ${tierGlow[achievement.tier]}
              pointer-events-auto max-w-sm w-full
            `}
          >
            <div className="flex items-center gap-4">
              {/* Icon */}
              <motion.div 
                initial={{ rotate: -180, scale: 0 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                className="w-14 h-14 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-3xl"
              >
                {achievement.icon}
              </motion.div>

              {/* Content */}
              <div className="flex-1 text-white">
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex items-center gap-2 mb-1"
                >
                  <Trophy size={14} className="text-white/80" />
                  <span className="text-xs font-medium text-white/80 uppercase tracking-wide">
                    ¡Logro Desbloqueado!
                  </span>
                </motion.div>
                <motion.h3 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  className="font-bold text-lg"
                >
                  {achievement.name}
                </motion.h3>
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-sm text-white/80"
                >
                  {achievement.description}
                </motion.p>
              </div>

              {/* Close button */}
              <button 
                onClick={() => setIsVisible(false)}
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/30 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Particle effects */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl"
            >
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ 
                    opacity: 0.8,
                    x: '50%',
                    y: '50%',
                    scale: 0,
                  }}
                  animate={{ 
                    opacity: 0,
                    x: `${50 + (Math.random() - 0.5) * 100}%`,
                    y: `${50 + (Math.random() - 0.5) * 100}%`,
                    scale: 1,
                  }}
                  transition={{ 
                    delay: 0.2 + i * 0.1,
                    duration: 1,
                    ease: 'easeOut',
                  }}
                  className="absolute w-2 h-2 bg-white rounded-full"
                />
              ))}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
