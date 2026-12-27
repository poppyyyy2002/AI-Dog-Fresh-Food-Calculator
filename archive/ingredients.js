// 常見狗狗鮮食食材營養資料庫（每 100g 可食部數值，參考 USDA / 台灣衛福部食品營養成分資料庫）
export const INGREDIENTS = [
  // 肉類
  { id: 'chicken_breast', name: '雞胸肉（去皮）', category: '肉類', kcal: 116, protein: 23.3, fat: 1.9, carbs: 0, ca: 11, p: 210, omega3: 0.04, vitE: 0.2 },
  { id: 'chicken_thigh', name: '雞腿肉（去皮）', category: '肉類', kcal: 140, protein: 19.3, fat: 6.4, carbs: 0, ca: 10, p: 175, omega3: 0.06, vitE: 0.3 },
  { id: 'beef_lean', name: '牛絞肉（瘦）', category: '肉類', kcal: 176, protein: 21.4, fat: 9.5, carbs: 0, ca: 12, p: 195, omega3: 0.05, vitE: 0.4 },
  { id: 'pork_tenderloin', name: '豬里肌（瘦）', category: '肉類', kcal: 143, protein: 21.2, fat: 5.8, carbs: 0, ca: 6, p: 220, omega3: 0.03, vitE: 0.2 },
  { id: 'duck_breast', name: '鴨胸肉（去皮）', category: '肉類', kcal: 135, protein: 19.9, fat: 5.4, carbs: 0, ca: 11, p: 200, omega3: 0.08, vitE: 0.3 },

  // 魚類
  { id: 'salmon', name: '鮭魚', category: '魚類', kcal: 208, protein: 20.4, fat: 13.4, carbs: 0, ca: 12, p: 240, omega3: 2.26, vitE: 1.1 },
  { id: 'mackerel', name: '鯖魚', category: '魚類', kcal: 205, protein: 18.6, fat: 13.9, carbs: 0, ca: 15, p: 217, omega3: 2.67, vitE: 1.5 },
  { id: 'cod', name: '鱈魚', category: '魚類', kcal: 82, protein: 17.8, fat: 0.7, carbs: 0, ca: 16, p: 203, omega3: 0.28, vitE: 0.4 },

  // 內臟與蛋
  { id: 'chicken_liver', name: '雞肝', category: '內臟/蛋', kcal: 119, protein: 16.9, fat: 4.8, carbs: 0.7, ca: 8, p: 297, omega3: 0.1, vitE: 0.7 },
  { id: 'egg', name: '雞蛋（全蛋）', category: '內臟/蛋', kcal: 143, protein: 12.6, fat: 9.5, carbs: 0.7, ca: 56, p: 198, omega3: 0.08, vitE: 1.05 },

  // 澱粉類
  { id: 'sweet_potato', name: '地瓜（蒸熟）', category: '澱粉', kcal: 90, protein: 2.0, fat: 0.2, carbs: 20.7, ca: 38, p: 54, omega3: 0, vitE: 0.7 },
  { id: 'pumpkin', name: '南瓜（蒸熟）', category: '澱粉', kcal: 26, protein: 1.0, fat: 0.1, carbs: 6.5, ca: 21, p: 44, omega3: 0, vitE: 1.06 },
  { id: 'brown_rice', name: '糙米飯（熟）', category: '澱粉', kcal: 111, protein: 2.6, fat: 0.9, carbs: 23.0, ca: 10, p: 83, omega3: 0.01, vitE: 0.2 },
  { id: 'oatmeal', name: '燕麥片（熟）', category: '澱粉', kcal: 71, protein: 2.5, fat: 1.5, carbs: 12.0, ca: 9, p: 77, omega3: 0.02, vitE: 0.1 },

  // 蔬菜類
  { id: 'broccoli', name: '青花菜（花椰菜）', category: '蔬菜', kcal: 34, protein: 2.8, fat: 0.4, carbs: 6.6, ca: 47, p: 66, omega3: 0.02, vitE: 0.78 },
  { id: 'carrot', name: '紅蘿蔔', category: '蔬菜', kcal: 41, protein: 0.9, fat: 0.2, carbs: 9.6, ca: 33, p: 35, omega3: 0, vitE: 0.66 },
  { id: 'cabbage', name: '高麗菜', category: '蔬菜', kcal: 25, protein: 1.3, fat: 0.1, carbs: 5.8, ca: 40, p: 26, omega3: 0, vitE: 0.15 },
  { id: 'bok_choy', name: '青江菜', category: '蔬菜', kcal: 13, protein: 1.5, fat: 0.2, carbs: 2.2, ca: 105, p: 37, omega3: 0.05, vitE: 0.1 },
  { id: 'spinach', name: '菠菜', category: '蔬菜', kcal: 23, protein: 2.9, fat: 0.4, carbs: 3.6, ca: 99, p: 49, omega3: 0.14, vitE: 2.0 },

  // 油脂與營養補充品
  { id: 'fish_oil', name: '魚油（寵物用）', category: '油脂/補充品', kcal: 900, protein: 0, fat: 100, carbs: 0, ca: 0, p: 0, omega3: 30.0, vitE: 10.0 },
  { id: 'eggshell_powder', name: '蛋殼粉（純天然補鈣）', category: '油脂/補充品', kcal: 0, protein: 0, fat: 0, carbs: 0, ca: 38000, p: 100, omega3: 0, vitE: 0 },
  { id: 'olive_oil', name: '橄欖油', category: '油脂/補充品', kcal: 884, protein: 0, fat: 100, carbs: 0, ca: 0, p: 0, omega3: 0.76, vitE: 14.3 },
];

// 對狗狗有毒或高風險的禁忌食材
export const TOXIC_FOODS = [
  { keyword: '洋蔥', reason: '含硫化物，會破壞紅血球導致溶血性貧血' },
  { keyword: '大蒜', reason: '蔥蒜類含硫化物，會引發溶血性貧血' },
  { keyword: '韭菜', reason: '蔥蒜類對犬隻具高度毒性' },
  { keyword: '葡萄', reason: '可能導致急性腎衰竭，葡萄乾亦同' },
  { keyword: '巧克力', reason: '含可可鹼與咖啡因，會引起心律不整與抽搐' },
  { keyword: '夏威夷豆', reason: '會導致後肢無力、嘔吐、發燒與震顫' },
  { keyword: '木糖醇', reason: '會引發劇烈低血糖與急性肝衰竭' },
  { keyword: '酪梨', reason: '含 Persin 毒素，可能引起嘔吐與腹瀉' },
  { keyword: '生蛋白', reason: '含卵白素會阻礙生物素（維生素 B7）吸收' },
  { keyword: '骨頭', reason: '煮熟的禽類骨頭易碎裂刺傷腸胃道' },
];
