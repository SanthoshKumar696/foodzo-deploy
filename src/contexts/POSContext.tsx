"use client";

import type React from "react";
import { createContext, useContext, useReducer } from "react";

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  categoryId?: number; // Added categoryId field to MenuItem interface
  description?: string;
  available: boolean;
  type: "veg" | "non-veg" | "vegan";
  preparationTime?: number;
  image?: string;
  spiceLevel?: SpiceLevel;
  spiceLevelId?: string;
  containsGluten?: boolean;
  containsDairy?: boolean;
  containsNuts?: boolean;
  isPopular?: boolean;
  isChefSpecial?: boolean;
  isActive?: boolean;
  stationId?: number;
  stationName?: string;
  branchId?: number;
  companyId?: number;
  createdAt?: string;
  updatedAt?: string;
  imageBase64?: string;
  isVegetarian?: number;
}

export interface Modifier {
  id: string;
  name: string;
  price: number;
}

// New Add-on interfaces
export interface AddOnOption {
  id: string;
  name: string;
  price: number;
  isDefault?: boolean;
  isPriceEnabled: boolean; // New field for enabling/disabling price
}

export interface AddOnCategory {
  id: string;
  name: string;
  type: "single" | "multiple";
  isRequired: boolean;
  options: AddOnOption[];
  maxSelections?: number; // For multiple selection categories
}

// Add this interface after the existing interfaces
export interface SpiceLevel {
  id: string;
  name: string;
  level: number; // 1-6 scale
  color: string; // for visual indication
  description?: string;
  isActive: boolean;
}

export interface SelectedAddOn {
  categoryId: string;
  categoryName: string;
  optionId: string;
  optionName: string;
  price: number;
}

export interface CartItem {
  price: number;
  specialRequests: string;
  id: string;
  menuItem: MenuItem;
  quantity: number;
  modifiers: Modifier[];
  addOns: SelectedAddOn[]; // New field for add-ons
  subtotal: number;
  notes?: string;
}

export interface TableOrder {
  id: string;
  tableId: string;
  tableNumber: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  discount: number;
  serviceCharge: number;
  finalAmount: number;
  couponCode?: string;
  status: "active" | "paid" | "cancelled";
  customerInfo?: {
    name: string;
    phone: string;
    address?: string;
  };
  createdAt: Date;
  updatedAt: Date;
  orderNumber: number;
  isMainOrder: boolean;
  cancelReason?: string;
}

export interface Order {
  id: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  discount: number;
  serviceCharge: number;
  finalAmount: number;
  couponCode?: string;
  status: "pending" | "preparing" | "ready" | "served" | "cancelled";
  type: "dine-in" | "takeaway" | "delivery";
  tableNumber?: string;
  customerInfo?: {
    name: string;
    phone: string;
    address?: string;
  };
  paymentMethod?: string;
  createdAt: Date;
  updatedAt: Date;
  cancelReason?: string;
}

export interface Table {
  id: string;
  number: string;
  capacity: number;
  status: "available" | "occupied" | "reserved" | "cleaning";
  currentOrders: TableOrder[];
  totalAmount: number;
  tableId: number | string;
  tableNumber: number | string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minAmount?: number;
  maxDiscount?: number;
  isActive: boolean;
  expiryDate?: Date;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  minStock: number;
  unit: string;
  costPerUnit: number;
  supplier?: string;
  lastUpdated: Date;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone: string;
  address?: string;
  totalOrders: number;
  totalSpent: number;
  lastVisit?: Date;
  loyaltyPoints: number;
}

export interface Staff {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "admin" | "manager" | "cashier" | "waiter" | "kitchen";
  salary: number;
  joinDate: Date;
  isActive: boolean;
}

interface POSState {
  menuItems: MenuItem[];
  cart: CartItem[];
  orders: Order[];
  tables: Table[];
  tableOrders: TableOrder[];
  coupons: Coupon[];
  inventory: InventoryItem[];
  customers: Customer[];
  staff: Staff[];
  addOnCategories: AddOnCategory[];
  spiceLevels: SpiceLevel[]; // Add this line
  appliedCoupon: Coupon | null;
  selectedTable: Table | null;
}

type POSAction =
  | {
      type: "ADD_TO_CART";
      payload: {
        menuItem: MenuItem;
        modifiers: Modifier[];
        addOns: SelectedAddOn[];
        quantity?: number;
      };
    }
  | { type: "REMOVE_FROM_CART"; payload: string }
  | { type: "UPDATE_QUANTITY"; payload: { id: string; quantity: number } }
  | { type: "CLEAR_CART" }
  | { type: "CREATE_ORDER"; payload: Partial<Order> }
  | {
      type: "UPDATE_ORDER_STATUS";
      payload: { orderId: string; status: Order["status"] };
    }
  | { type: "CANCEL_ORDER"; payload: { orderId: string; reason: string } }
  | { type: "APPLY_COUPON"; payload: Coupon }
  | { type: "REMOVE_COUPON" }
  | { type: "SELECT_TABLE"; payload: Table | null }
  | { type: "ADD_MENU_ITEM"; payload: MenuItem }
  | { type: "UPDATE_MENU_ITEM"; payload: MenuItem }
  | { type: "DELETE_MENU_ITEM"; payload: string }
  | {
      type: "UPDATE_TABLE_STATUS";
      payload: { tableId: string; status: Table["status"] };
    }
  | {
      type: "ADD_TABLE_ORDER";
      payload: {
        tableId: string;
        items: CartItem[];
        totals: any;
        customerInfo?: any;
      };
    }
  | {
      type: "PAY_TABLE_ORDER";
      payload: { tableId: string; orderId: string; paymentMethod: string };
    }
  | {
      type: "CANCEL_TABLE_ORDER";
      payload: { tableId: string; orderId: string; reason: string };
    }
  | { type: "CLEAR_TABLE_ORDERS"; payload: string }
  // New add-on actions
  | { type: "ADD_ADDON_CATEGORY"; payload: AddOnCategory }
  | { type: "UPDATE_ADDON_CATEGORY"; payload: AddOnCategory }
  | { type: "DELETE_ADDON_CATEGORY"; payload: string }
  | {
      type: "ADD_ADDON_OPTION";
      payload: { categoryId: string; option: AddOnOption };
    }
  | {
      type: "UPDATE_ADDON_OPTION";
      payload: { categoryId: string; option: AddOnOption };
    }
  | {
      type: "DELETE_ADDON_OPTION";
      payload: { categoryId: string; optionId: string };
    }
  | { type: "ADD_SPICE_LEVEL"; payload: SpiceLevel }
  | { type: "UPDATE_SPICE_LEVEL"; payload: SpiceLevel }
  | { type: "DELETE_SPICE_LEVEL"; payload: string }
  | { type: "TOGGLE_SPICE_LEVEL_STATUS"; payload: string }
  | { type: "SET_TABLES"; payload: Table[] }; // add SET_TABLES action type

const initialState: POSState = {
  menuItems: [
    {
      id: "1",
      name: "Margherita Pizza",
      price: 299,
      category: "Pizza",
      categoryId: 1, // Added categoryId for backward compatibility
      available: true,
      type: "veg",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: false,
      containsDairy: false,
      containsNuts: false,
      isPopular: true,
      isChefSpecial: false,
      isActive: true,
      stationId: 1,
      stationName: "Station 1",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 1,
    },
    {
      id: "2",
      name: "Chicken Burger",
      price: 199,
      category: "Burgers",
      description: "Grilled chicken patty with lettuce and mayo",
      categoryId: 2, // Added categoryId for backward compatibility
      available: true,
      type: "non-veg",
      preparationTime: 12,
      image: "/placeholder.svg?height=200&width=300",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: true,
      containsDairy: false,
      containsNuts: false,
      isPopular: false,
      isChefSpecial: true,
      isActive: true,
      stationId: 2,
      stationName: "Station 2",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 0,
    },
    {
      id: "3",
      name: "Caesar Salad",
      price: 149,
      category: "Salads",
      description: "Fresh lettuce, croutons, parmesan cheese",
      categoryId: 3, // Added categoryId for backward compatibility
      available: true,
      type: "veg",
      preparationTime: 8,
      image: "/placeholder.svg?height=200&width=300",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: false,
      containsDairy: false,
      containsNuts: false,
      isPopular: true,
      isChefSpecial: false,
      isActive: true,
      stationId: 3,
      stationName: "Station 3",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 1,
    },
    {
      id: "4",
      name: "Pasta Carbonara",
      price: 249,
      category: "Main Course",
      description: "Creamy pasta with bacon and parmesan",
      categoryId: 4, // Added categoryId for backward compatibility
      available: true,
      type: "non-veg",
      preparationTime: 18,
      image: "/placeholder.svg?height=200&width=300",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: false,
      containsDairy: false,
      containsNuts: false,
      isPopular: true,
      isChefSpecial: false,
      isActive: true,
      stationId: 4,
      stationName: "Station 4",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 0,
    },
    {
      id: "5",
      name: "Chocolate Brownie",
      price: 99,
      category: "Desserts",
      description: "Rich chocolate brownie with vanilla ice cream",
      categoryId: 5, // Added categoryId for backward compatibility
      available: true,
      type: "veg",
      preparationTime: 5,
      image: "/placeholder.svg?height=200&width=300",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: false,
      containsDairy: false,
      containsNuts: false,
      isPopular: true,
      isChefSpecial: false,
      isActive: true,
      stationId: 5,
      stationName: "Station 5",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 1,
    },
    {
      id: "6",
      name: "Fresh Lime Soda",
      price: 49,
      category: "Beverages",
      description: "Refreshing lime soda with mint",
      categoryId: 6, // Added categoryId for backward compatibility
      available: true,
      type: "veg",
      preparationTime: 3,
      image: "/placeholder.svg?height=200&width=300",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: false,
      containsDairy: false,
      containsNuts: false,
      isPopular: true,
      isChefSpecial: false,
      isActive: true,
      stationId: 6,
      stationName: "Station 6",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 1,
    },
    {
      id: "7",
      name: "Chicken Biryani",
      price: 349,
      category: "Main Course",
      description: "Aromatic basmati rice with spiced chicken",
      categoryId: 7, // Added categoryId for backward compatibility
      available: true,
      type: "non-veg",
      preparationTime: 25,
      image: "/placeholder.svg?height=200&width=300",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: false,
      containsDairy: false,
      containsNuts: false,
      isPopular: true,
      isChefSpecial: false,
      isActive: true,
      stationId: 7,
      stationName: "Station 7",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 0,
    },
    {
      id: "8",
      name: "Paneer Tikka",
      price: 229,
      category: "Starters",
      description: "Grilled cottage cheese with spices",
      categoryId: 8, // Added categoryId for backward compatibility
      available: true,
      type: "veg",
      preparationTime: 15,
      image: "/placeholder.svg?height=200&width=300",
      spiceLevel: {
        id: "3",
        name: "Hot",
        level: 3,
        color: "orange",
        description: "Spicy, for spice lovers",
        isActive: true,
      },
      spiceLevelId: "3", // Added spiceLevelId for backward compatibility
      containsGluten: false,
      containsDairy: false,
      containsNuts: false,
      isPopular: true,
      isChefSpecial: false,
      isActive: true,
      stationId: 8,
      stationName: "Station 8",
      branchId: 1,
      companyId: 1,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
      imageBase64: "",
      isVegetarian: 1,
    },
  ],
  cart: [],
  orders: [],
  tables: [
    {
      id: "1",
      number: "AC1",
      capacity: 2,
      status: "available",
      currentOrders: [],
      totalAmount: 0,
      tableId: 1,
      tableNumber: 1,
    },
    {
      id: "2",
      number: "AC2",
      capacity: 4,
      status: "available",
      currentOrders: [],
      totalAmount: 0,
      tableId: 2,
      tableNumber: 2,
    },
    {
      id: "3",
      number: "AC3",
      capacity: 6,
      status: "available",
      currentOrders: [],
      totalAmount: 0,
      tableId: 3,
      tableNumber: 3,
    },
    {
      id: "4",
      number: "REG1",
      capacity: 4,
      status: "available",
      currentOrders: [],
      totalAmount: 0,
      tableId: 4,
      tableNumber: 4,
    },
    {
      id: "5",
      number: "REG2",
      capacity: 2,
      status: "available",
      currentOrders: [],
      totalAmount: 0,
      tableId: 5,
      tableNumber: 5,
    },
    {
      id: "6",
      number: "VIP1",
      capacity: 8,
      status: "available",
      currentOrders: [],
      totalAmount: 0,
      tableId: 6,
      tableNumber: 6,
    },
  ],
  tableOrders: [],
  coupons: [
    {
      id: "1",
      code: "WELCOME10",
      type: "percentage",
      value: 10,
      minAmount: 200,
      isActive: true,
    },
    {
      id: "2",
      code: "FLAT50",
      type: "fixed",
      value: 50,
      minAmount: 300,
      isActive: true,
    },
  ],
  inventory: [],
  customers: [],
  staff: [],
  // Initial add-on categories
  addOnCategories: [
    {
      id: "1",
      name: "Spice Level",
      type: "single",
      isRequired: false,
      options: [
        { id: "1", name: "Level 1 (Mild)", price: 0, isPriceEnabled: false },
        { id: "2", name: "Level 2 (Medium)", price: 0, isPriceEnabled: false },
        { id: "3", name: "Level 3 (Hot)", price: 0, isPriceEnabled: false },
        {
          id: "4",
          name: "Level 4 (Very Hot)",
          price: 0,
          isPriceEnabled: false,
        },
        {
          id: "5",
          name: "Level 5 (Extra Hot)",
          price: 10,
          isPriceEnabled: true,
        },
        { id: "6", name: "Level 6 (Extreme)", price: 20, isPriceEnabled: true },
      ],
    },
    {
      id: "2",
      name: "Meat Cooking Level",
      type: "single",
      isRequired: false,
      options: [
        { id: "1", name: "Rare", price: 0, isPriceEnabled: false },
        { id: "2", name: "Medium Rare", price: 0, isPriceEnabled: false },
        { id: "3", name: "Medium", price: 0, isPriceEnabled: false },
        { id: "4", name: "Medium Well", price: 0, isPriceEnabled: false },
        { id: "5", name: "Well Done", price: 0, isPriceEnabled: false },
      ],
    },
    {
      id: "3",
      name: "Egg Preparation",
      type: "single",
      isRequired: false,
      options: [
        { id: "1", name: "Soft Boiled", price: 0, isPriceEnabled: false },
        { id: "2", name: "Medium Boiled", price: 0, isPriceEnabled: false },
        { id: "3", name: "Hard Boiled", price: 0, isPriceEnabled: false },
        { id: "4", name: "Scrambled", price: 5, isPriceEnabled: true },
        { id: "5", name: "Fried", price: 10, isPriceEnabled: true },
      ],
    },
    {
      id: "4",
      name: "Salt Level",
      type: "single",
      isRequired: false,
      options: [
        { id: "1", name: "Low Salt", price: 0, isPriceEnabled: false },
        { id: "2", name: "Normal Salt", price: 0, isPriceEnabled: false },
        { id: "3", name: "Extra Salt", price: 0, isPriceEnabled: false },
      ],
    },
  ],
  spiceLevels: [
    {
      id: "1",
      name: "Mild",
      level: 1,
      color: "green",
      description: "Very mild, suitable for everyone",
      isActive: true,
    },
    {
      id: "2",
      name: "Medium",
      level: 2,
      color: "yellow",
      description: "Moderate spice level",
      isActive: true,
    },
    {
      id: "3",
      name: "Hot",
      level: 3,
      color: "orange",
      description: "Spicy, for spice lovers",
      isActive: true,
    },
    {
      id: "4",
      name: "Very Hot",
      level: 4,
      color: "red",
      description: "Very spicy, handle with care",
      isActive: true,
    },
    {
      id: "5",
      name: "Extra Hot",
      level: 5,
      color: "purple",
      description: "Extremely spicy",
      isActive: true,
    },
    {
      id: "6",
      name: "Insane",
      level: 6,
      color: "black",
      description: "For the brave souls only",
      isActive: true,
    },
  ],
  appliedCoupon: null,
  selectedTable: null,
};

function posReducer(state: POSState, action: POSAction): POSState {
  switch (action.type) {
    case "ADD_TO_CART": {
      const { menuItem, modifiers, addOns, quantity = 1 } = action.payload;
      const modifierTotal = modifiers.reduce((sum, mod) => sum + mod.price, 0);
      const addOnTotal = addOns.reduce((sum, addOn) => sum + addOn.price, 0);
      const rowUnitPrice = menuItem.price + modifierTotal + addOnTotal;

      const sameKey = (ids: string[]) => JSON.stringify([...ids].sort());
      const modKey = sameKey(modifiers.map((m) => m.id).filter(Boolean));
      const addOnKey = sameKey(addOns.map((a) => a.optionId).filter(Boolean));

      console.log(
        "[v0] ADD_TO_CART - item:",
        menuItem.name,
        "menuId:",
        menuItem.id,
        "qty:",
        quantity,
        "modKey:",
        modKey,
        "addOnKey:",
        addOnKey,
      );

      const idx = state.cart.findIndex((it) => {
        const itModKey = sameKey(it.modifiers.map((m) => m.id).filter(Boolean));
        const itAddOnKey = sameKey(
          it.addOns.map((a) => a.optionId).filter(Boolean),
        );
        const matches =
          it.menuItem.id === menuItem.id &&
          itModKey === modKey &&
          itAddOnKey === addOnKey;
        if (matches) {
          console.log(
            "[v0] Found matching item in cart at index:",
            idx,
            "- will increment quantity from",
            it.quantity,
            "to",
            it.quantity + quantity,
          );
        }
        return matches;
      });

      if (idx >= 0) {
        const existing = state.cart[idx];
        const newQty = existing.quantity + quantity;
        const updated: CartItem = {
          ...existing,
          quantity: newQty,
          subtotal: rowUnitPrice * newQty,
        };
        console.log(
          "[v0] Updated quantity for item:",
          menuItem.name,
          "(id:",
          menuItem.id,
          ") from",
          existing.quantity,
          "to",
          newQty,
        );
        return {
          ...state,
          cart: state.cart.map((it, i) => (i === idx ? updated : it)),
        };
      }

      const newItemId =
        Date.now().toString() + "_" + Math.random().toString(36).substr(2, 9);
      const newItem: CartItem = {
        id: newItemId,
        menuItem,
        quantity: quantity,
        modifiers,
        addOns,
        subtotal: rowUnitPrice * quantity,
        price: 0,
        specialRequests: "",
      };

      console.log(
        "[v0] Added new item to cart:",
        menuItem.name,
        "- assigned id:",
        newItemId,
      );
      return {
        ...state,
        cart: [...state.cart, newItem],
      };
    }

    case "REMOVE_FROM_CART":
      return {
        ...state,
        cart: state.cart.filter((item) => item.id !== action.payload),
      };

    case "UPDATE_QUANTITY": {
      const { id, quantity } = action.payload;
      console.log(
        "[v0] UPDATE_QUANTITY - Looking for item with id:",
        id,
        "New quantity:",
        quantity,
      );
      console.log(
        "[v0] Current cart items:",
        state.cart.map((item) => ({ id: item.id, name: item.menuItem.name })),
      );

      if (quantity <= 0) {
        console.log("[v0] Removing item because quantity <= 0");
        return {
          ...state,
          cart: state.cart.filter((item) => item.id !== id),
        };
      }

      const updatedCart = state.cart.map((item) => {
        if (item.id === id) {
          console.log(
            "[v0] Found matching item, updating quantity to:",
            quantity,
          );
          return {
            ...item,
            quantity,
            subtotal:
              (item.menuItem.price +
                item.modifiers.reduce((sum, mod) => sum + mod.price, 0) +
                item.addOns.reduce((sum, addOn) => sum + addOn.price, 0)) *
              quantity,
          };
        }
        return item;
      });

      console.log("[v0] Updated cart length:", updatedCart.length);
      return {
        ...state,
        cart: updatedCart,
      };
    }

    case "CLEAR_CART":
      return {
        ...state,
        cart: [],
        appliedCoupon: null,
      };

    case "ADD_TABLE_ORDER": {
      const { tableId, items, totals, customerInfo } = action.payload;
      const orderId = Date.now().toString();
      const table = state.tables.find((t) => t.id === tableId);

      // Check if there's an existing active order for this table (regardless of customer)
      const existingTableOrder = table?.currentOrders.find(
        (order) => order.status === "active",
      );

      if (existingTableOrder) {
        // Merge with existing table order - add new items to the existing order
        const updatedItems = [...existingTableOrder.items, ...items];
        const updatedSubtotal = existingTableOrder.subtotal + totals.subtotal;
        const updatedTax = existingTableOrder.tax + totals.tax;
        const updatedServiceCharge =
          existingTableOrder.serviceCharge + totals.serviceCharge;
        const updatedDiscount = existingTableOrder.discount + totals.discount;
        const updatedFinalAmount =
          existingTableOrder.finalAmount + totals.total;

        // Update customer info if provided and not already set
        const updatedCustomerInfo =
          existingTableOrder.customerInfo || customerInfo;

        const updatedTableOrders = state.tableOrders.map((order) =>
          order.id === existingTableOrder.id
            ? {
                ...order,
                items: updatedItems,
                subtotal: updatedSubtotal,
                tax: updatedTax,
                serviceCharge: updatedServiceCharge,
                discount: updatedDiscount,
                finalAmount: updatedFinalAmount,
                customerInfo: updatedCustomerInfo,
                updatedAt: new Date(),
              }
            : order,
        );

        const updatedTables = state.tables.map((table) => {
          if (table.id === tableId) {
            const updatedOrders = table.currentOrders.map((order) =>
              order.id === existingTableOrder.id
                ? {
                    ...order,
                    items: updatedItems,
                    subtotal: updatedSubtotal,
                    tax: updatedTax,
                    serviceCharge: updatedServiceCharge,
                    discount: updatedDiscount,
                    finalAmount: updatedFinalAmount,
                    customerInfo: updatedCustomerInfo,
                    updatedAt: new Date(),
                  }
                : order,
            );
            const totalAmount = updatedOrders.reduce(
              (sum, order) => sum + order.finalAmount,
              0,
            );
            return {
              ...table,
              currentOrders: updatedOrders,
              totalAmount,
              status: "occupied" as const,
            };
          }
          return table;
        });

        // Create a kitchen order for dine-in orders
        const kitchenOrder: Order = {
          id: Date.now().toString() + "_kitchen",
          items: items, // Only the new items for kitchen
          subtotal: totals.subtotal,
          tax: totals.tax,
          discount: totals.discount,
          serviceCharge: totals.serviceCharge,
          finalAmount: totals.total,
          status: "pending",
          type: "dine-in",
          tableNumber: table?.number,
          customerInfo: customerInfo,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        return {
          ...state,
          tables: updatedTables,
          tableOrders: updatedTableOrders,
          orders: [...state.orders, kitchenOrder], // Add to kitchen orders
          cart: [],
          appliedCoupon: null,
        };
      } else {
        // Create new order for the table
        const orderNumber = 1;

        const newTableOrder: TableOrder = {
          id: orderId,
          tableId,
          tableNumber: state.tables.find((t) => t.id === tableId)?.number || "",
          items: [...items],
          subtotal: totals.subtotal,
          tax: totals.tax,
          discount: totals.discount,
          serviceCharge: totals.serviceCharge,
          finalAmount: totals.total,
          couponCode: state.appliedCoupon?.code,
          status: "active",
          customerInfo,
          createdAt: new Date(),
          updatedAt: new Date(),
          orderNumber,
          isMainOrder: true,
        };

        const updatedTables = state.tables.map((table) => {
          if (table.id === tableId) {
            const updatedOrders = [...table.currentOrders, newTableOrder];
            const totalAmount = updatedOrders.reduce(
              (sum, order) => sum + order.finalAmount,
              0,
            );
            return {
              ...table,
              currentOrders: updatedOrders,
              totalAmount,
              status: "occupied" as const,
            };
          }
          return table;
        });

        // Create a kitchen order for dine-in orders
        const kitchenOrder: Order = {
          id: Date.now().toString() + "_kitchen",
          items: [...items],
          subtotal: totals.subtotal,
          tax: totals.tax,
          discount: totals.discount,
          serviceCharge: totals.serviceCharge,
          finalAmount: totals.total,
          status: "pending",
          type: "dine-in",
          tableNumber: state.tables.find((t) => t.id === tableId)?.number,
          customerInfo,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        return {
          ...state,
          tables: updatedTables,
          tableOrders: [...state.tableOrders, newTableOrder],
          orders: [...state.orders, kitchenOrder], // Add to kitchen orders
          cart: [],
          appliedCoupon: null,
        };
      }
    }

    case "PAY_TABLE_ORDER": {
      const { tableId, orderId, paymentMethod } = action.payload;

      // Create a completed order
      const tableOrder = state.tableOrders.find(
        (order) => order.id === orderId,
      );
      if (tableOrder) {
        const completedOrder: Order = {
          id: Date.now().toString(),
          items: tableOrder.items,
          subtotal: tableOrder.subtotal,
          tax: tableOrder.tax,
          discount: tableOrder.discount,
          serviceCharge: tableOrder.serviceCharge,
          finalAmount: tableOrder.finalAmount,
          couponCode: tableOrder.couponCode,
          status: "served",
          type: "dine-in",
          tableNumber: tableOrder.tableNumber,
          paymentMethod,
          createdAt: tableOrder.createdAt,
          updatedAt: new Date(),
        };

        // Update table orders and tables
        const updatedTableOrders = state.tableOrders.map((order) =>
          order.id === orderId ? { ...order, status: "paid" as const } : order,
        );

        const updatedTables = state.tables.map((table) => {
          if (table.id === tableId) {
            const updatedOrders = table.currentOrders.filter(
              (order) => order.id !== orderId,
            );
            const totalAmount = updatedOrders.reduce(
              (sum, order) => sum + order.finalAmount,
              0,
            );
            return {
              ...table,
              currentOrders: updatedOrders,
              totalAmount,
              status:
                updatedOrders.length === 0
                  ? ("available" as const)
                  : ("occupied" as const),
            };
          }
          return table;
        });

        return {
          ...state,
          tables: updatedTables,
          tableOrders: updatedTableOrders,
          orders: [...state.orders, completedOrder],
        };
      }
      return state;
    }

    case "CANCEL_TABLE_ORDER": {
      const { tableId, orderId, reason } = action.payload;

      const updatedTableOrders = state.tableOrders.map((order) =>
        order.id === orderId
          ? { ...order, status: "cancelled" as const, cancelReason: reason }
          : order,
      );

      const updatedTables = state.tables.map((table) => {
        if (table.id === tableId) {
          const updatedOrders = table.currentOrders.filter(
            (order) => order.id !== orderId,
          );
          const totalAmount = updatedOrders.reduce(
            (sum, order) => sum + order.finalAmount,
            0,
          );
          return {
            ...table,
            currentOrders: updatedOrders,
            totalAmount,
            status:
              updatedOrders.length === 0
                ? ("available" as const)
                : ("occupied" as const),
          };
        }
        return table;
      });

      return {
        ...state,
        tables: updatedTables,
        tableOrders: updatedTableOrders,
      };
    }

    case "CLEAR_TABLE_ORDERS": {
      const tableId = action.payload;

      const updatedTables = state.tables.map((table) => {
        if (table.id === tableId) {
          return {
            ...table,
            currentOrders: [],
            totalAmount: 0,
            status: "available" as const,
          };
        }
        return table;
      });

      const updatedTableOrders = state.tableOrders.filter(
        (order) => order.tableId !== tableId,
      );

      return {
        ...state,
        tables: updatedTables,
        tableOrders: updatedTableOrders,
      };
    }

    case "CREATE_ORDER": {
      const orderId = Date.now().toString();
      const newOrder: Order = {
        id: orderId,
        items: [...state.cart],
        subtotal: action.payload.subtotal || 0,
        tax: action.payload.tax || 0,
        discount: action.payload.discount || 0,
        serviceCharge: action.payload.serviceCharge || 0,
        finalAmount: action.payload.finalAmount || 0,
        couponCode: action.payload.couponCode,
        status: action.payload.status || "pending",
        type: action.payload.type || "dine-in",
        tableNumber: action.payload.tableNumber,
        customerInfo: action.payload.customerInfo,
        paymentMethod: action.payload.paymentMethod,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      return {
        ...state,
        orders: [...state.orders, newOrder],
        cart: [],
        appliedCoupon: null,
        selectedTable: null,
      };
    }

    case "UPDATE_ORDER_STATUS":
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === action.payload.orderId
            ? { ...order, status: action.payload.status, updatedAt: new Date() }
            : order,
        ),
      };

    case "CANCEL_ORDER":
      return {
        ...state,
        orders: state.orders.map((order) =>
          order.id === action.payload.orderId
            ? {
                ...order,
                status: "cancelled",
                cancelReason: action.payload.reason,
                updatedAt: new Date(),
              }
            : order,
        ),
      };

    case "APPLY_COUPON":
      return {
        ...state,
        appliedCoupon: action.payload,
      };

    case "REMOVE_COUPON":
      return {
        ...state,
        appliedCoupon: null,
      };

    case "SELECT_TABLE":
      return {
        ...state,
        selectedTable: action.payload,
      };

    case "ADD_MENU_ITEM":
      return {
        ...state,
        menuItems: [...state.menuItems, action.payload],
      };

    case "UPDATE_MENU_ITEM":
      return {
        ...state,
        menuItems: state.menuItems.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        ),
      };

    case "DELETE_MENU_ITEM":
      return {
        ...state,
        menuItems: state.menuItems.filter((item) => item.id !== action.payload),
      };

    case "UPDATE_TABLE_STATUS":
      return {
        ...state,
        tables: state.tables.map((table) =>
          table.id === action.payload.tableId
            ? { ...table, status: action.payload.status }
            : table,
        ),
      };

    // New add-on cases
    case "ADD_ADDON_CATEGORY":
      return {
        ...state,
        addOnCategories: [...state.addOnCategories, action.payload],
      };

    case "UPDATE_ADDON_CATEGORY":
      return {
        ...state,
        addOnCategories: state.addOnCategories.map((category) =>
          category.id === action.payload.id ? action.payload : category,
        ),
      };

    case "DELETE_ADDON_CATEGORY":
      return {
        ...state,
        addOnCategories: state.addOnCategories.filter(
          (category) => category.id !== action.payload,
        ),
      };

    case "ADD_ADDON_OPTION":
      return {
        ...state,
        addOnCategories: state.addOnCategories.map((category) =>
          category.id === action.payload.categoryId
            ? {
                ...category,
                options: [...category.options, action.payload.option],
              }
            : category,
        ),
      };

    case "UPDATE_ADDON_OPTION":
      return {
        ...state,
        addOnCategories: state.addOnCategories.map((category) =>
          category.id === action.payload.categoryId
            ? {
                ...category,
                options: category.options.map((option) =>
                  option.id === action.payload.option.id
                    ? action.payload.option
                    : option,
                ),
              }
            : category,
        ),
      };

    case "DELETE_ADDON_OPTION":
      return {
        ...state,
        addOnCategories: state.addOnCategories.map((category) =>
          category.id === action.payload.categoryId
            ? {
                ...category,
                options: category.options.filter(
                  (option) => option.id !== action.payload.optionId,
                ),
              }
            : category,
        ),
      };
    case "ADD_SPICE_LEVEL":
      return {
        ...state,
        spiceLevels: [...state.spiceLevels, action.payload],
      };

    case "UPDATE_SPICE_LEVEL":
      return {
        ...state,
        spiceLevels: state.spiceLevels.map((level) =>
          level.id === action.payload.id ? action.payload : level,
        ),
      };

    case "DELETE_SPICE_LEVEL":
      return {
        ...state,
        spiceLevels: state.spiceLevels.filter(
          (level) => level.id !== action.payload,
        ),
      };

    case "TOGGLE_SPICE_LEVEL_STATUS":
      return {
        ...state,
        spiceLevels: state.spiceLevels.map((level) =>
          level.id === action.payload
            ? { ...level, isActive: !level.isActive }
            : level,
        ),
      };

    case "SET_TABLES":
      return {
        ...state,
        tables: action.payload,
      };

    default:
      return state;
  }
}

interface POSContextType {
  state: POSState;
  addToCart: (
    menuItem: MenuItem,
    modifiers?: Modifier[],
    addOns?: SelectedAddOn[],
    quantity?: number,
  ) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  createOrder: (orderData: Partial<Order>) => void;
  updateOrderStatus: (orderId: string, status: Order["status"]) => void;
  cancelOrder: (orderId: string, reason: string) => void;
  applyCoupon: (coupon: Coupon) => void;
  removeCoupon: () => void;
  selectTable: (table: Table | null) => void;
  addMenuItem: (menuItem: MenuItem) => void;
  updateMenuItem: (menuItem: MenuItem) => void;
  deleteMenuItem: (id: string) => void;
  updateTableStatus: (tableId: string, status: Table["status"]) => void;
  addTableOrder: (
    tableId: string,
    items: CartItem[],
    totals: any,
    customerInfo?: any,
  ) => void;
  payTableOrder: (
    tableId: string,
    orderId: string,
    paymentMethod: string,
  ) => void;
  cancelTableOrder: (tableId: string, orderId: string, reason: string) => void;
  clearTableOrders: (tableId: string) => void;
  // New add-on methods
  addAddOnCategory: (category: AddOnCategory) => void;
  updateAddOnCategory: (category: AddOnCategory) => void;
  deleteAddOnCategory: (categoryId: string) => void;
  addAddOnOption: (categoryId: string, option: AddOnOption) => void;
  updateAddOnOption: (categoryId: string, option: AddOnOption) => void;
  deleteAddOnOption: (categoryId: string, optionId: string) => void;
  addSpiceLevel: (spiceLevel: SpiceLevel) => void;
  updateSpiceLevel: (spiceLevel: SpiceLevel) => void;
  deleteSpiceLevel: (id: string) => void;
  toggleSpiceLevelStatus: (id: string) => void;
  setTables: (tables: Table[]) => void; // expose setTables
  calculateTotals: () => {
    subtotal: number;
    tax: number;
    serviceCharge: number;
    discount: number;
    total: number;
  };
}

const POSContext = createContext<POSContextType | undefined>(undefined);

export const usePOS = () => {
  const context = useContext(POSContext);
  if (context === undefined) {
    throw new Error("usePOS must be used within a POSProvider");
  }
  return context;
};

export const POSProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(posReducer, initialState);

  const addToCart = (
    menuItem: MenuItem,
    modifiers: Modifier[] = [],
    addOns: SelectedAddOn[] = [],
    quantity = 1,
  ) => {
    dispatch({
      type: "ADD_TO_CART",
      payload: { menuItem, modifiers, addOns, quantity },
    });
  };

  const removeFromCart = (id: string) => {
    dispatch({ type: "REMOVE_FROM_CART", payload: id });
  };

  const updateQuantity = (id: string, quantity: number) => {
    dispatch({ type: "UPDATE_QUANTITY", payload: { id, quantity } });
  };

  const clearCart = () => {
    dispatch({ type: "CLEAR_CART" });
  };

  const createOrder = (orderData: Partial<Order>) => {
    dispatch({ type: "CREATE_ORDER", payload: orderData });
  };

  const updateOrderStatus = (orderId: string, status: Order["status"]) => {
    dispatch({ type: "UPDATE_ORDER_STATUS", payload: { orderId, status } });
  };

  const cancelOrder = (orderId: string, reason: string) => {
    dispatch({ type: "CANCEL_ORDER", payload: { orderId, reason } });
  };

  const applyCoupon = (coupon: Coupon) => {
    dispatch({ type: "APPLY_COUPON", payload: coupon });
  };

  const removeCoupon = () => {
    dispatch({ type: "REMOVE_COUPON" });
  };

  const selectTable = (table: Table | null) => {
    dispatch({ type: "SELECT_TABLE", payload: table });
  };

  const addMenuItem = (menuItem: MenuItem) => {
    dispatch({ type: "ADD_MENU_ITEM", payload: menuItem });
  };

  const updateMenuItem = (menuItem: MenuItem) => {
    dispatch({ type: "UPDATE_MENU_ITEM", payload: menuItem });
  };

  const deleteMenuItem = (id: string) => {
    dispatch({ type: "DELETE_MENU_ITEM", payload: id });
  };

  const updateTableStatus = (tableId: string, status: Table["status"]) => {
    dispatch({ type: "UPDATE_TABLE_STATUS", payload: { tableId, status } });
  };

  const addTableOrder = (
    tableId: string,
    items: CartItem[],
    totals: any,
    customerInfo?: any,
  ) => {
    dispatch({
      type: "ADD_TABLE_ORDER",
      payload: { tableId, items, totals, customerInfo },
    });
  };

  const payTableOrder = (
    tableId: string,
    orderId: string,
    paymentMethod: string,
  ) => {
    dispatch({
      type: "PAY_TABLE_ORDER",
      payload: { tableId, orderId, paymentMethod },
    });
  };

  const cancelTableOrder = (
    tableId: string,
    orderId: string,
    reason: string,
  ) => {
    dispatch({
      type: "CANCEL_TABLE_ORDER",
      payload: { tableId, orderId, reason },
    });
  };

  const clearTableOrders = (tableId: string) => {
    dispatch({ type: "CLEAR_TABLE_ORDERS", payload: tableId });
  };

  // New add-on methods
  const addAddOnCategory = (category: AddOnCategory) => {
    dispatch({ type: "ADD_ADDON_CATEGORY", payload: category });
  };

  const updateAddOnCategory = (category: AddOnCategory) => {
    dispatch({ type: "UPDATE_ADDON_CATEGORY", payload: category });
  };

  const deleteAddOnCategory = (categoryId: string) => {
    dispatch({ type: "DELETE_ADDON_CATEGORY", payload: categoryId });
  };

  const addAddOnOption = (categoryId: string, option: AddOnOption) => {
    dispatch({ type: "ADD_ADDON_OPTION", payload: { categoryId, option } });
  };

  const updateAddOnOption = (categoryId: string, option: AddOnOption) => {
    dispatch({ type: "UPDATE_ADDON_OPTION", payload: { categoryId, option } });
  };

  const deleteAddOnOption = (categoryId: string, optionId: string) => {
    dispatch({
      type: "DELETE_ADDON_OPTION",
      payload: { categoryId, optionId },
    });
  };

  const addSpiceLevel = (spiceLevel: SpiceLevel) => {
    dispatch({ type: "ADD_SPICE_LEVEL", payload: spiceLevel });
  };

  const updateSpiceLevel = (spiceLevel: SpiceLevel) => {
    dispatch({ type: "UPDATE_SPICE_LEVEL", payload: spiceLevel });
  };

  const deleteSpiceLevel = (id: string) => {
    dispatch({ type: "DELETE_SPICE_LEVEL", payload: id });
  };

  const toggleSpiceLevelStatus = (id: string) => {
    dispatch({ type: "TOGGLE_SPICE_LEVEL_STATUS", payload: id });
  };

  const setTables = (tables: Table[]) => {
    dispatch({ type: "SET_TABLES", payload: tables });
  };

  const calculateTotals = () => {
    const subtotal = state.cart.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = subtotal * 0; // 18% GST
    const serviceCharge = subtotal * 0; // 5% service charge

    let discount = 0;
    if (state.appliedCoupon) {
      if (state.appliedCoupon.type === "percentage") {
        discount = (subtotal * state.appliedCoupon.value) / 100;
        if (state.appliedCoupon.maxDiscount) {
          discount = Math.min(discount, state.appliedCoupon.maxDiscount);
        }
      } else {
        discount = state.appliedCoupon.value;
      }
    }

    const total = subtotal + tax + serviceCharge - discount;

    return {
      subtotal,
      tax,
      serviceCharge,
      discount,
      total: Math.max(0, total),
    };
  };

  return (
    <POSContext.Provider
      value={{
        state,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        createOrder,
        updateOrderStatus,
        cancelOrder,
        applyCoupon,
        removeCoupon,
        selectTable,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        updateTableStatus,
        addTableOrder,
        payTableOrder,
        cancelTableOrder,
        clearTableOrders,
        addAddOnCategory,
        updateAddOnCategory,
        deleteAddOnCategory,
        addAddOnOption,
        updateAddOnOption,
        deleteAddOnOption,
        addSpiceLevel,
        updateSpiceLevel,
        deleteSpiceLevel,
        toggleSpiceLevelStatus,
        setTables,
        calculateTotals,
      }}
    >
      {children}
    </POSContext.Provider>
  );
};
