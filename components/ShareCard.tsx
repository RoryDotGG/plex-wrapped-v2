import React, { forwardRef } from 'react';
import { WrappedData } from '../types';
import { Play, Trophy, Users, Star, Award, Clock } from 'lucide-react';

export const ShareCard = forwardRef<HTMLDivElement, { data: WrappedData }>(({ data }, ref) => {
  const unlockedCount = data.achievements.filter(a => a.unlocked).length;
  const topGenreName = data.topGenres[0]?.name ?? 'Mixed Genres';

  // Common styles for grid cells to ensure perfect consistency
  const cellClass = "bg-[#1f2326] p-4 rounded-xl border border-white/10 flex flex-col items-center justify-center min-h-[110px] text-center shadow-lg relative z-20";
  const labelClass = "text-gray-400 text-[10px] uppercase tracking-widest mb-2 font-medium";
  const valueClass = "text-[1.6rem] font-display font-bold text-white leading-tight";

  return (
    <div 
      ref={ref} 
      className="w-[540px] h-[960px] bg-black text-white relative overflow-hidden flex flex-col p-8"
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      {/* Dynamic Background - Using Radial Gradients for html2canvas compatibility */}
      <div 
        className="absolute top-[-20%] left-[-20%] w-[80%] h-[50%] opacity-40 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #e5a00d 0%, transparent 70%)' }}
      />
      <div 
        className="absolute bottom-[-10%] right-[-10%] w-[70%] h-[50%] opacity-30 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #fbbf24 0%, transparent 70%)' }}
      />
      <div 
        className="absolute top-[40%] left-[20%] w-[40%] h-[40%] opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #581c87 0%, transparent 70%)' }}
      />
      
      {/* Pattern Overlay */}
      <div className="absolute inset-0 opacity-[0.03] z-0" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

      {/* Header */}
      <div className="relative z-50 flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
           <div className="w-10 h-10 bg-[#e5a00d] rounded-xl flex items-center justify-center shadow-lg">
             <Play className="w-5 h-5 text-black fill-black ml-0.5" />
           </div>
           <div>
             <span className="font-bold tracking-[0.2em] uppercase text-sm block leading-none mb-0.5">Plex</span>
             <span className="font-light tracking-[0.2em] uppercase text-xs block leading-none text-gray-400">Wrapped</span>
           </div>
        </div>
        <div className="bg-white/10 px-3 py-1 rounded-full border border-white/10">
          <span className="text-gray-300 font-mono text-sm font-bold">2024</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center mt-2">
        
        {/* User Badge */}
        <div className="mb-6 relative z-20">
          <span className="text-lg font-light text-gray-300">Prepared for <span className="font-bold text-[#fbbf24] border-b-2 border-[#fbbf24] pb-0.5">{data.username}</span></span>
        </div>

        {/* Persona Section */}
        <div className="relative mb-8 flex flex-col items-center w-full">
           {/* Glow Effect behind emoji */}
           <div 
             className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 opacity-20 pointer-events-none z-0"
             style={{ background: 'radial-gradient(circle, #fbbf24 0%, transparent 70%)' }}
           />

           <div className="text-[7rem] mb-2 relative z-10 drop-shadow-xl leading-none">
             {data.persona.icon}
           </div>
           
           <div className="bg-white/10 w-full h-px mb-4 max-w-[200px]" />
           
           <h2 className="text-[#e5a00d] text-xs uppercase tracking-[0.4em] font-bold mb-2 relative z-10">Top Persona</h2>
           <h1 className="text-4xl font-display font-bold text-white leading-tight max-w-[90%] drop-shadow-lg text-center relative z-10 pb-1">
             {data.persona.title}
           </h1>
        </div>

        {/* Stats Grid */}
        <div className="w-full grid grid-cols-2 gap-3 px-1 relative z-20">
           
           {/* Total Time */}
           <div className={cellClass}>
              <div className="flex items-center gap-2 mb-2">
                 <Clock className="w-3 h-3 text-gray-500" />
                 <span className={labelClass}>Total Time</span>
              </div>
              <span className={valueClass}>{Math.round(data.totalMinutes / 60).toLocaleString()}h</span>
           </div>
           
           {/* Top Genre */}
           <div className={cellClass}>
              <div className="flex items-center gap-2 mb-2">
                 <Star className="w-3 h-3 text-gray-500" />
                 <span className={labelClass}>Top Genre</span>
              </div>
              <span className={`${valueClass} text-[#fbbf24]`}>{topGenreName}</span>
           </div>

           {/* Global Rank */}
           <div className={cellClass}>
              <div className="flex items-center gap-2 mb-2">
                 <Users className="w-3 h-3 text-gray-500" />
                 <span className={labelClass}>Global Rank</span>
              </div>
              <span className={`${valueClass} text-teal-400`}>Top {data.comparative.topPercentile}%</span>
           </div>

           {/* Niche Score */}
           <div className={cellClass}>
              <div className="flex items-center gap-2 mb-2">
                 <Award className="w-3 h-3 text-gray-500" />
                 <span className={labelClass}>Niche Score</span>
              </div>
              <span className={`${valueClass} text-pink-400`}>{data.taste.nicheScore}%</span>
           </div>

           {/* Badges Earned */}
           <div className={cellClass}>
               <div className="flex items-center gap-2 mb-2">
                 <Trophy className="w-3 h-3 text-gray-500" />
                 <span className={labelClass}>Badges</span>
               </div>
               <span className={`${valueClass} text-yellow-400`}>{unlockedCount}</span>
           </div>
           
           {/* Top Actor */}
           <div className={cellClass}>
              <div className="flex items-center gap-2 mb-2">
                 <span className={labelClass}>Top Actor</span>
              </div>
              <span className={`${valueClass} text-[1.4rem] line-clamp-2 px-1`}>{data.topActor.title}</span>
           </div>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 mt-6 pt-6 border-t border-white/10 flex flex-col items-center w-full">
        <div className="flex items-center gap-2 opacity-60">
           <span className="text-[10px] text-gray-400 font-mono tracking-widest uppercase">Generated by</span>
           <span className="font-display font-bold text-sm tracking-wide text-white">plex-wrapped.local</span>
        </div>
      </div>
    </div>
  );
});

ShareCard.displayName = 'ShareCard';