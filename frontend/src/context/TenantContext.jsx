import { createContext, useContext, useState, useCallback } from 'react';

const TenantContext = createContext(null);

// Generate a full shade palette from a single hex color using HSL manipulation
function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; }
  else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function generatePalette(hex) {
  const [h, s] = hexToHsl(hex);
  return {
    50: hslToHex(h, Math.min(s + 10, 100), 97),
    100: hslToHex(h, Math.min(s + 5, 100), 93),
    200: hslToHex(h, s, 85),
    300: hslToHex(h, s, 73),
    400: hslToHex(h, s, 60),
    500: hslToHex(h, s, 45),
    600: hslToHex(h, s, 37),
    700: hslToHex(h, s, 30),
    800: hslToHex(h, s, 23),
    900: hslToHex(h, s, 17),
  };
}

function applyPalette(palette) {
  const root = document.documentElement;
  Object.entries(palette).forEach(([shade, color]) => {
    root.style.setProperty(`--color-primary-${shade}`, color);
  });
}

export function TenantProvider({ children }) {
  const [tenant, setTenantState] = useState(null);

  const setTenant = useCallback((tenantData) => {
    setTenantState(tenantData);
    if (tenantData?.primary_color) {
      applyPalette(generatePalette(tenantData.primary_color));
    }
  }, []);

  const clearTenant = useCallback(() => {
    setTenantState(null);
    // Reset to default green
    applyPalette(generatePalette('#22c55e'));
  }, []);

  return (
    <TenantContext.Provider value={{ tenant, setTenant, clearTenant }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (!context) throw new Error('useTenant must be used within TenantProvider');
  return context;
}
