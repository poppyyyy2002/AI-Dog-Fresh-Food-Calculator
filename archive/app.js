import { INGREDIENTS, TOXIC_FOODS } from './ingredients.js';

// 預設狗狗檔案
const DEFAULT_PROFILE = {
  name: '豆豆',
  weight: 8,
  lifeStage: 'adult', // puppy_young, puppy_older, adult, senior, super_senior, weight_loss
  activity: 'normal', // low, normal, high
  size: '', // toy, mini, small, small_medium, medium, medium_large, large, giant
  notes: '',
  freshRatio: 100, // 0 ~ 100% 鮮食佔比
  kibbleKcalPer100g: 360,
  allergies: [],
};

// 生命階段與活動量係數
const DER_FACTORS = {
  puppy_young: 3.0,     // 4個月以下幼犬
  puppy_older: 2.0,     // 4-12個月幼犬
  adult: 1.6,           // 成犬 (1歲以上)
  senior: 1.4,          // 高齡犬 (10歲以上)
  super_senior: 1.2,    // 超高齡犬 (13歲以上)
  weight_loss: 1.0,     // 減重期
};

const ACTIVITY_MULTIPLIER = {
  very_low: 0.8,
  low: 0.9,
  normal: 1.0,
  moderate_high: 1.15,
  high: 1.25,
};

let profile = loadProfile();
let selectedItems = [
  { id: 'chicken_breast', grams: 120 },
  { id: 'sweet_potato', grams: 60 },
  { id: 'broccoli', grams: 40 },
];

function loadProfile() {
  try {
    const saved = localStorage.getItem('dog_fresh_food_profile');
    return saved ? { ...DEFAULT_PROFILE, ...JSON.parse(saved) } : { ...DEFAULT_PROFILE };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

function saveProfile() {
  try {
    localStorage.setItem('dog_fresh_food_profile', JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function calculateEnergy(p) {
  const weight = Math.max(0.5, Number(p.weight) || 1);
  const rer = 70 * Math.pow(weight, 0.75);
  const baseFactor = DER_FACTORS[p.lifeStage] || (Number(p.lifeStage) >= 13 ? 1.2 : Number(p.lifeStage) >= 10 ? 1.4 : 1.6);
  const actFactor = ACTIVITY_MULTIPLIER[p.activity] || 1.0;
  const der = rer * baseFactor * actFactor;

  const freshPct = Math.min(100, Math.max(0, Number(p.freshRatio) || 0));
  const freshTargetKcal = der * (freshPct / 100);
  const kibbleTargetKcal = der - freshTargetKcal;
  const kibbleKcalPer100g = Math.max(100, Number(p.kibbleKcalPer100g) || 360);
  const kibbleGrams = (kibbleTargetKcal / kibbleKcalPer100g) * 100;

  return {
    rer: Math.round(rer),
    der: Math.round(der),
    freshPct,
    freshTargetKcal: Math.round(freshTargetKcal),
    kibbleTargetKcal: Math.round(kibbleTargetKcal),
    kibbleGrams: Math.round(kibbleGrams),
  };
}

export function calculateNutrition(items) {
  const totals = {
    kcal: 0,
    protein: 0,
    fat: 0,
    carbs: 0,
    ca: 0,
    p: 0,
    omega3: 0,
    vitE: 0,
  };

  for (const item of items) {
    const ing = INGREDIENTS.find((i) => i.id === item.id);
    if (!ing) continue;
    const ratio = (Number(item.grams) || 0) / 100;
    totals.kcal += ing.kcal * ratio;
    totals.protein += ing.protein * ratio;
    totals.fat += ing.fat * ratio;
    totals.carbs += ing.carbs * ratio;
    totals.ca += ing.ca * ratio;
    totals.p += ing.p * ratio;
    totals.omega3 += ing.omega3 * ratio;
    totals.vitE += ing.vitE * ratio;
  }

  const caPRatio = totals.p > 0 ? totals.ca / totals.p : 0;
  return { ...totals, caPRatio };
}

export function diagnoseGaps(nutrition, energy) {
  const alerts = [];
  const targetKcal = energy.freshTargetKcal;

  // 1. 熱量檢查
  if (targetKcal > 0) {
    const diffPct = ((nutrition.kcal - targetKcal) / targetKcal) * 100;
    if (diffPct < -15) {
      alerts.push({
        level: 'warning',
        title: `鮮食熱量不足（目前 ${Math.round(nutrition.kcal)} / 目標 ${targetKcal} kcal）`,
        suggestion: `還差約 ${Math.round(targetKcal - nutrition.kcal)} kcal，建議適量增加肉類或地瓜/南瓜等澱粉。`,
      });
    } else if (diffPct > 15) {
      alerts.push({
        level: 'warning',
        title: `鮮食熱量偏高（目前 ${Math.round(nutrition.kcal)} / 目標 ${targetKcal} kcal）`,
        suggestion: `超出目標約 ${Math.round(nutrition.kcal - targetKcal)} kcal，長期可能導致發胖，建議微調肉類或油脂克數。`,
      });
    } else {
      alerts.push({
        level: 'ok',
        title: `熱量精準達標（${Math.round(nutrition.kcal)} / ${targetKcal} kcal）`,
        suggestion: '這份鮮食的熱量非常符合狗狗今日需求！',
      });
    }
  }

  // 2. 鈣磷比檢查 (目標 1.1:1 ~ 1.4:1)
  if (nutrition.p > 0) {
    if (nutrition.caPRatio < 1.0) {
      const targetCa = nutrition.p * 1.2;
      const missingCaMg = Math.max(0, targetCa - nutrition.ca);
      // 蛋殼粉每 1g 約含 380mg 鈣
      const eggshellGrams = (missingCaMg / 380).toFixed(1);
      alerts.push({
        level: 'danger',
        title: `嚴重缺鈣！鈣磷比僅 ${nutrition.caPRatio.toFixed(2)} : 1（建議 1.1 ~ 1.4 : 1）`,
        suggestion: `純肉含磷高、含鈣極低。建議補充約 ${eggshellGrams} g「蛋殼粉」或寵物專用碳酸鈣，即可將鈣磷比拉回理想的 1.2 : 1。`,
      });
    } else if (nutrition.caPRatio > 1.8) {
      alerts.push({
        level: 'warning',
        title: `鈣質偏高（鈣磷比 ${nutrition.caPRatio.toFixed(2)} : 1）`,
        suggestion: '鈣補充過多可能影響其他礦物質吸收，請酌量減少蛋殼粉或鈣粉。',
      });
    } else {
      alerts.push({
        level: 'ok',
        title: `鈣磷比完美（${nutrition.caPRatio.toFixed(2)} : 1）`,
        suggestion: '鈣與磷的比例落在 AAFCO/NRC 建議的黃金區間內。',
      });
    }
  }

  // 3. Omega-3 檢查
  if (nutrition.omega3 < 0.3 && selectedItems.length > 0) {
    alerts.push({
      level: 'warning',
      title: 'Omega-3 脂肪酸偏低',
      suggestion: '缺乏深海魚類或魚油，建議加入「鮭魚 / 鯖魚」或補充約 1–2 g「寵物魚油」幫助皮膚與關節保健。',
    });
  }

  // 4. 維生素 E 檢查
  if (nutrition.vitE < 1.5 && selectedItems.length > 0) {
    alerts.push({
      level: 'info',
      title: '維生素 E 略顯不足',
      suggestion: '自煮鮮食常缺乏脂溶性維生素 E，可適量加入「橄欖油」或搭配綜合寵物維生素粉。',
    });
  }

  return alerts;
}

export function checkToxicFoods(text) {
  const found = [];
  for (const t of TOXIC_FOODS) {
    if (text.includes(t.keyword)) {
      found.push(t);
    }
  }
  return found;
}

// AI 智慧文字解析（例如："雞胸肉 100g 地瓜 50g 花椰菜 30g"）
export function parseNaturalLanguage(input) {
  const matched = [];
  const regex = /([^\d\s,，、]+)\s*(\d+(?:\.\d+)?)\s*(?:g|克)?/gi;
  let m;
  while ((m = regex.exec(input)) !== null) {
    const rawName = m[1].trim();
    const grams = parseFloat(m[2]);
    if (!rawName || isNaN(grams) || grams <= 0) continue;

    // 模糊比對食材庫
    const found = INGREDIENTS.find(
      (ing) => ing.name.includes(rawName) || rawName.includes(ing.name.replace(/（.*）/, ''))
    );
    if (found) {
      matched.push({ id: found.id, grams });
    }
  }
  return matched;
}

// ================= UI 綁定 =================
export function initApp() {
  bindProfileInputs();
  bindAvatarUpload();
  renderAll();
}

function bindAvatarUpload() {
  const input = document.getElementById('dogAvatarInput');
  const preview = document.getElementById('dogAvatarPreview');
  if (!input || !preview) return;
  input.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      preview.innerHTML = `<img src="${ev.target.result}" alt="毛孩照片" class="w-full h-full object-cover" />`;
    };
    reader.readAsDataURL(file);
  });
}

function bindProfileInputs() {
  const ids = ['dogName', 'dogWeight', 'lifeStage', 'activity', 'dogSize', 'dogNotes', 'freshRatio', 'kibbleKcal'];
  const map = {
    dogName: 'name',
    dogWeight: 'weight',
    lifeStage: 'lifeStage',
    activity: 'activity',
    dogSize: 'size',
    dogNotes: 'notes',
    freshRatio: 'freshRatio',
    kibbleKcal: 'kibbleKcalPer100g',
  };

  ids.forEach((elId) => {
    const el = document.getElementById(elId);
    if (!el) return;
    if (elId === 'lifeStage' && isNaN(Number(profile[map[elId]]))) {
      profile[map[elId]] = '';
    }
    el.value = profile[map[elId]];
    el.addEventListener('input', (e) => {
      profile[map[elId]] = e.target.value;
      saveProfile();
      renderAll();
    });
  });

  // 食材搜尋與加入
  const searchInput = document.getElementById('ingredientSearch');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const q = e.target.value.trim();
      renderToxicWarning(q);
      renderIngredientSelect(q);
    });
  }

  const addBtn = document.getElementById('addIngredientBtn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const select = document.getElementById('ingredientSelect');
      const gramsInput = document.getElementById('ingredientGrams');
      const id = select.value;
      const grams = Math.max(1, Number(gramsInput.value) || 50);
      addOrUpdateItem(id, grams);
      renderAll();
    });
  }

  // AI 智慧文字輸入
  const aiParseBtn = document.getElementById('aiParseBtn');
  if (aiParseBtn) {
    aiParseBtn.addEventListener('click', () => {
      const aiInput = document.getElementById('aiTextInput');
      const text = aiInput.value.trim();
      if (!text) return;

      const toxics = checkToxicFoods(text);
      renderToxicWarning(text);
      if (toxics.length > 0) return;

      const parsed = parseNaturalLanguage(text);
      if (parsed.length === 0) {
        alert('找不到匹配的食材，請試著輸入如：「雞胸肉 100g 地瓜 50g 花椰菜 30g」');
        return;
      }
      parsed.forEach((p) => addOrUpdateItem(p.id, p.grams));
      aiInput.value = '';
      renderAll();
    });
  }
}

function addOrUpdateItem(id, grams) {
  const existing = selectedItems.find((i) => i.id === id);
  if (existing) {
    existing.grams += grams;
  } else {
    selectedItems.push({ id, grams });
  }
}

function renderToxicWarning(text) {
  const box = document.getElementById('toxicWarningBox');
  if (!box) return;
  const toxics = checkToxicFoods(text);
  if (toxics.length === 0) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = toxics
    .map(
      (t) =>
        `<div class="flex items-start gap-2 text-sm text-red-800">
          <span class="font-bold">禁忌食材「${t.keyword}」：</span>
          <span>${t.reason}</span>
        </div>`
    )
    .join('');
}

function renderIngredientSelect(filter = '') {
  const select = document.getElementById('ingredientSelect');
  if (!select) return;
  const filtered = INGREDIENTS.filter(
    (i) => i.name.includes(filter) || i.category.includes(filter)
  );
  select.innerHTML = filtered
    .map((i) => `<option value="${i.id}">[${i.category}] ${i.name} (${i.kcal} kcal/100g)</option>`)
    .join('');
}

function renderAll() {
  const energy = calculateEnergy(profile);
  const nutrition = calculateNutrition(selectedItems);
  const alerts = diagnoseGaps(nutrition, energy);

  // 更新熱量與混餵顯示
  const rerEl = document.getElementById('rerValue');
  const derEl = document.getElementById('derValue');
  const ratioEl = document.getElementById('freshRatioLabel');
  const freshEl = document.getElementById('freshTargetKcal');
  const kibbleEl = document.getElementById('kibbleTargetGrams');
  if (rerEl) rerEl.textContent = `${energy.rer} kcal`;
  if (derEl) derEl.textContent = `${energy.der} kcal`;
  if (ratioEl) ratioEl.textContent = `${energy.freshPct}% 鮮食 / ${100 - energy.freshPct}% 飼料`;
  if (freshEl) freshEl.textContent = `${energy.freshTargetKcal} kcal`;
  if (kibbleEl) kibbleEl.textContent = `${energy.kibbleGrams} g`;

  // 更新已選食材清單
  const listEl = document.getElementById('selectedList');
  if (!listEl) return;
  if (selectedItems.length === 0) {
    listEl.innerHTML = `<p class="text-sm text-slate-400 text-center py-4">尚未加入食材，請從上方選擇或使用 AI 快速輸入</p>`;
  } else {
    listEl.innerHTML = selectedItems
      .map((item, idx) => {
        const ing = INGREDIENTS.find((i) => i.id === item.id);
        if (!ing) return '';
        const itemKcal = Math.round((ing.kcal * item.grams) / 100);
        return `
          <div class="flex items-center justify-between bg-[#fcecdf]/50 px-4 py-2.5 rounded-xl border border-[#9e122c]/40">
            <div class="flex items-center gap-2.5">
              <span class="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#fcecdf] border border-[#9e122c]/40 text-[#9e122c]">${ing.category}</span>
              <span class="font-medium text-sm text-[#9e122c]">${ing.name}</span>
              <span class="text-xs text-[#9e122c]/55">${itemKcal} kcal</span>
            </div>
            <div class="flex items-center gap-2">
              <input type="number" min="1" value="${item.grams}" data-idx="${idx}"
                class="item-grams-input w-20 px-2.5 py-1 text-right text-sm bg-[#fcecdf] border border-[#9e122c]/50 rounded-lg focus:outline-none focus:border-[#9e122c]" />
              <span class="text-xs text-[#9e122c]/60">g</span>
              <button data-idx="${idx}" class="remove-item-btn text-[#9e122c]/40 hover:text-[#9e122c] px-1 text-lg leading-none transition">&times;</button>
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('.item-grams-input').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const idx = Number(e.target.dataset.idx);
        selectedItems[idx].grams = Math.max(1, Number(e.target.value) || 1);
        renderAll();
      });
    });

    listEl.querySelectorAll('.remove-item-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const idx = Number(e.target.dataset.idx);
        selectedItems.splice(idx, 1);
        renderAll();
      });
    });
  }

  // 更新營養儀表板
  document.getElementById('totalKcal').textContent = `${Math.round(nutrition.kcal)} kcal`;
  document.getElementById('totalProtein').textContent = `${nutrition.protein.toFixed(1)} g`;
  document.getElementById('totalFat').textContent = `${nutrition.fat.toFixed(1)} g`;
  document.getElementById('totalCarbs').textContent = `${nutrition.carbs.toFixed(1)} g`;
  document.getElementById('caPRatioValue').textContent =
    nutrition.p > 0 ? `${nutrition.caPRatio.toFixed(2)} : 1` : '—';

  // 更新 AI 缺口診斷
  const alertsEl = document.getElementById('aiDiagnosisList');
  const styleMap = {
    danger: 'bg-[#9e122c]/10 border-[#9e122c]/35 text-[#9e122c]',
    warning: 'bg-[#fbcb77]/10 border-[#fbcb77]/35 text-[#9e122c]',
    info: 'bg-[#fbcb77]/30 border-[#fbcb77] text-[#9e122c]',
    ok: 'bg-[#fcecdf]/70 border-[#9e122c]/50 text-[#9e122c]',
  };
  alertsEl.innerHTML = alerts
    .map(
      (a) => `
      <div class="p-3 rounded-xl border ${styleMap[a.level] || styleMap.info}">
        <div class="font-semibold text-sm">${a.title}</div>
        <div class="text-xs mt-1 opacity-90">${a.suggestion}</div>
      </div>
    `
    )
    .join('');
}

document.addEventListener('DOMContentLoaded', initApp);
