import { splitRecipesFromText } from '../../src/services/recipePdfImportService';

describe('recipePdfImportService.splitRecipesFromText', () => {
  it('returns a single fallback draft when no clear recipe sections exist', () => {
    const drafts = splitRecipesFromText('Family notes about dinner\nEveryone loved the pie.');
    expect(drafts.length).toBe(1);
    expect(drafts[0]?.title).toContain('Family notes');
    expect(drafts[0]?.ingredients).toContain('Everyone loved the pie');
  });

  it('splits multiple recipes using Ingredients/Instructions headers', () => {
    const text = `
Roasted Turkey
A classic bird
Ingredients
1 turkey
butter
Instructions
Roast until done

Cranberry Relish
Ingredients
cranberries
sugar
orange zest
Directions
Simmer until thick
`.trim();

    const drafts = splitRecipesFromText(text);
    expect(drafts.length).toBeGreaterThanOrEqual(2);
    expect(drafts[0]?.title.toLowerCase()).toContain('turkey');
    expect(drafts[0]?.ingredients.toLowerCase()).toContain('turkey');
    expect(drafts[0]?.instructions.toLowerCase()).toContain('roast');
    expect(drafts.some((d) => d.title.toLowerCase().includes('cranberry'))).toBe(true);
  });

  it('returns empty array for blank text', () => {
    expect(splitRecipesFromText('')).toEqual([]);
    expect(splitRecipesFromText('   \n  ')).toEqual([]);
  });
});
