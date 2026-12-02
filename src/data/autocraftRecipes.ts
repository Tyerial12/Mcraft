import { CRAFT_RECIPES, ITEMS, type CraftRecipe } from './catalog.ts';
import { CRAFTING_TABLE_RECIPES } from './minecraftModData.ts';
import type { ResourceItemId } from '../types/game.ts';

function extractPatternInputs(
  pattern: (ResourceItemId | null)[]
): { itemId: ResourceItemId; qty: number }[] {
  const counts = new Map<ResourceItemId, number>();
  for (const slot of pattern) {
    if (!slot) continue;
    counts.set(slot, (counts.get(slot) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([itemId, qty]) => ({ itemId, qty }));
}

function mapTableCategoryToCraftCategory(
  cat: (typeof CRAFTING_TABLE_RECIPES)[number]['category']
): CraftRecipe['category'] {
  switch (cat) {
    case 'machines':
      return 'mekanism';
    case 'logistics':
      return 'ae2';
    case 'armor':
    case 'weapons':
    case 'gear':
      return 'augments';
    case 'food':
    case 'vanilla':
    case 'ex_nihilo':
    default:
      return 'primitive';
  }
}

const recipeMap = new Map<string, CraftRecipe>();
const seenOutputSignatures = new Set<string>();
const unifiedList: CraftRecipe[] = [];

function buildSignature(outputId: ResourceItemId, inputs: { itemId: ResourceItemId; qty: number }[]): string {
  const parts = inputs
    .map((i) => `${i.itemId}:${i.qty}`)
    .sort()
    .join(',');
  return `${outputId}=>${parts}`;
}

for (const rec of CRAFT_RECIPES) {
  if (!rec.inputs || rec.inputs.length === 0) continue;
  recipeMap.set(rec.id, rec);
  seenOutputSignatures.add(buildSignature(rec.outputId, rec.inputs));
  unifiedList.push(rec);
}

for (const tbl of CRAFTING_TABLE_RECIPES) {
  const inputs = extractPatternInputs(tbl.pattern);
  if (inputs.length === 0) continue;
  const converted: CraftRecipe = {
    id: tbl.id,
    name: tbl.name,
    modSuite: ITEMS[tbl.outputId]?.modSuite || 'Workbench',
    category: mapTableCategoryToCraftCategory(tbl.category),
    inputs,
    outputId: tbl.outputId,
    outputQty: tbl.outputQty,
  };
  if (!recipeMap.has(converted.id)) {
    recipeMap.set(converted.id, converted);
  }
  const sig = buildSignature(converted.outputId, converted.inputs);
  if (!seenOutputSignatures.has(sig)) {
    seenOutputSignatures.add(sig);
    unifiedList.push(converted);
  }
}

/**
 * Complete deduplicated catalog of all crafting recipes available for AE2 Pattern Encoding,
 * Molecular Assembler fabrication, and Wireless Crafting Terminal 1-click crafting.
 */
export const ALL_AUTOCRAFT_RECIPES: CraftRecipe[] = unifiedList;

export function findAutocraftRecipe(recipeId: string | null | undefined): CraftRecipe | undefined {
  if (!recipeId) return undefined;
  return recipeMap.get(recipeId);
}

/**
 * Finds the best recipe producing `outputId` for recursive AE2 sub-crafting,
 * prioritizing explicitly encoded AE2 patterns first.
 */
export function findAutocraftRecipeByOutput(
  outputId: ResourceItemId,
  preferredPatternIds?: Set<string>
): CraftRecipe | undefined {
  if (preferredPatternIds && preferredPatternIds.size > 0) {
    for (const patId of preferredPatternIds) {
      const rec = recipeMap.get(patId);
      if (rec && rec.outputId === outputId) {
        return rec;
      }
    }
  }
  return unifiedList.find((r) => r.outputId === outputId);
}
