import React, { createContext, useContext, ReactNode } from 'react';
import { ImageSize, ModelType } from '../types';

interface PricingContextType {
  getCost: (model: ModelType, size: ImageSize) => number;
  exchangeRatePln: number;
  costStandard: number;
  costMapPro: Record<ImageSize, number>;
  costMapNano3: Record<ImageSize, number>;
}

const PricingContext = createContext<PricingContextType | undefined>(undefined);

const COST_MAP_PRO: Record<ImageSize, number> = {
  '1K': 0.134,
  '2K': 0.134,
  '4K': 0.24,
};

const COST_MAP_NANO_3: Record<ImageSize, number> = {
  '1K': 0.067,
  '2K': 0.101,
  '4K': 0.151,
};

const COST_STANDARD = 0.02;
const EXCHANGE_RATE_PLN = 3.66;

export const PricingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const getCost = (model: ModelType, size: ImageSize): number => {
    if (model === 'standard') return COST_STANDARD;
    if (model === 'pro') return COST_MAP_PRO[size] ?? COST_MAP_PRO['1K'];
    if (model === 'nano-banana-3') return COST_MAP_NANO_3[size] ?? COST_MAP_NANO_3['1K'];
    return 0;
  };

  const value = {
    getCost,
    exchangeRatePln: EXCHANGE_RATE_PLN,
    costStandard: COST_STANDARD,
    costMapPro: COST_MAP_PRO,
    costMapNano3: COST_MAP_NANO_3,
  };

  return (
    <PricingContext.Provider value={value}>
      {children}
    </PricingContext.Provider>
  );
};

export const usePricing = () => {
  const context = useContext(PricingContext);
  if (!context) throw new Error('usePricing must be used within a PricingProvider');
  return context;
};
