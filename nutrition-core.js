'use strict';

// Pure calculations shared by Electron's main process and the renderer.
const MacroNutrition = (() => {
  const macroCalories = (n) => (Number(n.p) || 0) * 4 + (Number(n.c) || 0) * 4 + (Number(n.f) || 0) * 9;

  function resolveEnergy(reported, nutrients) {
    const fromMacros = macroCalories(nutrients);
    const usable = Number.isFinite(reported) && reported >= 0 && (reported > 0 || fromMacros === 0);
    if (!usable) return { kcal: Math.round(fromMacros * 100) / 100, estimated: fromMacros > 0, inconsistent: false };
    return {
      kcal: reported,
      estimated: false,
      inconsistent: fromMacros > 0 && Math.abs(reported - fromMacros) > Math.max(25, reported * 0.2),
    };
  }

  function massInGrams(quantity, unit) {
    const n = Number(quantity);
    if (!Number.isFinite(n) || n <= 0) return null;
    const u = String(unit || '').trim().toLowerCase();
    if (['g', 'grm', 'gram', 'grams'].includes(u)) return n;
    if (['oz', 'ounce', 'ounces'].includes(u)) return n * 28.349523125;
    return null;
  }

  function validGtin(value) {
    const code = String(value || '');
    if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return false;
    let sum = 0;
    for (let i = code.length - 2, weight = 3; i >= 0; i--, weight = weight === 3 ? 1 : 3) sum += Number(code[i]) * weight;
    return (10 - (sum % 10)) % 10 === Number(code.at(-1));
  }

  // A UPC-A can be represented as EAN-13 with one leading zero, or GTIN-14
  // with two. GTIN-8 is kept distinct from those product identifiers.
  function sameGtin(a, b) {
    a = String(a || ''); b = String(b || '');
    if (!validGtin(a) || !validGtin(b)) return false;
    if (a === b) return true;
    const forms = (code) => code.length === 12 ? [code, `0${code}`, `00${code}`]
      : code.length === 13 ? [code, `0${code}`] : [code];
    return forms(a).some((x) => forms(b).includes(x));
  }

  return { macroCalories, resolveEnergy, massInGrams, validGtin, sameGtin };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MacroNutrition;
if (typeof window !== 'undefined') window.MacroNutrition = MacroNutrition;
