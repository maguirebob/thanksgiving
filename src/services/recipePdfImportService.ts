export interface RecipeDraft {
  title: string;
  description: string | null;
  ingredients: string;
  instructions: string;
  category: string | null;
  prep_time: number | null;
  cook_time: number | null;
  servings: number | null;
  difficulty_level: string | null;
}

const SECTION_HEADERS = /^(ingredients?|instructions?|directions?|method|preparation|steps)\s*:?\s*$/i;
const INGREDIENTS_HEADER = /^ingredients?\s*:?\s*$/i;
const INSTRUCTIONS_HEADER = /^(instructions?|directions?|method|preparation|steps)\s*:?\s*$/i;

/**
 * Extract text from a PDF buffer using pdf-parse v2.
 */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  // pdf-parse v2 exports PDFParse class (CJS require)
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PDFParse } = require('pdf-parse') as {
    PDFParse: new (options: { data: Uint8Array }) => {
      getText: () => Promise<{ text: string }>;
      destroy?: () => Promise<void>;
    };
  };

  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return (result.text || '').replace(/\r\n/g, '\n').trim();
  } finally {
    if (typeof parser.destroy === 'function') {
      await parser.destroy();
    }
  }
}

/**
 * Split extracted PDF text into recipe drafts using heuristic heading detection.
 * Falls back to a single draft containing the full text when confidence is low.
 */
export function splitRecipesFromText(text: string): RecipeDraft[] {
  const normalized = text.replace(/\n{3,}/g, '\n\n').trim();
  if (!normalized) {
    return [];
  }

  const blocks = splitIntoRecipeBlocks(normalized);
  if (blocks.length <= 1) {
    return [toSingleDraft(normalized)];
  }

  const drafts = blocks
    .map((block) => parseRecipeBlock(block))
    .filter((draft): draft is RecipeDraft => draft !== null && draft.title.trim().length > 0);

  if (drafts.length === 0) {
    return [toSingleDraft(normalized)];
  }

  return drafts;
}

function toSingleDraft(text: string): RecipeDraft {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const title = lines[0]?.slice(0, 120) || 'Imported Recipes';
  return {
    title,
    description: null,
    ingredients: text,
    instructions: 'Review and split this imported text into individual recipes.',
    category: null,
    prep_time: null,
    cook_time: null,
    servings: null,
    difficulty_level: null
  };
}

/**
 * Split on title-like lines that appear before an Ingredients/Instructions section.
 */
function splitIntoRecipeBlocks(text: string): string[] {
  const lines = text.split('\n');
  const startIndexes: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim() || '';
    if (!line || SECTION_HEADERS.test(line)) {
      continue;
    }

    // Skip body lines that immediately follow an Instructions/Directions header
    let prevNonEmpty = '';
    for (let p = i - 1; p >= 0; p--) {
      const prev = lines[p]?.trim() || '';
      if (prev) {
        prevNonEmpty = prev;
        break;
      }
    }
    if (INSTRUCTIONS_HEADER.test(prevNonEmpty)) {
      continue;
    }

    // Recipe starts are titles that are soon followed by an Ingredients section
    let foundIngredients = false;
    let nonEmptySeen = 0;
    for (let j = i + 1; j < lines.length && nonEmptySeen < 10; j++) {
      const next = lines[j]?.trim() || '';
      if (!next) {
        continue;
      }
      nonEmptySeen++;
      if (INGREDIENTS_HEADER.test(next)) {
        foundIngredients = true;
        break;
      }
      // Instructions/Directions before Ingredients => not a recipe title start
      if (INSTRUCTIONS_HEADER.test(next)) {
        break;
      }
    }

    if (foundIngredients && looksLikeTitle(line)) {
      // Prefer the earliest title before a given Ingredients block
      const last = startIndexes[startIndexes.length - 1];
      if (last === undefined || i - last > 1) {
        startIndexes.push(i);
      }
    }
  }

  // If multiple candidate starts share the same upcoming Ingredients header,
  // keep only the first title in that cluster (drop description-like false starts)
  if (startIndexes.length > 1) {
    const findIngredientsAt = (from: number): number => {
      for (let j = from + 1; j < lines.length; j++) {
        const next = lines[j]?.trim() || '';
        if (INGREDIENTS_HEADER.test(next)) {
          return j;
        }
      }
      return -1;
    };

    const filtered: number[] = [];
    for (const idx of startIndexes) {
      const ingredientsAt = findIngredientsAt(idx);
      const prev = filtered[filtered.length - 1];
      if (prev !== undefined && ingredientsAt >= 0 && findIngredientsAt(prev) === ingredientsAt) {
        continue;
      }
      filtered.push(idx);
    }
    if (filtered.length >= 1) {
      startIndexes.length = 0;
      startIndexes.push(...filtered);
    }
  }

  if (startIndexes.length < 2) {
    return [text];
  }

  const blocks: string[] = [];
  for (let i = 0; i < startIndexes.length; i++) {
    const start = startIndexes[i]!;
    const end = i + 1 < startIndexes.length ? startIndexes[i + 1]! : lines.length;
    blocks.push(lines.slice(start, end).join('\n').trim());
  }
  return blocks.filter(Boolean);
}

function looksLikeTitle(line: string): boolean {
  if (line.length < 3 || line.length > 80) {
    return false;
  }
  if (SECTION_HEADERS.test(line)) {
    return false;
  }
  // Prefer lines without trailing sentence punctuation and not looking like bullet quantities
  if (/^[•\-\*\d]/.test(line)) {
    return false;
  }
  if (/[.!?]$/.test(line) && line.split(' ').length > 8) {
    return false;
  }
  // Ingredient-like single tokens (e.g. "butter", "sugar") are not titles
  const words = line.split(/\s+/).filter(Boolean);
  if (words.length === 1 && line === line.toLowerCase()) {
    return false;
  }
  // Titles usually start with a capital letter
  if (!/^[A-Z]/.test(line)) {
    return false;
  }
  return true;
}

function parseRecipeBlock(block: string): RecipeDraft | null {
  const lines = block.split('\n').map((l) => l.trim());
  const nonEmpty = lines.filter(Boolean);
  if (nonEmpty.length === 0) {
    return null;
  }

  const title = nonEmpty[0] || 'Untitled Recipe';
  let ingredientsStart = -1;
  let instructionsStart = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] || '';
    if (ingredientsStart < 0 && INGREDIENTS_HEADER.test(line)) {
      ingredientsStart = i;
    } else if (instructionsStart < 0 && INSTRUCTIONS_HEADER.test(line)) {
      instructionsStart = i;
    }
  }

  let description: string | null = null;
  let ingredients = '';
  let instructions = '';

  if (ingredientsStart >= 0 && instructionsStart >= 0) {
    const firstSection = Math.min(ingredientsStart, instructionsStart);
    const descLines = lines.slice(1, firstSection).filter(Boolean);
    description = descLines.length ? descLines.join('\n') : null;

    if (ingredientsStart < instructionsStart) {
      ingredients = lines.slice(ingredientsStart + 1, instructionsStart).filter(Boolean).join('\n');
      instructions = lines.slice(instructionsStart + 1).filter(Boolean).join('\n');
    } else {
      instructions = lines.slice(instructionsStart + 1, ingredientsStart).filter(Boolean).join('\n');
      ingredients = lines.slice(ingredientsStart + 1).filter(Boolean).join('\n');
    }
  } else if (ingredientsStart >= 0) {
    description = lines.slice(1, ingredientsStart).filter(Boolean).join('\n') || null;
    ingredients = lines.slice(ingredientsStart + 1).filter(Boolean).join('\n');
    instructions = 'See imported text for details.';
  } else if (instructionsStart >= 0) {
    description = lines.slice(1, instructionsStart).filter(Boolean).join('\n') || null;
    instructions = lines.slice(instructionsStart + 1).filter(Boolean).join('\n');
    ingredients = 'See imported text for details.';
  } else {
    // No clear sections — put remaining body in ingredients for manual cleanup
    const body = lines.slice(1).filter(Boolean).join('\n');
    ingredients = body || 'Review imported recipe text.';
    instructions = 'Review and complete instructions.';
  }

  return {
    title: title.slice(0, 255),
    description,
    ingredients: ingredients || 'Review imported recipe text.',
    instructions: instructions || 'Review and complete instructions.',
    category: null,
    prep_time: null,
    cook_time: null,
    servings: null,
    difficulty_level: null
  };
}

export async function buildRecipeDraftsFromPdfBuffer(buffer: Buffer): Promise<{
  textLength: number;
  drafts: RecipeDraft[];
}> {
  const text = await extractPdfText(buffer);
  const drafts = splitRecipesFromText(text);
  return { textLength: text.length, drafts };
}
