export type Recipe = {
  name: string;
  code: string;
};

const recipes = new Map<string, Recipe>();

export function putRecipe(name: string, code: string): Recipe {
  const recipe = { name, code };
  recipes.set(name, recipe);
  return recipe;
}

export function getRecipe(name: string): Recipe | null {
  return recipes.get(name) ?? null;
}

export function hasRecipe(name: string): boolean {
  return recipes.has(name);
}

export function resetPantry(): void {
  recipes.clear();
}
