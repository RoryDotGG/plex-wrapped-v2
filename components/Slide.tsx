import React, { ReactNode } from 'react';
import { motion, Variants } from 'framer-motion';

interface SlideProps {
  children: ReactNode;
  isActive: boolean;
  className?: string;
}

const contentVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 20, filter: 'blur(10px)' },
  visible: { 
    opacity: 1, 
    scale: 1, 
    y: 0,
    filter: 'blur(0px)',
    transition: { 
      duration: 0.8, 
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.1
    } 
  }
};

export const Slide: React.FC<SlideProps> = ({ children, isActive, className = "" }) => {
  return (
    <div className={`h-[100dvh] w-full flex flex-col items-center justify-center relative overflow-hidden ${className}`}>
      <motion.div 
        className="w-full h-full flex flex-col items-center justify-center p-6 max-w-4xl mx-auto z-10"
        initial="hidden"
        animate={isActive ? "visible" : "hidden"}
        variants={contentVariants}
      >
        {children}
      </motion.div>
    </div>
  );
};