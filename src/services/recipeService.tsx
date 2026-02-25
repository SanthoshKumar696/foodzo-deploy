// src/services/recipeService.tsx
import { menuApi, inventoryApi } from "../api/api";

// ============ INTERFACES ============
export interface Ingredient {
  id: string;
  name: string;
  quantity: string;
  unit: string;
  recipeId: string;
  menuItemId?: string;
  recipeIngredientId?: number;
  companyId?: number;
  ingredientId?: number;
  isOptional?: boolean;
  ingredientName?: string;
}

export interface IngredientFromAPI {
  ingredientId: number;
  name: string;
  quantity: number;
  unit: string;
  // Add any other fields the API returns
}

export interface RecipeIngredient {
  recipeIngredientId: number;
  companyId: number;
  menuItemId: number;
  ingredientId: number;
  quantity: number;
  unit: string;
  isOptional: boolean;
  preparationNote: string;
  ingredientName: string;
}

export interface Recipe {
  id: string;
  name: string;
  category: string;
  description: string;
  prepTime: number;
  servings: number;
  ingredients: Ingredient[];
  isActive: boolean;
  image?: string;
  menuItemId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface RecipeCategory {
  id: string;
  name: string;
  description: string;
  displayOrder?: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  type: "veg" | "non-veg" | "vegan";
  available: boolean;
  preparationTime?: number;
  image?: string;
  spiceLevelId?: string;
  containsGluten?: boolean;
  containsDairy?: boolean;
  containsNuts?: boolean;
  isPopular?: boolean;
  isChefSpecial?: boolean;
  isActive?: boolean;
  branchId?: number;
  companyId?: number;
  stationId?: number;
  stationName?: string;
  createdAt?: string;
  updatedAt?: string;
  imageBase64?: string;
  isVegetarian?: number;
  isSpicy?: boolean;
  restaurantId?: number;
  customizationGroups?: any[];
}

// Interface for available ingredients from API
export interface AvailableIngredient {
  ingredientId: number;
  companyId: number;
  name: string;
  unit: string;
  currentStock: number;
  minimumStock: number;
  maximumStock: number | null;
  costPerUnit: number;
  expiryDate: string | null;
  supplierId: number | null;
  isLowStockNotified: boolean;
  createdAt: string;
  updatedAt: string;
  subcatId: number;
}

// ============ HELPER FUNCTIONS ============
const handleApiResponse = (data: any): any => {
  if (data && data.$values) {
    return data.$values;
  } else if (data?.Data) {
    return data.Data;
  } else if (Array.isArray(data)) {
    return data;
  }
  return data || [];
};

// ============ RECIPE INGREDIENT FUNCTIONS ============

// Get all recipe ingredients for a menu item
export const getRecipeIngredientsByMenuItem = async (
  menuItemId: string
): Promise<RecipeIngredient[]> => {
  try {
    console.log(`🍽️ Fetching recipe ingredients for menu item: ${menuItemId}`);

    const response = await inventoryApi.get(
      `/RecipeIngredient/menu-item/${menuItemId}`
    );

    let data = handleApiResponse(response.data);

    if (!Array.isArray(data)) {
      console.warn("⚠ API returned non-array data, normalizing...");
      data = data?.$values || [];
    }

    console.log("✅ Recipe ingredients fetched:", data.length);

    return data.map((item: any) => ({
      recipeIngredientId: item.recipeIngredientId || 0,
      companyId: item.companyId || 1,
      menuItemId: item.menuItemId || parseInt(menuItemId),
      ingredientId: item.ingredientId || 0,
      quantity: item.quantity || 0,
      unit: item.unit || "g",
      isOptional: item.isOptional || false,
      preparationNote: item.preparationNote || "",
      ingredientName: item.ingredientName || "",
    }));
  } catch (error: any) {
    console.error("❌ Failed to fetch recipe ingredients:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    return [];
  }
};

// Get recipe ingredient by ID
export const getRecipeIngredientById = async (
  id: number
): Promise<RecipeIngredient | null> => {
  try {
    const response = await inventoryApi.get(`/RecipeIngredient/${id}`);
    const data = response.data;

    return {
      recipeIngredientId: data.recipeIngredientId || id,
      companyId: data.companyId || 1,
      menuItemId: data.menuItemId || 0,
      ingredientId: data.ingredientId || 0,
      quantity: data.quantity || 0,
      unit: data.unit || "g",
      isOptional: data.isOptional || false,
      preparationNote: data.preparationNote || "",
      ingredientName: data.ingredientName || "",
    };
  } catch (error: any) {
    console.error(`❌ Failed to fetch recipe ingredient ${id}:`, error);
    return null;
  }
};


// Update the getIngredientsByRecipeMenuItem function
export const getIngredientsByRecipeMenuItem = async (
  menuItemId: string
): Promise<IngredientFromAPI[]> => {
  try {
    console.log(`🔍 Fetching ingredients for recipe menu item: ${menuItemId}`);

    const response = await inventoryApi.get(
      `/Ingredient/recipe/menuitem/${menuItemId}`
    );
    
    console.log("✅ Raw API response:", response.data);

    // The response structure is: { menuItemName: "...", ingredients: { $values: [...] } }
    let data = response.data;
    
    // Extract ingredients from the nested structure
    let ingredientsArray: any[] = [];
    
    if (data && data.ingredients) {
      // Check if ingredients has $values array
      if (data.ingredients.$values && Array.isArray(data.ingredients.$values)) {
        ingredientsArray = data.ingredients.$values;
      } else if (Array.isArray(data.ingredients)) {
        ingredientsArray = data.ingredients;
      }
    } else if (Array.isArray(data)) {
      // Direct array response (fallback)
      ingredientsArray = data;
    }
    
    console.log("✅ Extracted ingredients array:", ingredientsArray);
    console.log("✅ Number of ingredients found:", ingredientsArray.length);

    // Map the data to our interface
    return ingredientsArray.map((item: any) => {
      console.log("🔍 Mapping ingredient item:", item);
      
      return {
        ingredientId: item.ingredientId || 0,
        name: item.name || "Unknown Ingredient",
        quantity: item.quantity || 0,
        unit: item.unit || "g",
      };
    });
  } catch (error: any) {
    console.error("❌ Failed to fetch ingredients from recipe:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    return [];
  }
};

// Create new recipe ingredient
export const createRecipeIngredient = async (
  ingredientData: Omit<RecipeIngredient, "recipeIngredientId">
): Promise<RecipeIngredient> => {
  try {
    console.log(
      "➕ Creating recipe ingredient:",
      ingredientData.ingredientName
    );

    const payload = {
      recipeIngredientId: 0,
      companyId: ingredientData.companyId || 1,
      menuItemId: ingredientData.menuItemId,
      ingredientId: ingredientData.ingredientId || 0,
      quantity: ingredientData.quantity || 0,
      unit: ingredientData.unit || "g",
      isOptional: ingredientData.isOptional || false,
      preparationNote: ingredientData.preparationNote || "",
      ingredientName: ingredientData.ingredientName || "",
    };

    const response = await inventoryApi.post("/RecipeIngredient", payload);
    const savedIngredient = response.data;

    console.log("✅ Recipe ingredient created successfully:", savedIngredient);

    return {
      recipeIngredientId: savedIngredient.recipeIngredientId || 0,
      companyId: savedIngredient.companyId || ingredientData.companyId || 1,
      menuItemId: savedIngredient.menuItemId || ingredientData.menuItemId,
      ingredientId:
        savedIngredient.ingredientId || ingredientData.ingredientId || 0,
      quantity: savedIngredient.quantity || ingredientData.quantity || 0,
      unit: savedIngredient.unit || ingredientData.unit || "g",
      isOptional:
        savedIngredient.isOptional || ingredientData.isOptional || false,
      preparationNote:
        savedIngredient.preparationNote || ingredientData.preparationNote || "",
      ingredientName:
        savedIngredient.ingredientName || ingredientData.ingredientName || "",
    };
  } catch (error: any) {
    console.error("❌ Failed to create recipe ingredient:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(`Failed to create recipe ingredient: ${error.message}`);
  }
};

// Update existing recipe ingredient
export const updateRecipeIngredient = async (
  id: number,
  ingredientData: Partial<RecipeIngredient>
): Promise<RecipeIngredient> => {
  try {
    console.log("✏️ Updating recipe ingredient:", id);

    const payload = {
      recipeIngredientId: id,
      companyId: ingredientData.companyId || 1,
      menuItemId: ingredientData.menuItemId,
      ingredientId: ingredientData.ingredientId,
      quantity: ingredientData.quantity,
      unit: ingredientData.unit,
      isOptional: ingredientData.isOptional,
      preparationNote: ingredientData.preparationNote,
      ingredientName: ingredientData.ingredientName,
    };

    const response = await inventoryApi.put(`/RecipeIngredient/${id}`, payload);
    const updatedIngredient = response.data;

    return {
      recipeIngredientId: updatedIngredient.recipeIngredientId || id,
      companyId: updatedIngredient.companyId || ingredientData.companyId || 1,
      menuItemId: updatedIngredient.menuItemId || ingredientData.menuItemId,
      ingredientId:
        updatedIngredient.ingredientId || ingredientData.ingredientId,
      quantity: updatedIngredient.quantity || ingredientData.quantity,
      unit: updatedIngredient.unit || ingredientData.unit,
      isOptional: updatedIngredient.isOptional || ingredientData.isOptional,
      preparationNote:
        updatedIngredient.preparationNote || ingredientData.preparationNote,
      ingredientName:
        updatedIngredient.ingredientName || ingredientData.ingredientName,
    };
  } catch (error: any) {
    console.error(`❌ Failed to update recipe ingredient ${id}:`, {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(`Failed to update recipe ingredient: ${error.message}`);
  }
};

// Delete recipe ingredient
export const deleteRecipeIngredient = async (id: number): Promise<void> => {
  try {
    console.log("🗑️ Deleting recipe ingredient:", id);
    await inventoryApi.delete(`/RecipeIngredient/${id}`);
    console.log("✅ Recipe ingredient deleted successfully:", id);
  } catch (error: any) {
    console.error(`❌ Failed to delete recipe ingredient ${id}:`, {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(`Failed to delete recipe ingredient: ${error.message}`);
  }
};

// Bulk create recipe ingredients
export const createRecipeIngredientsBulk = async (
  ingredients: Omit<RecipeIngredient, "recipeIngredientId">[]
): Promise<RecipeIngredient[]> => {
  try {
    console.log("➕ Creating bulk recipe ingredients:", ingredients.length);

    const promises = ingredients.map((ingredient) =>
      createRecipeIngredient(ingredient)
    );

    const results = await Promise.all(promises);
    console.log(
      "✅ Bulk recipe ingredients created successfully:",
      results.length
    );

    return results;
  } catch (error: any) {
    console.error("❌ Failed to create bulk recipe ingredients:", error);
    throw new Error(
      `Failed to create bulk recipe ingredients: ${error.message}`
    );
  }
};

// Get available ingredients from API
// Update the getAvailableIngredients function in recipeService.tsx:

// Get available ingredients from API with optional search parameter
export const getAvailableIngredients = async (params?: {
  search?: string;
}): Promise<AvailableIngredient[]> => {
  try {
    console.log("🔍 Fetching available ingredients from API...");

    // Use inventoryApi instead of fetch to maintain consistency
    const response = await inventoryApi.get("/Ingredient");
    const data = response.data;

    // Extract ingredients from the response structure
    let ingredients: any[] = [];
    if (data && data.$values) {
      ingredients = data.$values;
    } else if (Array.isArray(data)) {
      ingredients = data;
    }

    console.log("✅ Available ingredients fetched:", ingredients.length || 0);

    // Map to AvailableIngredient interface
    const availableIngredients = ingredients.map((ing: any) => ({
      ingredientId: ing.ingredientId || ing.id || 0,
      companyId: ing.companyId || 1,
      name: ing.name || "",
      unit: ing.unit || "g",
      currentStock: ing.currentStock || ing.quantity || 0,
      minimumStock: ing.minimumStock || 0,
      maximumStock: ing.maximumStock || null,
      costPerUnit: ing.costPerUnit || 0,
      expiryDate: ing.expiryDate || null,
      supplierId: ing.supplierId || null,
      isLowStockNotified: ing.isLowStockNotified || false,
      createdAt: ing.createdAt || new Date().toISOString(),
      updatedAt: ing.updatedAt || new Date().toISOString(),
      subcatId: ing.subcatId || 0,
    }));

    // Apply search filter if provided
    if (params?.search) {
      const searchTerm = params.search.toLowerCase();
      return availableIngredients.filter(
        (ingredient) =>
          ingredient.name.toLowerCase().includes(searchTerm) ||
          ingredient.unit.toLowerCase().includes(searchTerm) ||
          (ingredient.ingredientId?.toString() || "").includes(searchTerm)
      );
    }

    return availableIngredients;
  } catch (error: any) {
    console.error("Error fetching available ingredients:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(`Failed to fetch available ingredients: ${error.message}`);
  }
};

// ============ MENU API FUNCTIONS (Using menuApi) ============

// Get all menu items from /MenuItem/available
export const getAllMenuItems = async (): Promise<MenuItem[]> => {
  try {
    console.log("🍽 Fetching menu items from /MenuItem/available");

    const response = await menuApi.get("/MenuItem/available");

    let data = handleApiResponse(response.data);

    if (!Array.isArray(data)) {
      console.warn("⚠ API returned non-array data, normalizing...");
      data = data?.$values || [];
    }

    console.log("✅ Menu items fetched:", data.length);

    return data.map((item: any) => ({
      id: (item.itemId || item.id)?.toString() ?? "",
      name: item.name ?? "",
      description: item.description ?? "",
      price: Number(item.price) ?? 0,
      category: item.categoryName || item.category || "",
      type:
        (item.type as "veg" | "non-veg" | "vegan") ||
        (item.isVegetarian === 1 ? "veg" : "non-veg"),
      available:
        item.available !== undefined ? item.available : item.isAvailable === 1,
      preparationTime: item.preparationTime,
      image: item.imagePath || item.image || "",
      isActive: item.isActive === 1,
    }));
  } catch (error: any) {
    console.error("❌ Failed to fetch menu items:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    return [];
  }
};

// Get all menu categories
export const getAllMenuCategories = async (): Promise<any[]> => {
  try {
    console.log("📁 Fetching menu categories");
    const response = await menuApi.get("/MenuItem/GetAllCategories");
    const data = handleApiResponse(response.data);

    if (!Array.isArray(data)) return [];

    return data.map((category: any) => ({
      id: category.categoryId || category.id || 0,
      categoryId: category.categoryId || category.id,
      name: category.name || "",
      description: category.description || "",
      displayOrder: category.displayOrder || 0,
      isActive:
        category.isActive !== undefined ? category.isActive === 1 : true,
    }));
  } catch (error) {
    console.error("❌ Failed to fetch menu categories:", error);
    return [];
  }
};

// Create menu item
export const createMenuItem = async (
  item: Omit<MenuItem, "id">
): Promise<MenuItem> => {
  try {
    const payload = {
      name: item.name,
      description: item.description || "",
      price: item.price,
      categoryName: item.category,
      type: item.type,
      available: item.available ? 1 : 0,
      preparationTime: item.preparationTime,
      image: item.image || "",
      spiceLevelId: item.spiceLevelId,
      containsGluten: item.containsGluten ? 1 : 0,
      containsDairy: item.containsDairy ? 1 : 0,
      containsNuts: item.containsNuts ? 1 : 0,
      isPopular: item.isPopular ? 1 : 0,
      isChefSpecial: item.isChefSpecial ? 1 : 0,
      isActive: item.isActive ? 1 : 0,
    };

    const response = await menuApi.post("/MenuItem/Add", payload);
    let responseData = response.data;

    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData;
    } else if (responseData?.Data) {
      responseData = responseData.Data;
    }

    return {
      id:
        (responseData.itemId || responseData.id)?.toString() ??
        Date.now().toString(),
      name: responseData.name || item.name,
      description: responseData.description || item.description,
      price: Number(responseData.price) || item.price,
      category: responseData.categoryName || item.category,
      type: (responseData.type as "veg" | "non-veg" | "vegan") || item.type,
      available: responseData.available === 1 || responseData.isAvailable === 1,
      preparationTime: responseData.preparationTime || item.preparationTime,
      image: responseData.imagePath || responseData.image || item.image,
      spiceLevelId: responseData.spiceLevelId?.toString(),
      containsGluten: responseData.containsGluten === 1,
      containsDairy: responseData.containsDairy === 1,
      containsNuts: responseData.containsNuts === 1,
      isPopular: responseData.isPopular === 1,
      isChefSpecial: responseData.isChefSpecial === 1,
      isActive: responseData.isActive === 1,
      branchId: responseData.branchId,
      companyId: responseData.companyId,
      stationId: responseData.stationId,
      stationName: responseData.stationName,
      createdAt: responseData.createdAt,
      updatedAt: responseData.updatedAt,
      imageBase64: responseData.imageBase64,
      isVegetarian: responseData.isVegetarian,
      isSpicy: responseData.isSpicy === 1,
      restaurantId: responseData.restaurantId,
      customizationGroups: responseData.customizationGroups,
    };
  } catch (error: any) {
    console.error("❌ Failed to create menu item:", error);
    throw error;
  }
};

// Update menu item
export const updateMenuItem = async (
  id: string,
  item: Partial<MenuItem>
): Promise<MenuItem> => {
  try {
    const payload = {
      itemId: Number(id),
      name: item.name,
      description: item.description || "",
      price: item.price,
      categoryName: item.category,
      type: item.type,
      available: item.available ? 1 : 0,
      preparationTime: item.preparationTime,
      image: item.image || "",
      spiceLevelId: item.spiceLevelId,
      containsGluten: item.containsGluten ? 1 : 0,
      containsDairy: item.containsDairy ? 1 : 0,
      containsNuts: item.containsNuts ? 1 : 0,
      isPopular: item.isPopular ? 1 : 0,
      isChefSpecial: item.isChefSpecial ? 1 : 0,
      isActive: item.isActive ? 1 : 0,
    };

    const response = await menuApi.put(`/MenuItem/${id}`, payload);
    let responseData = response.data;

    if (responseData && responseData.$values) {
      responseData = responseData.$values[0] || responseData;
    } else if (responseData?.Data) {
      responseData = responseData.Data;
    }

    return {
      id: (responseData.itemId || responseData.id)?.toString() ?? id,
      name: responseData.name || item.name || "",
      description: responseData.description || item.description,
      price: Number(responseData.price) || item.price || 0,
      category: responseData.categoryName || item.category || "",
      type:
        (responseData.type as "veg" | "non-veg" | "vegan") ||
        item.type ||
        "veg",
      available: responseData.available === 1 || responseData.isAvailable === 1,
      preparationTime: responseData.preparationTime || item.preparationTime,
      image: responseData.imagePath || responseData.image || item.image,
      spiceLevelId: responseData.spiceLevelId?.toString(),
      containsGluten: responseData.containsGluten === 1,
      containsDairy: responseData.containsDairy === 1,
      containsNuts: responseData.containsNuts === 1,
      isPopular: responseData.isPopular === 1,
      isChefSpecial: responseData.isChefSpecial === 1,
      isActive: responseData.isActive === 1,
      branchId: responseData.branchId,
      companyId: responseData.companyId,
      stationId: responseData.stationId,
      stationName: responseData.stationName,
      createdAt: responseData.createdAt,
      updatedAt: responseData.updatedAt,
      imageBase64: responseData.imageBase64,
      isVegetarian: responseData.isVegetarian,
      isSpicy: responseData.isSpicy === 1,
      restaurantId: responseData.restaurantId,
      customizationGroups: responseData.customizationGroups,
    };
  } catch (error: any) {
    console.error("❌ Failed to update menu item:", error);
    throw error;
  }
};

// Delete menu item
export const deleteMenuItem = async (id: string): Promise<void> => {
  try {
    const numericId = Number(id);
    if (isNaN(numericId)) {
      throw new Error("Invalid menu item ID");
    }

    await menuApi.delete(`/MenuItem/${numericId}`);
  } catch (error: any) {
    console.error(`❌ Failed to delete menu item ${id}:`, error);
    throw error;
  }
};

// Upload image for menu item
export const uploadMenuItemImage = async (file: File): Promise<string> => {
  try {
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
      "image/bmp",
    ];
    if (!allowedTypes.includes(file.type)) {
      throw new Error(
        `Unsupported image format: ${file.type}. Please use JPEG, PNG, GIF, WebP, or BMP.`
      );
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error(
        `File too large: ${(file.size / 1024 / 1024).toFixed(
          2
        )}MB. Maximum size is 10MB.`
      );
    }

    const formData = new FormData();
    formData.append("image", file);
    formData.append("fileName", file.name);
    formData.append("fileType", file.type);

    const response = await menuApi.post("/MenuItem/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30000,
    });

    const imageUrl =
      response.data.imageUrl ||
      response.data.url ||
      response.data.imagePath ||
      response.data;
    return imageUrl;
  } catch (error: any) {
    console.error("❌ Failed to upload image:", error);
    throw error;
  }
};

// ============ RECIPE API FUNCTIONS (Using inventoryApi) ============

// Get all recipes from inventory API
export const getAllRecipes = async (): Promise<Recipe[]> => {
  try {
    console.log("📦 Fetching recipes from inventory API");

    const response = await inventoryApi.get("/Recipe/GetAll");
    const data = handleApiResponse(response.data);

    console.log("✅ Recipes fetched:", data?.length || 0);

    if (!Array.isArray(data)) {
      return [];
    }

    return data.map((recipe: any, index: number) => ({
      id: (
        recipe.recipeId ||
        recipe.id ||
        `recipe-${Date.now()}-${index}`
      ).toString(),
      name: recipe.name || recipe.recipeName || "Unnamed Recipe",
      category: recipe.category || "General",
      description: recipe.description || "",
      prepTime: recipe.prepTime || 0,
      servings: recipe.servings || 1,
      ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
      isActive: recipe.isActive !== undefined ? recipe.isActive : true,
      image: recipe.image || "",
      menuItemId: recipe.menuItemId?.toString(),
      createdAt: recipe.createdAt || new Date().toISOString(),
      updatedAt: recipe.updatedAt,
    }));
  } catch (error: any) {
    console.error("❌ Failed to fetch recipes:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    return [];
  }
};

// Get single recipe by ID
export const getRecipeById = async (id: string): Promise<Recipe | null> => {
  try {
    const response = await inventoryApi.get(`/Recipe/${id}`);
    const recipe = response.data;

    return {
      id: (recipe.recipeId || recipe.id || id).toString(),
      name: recipe.name || "",
      category: recipe.category || "General",
      description: recipe.description || "",
      prepTime: recipe.prepTime || 0,
      servings: recipe.servings || 1,
      ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
      isActive: recipe.isActive !== undefined ? recipe.isActive : true,
      image: recipe.image || "",
      menuItemId: recipe.menuItemId?.toString(),
      createdAt: recipe.createdAt || new Date().toISOString(),
      updatedAt: recipe.updatedAt,
    };
  } catch (error: any) {
    console.error(`❌ Failed to fetch recipe ${id}:`, error);
    return null;
  }
};

// Create new recipe
export const createRecipe = async (
  recipeData: Omit<Recipe, "id" | "createdAt" | "updatedAt">
): Promise<Recipe> => {
  try {
    console.log("➕ Creating recipe:", recipeData.name);

    const payload = {
      name: recipeData.name,
      category: recipeData.category,
      description: recipeData.description,
      prepTime: recipeData.prepTime,
      servings: recipeData.servings,
      ingredients: recipeData.ingredients,
      isActive: recipeData.isActive,
      image: recipeData.image || "",
      menuItemId: recipeData.menuItemId || null,
    };

    const response = await inventoryApi.post("/Recipe/Add", payload);
    const savedRecipe = response.data;

    console.log("✅ Recipe created successfully:", savedRecipe);

    return {
      id: (
        savedRecipe.recipeId ||
        savedRecipe.id ||
        Date.now().toString()
      ).toString(),
      name: savedRecipe.name || recipeData.name,
      category: savedRecipe.category || recipeData.category,
      description: savedRecipe.description || recipeData.description,
      prepTime: savedRecipe.prepTime || recipeData.prepTime,
      servings: savedRecipe.servings || recipeData.servings,
      ingredients: savedRecipe.ingredients || recipeData.ingredients,
      isActive:
        savedRecipe.isActive !== undefined
          ? savedRecipe.isActive
          : recipeData.isActive,
      image: savedRecipe.image || recipeData.image,
      menuItemId: savedRecipe.menuItemId?.toString(),
      createdAt: savedRecipe.createdAt || new Date().toISOString(),
      updatedAt: savedRecipe.updatedAt,
    };
  } catch (error: any) {
    console.error("❌ Failed to create recipe:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(`Failed to create recipe: ${error.message}`);
  }
};

// Update existing recipe
export const updateRecipe = async (
  id: string,
  recipeData: Partial<Recipe>
): Promise<Recipe> => {
  try {
    console.log("✏️ Updating recipe:", id);

    const payload = {
      recipeId: id,
      ...recipeData,
    };

    const response = await inventoryApi.put(`/Recipe/${id}`, payload);
    const updatedRecipe = response.data;

    return {
      id: (updatedRecipe.recipeId || updatedRecipe.id || id).toString(),
      name: updatedRecipe.name || recipeData.name || "",
      category: updatedRecipe.category || recipeData.category || "",
      description: updatedRecipe.description || recipeData.description || "",
      prepTime: updatedRecipe.prepTime || recipeData.prepTime || 0,
      servings: updatedRecipe.servings || recipeData.servings || 1,
      ingredients: updatedRecipe.ingredients || recipeData.ingredients || [],
      isActive:
        updatedRecipe.isActive !== undefined ? updatedRecipe.isActive : true,
      image: updatedRecipe.image || recipeData.image || "",
      menuItemId: updatedRecipe.menuItemId?.toString(),
      createdAt: updatedRecipe.createdAt || new Date().toISOString(),
      updatedAt: updatedRecipe.updatedAt || new Date().toISOString(),
    };
  } catch (error: any) {
    console.error(`❌ Failed to update recipe ${id}:`, {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(`Failed to update recipe: ${error.message}`);
  }
};

// Delete recipe
export const deleteRecipe = async (id: string): Promise<void> => {
  try {
    console.log("🗑️ Deleting recipe:", id);
    await inventoryApi.delete(`/Recipe/${id}`);
    console.log("✅ Recipe deleted successfully:", id);
  } catch (error: any) {
    console.error(`❌ Failed to delete recipe ${id}:`, {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(`Failed to delete recipe: ${error.message}`);
  }
};

// ============ RECIPE CATEGORY FUNCTIONS ============

// Get all recipe categories
export const getAllRecipeCategories = async (): Promise<RecipeCategory[]> => {
  try {
    console.log("📁 Fetching recipe categories from inventory API");

    const response = await inventoryApi.get("/Recipe/categories");
    const data = handleApiResponse(response.data);

    console.log("✅ Recipe categories fetched:", data?.length || 0);

    if (Array.isArray(data) && data.length > 0) {
      return data.map((category: any) => ({
        id: (
          category.categoryId ||
          category.id ||
          Date.now().toString()
        ).toString(),
        name: category.name || "",
        description: category.description || "",
        displayOrder: category.displayOrder || 0,
        isActive: category.isActive !== undefined ? category.isActive : true,
      }));
    }

    // Default categories if none found
    console.log("⚠️ No categories found, returning defaults");
    return [
      {
        id: "1",
        name: "Main Course",
        description: "Main dishes and entrees",
        isActive: true,
        displayOrder: 1,
      },
      {
        id: "2",
        name: "Appetizers",
        description: "Starters and snacks",
        isActive: true,
        displayOrder: 2,
      },
      {
        id: "3",
        name: "Desserts",
        description: "Sweet dishes and treats",
        isActive: true,
        displayOrder: 3,
      },
      {
        id: "4",
        name: "Beverages",
        description: "Drinks and beverages",
        isActive: true,
        displayOrder: 4,
      },
    ];
  } catch (error: any) {
    console.error("❌ Failed to fetch recipe categories:", error);
    return [
      {
        id: "default-1",
        name: "General",
        description: "General recipes",
        isActive: true,
        displayOrder: 0,
      },
    ];
  }
};

// Create new recipe category
export const createRecipeCategory = async (
  categoryData: Omit<RecipeCategory, "id">
): Promise<RecipeCategory> => {
  try {
    const payload = {
      name: categoryData.name,
      description: categoryData.description,
      displayOrder: categoryData.displayOrder || 0,
      isActive:
        categoryData.isActive !== undefined ? categoryData.isActive : true,
    };

    const response = await inventoryApi.post("/Recipe/category", payload);
    const savedCategory = response.data;

    return {
      id: (
        savedCategory.categoryId ||
        savedCategory.id ||
        Date.now().toString()
      ).toString(),
      name: savedCategory.name || categoryData.name,
      description: savedCategory.description || categoryData.description,
      displayOrder:
        savedCategory.displayOrder || categoryData.displayOrder || 0,
      isActive:
        savedCategory.isActive !== undefined ? savedCategory.isActive : true,
    };
  } catch (error: any) {
    console.error("❌ Failed to create recipe category:", error);
    throw error;
  }
};

// Update recipe category
export const updateRecipeCategory = async (
  id: string,
  categoryData: Partial<RecipeCategory>
): Promise<RecipeCategory> => {
  try {
    const payload = {
      categoryId: id,
      ...categoryData,
    };

    const response = await inventoryApi.put(`/Recipe/category/${id}`, payload);
    const updatedCategory = response.data;

    return {
      id: (updatedCategory.categoryId || updatedCategory.id || id).toString(),
      name: updatedCategory.name || categoryData.name || "",
      description:
        updatedCategory.description || categoryData.description || "",
      displayOrder:
        updatedCategory.displayOrder || categoryData.displayOrder || 0,
      isActive:
        updatedCategory.isActive !== undefined
          ? updatedCategory.isActive
          : true,
    };
  } catch (error: any) {
    console.error(`❌ Failed to update recipe category ${id}:`, error);
    throw error;
  }
};

// Delete recipe category
export const deleteRecipeCategory = async (id: string): Promise<void> => {
  try {
    await inventoryApi.delete(`/Recipe/category/${id}`);
  } catch (error: any) {
    console.error(`❌ Failed to delete recipe category ${id}:`, error);
    throw error;
  }
};

// ============ INGREDIENT FUNCTIONS ============

// Get ingredients for a specific menu item
export const getIngredientsByMenuItem = async (
  menuItemId: string
): Promise<Ingredient[]> => {
  try {
    const response = await inventoryApi.get(
      `/Recipe/menu-item/${menuItemId}/ingredients`
    );
    const data = handleApiResponse(response.data);

    if (Array.isArray(data)) {
      return data.map((ingredient: any) => ({
        id: (
          ingredient.id ||
          ingredient.ingredientId ||
          Date.now().toString()
        ).toString(),
        name: ingredient.name || "",
        quantity: ingredient.quantity || "",
        unit: ingredient.unit || "",
        recipeId: ingredient.recipeId || "",
        menuItemId: ingredient.menuItemId,
      }));
    }
    return [];
  } catch (error: any) {
    console.error(
      `❌ Failed to fetch ingredients for menu item ${menuItemId}:`,
      error
    );
    return [];
  }
};

// ============ INVENTORY FUNCTIONS ============

// Get inventory items for dropdown
export const getInventoryItems = async (): Promise<any[]> => {
  try {
    console.log("📦 Fetching inventory items");
    const response = await inventoryApi.get("/Inventory/items");
    const data = handleApiResponse(response.data);

    console.log("✅ Inventory items fetched:", data?.length || 0);
    return Array.isArray(data) ? data : [];
  } catch (error: any) {
    console.error("❌ Failed to fetch inventory items:", error);
    return [];
  }
};

// ============ EXPORT ALL FUNCTIONS AS ONE OBJECT ============
const RecipeService = {
  // Menu Functions
  getAllMenuItems,
  getAllMenuCategories,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  uploadMenuItemImage,

  // Recipe Functions
  getAllRecipes,
  getRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,

  // Recipe Category Functions
  getAllRecipeCategories,
  createRecipeCategory,
  updateRecipeCategory,
  deleteRecipeCategory,

  // Ingredient Functions
  getIngredientsByMenuItem,

  // Inventory Functions
  getInventoryItems,

  // New Recipe Ingredient Functions
  getRecipeIngredientsByMenuItem,
  getRecipeIngredientById,
  createRecipeIngredient,
  updateRecipeIngredient,
  deleteRecipeIngredient,
  createRecipeIngredientsBulk,

  // Available Ingredients Function
  getAvailableIngredients,
  getIngredientsByRecipeMenuItem,
};

export default RecipeService;
// export type { AvailableIngredient };
