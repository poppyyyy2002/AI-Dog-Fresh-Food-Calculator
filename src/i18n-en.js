/**
 * i18n-en.js — 繁體中文 ↔ English 完整翻譯引擎
 * 使用 WeakMap 保留每個文字節點的原始繁中內容，支援無損來回切換
 */
(function () {
  const EXACT = {
    // === 導覽與共用 ===
    "檔案": "Profile",
    "熱量": "Calories",
    "配餐": "Planner",
    "食材": "Foods",
    "飼料": "Kibble",
    "去配餐 →": "Go to Planner →",
    "基本資料": "Basic Info",
    "新增": "Add",
    "取消": "Cancel",
    "儲存": "Save",
    "關閉": "Close",
    "清空": "Clear",
    "清空清單": "Clear All",
    "收合": "Collapse",
    "展開": "Expand",
    "加入配餐": "Add",
    "＋ 新增狗狗": "＋ Add Dog",
    "狗狗檔案": "Dog Profile",

    // === 新手引導 ===
    "新手引導": "Quick Start",
    "3 步驟快速開始幫狗狗配鮮食": "3 easy steps to start fresh feeding",
    "不再顯示 ×": "Dismiss ×",
    "填寫狗狗體重": "Add dog's weight",
    "自動算出每日熱量": "Auto-calc daily kcal",
    "調整鮮食比例": "Set fresh ratio",
    "換算早晚每餐份量": "Split per meal",
    "挑選今天食材": "Pick ingredients",
    "查看營養燈號與採買單": "Check score & list",

    // === 狗狗檔案表單 ===
    "名字": "Name",
    "體重 (kg)": "Weight (kg)",
    "年紀（歲）": "Age (yrs)",
    "活動量": "Activity",
    "體型": "Size",
    "備註": "Health Notes",
    "請選擇活動量": "Select activity",
    "幾乎不外出": "Very low",
    "30 分鐘 / 天": "30 min / day",
    "30～90 分鐘 / 天": "30–90 min / day",
    "1.5 小時以上 / 天": "1.5+ hrs / day",
    "高強度訓練": "High / Working",
    "請選擇體型": "Select size",
    "超小型（2 公斤以下）": "Toy (< 2 kg)",
    "迷你型（2～4 公斤）": "Mini (2–4 kg)",
    "小型（4～7 公斤）": "Small (4–7 kg)",
    "偏大小型（7～11 公斤）": "Small-Med (7–11 kg)",
    "中型（11～18 公斤）": "Medium (11–18 kg)",
    "偏大中型（18～25 公斤）": "Med-Large (18–25 kg)",
    "大型（25～40 公斤）": "Large (25–40 kg)",
    "超大型（40 公斤以上）": "Giant (40+ kg)",
    "急性胰臟炎": "Acute Pancreatitis",
    "慢性胰臟炎": "Chronic Pancreatitis",
    "慢性腎臟病": "CKD (Kidney)",
    "心臟病": "Heart Disease",
    "急性腸胃炎": "Gastroenteritis",
    "泌尿道結石": "Urinary Stones",
    "糖尿病": "Diabetes",
    "肝臟疾病": "Liver Disease",
    "開心": "Happy",
    "餓餓": "Hungry",
    "驚訝": "Wow",
    "想睡": "Sleepy",
    "調皮": "Silly",
    "撒嬌": "Clingy",
    "基礎代謝 RER": "Resting Energy (RER)",
    "每日需求 DER": "Daily Energy (DER)",

    // === AI 專屬獸醫師 ===
    "AI 專屬獸醫師": "AI Vet Advisor",
    "按照狗狗檔案建議": "Profile-based Advice",
    "按下按鈕，更了解狗狗吧！": "Tap the button to learn about your dog!",
    "優先推薦": "Recommended",
    "建議避開": "Avoid",
    "餵食小叮嚀": "Feeding Tips",
    "分析中…": "Analyzing…",
    "Try Again": "Try Again",

    // === 過敏清單（Allergies） ===
    "過敏清單": "Allergies",
    "勾選後會在「配餐」與「食材表」自動標示提醒（每隻狗狗獨立保存）": "Checked items are flagged in Meal Planner & Food Guide (saved per dog)",
    "雞肉": "Chicken",
    "牛肉": "Beef",
    "豬肉": "Pork",
    "鴨肉": "Duck",
    "魚類": "Fish",
    "海鮮": "Seafood",
    "蛋": "Egg",
    "乳製品": "Dairy",
    "大豆": "Soy",
    "小麥": "Wheat",
    "玉米": "Corn",
    "羊肉": "Lamb",

    // === 日常紀錄 & 狗狗吃飯狀況 ===
    "日常紀錄": "Daily Log",
    "在月曆選日期，快速記錄狗狗的日常": "Pick a date on the calendar to log weight & meals",
    "日": "S", "一": "M", "二": "T", "三": "W", "四": "T", "五": "F", "六": "S",
    "已紀錄": "Logged",
    "已選擇": "Selected",
    "記錄": "Log",
    "維持平穩": "Stable",
    "狗狗吃飯狀況": "Eating Status",
    "存日記": "Save",
    "已儲存 ✓": "Saved ✓",
    "吃光光": "Finished",
    "剛剛好": "Just Right",
    "吃不完": "Leftovers",
    "太油了": "Too Oily",
    "不喜歡": "Disliked",
    "便便正常": "Normal Stool",
    "便便異常": "Odd Stool",
    "拉肚子": "Diarrhea",

    // === 熱量 & 每餐份量拆分 & 7 Days Plan ===
    "熱量與混餵比例": "Calories & Ratio",
    "拖曳骨頭滑桿調整比例，系統會即時換算每天的鮮食與飼料": "Drag the slider to adjust fresh & kibble ratio",
    "飼料和鮮食比例": "Kibble / Fresh Ratio",
    "飼料熱量標示": "Kibble Calories",
    "基礎代謝（RER）": "Resting Energy (RER)",
    "每日需求（DER）": "Daily Energy (DER)",
    "鮮食建議": "Fresh Target",
    "搭配飼料建議": "Kibble Target",
    "每天分幾餐餵？": "Meals per day?",
    "1 餐": "1 Meal",
    "2 餐": "2 Meals",
    "3 餐": "3 Meals",
    "每餐鮮食": "Fresh / meal",
    "每餐飼料": "Kibble / meal",
    "狗狗第一次吃鮮食嗎？慢慢換才不會拉肚子": "New to fresh food? Transition slowly to protect tummy",
    "每天觀察便便形狀！若出現軟便或拉肚子，先退回前一階段多吃 2 天再往上加。": "Check stool daily! If soft or runny, stay on the previous stage for 2 extra days.",
    "到上方填寫狗狗體重後，每一階段就會自動換算精準的鮮食熱量與飼料克數！": "Enter your dog's weight in Profile to auto-calculate exact kcal and grams per stage.",

    // === 食材搭配（Meal Planner） & 拍照辨識 ===
    "食材搭配": "Meal Planner",
    "智慧分析": "Smart Calc",
    "輸入或點選手邊有的食材，自動估算份量、重點與營養缺口": "Add ingredients on hand to get portions, tips & nutrient gaps",
    "快選常見食材": "Quick Picks",
    "肉": "Meat",
    "菜": "Veg",
    "油": "Oil",
    "點心": "Treat",
    "補充": "Supp",
    "瀏覽完整 270+ 食材 →": "Browse 300+ Foods →",
    "常用食譜": "Saved Recipes",
    "碗裡已有": "In Bowl",
    "碗裡還是空的喔": "Your bowl is empty",
    "點幾個上面的快選食材，或輸入手邊有的肉、菜、澱粉，馬上幫你算份量與營養缺口": "Tap quick picks or type ingredients above to calculate portions & gaps",
    "拍照辨識": "Photo Scan",
    "拍下飼料背面成分表或桌上食材，自動抓過敏原、危險成分與參考熱量": "Snap a kibble label or ingredient to detect allergens, risks & kcal",
    "上傳／拍照分析": "Upload / Scan",
    "正在請 Gemini 辨識圖片內容，請稍候…": "Scanning image with Gemini AI…",
    "分析完成": "Done",
    "套用熱量到計算機": "Apply kcal",
    "可安心": "Safe",
    "少量留意": "Caution",
    "建議避開": "Avoid",
    "危險禁用": "Toxic",
    "已加入配餐": "Added to bowl",

    // === 備餐 & 營養燈號 & 3 張 Bento ===
    "今天備餐幾天份？": "Meal Prep Days?",
    "1 天": "1 Day",
    "3 天": "3 Days",
    "5 天": "5 Days",
    "7 天": "7 Days",
    "收藏配方": "Save",
    "複製採買單": "Copy List",
    "下載分享圖": "Save PNG",
    "今天的營養夠嗎？": "Nutrition Check",
    "有涵蓋": "Covered",
    "飼料補": "Via Kibble",
    "缺": "Missing",
    "蛋白質": "Protein",
    "鈣質": "Calcium",
    "內臟": "Organs",
    "碘": "Iodine",
    "維生素E": "Vit E",
    "鮮食": "Fresh",
    "缺乏的營養": "Nutrient Gaps",
    "已涵蓋關鍵營養 ✓": "Key nutrients covered ✓",
    "長期全鮮食仍建議輪替或搭預混粉。": "Rotate proteins or add a premix for long-term full fresh diets.",
    "蛋白": "Protein",
    "鈣": "Calcium",
    "維生素D": "Vit D",
    "鋅": "Zinc",
    "查看適合飼料 →": "View matching kibble →",
    "食材份量＆重點": "Portions & Tips",
    "烹調": "Cook",
    "優點": "Pros",
    "缺點": "Cons",
    "未收錄・待確認": "Unknown・Verify",
    "尚未收錄此食材，不估算份量以免誤餵。請先確認狗狗是否可食：": "Not in database yet—no portion guessed. Please verify safety first:",
    "詢問 AI 確認": "Ask AI",
    "查詢安全食材表": "Check Food Guide",
    "AI 建議": "AI Tip",
    "類別估算": "Est.",

    // === 鮮食搭配建議句 ===
    "填體重後自動算克數": "Add weight for grams",
    "拉高比例即可算克數": "Raise fresh ratio for grams",
    "可調成 10～20% 當加菜，並同步減飼料": "Try 10–20% as a topper and reduce kibble accordingly",
    "飼料已含基礎維礦，鮮食無調味煮熟即可": "Kibble covers base vitamins; serve fresh food cooked & plain",
    "早晚分開或拌勻，建議加好油（Omega-3）": "Mix or split AM/PM; add Omega-3 oil after cooling",
    "鮮食偏高，建議補鈣、D/E、鋅與碘": "High fresh ratio—add calcium, Vit D/E, zinc & iodine",
    "全鮮食必補：鈣、Omega-3、D/E、鋅、碘、錳": "Full fresh requires: Ca, Omega-3, D/E, Zn, I, Mn",
    "幼犬建議保留較高比例幼犬飼料": "Keep a higher ratio of puppy kibble for growth",
    "高齡犬選低脂熟軟、少量多餐": "Seniors: choose soft, low-fat, smaller frequent meals",
    "胰臟炎：避肥肉與過量油，選白肉": "Pancreatitis: avoid fatty cuts & excess oil",
    "腎臟病：控磷，內臟請遵醫囑": "Kidney: limit phosphorus & follow vet advice on organs",
    "糖尿病：少精緻澱粉與高糖果": "Diabetes: limit refined starches & sugary fruits",
    "結石：避開菠菜，多補水分": "Stones: avoid spinach and increase water intake",
    "腸胃炎：白肉＋軟飯，暫避高纖": "GI upset: lean white meat + soft rice, pause high fiber",
    "肝臟病：控管內臟份量": "Liver: carefully limit organ amounts",

    // === Fresh Food Guide ===
    "狗狗鮮食食材": "Fresh Food Guide",
    "肉類、海鮮與蛋": "Meat, Fish & Eggs",
    "蔬菜 / 菇 / 藻": "Veggies / Fungi",
    "澱粉": "Starches",
    "油脂": "Oils",
    "水果與堅果": "Fruits & Nuts",
    "必備營養": "Essentials",
    "禁止與避開": "Toxic & Avoid",
    "類別": "Category",
    "注意事項": "Notes",
    "主要特點": "Highlights",
    "風險說明": "Risks",
    "找不到符合的食材": "No matching foods found",
    "鴨肉與鵝肉": "Duck & Goose",
    "火雞與鳥類": "Turkey & Poultry",
    "特殊紅肉": "Novel Red Meat",
    "脂肪魚類": "Fatty Fish",
    "白肉魚類": "White Fish",
    "甲殼與軟體海鮮": "Shellfish & Squid",
    "蛋類": "Eggs",
    "肌肉型內臟": "Muscle Organs",
    "植物性蛋白": "Plant Protein",
    "肝臟類": "Liver",
    "腎臟類": "Kidney",
    "脾臟類": "Spleen",
    "其他腺體與腦": "Other Glands & Brain",
    "深綠色葉菜": "Dark Leafy Greens",
    "淺色葉菜與花菜": "Light Greens & Crucifers",
    "瓜果類": "Melons & Squash",
    "茄科與豆莢類": "Peppers & Beans",
    "根莖與莖菜類": "Roots & Stems",
    "菇菌類": "Mushrooms",
    "海藻類": "Seaweeds",
    "根莖薯類": "Tubers & Roots",
    "全穀雜糧類": "Whole Grains",
    "精緻澱粉類": "Refined Starches",
    "豆類澱粉": "Legumes",
    "海洋動物 Omega-3": "Marine Omega-3",
    "微藻類 Omega-3": "Algae Omega-3",
    "植物性 Omega-3": "Plant Omega-3",
    "Omega-9 單元不飽和": "Omega-9 Oils",
    "Omega-6 植物油": "Omega-6 Oils",
    "中鏈脂肪酸": "MCT Oil",
    "水果類": "Fruits",
    "堅果與種子": "Nuts & Seeds",
    "維生素 D": "Vitamin D",
    "膽鹼與錳": "Choline & Mn",
    "劇毒禁用": "Toxic",
    "劇毒／有害": "Toxic / Harmful",
    "高風險": "High Risk",
    "絕對不可誤餵": "NEVER FEED",
    "（蔥蒜類）": "(Alliums)",
    "（水果堅果）": "(Fruits & Nuts)",
    "（飲品與糖）": "(Drinks & Sugar)",
    "（生食植栽）": "(Raw & Plants)",
    "（高脂帶骨）": "(Fatty & Bones)",
    "（海鮮加工）": "(Processed Seafood)",
    "（重鹹調味）": "(Salty & Spiced)",
    "（乳品點心）": "(Dairy & Sweets)",

    // === Dog Kibble Guide ===
    "狗狗飼料指南": "Dog Kibble Guide",
    "依照狗狗類型、產地與飼料型態快速挑選合適品牌": "Browse kibbles by dog type, origin, process & size",
    "依狗狗類型": "By Dog Type",
    "依產地與品牌": "By Origin",
    "依飼料型態": "By Process",
    "依顆粒區分": "By Kibble Size",
    "狗狗類型": "Dog Type",
    "特點": "Features",
    "飼料品牌": "Brands",
    "區域／產地": "Origin",
    "顆粒大小／形狀": "Kibble Size",
    "適合對象與特點": "Best For",
    "代表飼料": "Examples",
    "根據狗狗檔案填寫的資料推薦！": "Recommended from your dog's profile!",
    "點任一品牌可帶入參考熱量（kcal/100g）": "Tap any brand to apply estimated kcal/100g",
    "符合狗狗": "Best Match",
    "找不到符合關鍵字的飼料或品牌": "No matching kibble or brand found",
    "試試其他詞，例如：ACANA、處方、低脂、紐西蘭": "Try another term: ACANA, Rx, low-fat, NZ",
    // Kibble row titles & descriptions
    "幼犬（離乳～1歲）": "Puppy (weaning–1 yr)",
    "高蛋白、高熱量、DHA、均衡鈣磷比、小顆粒": "High protein & kcal, DHA, balanced Ca:P, small kibbles",
    "成犬（1～7歲）": "Adult (1–7 yrs)",
    "維持肌肉量與代謝，依活動量選蛋白與脂肪比": "Supports muscle & metabolism; match fat/protein to activity",
    "熟齡／高齡犬（7～10歲）": "Senior (7–10 yrs)",
    "低磷護腎、適度低卡、好消化蛋白、關節保養": "Lower phosphorus, lighter kcal, easy digestion, joint care",
    "超高齡犬（11～12歲+）": "Super Senior (11–12+ yrs)",
    "極易消化與泡軟小顆粒、EPA/DHA 護心護腦、控磷低鈉與抗氧化": "Softenable tiny kibbles, EPA/DHA for heart/brain, low Na/P",
    "小型／品種專用": "Small / Breed Specific",
    "小顆粒好咬、能量密度高、護齒、皮毛保養與室內便便除臭": "Easy-to-chew kibbles, dental & coat care, indoor odor control",
    "大型／巨型犬": "Large / Giant Breed",
    "控制成長速度與鈣磷比、大顆粒、關節保健": "Controlled growth & Ca:P, big kibbles, joint support",
    "過敏／皮膚敏感": "Allergies / Sensitive Skin",
    "單一動物蛋白（鹿、羊、鴨、海魚）、無穀低敏、EPA/DHA": "Single novel protein (venison, lamb, duck, fish) + EPA/DHA",
    "腸胃敏感／軟便": "Sensitive Stomach",
    "溫和好消化蛋白、益生菌／益菌生、膳食纖維": "Gentle digestible protein, pre/probiotics & fiber",
    "心臟／支氣管保養": "Heart / Bronchial Care",
    "低鈉控鹽、牛磺酸／左旋肉鹼、Omega-3，建議泡軟防嗆咳（心臟病須獸醫評估）": "Low sodium, taurine/L-carnitine, Omega-3; soften to prevent coughing",
    "挑嘴犬": "Picky Eaters",
    "高含肉量、原肉香氣、凍乾或濕食混搭": "High meat content, natural aroma, freeze-dried toppers",
    "體重管理／結紮": "Weight Control / Neutered",
    "低脂、高纖維增加飽足感、維持肌肉不流失": "Low fat, high fiber for satiety while preserving muscle",
    "特殊疾病（處方）": "Prescription (Vet Diet)",
    "須獸醫評估，精準控制蛋白、磷、鈉或脂肪比例": "Vet-supervised; precisely balanced protein, P, Na or fat",
    "加拿大": "Canada",
    "全球無穀天然糧主力產區，涵蓋高肉量、親民天然糧與低溫烘焙糧。": "Hub for grain-free, high-meat & slow-baked natural kibbles.",
    "美國": "USA",
    "品牌數最多，涵蓋科學處方、凍乾與高蛋白、脫水糧及 WDJ 推薦日常糧。": "Largest range: vet diets, freeze-dried, dehydrated & WDJ picks.",
    "紐西蘭": "New Zealand",
    "放牧肉源與稀有肉類（鹿肉、袋鼠、草飼羊），主打風乾、凍乾與高含肉量主食。": "Pasture-raised & novel meats; air-dried & freeze-dried leaders.",
    "歐洲": "Europe",
    "皇家專攻品種與臨床處方糧；法米納 N&D 與海洋系列在高階乾糧市佔率極高。": "Royal Canin breed/Rx diets & Farmina N&D premium lines.",
    "韓國": "Korea",
    "主打高肉類蛋白、無穀低敏與獨立小包裝防潮設計。": "High-protein, grain-free formulas in fresh mini-packs.",
    "台灣": "Taiwan",
    "主打新鮮在地配送、機能保健配方與小包裝好保存。": "Fresh local delivery, functional health formulas & small packs.",
    "傳統乾糧": "Extruded Kibble",
    "最普遍、性價比高、好保存；高溫高壓製程部分營養需額外噴塗": "Most common, budget-friendly, shelf-stable; vitamins sprayed post-cook",
    "低溫烘焙糧": "Slow-Baked",
    "低溫慢烘保留較多原食材營養與香氣、表面不油膩；單價較高": "Slow-baked to retain nutrients & aroma, less greasy; pricier",
    "風乾／微蒸熟成": "Air-Dried / Gently Steamed",
    "肉含量極高（達 90%+）、口感似肉乾、適口性極佳；單價高": "90%+ meat, jerky-like, ultra palatable; premium price",
    "冷凍乾燥": "Freeze-Dried",
    "生食急凍脫水保留完整酵素與營養；可加水還原或混乾糧": "Raw frozen & dried to preserve enzymes; rehydrate or crumble",
    "脫水糧": "Dehydrated",
    "溫和脫水製程，加水還原成濕食糊狀，好消化且補水佳": "Add warm water for a gentle, hydrating stew texture",
    "極小／迷你顆粒": "Tiny / Mini",
    "約 5～8 mm": "~5–8 mm",
    "適合超小型犬（吉娃娃、約克夏、博美）或牙口退化老犬，好咬好吞不易噎": "For toy breeds or seniors with few teeth; easy to chew & swallow",
    "小顆粒": "Small",
    "約 8～10 mm": "~8–10 mm",
    "適合小型室內犬、貴賓、瑪爾濟斯與偏大小型犬，兼具咀嚼感與適口性": "For small indoor breeds (Poodle, Maltese); balanced crunch",
    "中顆粒": "Medium",
    "約 10～14 mm": "~10–14 mm",
    "適合中型犬與一般成犬（如柴犬、柯基、米克斯），標準嚼勁不易直接吞": "For medium breeds (Shiba, Corgi); encourages chewing",
    "大顆粒": "Large",
    "約 14～20 mm+": "~14–20 mm+",
    "適合大型／巨型犬（黃金、哈士奇、拉拉），放慢進食速度、減少狼吞虎嚥": "For large/giant breeds; slows down gulping",
    "泡軟友善／扁片": "Softenable / Flat",
    "易吸水・軟質": "Easy soak・Soft",
    "適合超高齡犬、支氣管敏感或無牙犬；溫水 5～10 分鐘即可軟化拌鮮食": "Great for super seniors or bronchial dogs; softens in 5–10 min",

    // === 常見食材名（快選與示範餐） ===
    "雞胸肉": "Chicken Breast",
    "去皮雞腿肉": "Skinless Chicken Thigh",
    "雞里肌": "Chicken Tender",
    "鴨胸": "Duck Breast",
    "牛腱": "Beef Shank",
    "牛絞肉": "Lean Ground Beef",
    "腰內肉": "Pork Tenderloin",
    "鮭魚": "Salmon",
    "沙丁魚": "Sardines",
    "鯛魚": "Tilapia",
    "巴沙魚": "Basa Fish",
    "多利魚": "Dory Fish",
    "雞蛋": "Egg",
    "雞肝": "Chicken Liver",
    "雞心": "Chicken Heart",
    "綠花椰菜": "Broccoli",
    "紅蘿蔔": "Carrot",
    "高麗菜": "Cabbage",
    "青江菜": "Bok Choy",
    "櫛瓜": "Zucchini",
    "南瓜": "Pumpkin",
    "地瓜": "Sweet Potato",
    "糙米": "Brown Rice",
    "白米飯": "White Rice",
    "鮭魚油": "Salmon Oil",
    "蛋殼粉": "Eggshell Powder",
    "藍莓": "Blueberry",
    "蘋果": "Apple",
  };

  const PLACEHOLDERS = {
    "狗狗的名字": "Dog's name",
    "例如：8.5": "e.g. 6.0",
    "請輸入歲數（例如：3）": "Age in years (e.g. 5)",
    "請輸入或選擇備註": "Type or select notes",
    "新增忌口關鍵字（如：芋頭）": "Add allergen keyword",
    "體重 (kg)": "Weight (kg)",
    "簡短記錄（如：換季抓癢、晚上咳嗽 2 聲）": "Short note (leftovers, soft stool...)",
    "輸入食材（如：雞胸肉、鮭魚、南瓜、豬肉）": "Type food (e.g. chicken, salmon, pumpkin)",
    "幫這套食譜取個名字（如：平日雞胸減重餐）": "Recipe name (e.g. Weekday Chicken)",
    "搜尋食材（如：鮭魚、洋蔥、鋅）": "Search foods (e.g. salmon, onion)",
    "搜尋品牌或關鍵字（如：皇家、凍乾）": "Search brand or keyword (e.g. Royal Canin)",
    "輸入新毛孩名字": "New dog's name",
    "輸入新狗狗名字": "New dog's name",
  };

  function translateDynamic(str) {
    let s = str;
    if (/^\d+\s*項$/.test(s)) return s.replace(/\s*項$/, " items");
    if (/^(\d+)\s*\/\s*(\d+)\s*項完整$/.test(s)) return s.replace(/^(\d+)\s*\/\s*(\d+)\s*項完整$/, "$1 / $2 complete");
    if (/^第\s*(\d+)(?:～(\d+))?\s*天$/.test(s)) {
      const m = s.match(/^第\s*(\d+)(?:～(\d+))?\s*天$/);
      return m[2] ? `Days ${m[1]}–${m[2]}` : `Day ${m[1]}`;
    }
    if (/^鮮食\s*(\d+)%\s*\/\s*飼料\s*(\d+)%/.test(s)) {
      return s
        .replace(/鮮食/g, "Fresh")
        .replace(/飼料/g, "Kibble")
        .replace(/（(\d+)\s*天份）/g, " ($1-day total)")
        .replace(/（/g, " (")
        .replace(/）/g, ")");
    }
    if (/^約\s*([\d.]+\s*g)$/.test(s)) return s.replace(/^約\s*/, "~");
    if (/^(\d+)\s*種已收錄$/.test(s)) return s.replace(/^(\d+)\s*種已收錄$/, "$1 matched");
    if (/^(\d+)\s*筆$/.test(s)) return s.replace(/^(\d+)\s*筆$/, "$1 found");
    if (/^優先補：/.test(s)) return s.replace("優先補：", "Priority: ");
    if (/^飼料多半可補；若調高鮮食可加：/.test(s)) return s.replace("飼料多半可補；若調高鮮食可加：", "Kibble covers most; add: ");
    if (/總重約|每餐約|主肉|蔬菜|澱粉|油脂|點心|補充|內臟|待確認/.test(s) && s.includes("｜")) {
      return s
        .replace(/主肉/g, "Meat")
        .replace(/內臟/g, "Organs")
        .replace(/蔬菜|蔬果/g, "Veg")
        .replace(/澱粉/g, "Starch")
        .replace(/油脂/g, "Oil")
        .replace(/點心/g, "Treat")
        .replace(/補充/g, "Supp")
        .replace(/待確認/g, "Verify")
        .replace(/總重約\s*/g, "Total ~")
        .replace(/每餐約\s*/g, "Per meal ~")
        .replace(/（(\d+)\s*天份）/g, " ($1d)");
    }
    if (/^已為「(.+)」帶入參考熱量/.test(s)) {
      return s.replace(/^已為「(.+)」帶入參考熱量/, "Applied est. kcal for $1");
    }
    if (/^鮮食\s*(\d+)\s*kcal$/.test(s)) return s.replace("鮮食", "Fresh");
    if (/^飼料\s*(\d+)\s*g$/.test(s)) return s.replace("飼料", "Kibble");
    return null;
  }

  const origTextMap = new WeakMap();
  const origPhMap = new WeakMap();

  window.translateDOM = function (isEn) {
    // 1. Placeholders
    document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((el) => {
      if (!origPhMap.has(el)) origPhMap.set(el, el.getAttribute("placeholder") || "");
      const orig = origPhMap.get(el);
      if (isEn) {
        if (PLACEHOLDERS[orig]) el.setAttribute("placeholder", PLACEHOLDERS[orig]);
      } else {
        el.setAttribute("placeholder", orig);
      }
    });

    // 2. Text nodes via TreeWalker (skips script/style/textarea)
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const tag = node.parentElement ? node.parentElement.tagName : "";
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    let cur;
    while ((cur = walker.nextNode())) nodes.push(cur);

    nodes.forEach((node) => {
      const raw = node.nodeValue;
      const trimmed = raw.trim();
      if (!origTextMap.has(node)) {
        // Save original only if it contains CJK or known UI text
        if (/[\u4e00-\u9fff]/.test(trimmed) || EXACT[trimmed]) {
          origTextMap.set(node, raw);
        } else {
          return;
        }
      }
      const origRaw = origTextMap.get(node);
      const origTrim = origRaw.trim();
      if (!isEn) {
        if (node.nodeValue !== origRaw) node.nodeValue = origRaw;
        return;
      }
      const lead = origRaw.match(/^\s*/)[0];
      const trail = origRaw.match(/\s*$/)[0];
      if (EXACT[origTrim]) {
        node.nodeValue = lead + EXACT[origTrim] + trail;
        return;
      }
      const dyn = translateDynamic(origTrim);
      if (dyn) {
        node.nodeValue = lead + dyn + trail;
        return;
      }
      // Fallback: if node has a matching food pill or leading label
      if (/^忌口：/.test(origTrim)) {
        node.nodeValue = lead + origTrim.replace(/^忌口：/, "Allergy: ") + trail;
      }
    });
  };
})();
