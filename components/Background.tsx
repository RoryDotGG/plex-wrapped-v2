import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface Theme {
  id: string;
  colors: [string, string, string]; // Blob 1, Blob 2, Accent
  blobPositions: {
    b1: { x: string; y: string; scale: number };
    b2: { x: string; y: string; scale: number };
    b3: { x: string; y: string; scale: number };
  };
}

const THEMES: Theme[] = [
  // 0: Intro - Plex Orange/Gold
  {
    id: 'intro',
    colors: ['#e5a00d', '#1f2326', '#fbbf24'],
    blobPositions: {
      b1: { x: '10%', y: '10%', scale: 1.2 },
      b2: { x: '80%', y: '80%', scale: 1.5 },
      b3: { x: '50%', y: '50%', scale: 1 },
    }
  },
  // 1: Stats - Dark Metallic/Blue
  {
    id: 'stats',
    colors: ['#374151', '#111827', '#60a5fa'],
    blobPositions: {
      b1: { x: '80%', y: '10%', scale: 1.3 },
      b2: { x: '10%', y: '90%', scale: 1.4 },
      b3: { x: '30%', y: '40%', scale: 0.8 },
    }
  },
  // 2: Comparative - Cyan/Teal
  {
    id: 'comparative',
    colors: ['#0f766e', '#134e4a', '#2dd4bf'],
    blobPositions: {
      b1: { x: '50%', y: '20%', scale: 1.4 },
      b2: { x: '20%', y: '80%', scale: 1.2 },
      b3: { x: '90%', y: '60%', scale: 1.1 },
    }
  },
  // 3: Genres - Purple/Vibe
  {
    id: 'genres',
    colors: ['#581c87', '#000000', '#db2777'],
    blobPositions: {
      b1: { x: '20%', y: '80%', scale: 1.5 },
      b2: { x: '90%', y: '20%', scale: 1.2 },
      b3: { x: '50%', y: '50%', scale: 1.8 },
    }
  },
  // 4: Taste - Magenta/Pink
  {
    id: 'taste',
    colors: ['#be185d', '#831843', '#f472b6'],
    blobPositions: {
      b1: { x: '10%', y: '40%', scale: 1.6 },
      b2: { x: '90%', y: '90%', scale: 1.3 },
      b3: { x: '60%', y: '10%', scale: 1 },
    }
  },
  // 5: Content - Cinematic Red/Dark
  {
    id: 'content',
    colors: ['#7f1d1d', '#000000', '#ef4444'],
    blobPositions: {
      b1: { x: '10%', y: '20%', scale: 1.4 },
      b2: { x: '70%', y: '80%', scale: 1.3 },
      b3: { x: '90%', y: '10%', scale: 1 },
    }
  },
  // 6: Actor - Gold Spotlight
  {
    id: 'actor',
    colors: ['#b45309', '#000000', '#fbbf24'],
    blobPositions: {
      b1: { x: '50%', y: '50%', scale: 2 }, // Big center spotlight
      b2: { x: '0%', y: '100%', scale: 0.8 },
      b3: { x: '100%', y: '0%', scale: 0.8 },
    }
  },
  // 7: Activity - Midnight Blue
  {
    id: 'activity',
    colors: ['#172554', '#1e3a8a', '#93c5fd'],
    blobPositions: {
      b1: { x: '0%', y: '0%', scale: 1.5 },
      b2: { x: '100%', y: '100%', scale: 1.5 },
      b3: { x: '20%', y: '80%', scale: 0.9 },
    }
  },
  // 8: Achievements - Trophy Gold (NEW)
  {
    id: 'achievements',
    colors: ['#d97706', '#78350f', '#fcd34d'],
    blobPositions: {
      b1: { x: '20%', y: '20%', scale: 1.4 },
      b2: { x: '80%', y: '80%', scale: 1.4 },
      b3: { x: '50%', y: '50%', scale: 1.2 },
    }
  },
  // 9: Persona - Intense Orange
  {
    id: 'persona',
    colors: ['#ea580c', '#431407', '#fdba74'],
    blobPositions: {
      b1: { x: '90%', y: '50%', scale: 1.6 },
      b2: { x: '10%', y: '50%', scale: 1.6 },
      b3: { x: '50%', y: '10%', scale: 1 },
    }
  },
  // 10: Share - Dark/Party
  {
    id: 'share',
    colors: ['#27272a', '#000000', '#a1a1aa'],
    blobPositions: {
      b1: { x: '50%', y: '30%', scale: 1.2 },
      b2: { x: '20%', y: '80%', scale: 1.1 },
      b3: { x: '80%', y: '80%', scale: 1.1 },
    }
  },
];

export const Background: React.FC<{ activeSlide: number }> = ({ activeSlide }) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const theme = THEMES[activeSlide % THEMES.length];

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Normalize -1 to 1
      setMousePos({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-black pointer-events-none">
       {/* Background Base */}
       <div className="absolute inset-0 bg-black" />

       {/* Animated Blobs */}
       <Blob 
         color={theme.colors[0]} 
         position={theme.blobPositions.b1} 
         mousePos={mousePos} 
         parallaxFactor={20}
         delay={0}
       />
       <Blob 
         color={theme.colors[1]} 
         position={theme.blobPositions.b2} 
         mousePos={mousePos} 
         parallaxFactor={-20}
         delay={0.2}
       />
       <Blob 
         color={theme.colors[2]} 
         position={theme.blobPositions.b3} 
         mousePos={mousePos} 
         parallaxFactor={10}
         delay={0.4}
       />

       {/* Grain Texture */}
       <div className="absolute inset-0 opacity-[0.04] mix-blend-overlay" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\' opacity=\'1\'/%3E%3C/svg%3E")' }} />

       {/* Particles */}
       <ParticleSystem color={theme.colors[2]} />
    </div>
  );
};

// Use any type for props just to keep it simple for internal helper
const Blob = ({ color, position, mousePos, parallaxFactor }: any) => {
    return (
        <motion.div
            className="absolute rounded-full mix-blend-screen filter blur-[80px] md:blur-[120px] opacity-40"
            animate={{
                left: position.x,
                top: position.y,
                scale: position.scale,
                backgroundColor: color,
                x: mousePos.x * parallaxFactor,
                y: mousePos.y * parallaxFactor,
            }}
            initial={false}
            transition={{
                duration: 2, // Smooth transition between slides
                ease: "easeInOut",
                // Quick response for mouse
                x: { duration: 0.2, ease: "linear" },
                y: { duration: 0.2, ease: "linear" },
            }}
            style={{
                width: '50vw',
                height: '50vw',
                transform: 'translate(-50%, -50%)', // Center on coordinates
            }}
        />
    )
}

const ParticleSystem = ({ color }: { color: string }) => {
    // Render constant number of particles
    return (
        <div className="absolute inset-0 overflow-hidden">
            {[...Array(15)].map((_, i) => (
                <Particle key={i} color={color} />
            ))}
        </div>
    )
}

const Particle = ({ color }: { color: string }) => {
    const [randomX] = useState(Math.random() * 100);
    const [duration] = useState(10 + Math.random() * 20);
    const [delay] = useState(Math.random() * -20);
    
    return (
        <motion.div 
            className="absolute w-1 h-1 rounded-full bg-white blur-[1px]"
            initial={{ y: '110vh', x: `${randomX}vw`, opacity: 0 }}
            animate={{ 
                y: '-10vh', 
                opacity: [0, 0.6, 0],
                backgroundColor: color
            }}
            transition={{
                duration: duration,
                repeat: Infinity,
                delay: delay,
                ease: "linear",
                backgroundColor: { duration: 2 } // Smooth color change
            }}
        />
    )
}