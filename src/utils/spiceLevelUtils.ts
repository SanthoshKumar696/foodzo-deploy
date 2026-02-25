// utils/spiceLevelUtils.ts
export const getSpiceLevelInfo = (levelId?: number) => {
  if (!levelId || levelId < 1 || levelId > 6) return null;
  
  const levels = {
    1: { name: "Mild", icon: "🫑", color: "green" },
    2: { name: "Medium", icon: "🌶️", color: "yellow" },
    3: { name: "Hot", icon: "🌶️🌶️", color: "orange" },
    4: { name: "Very Hot", icon: "🌶️🌶️🌶️", color: "red" },
    5: { name: "Extra Hot", icon: "🔥", color: "purple" },
    6: { name: "Insane", icon: "🔥🔥🔥", color: "black" }
  };

  return levels[levelId as keyof typeof levels];
};

export const getSpiceLevelColorClass = (levelId?: number) => {
  if (!levelId || levelId < 1 || levelId > 6) return "bg-gray-100 text-gray-600";
  
  const colors = {
    1: "bg-red-100 text-red-800 border-red-300",
    2: "bg-yellow-100 text-yellow-800 border-yellow-300",
    3: "bg-orange-100 text-orange-800 border-orange-300",
    4: "bg-red-100 text-red-800 border-red-300",
    5: "bg-purple-100 text-purple-800 border-purple-300",
    6: "bg-gray-900 text-white border-gray-700"
  };

  return colors[levelId as keyof typeof colors];
};
