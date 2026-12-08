import React from 'react';

export type ZippyPose = 'front' | 'left' | 'right' | 'back';

interface ZippyMascotProps {
  pose?: ZippyPose;
  variant?: 'full' | 'bust';
  className?: string;
  alt?: string;
}

const POSE_OFFSET_PERCENT: Record<ZippyPose, number> = {
  front: 12.5,
  left: 37.5,
  right: 62.5,
  back: 87.5,
};

export function ZippyMascot({
  pose = 'front',
  variant = 'full',
  className = '',
  alt = 'Zippy furry orange mascot character',
}: ZippyMascotProps) {
  const offset = POSE_OFFSET_PERCENT[pose];
  const isBust = variant === 'bust';

  return (
    <div
      className={`relative overflow-hidden select-none ${
        isBust ? 'aspect-[4/5]' : 'aspect-[5/11]'
      } ${className}`}
    >
      <img
        src="/assets/aistudio/Zippy_Character_Image_5d3c4f1a.png"
        alt={alt}
        draggable={false}
        style={{
          position: 'absolute',
          left: '50%',
          top: isBust ? '80%' : '50%',
          width: '436%',
          maxWidth: 'none',
          height: 'auto',
          transform: `translate(-${offset}%, -50%)`,
          mixBlendMode: 'multiply',
        }}
        className="pointer-events-none transition-transform duration-300 ease-out"
      />
    </div>
  );
}
