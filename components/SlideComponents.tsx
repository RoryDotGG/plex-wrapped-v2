import React from 'react';
import { motion } from 'framer-motion';
import { MediaItem, Achievement } from '../types';
import { API_BASE_URL } from '../constants';

const buildThumbnailUrl = (
  ratingKey?: string,
  mediaType?: string,
  width = 600,
  height = 900,
) => {
  if (!ratingKey) return undefined;
  const url = new URL(`${API_BASE_URL}/thumbnail`);
  url.searchParams.set('ratingKey', ratingKey);
  if (mediaType) url.searchParams.set('mediaType', mediaType);
  url.searchParams.set('width', String(width));
  url.searchParams.set('height', String(height));
  return url.toString();
};
import { Users, Globe, Lock, Trophy } from 'lucide-react';

export const BigStat: React.FC<{ label: string; value: string | number; delay?: number }> = ({ label, value, delay = 0 }) => (
  <motion.div 
    className="text-center mb-8"
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.6 }}
  >
    <h3 className="text-xl md:text-2xl text-gray-400 font-light mb-1">{label}</h3>
    <p className="text-6xl md:text-8xl font-display font-bold plex-gradient-text tracking-tighter">
      {value}
    </p>
  </motion.div>
);

export const MediaGrid: React.FC<{ items: MediaItem[]; title: string; defaultMediaType?: MediaItem['mediaType'] }> = ({ items, title, defaultMediaType }) => (
  <div className="w-full max-w-md">
    <h2 className="text-2xl font-bold mb-6 text-center">{title}</h2>
    <div className="grid grid-cols-3 gap-3">
      {items.map((item, idx) => {
        const thumbnail = buildThumbnailUrl(
          item.ratingKey ?? item.tvdbId ?? item.sampleRatingKey,
          (item.mediaType ?? defaultMediaType) as string | undefined,
        );
        const imageSrc = thumbnail ?? item.image;

        return (
          <motion.div 
            key={idx}
            className="relative aspect-[2/3] rounded-lg overflow-hidden bg-gray-800 shadow-xl cursor-pointer group"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ 
              opacity: 1, 
              scale: 1,
              transition: { delay: idx * 0.1 + 0.3, duration: 0.5 }
            }}
            whileHover={{ 
              scale: 1.05,
              y: -4,
              transition: { delay: 0, duration: 0.3, ease: "easeOut" }
            }}
          >
            <img 
              src={imageSrc} 
              alt={item.title} 
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent flex flex-col justify-end p-2 opacity-90 group-hover:opacity-100 transition-opacity">
              <span className="text-xs font-bold truncate text-white">{item.title}</span>
              <span className="text-xs text-[var(--plex-gold)] font-medium">{item.value}</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  </div>
);

export const SpotlightCard: React.FC<{ item: MediaItem; label: string }> = ({ item, label }) => (
  <div className="relative w-full max-w-sm aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/10 group cursor-pointer transition-transform duration-300 hover:-translate-y-2">
    {item.image ? (
      <img
        src={item.image}
        alt={item.title}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
    ) : (
      <div className="absolute inset-0 bg-gray-900" aria-hidden="true" />
    )}
    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity duration-500" />
    <div className="absolute bottom-0 left-0 right-0 p-6">
      <p className="text-sm uppercase tracking-widest text-yellow-400 mb-2 font-bold">{label}</p>
      <h2 className="text-4xl font-display font-bold leading-none mb-2">{item.title}</h2>
      {item.subtitle && <p className="text-gray-300 text-sm">{item.subtitle}</p>}
      {item.sampleTitle && (
        <p className="text-gray-300 text-sm mt-1">
          From <span className="font-semibold text-white">{item.sampleTitle}</span>
        </p>
      )}
    </div>
  </div>
);

export const ComparisonView: React.FC<{ userVal: number; avgVal: number; percent: number }> = ({ userVal, avgVal, percent }) => {
  const max = Math.max(userVal, avgVal);
  // Scale bars relative to the max value, but keep a minimum visual height (10%)
  const userHeight = Math.max((userVal / max) * 100, 10);
  const avgHeight = Math.max((avgVal / max) * 100, 10);

  const roundedPercent = Math.round(percent);
  const comparisonText = roundedPercent === 0
    ? 'about the same amount of'
    : roundedPercent > 0
      ? 'more'
      : 'less';

  return (
    <div className="w-full max-w-md mt-8">
      <div className="flex justify-center items-end gap-12 h-64 mb-6">
        {/* Average User Bar */}
        <motion.div 
          className="w-24 flex flex-col items-center gap-2 group"
          initial={{ height: 0, opacity: 0 }}
          whileInView={{ height: '100%', opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <div className="relative w-full h-full flex items-end justify-center">
             <motion.div 
                className="w-full bg-gray-700 rounded-t-lg relative overflow-hidden"
                style={{ height: `${avgHeight}%` }}
             >
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
             </motion.div>
          </div>
          <div className="text-center">
            <span className="block text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">Average</span>
            <span className="block text-xl font-bold text-gray-500">{Math.round(avgVal / 60).toLocaleString()}h</span>
          </div>
        </motion.div>

        {/* User Bar */}
        <motion.div 
          className="w-32 flex flex-col items-center gap-2"
          initial={{ height: 0, opacity: 0 }}
          whileInView={{ height: '100%', opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <div className="relative w-full h-full flex items-end justify-center">
             <motion.div 
                className="w-full bg-gradient-to-t from-[var(--plex-orange)] to-[var(--plex-gold)] rounded-t-xl relative overflow-hidden shadow-[0_0_30px_rgba(229,160,13,0.3)]"
                style={{ height: `${userHeight}%` }}
             >
               <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/pixel-weave.png')] opacity-20" />

               {/* % difference label integrated into the bar */}
               <motion.div
                 className="absolute inset-0 flex items-center justify-center px-3 z-[1]"
                 initial={{ opacity: 0, y: 6 }}
                 whileInView={{ opacity: 1, y: 0 }}
                 transition={{ delay: 1.0, duration: 0.5, ease: 'easeOut' }}
               >
                 <span className="text-white/95 font-display font-extrabold tracking-tight text-3xl md:text-4xl leading-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
                   {percent > 0 ? '+' : ''}{Math.round(percent)}%
                 </span>
               </motion.div>
             </motion.div>
          </div>
          <div className="text-center">
            <span className="block text-[var(--plex-gold)] text-xs font-bold uppercase tracking-wider mb-1">You</span>
            <span className="block text-4xl font-display font-bold text-white">{Math.round(userVal / 60).toLocaleString()}h</span>
          </div>
        </motion.div>
      </div>
      <div className="bg-white/5 rounded-xl p-4 border border-white/10 flex items-center gap-4 backdrop-blur-md">
         <div className="p-3 bg-[var(--plex-orange)] rounded-full text-black">
           <Users className="w-6 h-6" />
         </div>
         <div>
           <p className="text-sm text-gray-300 leading-snug">You consumed <strong className="text-white">{comparisonText}</strong> media than the average user this year.</p>
         </div>
      </div>
    </div>
  );
};

export const TasteSpectrum: React.FC<{ score: number; label: string; percentile: number }> = ({ score, label, percentile }) => {
  return (
    <div className="w-full max-w-md mt-8">
      
      <div className="relative h-4 bg-gray-800 rounded-full mb-12 overflow-visible">
        {/* Gradient Track */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 opacity-50" />
        
        {/* Marker */}
        <motion.div 
           className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-[0_0_20px_rgba(255,255,255,0.5)] border-4 border-black z-10 flex items-center justify-center"
           initial={{ left: '0%' }}
           whileInView={{ left: `${score}%` }}
           transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
        >
          <div className="w-2 h-2 bg-pink-500 rounded-full" />
        </motion.div>

        {/* Labels */}
        <span className="absolute -bottom-8 left-0 text-xs text-gray-500 uppercase font-bold tracking-wider">Mainstream</span>
        <span className="absolute -bottom-8 right-0 text-xs text-gray-500 uppercase font-bold tracking-wider">Obscure</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
         <motion.div 
           className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md"
           initial={{ y: 20, opacity: 0 }}
           whileInView={{ y: 0, opacity: 1 }}
           transition={{ delay: 0.5 }}
         >
            <div className="text-pink-400 mb-2"><Globe className="w-6 h-6"/></div>
            <div className="text-3xl font-display font-bold mb-1">{score}%</div>
            <div className="text-xs text-gray-400 uppercase tracking-widest">Niche Score</div>
         </motion.div>

         <motion.div 
           className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md"
           initial={{ y: 20, opacity: 0 }}
           whileInView={{ y: 0, opacity: 1 }}
           transition={{ delay: 0.7 }}
         >
            <div className="text-purple-400 mb-2 text-2xl font-bold">Top {100 - percentile}%</div>
            <div className="text-xs text-gray-400 leading-tight">Your taste is more unique than {percentile}% of users.</div>
         </motion.div>
      </div>
    </div>
  );
};

export const AchievementsView: React.FC<{ achievements: Achievement[] }> = ({ achievements }) => {
  return (
    <div className="w-full max-w-lg mt-4">
      <div className="grid grid-cols-2 gap-4">
        {achievements.map((achievement, idx) => (
          <motion.div 
            key={achievement.id}
            className={`relative p-4 rounded-2xl border backdrop-blur-md transition-colors overflow-hidden ${
              achievement.unlocked 
                ? 'bg-[#fbbf24]/10 border-[#fbbf24]/40' 
                : 'bg-white/5 border-white/5'
            }`}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            whileInView={{ 
              opacity: achievement.unlocked ? 1 : 0.6, 
              scale: 1, 
              y: 0 
            }}
            animate={achievement.unlocked ? {
                boxShadow: ['0 0 0px rgba(251,191,36,0)', '0 0 20px rgba(251,191,36,0.2)', '0 0 0px rgba(251,191,36,0)']
            } : {}}
            transition={{ 
                layout: { duration: 0.5 },
                boxShadow: { duration: 3, repeat: Infinity, delay: idx * 0.2 },
                default: { delay: idx * 0.1, duration: 0.5, type: 'spring' }
            }}
            whileHover={achievement.unlocked ? { scale: 1.03, backgroundColor: 'rgba(251,191,36,0.2)' } : {}}
          >
            {/* Shimmer Effect for Unlocked */}
            {achievement.unlocked && (
              <motion.div
                className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 pointer-events-none"
                initial={{ x: '-150%' }}
                whileInView={{ x: '250%' }}
                transition={{ duration: 1.5, ease: "easeInOut", delay: idx * 0.1 + 0.5 }}
              />
            )}

            {/* Locked Overlay */}
            {!achievement.unlocked && (
               <div className="absolute top-3 right-3 text-gray-500">
                 <Lock className="w-4 h-4" />
               </div>
            )}
            
            <div className="flex items-start gap-3 mb-2 relative z-10">
               <div className="relative">
                   <div className={`text-3xl ${!achievement.unlocked && 'grayscale opacity-50'}`}>
                     {achievement.icon}
                   </div>
                   {achievement.unlocked && <AchievementBurst delay={idx * 0.1 + 0.6} />}
               </div>
               
               <div>
                 <h4 className={`text-sm font-bold leading-tight ${achievement.unlocked ? 'text-white' : 'text-gray-400'}`}>
                    {achievement.title}
                 </h4>
                 {achievement.unlocked && (
                   <span className={`text-[10px] uppercase font-bold tracking-wider ${
                      achievement.rarity === 'Legendary' ? 'text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-500 drop-shadow-sm' : 
                      achievement.rarity === 'Epic' ? 'text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-purple-600' :
                      achievement.rarity === 'Rare' ? 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500' : 
                      'text-gray-500'
                   }`}>
                      {achievement.rarity}
                   </span>
                 )}
               </div>
            </div>
            
            <p className="text-xs text-gray-400 leading-snug relative z-10">
               {achievement.description}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const AchievementBurst: React.FC<{ delay: number }> = ({ delay }) => {
    return (
        <div className="absolute inset-0 pointer-events-none">
            {[...Array(6)].map((_, i) => {
                const angle = (i / 6) * 360;
                const rad = angle * (Math.PI / 180);
                const distance = 25; // Distance from center
                
                return (
                    <motion.div
                        key={i}
                        className="absolute top-1/2 left-1/2 w-1 h-1 bg-[var(--plex-gold)] rounded-full shadow-[0_0_4px_var(--plex-gold)]"
                        initial={{ opacity: 0, scale: 0, x: '-50%', y: '-50%' }}
                        whileInView={{
                            opacity: [0, 1, 0],
                            scale: [0, 1.5, 0],
                            x: `calc(-50% + ${Math.cos(rad) * distance}px)`,
                            y: `calc(-50% + ${Math.sin(rad) * distance}px)`,
                        }}
                        transition={{ 
                            duration: 0.8, 
                            delay: delay, 
                            ease: "easeOut" 
                        }}
                    />
                );
            })}
        </div>
    );
};
