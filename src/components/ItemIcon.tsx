import React from 'react';
import { ITEMS } from '../data/catalog';
import type { ResourceItemId } from '../types/game';

interface ItemIconProps {
  itemId: ResourceItemId;
  size?: number;
  className?: string;
}

/**
 * Classic Modded Minecraft 2D pixel-styled item & block icon swatch.
 * Renders a crisp beveled cube/plate using the item's catalog colors & short glyph.
 */
export const ItemIcon: React.FC<ItemIconProps> = ({
  itemId,
  size = 24,
  className = '',
}) => {
  const meta = ITEMS[itemId];
  const baseColor = meta?.color || '#64748b';
  const accentColor = meta?.accentColor || '#cbd5e1';
  const category: string = meta?.category || 'resource';
  const label = (meta?.shortName || meta?.name || String(itemId))
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 2)
    .toUpperCase();

  const fontSize = Math.max(8, Math.round(size * 0.36));

  return (
    <span
      title={meta?.name || String(itemId)}
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: baseColor,
        border: '1px solid rgba(0,0,0,0.75)',
        boxShadow:
          'inset 1px 1px 0 rgba(255,255,255,0.45), inset -1px -1px 0 rgba(0,0,0,0.45)',
      }}
    >
      {/* Accent bevel stripe or machine core */}
      {category === 'machine' ? (
        <span
          className="absolute inset-[22%] border border-black/50"
          style={{ backgroundColor: accentColor }}
        />
      ) : category === 'tool' || category === 'utility' ? (
        <span
          className="absolute top-[12%] right-[12%] w-[45%] h-[45%] border border-black/40"
          style={{ backgroundColor: accentColor }}
        />
      ) : (
        <span
          className="absolute bottom-0 right-0 w-[42%] h-[42%]"
          style={{ backgroundColor: accentColor, opacity: 0.72 }}
        />
      )}
      {size >= 16 && (
        <span
          className="relative z-10 font-mono font-bold leading-none text-white"
          style={{
            fontSize,
            textShadow: '1px 1px 0 #000, -1px -1px 0 rgba(0,0,0,0.75)',
          }}
        >
          {label}
        </span>
      )}
    </span>
  );
};
