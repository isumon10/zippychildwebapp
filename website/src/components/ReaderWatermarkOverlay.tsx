import React, { useMemo } from 'react';
import { STORY_PAGE_HEIGHT } from '../utils/pdfReader';

// Middle 574px vertical band centered inside the 1014px canvas height:
// Top offset = (1014 - 574) / 2 = 220px; Bottom boundary = 220 + 574 = 794px.
const WATERMARK_BAND_TOP_PX = 220;
const WATERMARK_BAND_HEIGHT_PX = 574;
const WATERMARK_BAND_TOP_PCT = (WATERMARK_BAND_TOP_PX / STORY_PAGE_HEIGHT) * 100;
const WATERMARK_BAND_HEIGHT_PCT = (WATERMARK_BAND_HEIGHT_PX / STORY_PAGE_HEIGHT) * 100;

interface ReaderWatermarkOverlayProps {
  text: string;
  triggerKey: string | number;
}

export function ReaderWatermarkOverlay({ text, triggerKey }: ReaderWatermarkOverlayProps) {
  const position = useMemo(() => {
    // 4%–96% paired with translate(-xPct%, -yPct%) keeps text safely inside the 1500px width
    // without ever clipping past the left or right edge, and inside y=220..794 vertically.
    const xPct = 4 + Math.random() * 92;
    const yPct = 2 + Math.random() * 96;
    return { xPct, yPct };
  }, [triggerKey, text]);

  return (
    <div
      aria-hidden="true"
      onContextMenu={(e) => e.preventDefault()}
      className="pointer-events-none select-none absolute inset-x-0 z-10 overflow-hidden"
      style={{
        top: `${WATERMARK_BAND_TOP_PCT}%`,
        height: `${WATERMARK_BAND_HEIGHT_PCT}%`,
      }}
    >
      <span
        className="pointer-events-none select-none absolute max-w-[90%] truncate whitespace-nowrap font-sans font-semibold tracking-wide"
        style={{
          left: `${position.xPct}%`,
          top: `${position.yPct}%`,
          transform: `translate(-${position.xPct}%, -${position.yPct}%)`,
          color: '#FFFFFF',
          opacity: 0.4,
          fontSize: 'clamp(10px, 1.5cqw, 24px)',
          lineHeight: 1.2,
        }}
      >
        {text}
      </span>
    </div>
  );
}
