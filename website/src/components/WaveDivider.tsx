import React from 'react';

interface WaveDividerProps {
  /** Tailwind fill class for the wave matching the NEXT section below (e.g. "fill-[#FAF7EE] dark:fill-[#0F172A]") */
  fillClass: string;
  variant?: 'cloud' | 'scallop' | 'gentle';
  flip?: boolean;
  className?: string;
}

export function WaveDivider({
  fillClass,
  variant = 'cloud',
  flip = false,
  className = '',
}: WaveDividerProps) {
  const paths: Record<NonNullable<WaveDividerProps['variant']>, string> = {
    cloud:
      'M0,48 C60,12 120,12 180,42 C240,72 300,14 360,36 C420,58 480,10 540,38 C600,66 660,16 720,40 C780,64 840,14 900,38 C960,62 1020,12 1080,40 C1140,68 1200,18 1260,42 C1320,66 1380,22 1440,48 L1440,96 L0,96 Z',
    scallop:
      'M0,52 Q45,10 90,52 T180,52 T270,52 T360,52 T450,52 T540,52 T630,52 T720,52 T810,52 T900,52 T990,52 T1080,52 T1170,52 T1260,52 T1350,52 T1440,52 L1440,96 L0,96 Z',
    gentle:
      'M0,56 C240,16 480,82 720,44 C960,6 1200,74 1440,34 L1440,96 L0,96 Z',
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden leading-none ${
        flip ? 'rotate-180' : ''
      } ${className}`}
    >
      <svg
        viewBox="0 0 1440 96"
        preserveAspectRatio="none"
        className={`block h-8 w-full sm:h-12 lg:h-14 transition-colors duration-300 ${fillClass}`}
      >
        <path d={paths[variant]} />
      </svg>
    </div>
  );
}
