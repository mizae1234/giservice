import React from 'react';

interface LogoProps {
  layout?: 'horizontal' | 'vertical' | 'icon-only';
  size?: 'sm' | 'md' | 'lg';
  themeColor?: 'light' | 'dark' | 'adaptive';
}

export default function Logo({
  layout = 'horizontal',
  size = 'md',
  themeColor = 'adaptive',
}: LogoProps) {
  // Determine dimensions based on size
  const iconSize = {
    sm: 32,
    md: 48,
    lg: 80,
  }[size];

  const textClass = {
    sm: 'text-sm font-semibold tracking-wider',
    md: 'text-lg font-bold tracking-widest',
    lg: 'text-2xl font-extrabold tracking-widest mt-4',
  }[size];

  // Determine text coloring based on themeColor
  const textClr = {
    light: 'text-gray-800',
    dark: 'text-white',
    adaptive: 'text-gray-800 dark:text-white',
  }[themeColor];

  // SVG representation:
  // Circular arc + inner chevron/stylized 'A'
  const svgIcon = (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="transition-transform duration-300 hover:rotate-12"
    >
      {/* Outer Circle Arc (Open at bottom) */}
      <path
        d="M 23 75 A 40 40 0 1 1 77 75"
        stroke="#6B7280"
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />
      {/* Outer Circle Bottom Segment */}
      <path
        d="M 43 85 A 40 40 0 0 0 57 85"
        stroke="#6B7280"
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />
      {/* Inner Stylized Chevron/A (Turquoise) */}
      <path
        d="M 23 77 L 50 33 L 77 77"
        stroke="#06B6D4"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );

  if (layout === 'icon-only') {
    return svgIcon;
  }

  if (layout === 'vertical') {
    return (
      <div className="flex flex-col items-center justify-center">
        {svgIcon}
        <span className={`${textClass} ${textClr} uppercase text-center font-sans mt-2`}>
          Gold Integrate
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {svgIcon}
      <div className="flex flex-col">
        <span className={`${textClass} ${textClr} uppercase font-sans leading-none tracking-widest font-bold`}>
          Gold Integrate
        </span>
        <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-widest font-semibold mt-1">
          Service Kanban Portal
        </span>
      </div>
    </div>
  );
}
