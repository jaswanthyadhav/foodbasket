import React, { useState } from 'react';
import { CATEGORY_IMAGES, HERO_IMAGE } from '../data/seedCatalog';

interface ProductMediaProps {
  src?: string;
  alt: string;
  categoryId?: string;
  className?: string;
  aspectClass?: string;
  fit?: 'cover' | 'contain';
}

const BUNDLED_BY_CATEGORY: Record<string, string> = {
  'cat-fruits-vegetables': CATEGORY_IMAGES.fruitsVegetables,
  'cat-rice-grains': CATEGORY_IMAGES.riceGrains,
  'cat-dairy-bakery': CATEGORY_IMAGES.dairyBakery,
  'cat-cooking-essentials': CATEGORY_IMAGES.cookingEssentials,
  'cat-snacks-beverages': CATEGORY_IMAGES.snacksBeverages,
};

const CATEGORY_PALETTES: Record<
  string,
  { bg: string; stroke: string; accent: string; label: string }
> = {
  'cat-fruits-vegetables': {
    bg: 'bg-[#F0F9FF]',
    stroke: '#0284C7',
    accent: '#BAE6FD',
    label: 'Fresh Produce',
  },
  'cat-rice-grains': {
    bg: 'bg-[#FFF7ED]',
    stroke: '#C2410C',
    accent: '#FED7AA',
    label: 'Grains & Staples',
  },
  'cat-dairy-bakery': {
    bg: 'bg-[#EFF6FF]',
    stroke: '#0284C7',
    accent: '#BFDBFE',
    label: 'Dairy & Bakery',
  },
  'cat-snacks-beverages': {
    bg: 'bg-[#FEF3C7]',
    stroke: '#B45309',
    accent: '#FDE68A',
    label: 'Snacks & Coffee',
  },
  'cat-cooking-essentials': {
    bg: 'bg-[#FFF7ED]',
    stroke: '#EA580C',
    accent: '#FFEDD5',
    label: 'Pantry & Spices',
  },
  'cat-personal-care': {
    bg: 'bg-[#F0F9FF]',
    stroke: '#0284C7',
    accent: '#BAE6FD',
    label: 'Personal Care',
  },
  'cat-household-essentials': {
    bg: 'bg-[#EEF6FD]',
    stroke: '#0369A1',
    accent: '#BAE6FD',
    label: 'Household Care',
  },
  'cat-frozen-foods': {
    bg: 'bg-[#ECFEFF]',
    stroke: '#0E7490',
    accent: '#A5F3FC',
    label: 'Chilled & Frozen',
  },
};

function resolveSafeImageSrc(src: string | undefined, categoryId: string | undefined): string {
  const trimmed = (src || '').trim();
  // Auto-heal stale legacy /src/assets/images/* paths stored in Firestore from earlier sessions
  if (trimmed.startsWith('/src/assets/images/')) {
    if (trimmed.includes('hero_')) return HERO_IMAGE;
    if (trimmed.includes('fruits')) return CATEGORY_IMAGES.fruitsVegetables;
    if (trimmed.includes('rice')) return CATEGORY_IMAGES.riceGrains;
    if (trimmed.includes('dairy')) return CATEGORY_IMAGES.dairyBakery;
    if (trimmed.includes('cooking')) return CATEGORY_IMAGES.cookingEssentials;
    if (trimmed.includes('snacks')) return CATEGORY_IMAGES.snacksBeverages;
    return (categoryId && BUNDLED_BY_CATEGORY[categoryId]) || '';
  }
  if (trimmed.length > 0) return trimmed;
  return (categoryId && BUNDLED_BY_CATEGORY[categoryId]) || '';
}

function renderCategoryGlyph(categoryId: string | undefined, stroke: string, accent: string) {
  switch (categoryId) {
    case 'cat-personal-care':
      return (
        <svg viewBox="0 0 96 96" className="w-20 h-20" fill="none" aria-hidden="true">
          <rect x="28" y="28" width="24" height="46" rx="7" fill="white" stroke={stroke} strokeWidth="2" />
          <rect x="33" y="42" width="14" height="18" rx="3" fill={accent} />
          <path d="M36 28V19H44V28" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M33 19H49" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <rect x="56" y="46" width="18" height="28" rx="6" fill={accent} stroke={stroke} strokeWidth="2" />
          <path d="M62 46V40H68V46" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'cat-household-essentials':
      return (
        <svg viewBox="0 0 96 96" className="w-20 h-20" fill="none" aria-hidden="true">
          <path d="M30 34H58L63 74H25L30 34Z" fill="white" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <rect x="34" y="46" width="20" height="16" rx="4" fill={accent} />
          <path d="M38 34V22H50V34" stroke={stroke} strokeWidth="2" />
          <path d="M50 26H64L67 34" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="44" cy="54" r="4" fill="white" stroke={stroke} strokeWidth="1.75" />
        </svg>
      );
    case 'cat-frozen-foods':
      return (
        <svg viewBox="0 0 96 96" className="w-20 h-20" fill="none" aria-hidden="true">
          <rect x="20" y="24" width="56" height="48" rx="10" fill="white" stroke={stroke} strokeWidth="2" />
          <circle cx="48" cy="48" r="16" fill={accent} />
          <path d="M48 35V61M35 48H61M39 39L57 57M57 39L39 57" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="48" r="4" fill="white" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-16 h-16" fill="none" aria-hidden="true">
          <path d="M18 36H62L56 60H24L18 36Z" fill={accent} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M28 36L36 22M52 36L44 22" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M30 46H50M32 53H48" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
  }
}

export const ProductMedia: React.FC<ProductMediaProps> = ({
  src,
  alt,
  categoryId,
  className = '',
  aspectClass = 'aspect-[4/3]',
  fit = 'cover',
}) => {
  const [failed, setFailed] = useState(false);
  const palette = (categoryId && CATEGORY_PALETTES[categoryId]) || {
    bg: 'bg-[#F0F9FF]',
    stroke: '#0284C7',
    accent: '#BAE6FD',
    label: 'Food Basket',
  };

  const resolvedSrc = resolveSafeImageSrc(src, categoryId);
  const hasValidSrc = Boolean(resolvedSrc && !failed);

  return (
    <div
      className={`relative overflow-hidden ${aspectClass} ${hasValidSrc ? 'bg-white' : palette.bg} flex items-center justify-center ${className}`}
    >
      {hasValidSrc ? (
        <img
          src={resolvedSrc}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full ${fit === 'contain' ? 'object-contain p-2' : 'object-cover'} transition-transform duration-300 ease-out group-hover:scale-[1.04]`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center select-none">
          {renderCategoryGlyph(categoryId, palette.stroke, palette.accent)}
          <span className="mt-1.5 text-xs font-semibold text-[#425466] tracking-tight">
            {palette.label}
          </span>
        </div>
      )}
    </div>
  );
};
