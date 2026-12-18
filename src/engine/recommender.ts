import { BUILTIN_SUPP_NUTRIENTS, NUTRIENT_META_MAP } from '../data/nutrientsAndLabs';
import { SLOT_META, SLOT_ORDER, SUPPLEMENTS, SUPPLEMENTS_MAP } from '../data/supplements';
import type {
  AllergyIntolerance,
  AvoidItem,
  ConflictAlert,
  CustomProduct,
  DailySlotPlan,
  FoodItem,
  NutrientKey,
  NutrientTotalSummary,
  RecommendationResult,
  SlotItemView,
  StackEntry,
  SynergyAlert,
  TimeSlotId,
  UserProfile,
} from '../types/supplement';

/**
 * Filter food pairings according to the user's allergies & intolerances so we NEVER suggest
 * nuts to a nut-allergic user, fish to a seafood-allergic user, or yogurt to lactose-intolerant users!
 */
function filterFoodsForAllergies(foods: FoodItem[], allergies: AllergyIntolerance[]): FoodItem[] {
  const has = (a: AllergyIntolerance) => allergies.includes(a);
  const filtered = foods.filter((f) => {
    if (has('fish_shellfish') && (f.iconKey === 'salmon' || f.name.includes('鱼'))) return false;
    if (has('nuts') && (f.iconKey === 'nuts' || f.name.includes('坚果') || f.name.includes('花生'))) return false;
    if (has('dairy_lactose') && (f.iconKey === 'yogurt' || f.name.includes('酸奶') || f.name.includes('牛奶') || f.name.includes('奶'))) return false;
    if (has('soy_gluten') && (f.name.includes('全麦') || f.name.includes('豆浆') || f.name.includes('豆腐'))) return false;
    return true;
  });

  if (filtered.length > 0) return filtered;

  // Safe universal fallbacks
  return [
    { name: '牛油果 / 橄榄油拌菜', iconKey: 'avocado', reason: '已避开你的过敏原，提供安全温和的天然油脂载体' },
    { name: '常温白开水 / 温和正餐', iconKey: 'water', reason: '安全百搭，温和助吸收' },
  ];
}

export function evaluateRecommendations(profile: UserProfile): RecommendationResult[] {
  const hasGoal = (g: UserProfile['goals'][number]) => profile.goals.includes(g);
  const hasDiet = (d: UserProfile['dietHabits'][number]) => profile.dietHabits.includes(d);
  const hasSafety = (f: UserProfile['safetyFlags'][number]) => profile.safetyFlags.includes(f);
  const hasAllergy = (a: AllergyIntolerance) => (profile.allergies || []).includes(a);

  const results: RecommendationResult[] = SUPPLEMENTS.map((spec) => {
    let score = 10;
    const reasons: string[] = [];
    let personalizedDose = spec.defaultDose;
    let allergyNote: string | undefined;
    let safetyNotice: string | undefined;
    let blockedBySafety = false;

    // Safety guardrails
    if (hasSafety('pregnancy')) {
      if (spec.cautions.pregnancy === 'avoid') {
        blockedBySafety = true;
        safetyNotice = '孕期/哺乳期不建议自行使用该高浓度植物提取物，已自动移出推荐。';
      } else if (spec.cautions.pregnancy === 'doctor') {
        safetyNotice = '孕期/哺乳期请在产科医生指导下确认剂量。';
      }
    }
    if (hasSafety('anticoagulant') && spec.cautions.anticoagulant === 'doctor') {
      safetyNotice = '你标记了抗凝/处方药，使用前请先与医生确认（可能轻度影响凝血或代谢）。';
    }
    if (hasSafety('kidney') && spec.cautions.kidney === 'doctor') {
      safetyNotice = '你标记了肾脏相关注意事项，矿物质/大剂量补剂请先遵医嘱评估。';
    }
    if (hasSafety('thyroid') && spec.cautions.thyroid) {
      safetyNotice = '涉及甲状腺状况时，建议先与内分泌科医生核对成分与服用间隔。';
    }

    switch (spec.id) {
      case 'vit_d3_k2': {
        if (profile.sunExposure === 'low') {
          score += 55;
          reasons.push('长期室内/少晒太阳，皮肤自身合成维生素 D 明显不足');
          personalizedDose = '2000 IU D3 + 90 mcg K2';
        } else if (profile.sunExposure === 'moderate') {
          score += 32;
          reasons.push('日常日照有限，适量补充有助于维持理想维 D 水平');
          personalizedDose = '1000–2000 IU D3 + 45–90 mcg K2';
        } else {
          score += 12;
          personalizedDose = '1000 IU D3 (阴雨季/冬季维持)';
        }
        if (hasGoal('immunity')) {
          score += 22;
          reasons.push('支持免疫防线，是换季核心基础');
        }
        if (hasGoal('bone_joint')) {
          score += 24;
          reasons.push('D3 促钙吸收 + K2 引导钙进入骨骼');
        }
        if (hasGoal('energy')) score += 10;
        if (hasAllergy('soy_gluten')) {
          allergyNote = '过敏提示：选购 D3 软胶囊时留意辅料油，优先选橄榄油/MCT 油基底（避开大豆油）。';
        }
        break;
      }

      case 'omega3': {
        if (hasDiet('low_fish') || hasDiet('takeout')) {
          score += 45;
          reasons.push('深海鱼摄入少或外卖油脂偏多，极需补充 EPA/DHA 平衡炎症');
        }
        if (hasDiet('vegetarian') || hasAllergy('fish_shellfish')) {
          score += 30;
          personalizedDose = '500–1000 mg (纯植物微藻油 EPA+DHA)';
          if (hasAllergy('fish_shellfish')) {
            allergyNote = '已为你自动切换为「无鱼类过敏原 · 微藻油 EPA+DHA」，完全避开深海鱼油与磷虾油！';
            reasons.unshift('🛡️ 海鲜/鱼类过敏专属替代：用微藻油安全补足 Omega-3');
          } else {
            reasons.push('素食饮食缺乏海产 EPA/DHA，推荐微藻油替代鱼油');
          }
        }
        if (hasGoal('eye_brain')) {
          score += 26;
          reasons.push('DHA 滋润眼表与大脑神经，缓解用眼用脑疲劳');
        }
        if (hasGoal('fitness') || hasGoal('bone_joint')) {
          score += 18;
          reasons.push('高纯 EPA 有助缓解运动后微炎症与关节僵硬');
        }
        if (hasGoal('skin_hair')) score += 12;
        if (profile.ageGroup === '45-59' || profile.ageGroup === '60+') {
          score += 15;
          if (!hasAllergy('fish_shellfish')) personalizedDose = '1500–2000 mg (EPA+DHA)';
        }
        break;
      }

      case 'magnesium_glycinate': {
        if (hasGoal('sleep')) {
          score += 55;
          reasons.push('甘氨酸镁温和助眠不腹泻，睡前舒缓紧绷神经');
          personalizedDose = '250–300 mg (元素镁)';
        }
        if (profile.caffeine === 'heavy') {
          score += 24;
          reasons.push('咖啡/茶饮较多会加速尿镁流失，需要额外补足');
        } else if (profile.caffeine === 'moderate') {
          score += 10;
        }
        if (hasGoal('fitness') || profile.exercise === 'intense' || profile.exercise === 'active') {
          score += 25;
          reasons.push('运动出汗消耗镁离子，补充可防抽筋、促放松');
        }
        if (hasGoal('energy')) score += 14;
        if (hasAllergy('sensitive_stomach')) {
          allergyNote = '肠胃敏感友好：甘氨酸镁最温和，若仍觉得空腹不适可提前至晚餐随餐吃。';
        }
        break;
      }

      case 'vit_b_complex': {
        if (hasGoal('energy')) {
          score += 48;
          reasons.push('活性 B 族直接参与能量代谢，改善白天犯困');
        }
        if (hasDiet('takeout')) {
          score += 24;
          reasons.push('外卖精制主食多、全谷杂粮少，水溶性 B 族易有缺口');
        }
        if (profile.caffeine === 'heavy') score += 16;
        if (hasGoal('eye_brain')) score += 14;
        if (hasGoal('skin_hair')) score += 12;
        if (hasAllergy('caffeine_sensitive')) {
          allergyNote = '易失眠提示：已锁定在「早餐随餐」吃，切勿晚间服用以免提神影响睡眠！';
        }
        if (hasAllergy('sensitive_stomach')) {
          allergyNote = '肠胃敏感提示：请务必随早餐吃到一半时服用，避免空腹反胃。';
        }
        break;
      }

      case 'vit_c': {
        if (hasGoal('immunity')) {
          score += 42;
          reasons.push('换季防御经典基础，支持免疫屏障');
        }
        if (hasGoal('skin_hair')) {
          score += 32;
          reasons.push('抗氧化提亮，同时是体内合成胶原蛋白的刚需辅酶');
        }
        if (hasDiet('takeout')) score += 20;
        if (profile.sex === 'female' && hasGoal('energy')) score += 12;
        if (hasAllergy('sensitive_stomach')) {
          personalizedDose = '500 mg (酯化/非酸性缓释维 C)';
          allergyNote = '肠胃敏感专属：优先选「酯化维 C (Ester-C) 或抗坏血酸钙」，不刺激胃酸！';
        }
        break;
      }

      case 'lutein': {
        if (hasGoal('eye_brain')) {
          score += 58;
          reasons.push('20mg:4mg 黄金配比，给长时间盯屏的双眼加蓝光盾');
        }
        if (hasDiet('takeout')) score += 10;
        break;
      }

      case 'probiotics': {
        if (hasGoal('gut')) {
          score += 58;
          reasons.push('调节肠道菌群微生态与消化节律');
        }
        if (hasDiet('takeout')) {
          score += 24;
          reasons.push('高油高盐外卖饮食容易扰动肠道菌群平衡');
        }
        if (hasGoal('immunity')) score += 14;
        if (hasAllergy('dairy_lactose')) {
          allergyNote = '乳糖不耐受提示：选购时认准「Dairy-Free / 无乳基发酵」益生菌，并配常温水送服（不配酸奶）。';
        }
        break;
      }

      case 'zinc_picolinate': {
        if (hasGoal('immunity')) {
          score += 34;
          reasons.push('支持免疫细胞活性与换季修护');
        }
        if (hasGoal('skin_hair')) {
          score += 30;
          reasons.push('调节皮脂出油、修护痘痘与强韧发甲');
        }
        if (hasDiet('vegetarian')) score += 24;
        if (profile.sex === 'male' && hasGoal('fitness')) score += 18;
        if (hasAllergy('sensitive_stomach')) {
          allergyNote = '肠胃敏感提示：锌绝对不要空腹吃！务必放在晚餐随餐中段服用。';
        }
        break;
      }

      case 'iron_bisglycinate': {
        if (profile.sex === 'female' && (profile.ageGroup === '18-29' || profile.ageGroup === '30-44')) {
          score += 30;
          reasons.push('育龄期女性容易出现隐性铁储备偏低与易乏力');
          if (hasGoal('energy') || hasGoal('skin_hair')) score += 22;
        }
        if (hasDiet('vegetarian')) {
          score += 26;
          reasons.push('素食非血红素铁吸收率偏低，螯合铁配维 C 温和好吸收');
        }
        if (profile.sex === 'male') {
          score -= 8;
          personalizedDose = '15–18 mg (按需温和补充)';
        }
        if (hasAllergy('sensitive_stomach')) {
          allergyNote = '肠胃敏感提示：甘氨酸螯合铁已是最温和形态，若仍怕刺激胃可改至早餐随餐（避开奶/咖啡）。';
        }
        break;
      }

      case 'coq10': {
        if (hasGoal('energy')) {
          score += 30;
          reasons.push('支持细胞线粒体产能，缓解熬夜高压疲惫');
        }
        if (profile.ageGroup === '30-44') score += 20;
        else if (profile.ageGroup === '45-59' || profile.ageGroup === '60+') {
          score += 35;
          personalizedDose = '100–200 mg (Ubiquinol)';
        }
        if (hasGoal('fitness') && profile.exercise === 'intense') score += 14;
        if (hasAllergy('caffeine_sensitive')) {
          allergyNote = '易失眠提示：请务必在早餐或午餐吃，避免晚上服用导致大脑偏兴奋。';
        }
        break;
      }

      case 'creatine': {
        if (hasGoal('fitness')) {
          score += 52;
          reasons.push('运动循证之王，提升力量表现与肌肉恢复');
          personalizedDose = profile.exercise === 'intense' ? '5 g / 天' : '3–5 g / 天';
        }
        if (profile.exercise === 'intense' || profile.exercise === 'active') score += 18;
        if (hasDiet('vegetarian')) score += 18;
        if (hasGoal('eye_brain') && hasGoal('energy')) score += 12;
        if (hasAllergy('sensitive_stomach')) {
          allergyNote = '肠胃敏感提示：选「微粉化一水肌酸」并用温水充分化开，随餐喝更不易腹胀。';
        }
        break;
      }

      case 'collagen': {
        if (hasGoal('skin_hair')) {
          score += 48;
          reasons.push('小分子胶原肽配维 C，滋养皮肤弹性与发甲');
        }
        if (hasGoal('bone_joint')) score += 28;
        if (profile.ageGroup === '30-44' || profile.ageGroup === '45-59' || profile.ageGroup === '60+') {
          score += 12;
        }
        if (hasAllergy('fish_shellfish')) {
          allergyNote = '鱼类过敏提示：请避开「鱼鳞/深海鱼胶原」，认准牛骨源 (Bovine) 胶原蛋白肽！';
        }
        break;
      }

      case 'l_theanine': {
        if (hasGoal('sleep')) {
          score += 40;
          reasons.push('提升大脑 α 放松脑波，睡前无依赖降噪');
        }
        if (profile.caffeine === 'heavy' && hasGoal('eye_brain')) {
          score += 24;
          reasons.push('配咖啡可缓解心慌手抖，带来平稳专注感');
        }
        break;
      }

      case 'calcium_citrate': {
        if (hasGoal('bone_joint')) {
          score += 44;
          reasons.push('骨骼养护核心原料，柠檬酸钙不挑胃酸');
        }
        if (hasDiet('dairy_free') || hasDiet('vegetarian') || hasAllergy('dairy_lactose')) {
          score += 32;
          reasons.push('乳糖不耐/少喝奶时膳食钙容易不达标，柠檬酸钙温和补齐');
          personalizedDose = '400–500 mg (元素钙)';
        }
        if (profile.ageGroup === '45-59' || profile.ageGroup === '60+') score += 20;
        break;
      }

      case 'vit_b12': {
        if (hasDiet('vegetarian')) {
          score += 65;
          reasons.push('素食饮食几乎不含活性 B12，必补核心');
        } else if (profile.ageGroup === '60+') {
          score += 36;
        }
        if (hasGoal('energy') && hasDiet('vegetarian')) score += 12;
        break;
      }

      case 'curcumin': {
        if (hasGoal('bone_joint')) {
          score += 38;
          reasons.push('舒缓久坐僵硬与关节微炎症');
        }
        if (hasGoal('fitness') && (profile.exercise === 'active' || profile.exercise === 'intense')) {
          score += 26;
        }
        if (hasAllergy('sensitive_stomach')) {
          allergyNote = '肠胃敏感提示：含黑胡椒碱配方空腹可能刺激胃，务必随午餐正餐吃！';
        }
        break;
      }
    }

    if (reasons.length === 0) reasons.push(spec.tagline);

    let tier: RecommendationResult['tier'] = 'optional';
    if (blockedBySafety) {
      score = 0;
      tier = 'optional';
    } else if (score >= 55) {
      tier = 'essential';
    } else if (score >= 34) {
      tier = 'boost';
    }

    return {
      supplementId: spec.id,
      tier,
      score,
      personalizedDose,
      reasons,
      allergyNote,
      safetyNotice,
      blockedBySafety,
    };
  });

  return results.sort((a, b) => b.score - a.score);
}

function estimateBuiltInNutrients(
  entry: StackEntry
): Array<{ key: NutrientKey; name: string; amount: number; unit: string }> {
  const base = BUILTIN_SUPP_NUTRIENTS[entry.supplementId] || [];
  if (base.length === 0) return [];
  const numMatch = entry.customDose.match(/(\d+(?:\.\d+)?)/);
  const parsedPrimary = numMatch ? Number(numMatch[1]) : null;
  return base.map((item, idx) => {
    if (idx === 0 && parsedPrimary !== null && parsedPrimary > 0 && entry.supplementId !== 'vit_b_complex') {
      return { ...item, amount: parsedPrimary };
    }
    return item;
  });
}

export function auditCumulativeNutrients(
  stack: StackEntry[],
  customProducts: CustomProduct[]
): NutrientTotalSummary[] {
  const map = new Map<
    NutrientKey,
    { name: string; unit: string; totalAmount: number; sources: Array<{ label: string; amount: number }> }
  >();

  const addAmount = (key: NutrientKey, name: string, unit: string, amount: number, sourceLabel: string) => {
    if (key === 'other' || amount <= 0) return;
    const prev = map.get(key) || { name, unit, totalAmount: 0, sources: [] };
    prev.totalAmount = Math.round((prev.totalAmount + amount) * 100) / 100;
    prev.sources.push({ label: sourceLabel, amount });
    map.set(key, prev);
  };

  for (const entry of stack.filter((s) => s.enabled)) {
    const spec = SUPPLEMENTS_MAP[entry.supplementId];
    if (!spec) continue;
    for (const n of estimateBuiltInNutrients(entry)) {
      addAmount(n.key, n.name, n.unit, n.amount, spec.name);
    }
  }

  for (const prod of customProducts.filter((p) => p.enabled)) {
    const label = prod.brand ? `${prod.brand} ${prod.name}` : prod.name;
    for (const ing of prod.ingredients) {
      addAmount(ing.key, ing.name, ing.unit, ing.amount, `[自添] ${label}`);
    }
  }

  const summaries: NutrientTotalSummary[] = Array.from(map.entries()).map(([key, data]) => {
    const meta = NUTRIENT_META_MAP[key];
    const ul = meta?.upperLimit ?? null;
    let status: NutrientTotalSummary['status'] = 'safe';
    if (ul !== null) {
      if (data.totalAmount > ul) status = 'exceeds_ul';
      else if (data.totalAmount >= ul * 0.8) status = 'near_ul';
    }
    return {
      key,
      name: meta?.name || data.name,
      unit: meta?.defaultUnit || data.unit,
      totalAmount: data.totalAmount,
      upperLimit: ul,
      status,
      sources: data.sources,
    };
  });

  const rank = { exceeds_ul: 0, near_ul: 1, safe: 2 };
  return summaries.sort((a, b) => {
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    if (b.sources.length !== a.sources.length) return b.sources.length - a.sources.length;
    return a.name.localeCompare(b.name);
  });
}

export function buildInitialStack(
  recommendations: RecommendationResult[],
  profile?: UserProfile
): StackEntry[] {
  const candidates = recommendations.filter((r) => !r.blockedBySafety);
  const essentials = candidates.filter((r) => r.tier === 'essential');
  const boosts = candidates.filter((r) => r.tier === 'boost');

  const selectedIds = new Set<string>();
  for (const r of essentials.slice(0, 5)) selectedIds.add(r.supplementId);
  for (const r of boosts) {
    if (selectedIds.size >= 5) break;
    selectedIds.add(r.supplementId);
  }
  if (selectedIds.size < 3) {
    for (const fallbackId of ['vit_d3_k2', 'omega3', 'magnesium_glycinate']) {
      if (selectedIds.size >= 3) break;
      selectedIds.add(fallbackId);
    }
  }

  const hasIron = selectedIds.has('iron_bisglycinate');
  const hasCalcium = selectedIds.has('calcium_citrate');
  const hasZinc = selectedIds.has('zinc_picolinate');
  const sensitiveStomach = Boolean(profile?.allergies?.includes('sensitive_stomach'));

  return Array.from(selectedIds).map((id) => {
    const spec = SUPPLEMENTS_MAP[id];
    const rec = recommendations.find((r) => r.supplementId === id);
    let slot: TimeSlotId = spec.preferredSlot;

    if (id === 'iron_bisglycinate' && sensitiveStomach) slot = 'breakfast';
    if (id === 'vit_c' && hasIron) slot = sensitiveStomach ? 'breakfast' : 'morning_empty';
    if (id === 'calcium_citrate') slot = hasZinc ? 'lunch' : 'dinner';
    if (id === 'zinc_picolinate' && hasIron && slot === 'morning_empty') slot = 'dinner';
    if (id === 'magnesium_glycinate' && hasCalcium) slot = 'bedtime';

    return {
      supplementId: id,
      enabled: true,
      customDose: rec?.personalizedDose || spec.defaultDose,
      slot,
      remainingServings: spec.defaultSupplyDays,
      totalServings: spec.defaultSupplyDays,
    };
  });
}

export function analyzeStackInteractions(
  stack: StackEntry[],
  profile: UserProfile,
  customProducts: CustomProduct[] = []
): { synergies: SynergyAlert[]; conflicts: ConflictAlert[]; nutrientAudit: NutrientTotalSummary[] } {
  const active = stack.filter((s) => s.enabled);
  const byId = new Map(active.map((s) => [s.supplementId, s]));
  const synergies: SynergyAlert[] = [];
  const conflicts: ConflictAlert[] = [];

  const nutrientAudit = auditCumulativeNutrients(stack, customProducts);

  for (const item of nutrientAudit) {
    if (item.status === 'exceeds_ul' && item.upperLimit) {
      conflicts.push({
        id: `ul_exceed_${item.key}`,
        severity: 'warn',
        title: `跨瓶超标预警：${item.name} 合计 ${item.totalAmount} ${item.unit}（上限 ${item.upperLimit}）`,
        description: `来源叠加：${item.sources.map((s) => `${s.label} (${s.amount}${item.unit})`).join(' + ')}。`,
        suggestion: '你同时启用了多瓶含相同成分的补剂，建议关闭或减半其中一瓶以免超标！',
      });
    } else if (item.status === 'near_ul' && item.sources.length > 1 && item.upperLimit) {
      conflicts.push({
        id: `ul_near_${item.key}`,
        severity: 'info',
        title: `重复成分提醒：${item.name} 合计 ${item.totalAmount}/${item.upperLimit} ${item.unit}`,
        description: `由 ${item.sources.map((s) => s.label).join('、')} 共同提供，已接近安全上限。`,
        suggestion: '可考虑精简重复单方，省钱又安全！',
      });
    }
  }

  // Synergies
  if (byId.has('vit_d3_k2') && byId.has('magnesium_glycinate')) {
    synergies.push({
      id: 'syn_d3_mag',
      pairNames: ['维生素 D3+K2', '甘氨酸镁'],
      title: '维 D 活化黄金搭档',
      description: '体内活化维生素 D3 全程需要镁作为辅酶；白补 D3 + 晚补镁，吸收与利用双赢！',
      sameSlotBonus: false,
    });
  }

  if (byId.has('iron_bisglycinate') && byId.has('vit_c')) {
    const sameSlot = byId.get('iron_bisglycinate')!.slot === byId.get('vit_c')!.slot;
    synergies.push({
      id: 'syn_iron_c',
      pairNames: ['甘氨酸螯合铁', '缓释维生素 C'],
      title: '补铁吸收率倍增组合',
      description: sameSlot
        ? '已安排在同一时段！维生素 C 将铁稳定为易吸收形态，显著提升补铁效率。'
        : '建议将维 C 与螯合铁放到同一时段同服，铁吸收率更高！',
      sameSlotBonus: sameSlot,
    });
  }

  if (byId.has('collagen') && byId.has('vit_c')) {
    const sameSlot = byId.get('collagen')!.slot === byId.get('vit_c')!.slot;
    synergies.push({
      id: 'syn_collagen_c',
      pairNames: ['胶原蛋白肽', '缓释维生素 C'],
      title: '真皮胶原合成双核',
      description: sameSlot
        ? '已在同一餐次联动！维 C 作为必需辅因子，让胶原肽真正组装成弹性胶原。'
        : '把胶原肽和维 C 调到同一时段，体内合成效率最高。',
      sameSlotBonus: sameSlot,
    });
  }

  if (byId.has('omega3') && byId.has('lutein')) {
    const sameSlot = byId.get('omega3')!.slot === byId.get('lutein')!.slot;
    synergies.push({
      id: 'syn_omega_lutein',
      pairNames: ['高纯 Omega-3', '叶黄素'],
      title: '护眼脂溶双盾牌',
      description: sameSlot
        ? '已同槽随餐！优质油脂同时助叶黄素进入眼底黄斑。'
        : '两者都是脂溶性护眼主力，放在同一顿正餐一起吃省心又增效！',
      sameSlotBonus: sameSlot,
    });
  }

  if (byId.has('magnesium_glycinate') && byId.has('l_theanine')) {
    const sameSlot = byId.get('magnesium_glycinate')!.slot === byId.get('l_theanine')!.slot;
    synergies.push({
      id: 'syn_mag_theanine',
      pairNames: ['甘氨酸镁', 'L-茶氨酸'],
      title: '睡前神经降噪双子星',
      description: sameSlot
        ? '已在睡前时段合体！甘氨酸镁放松肌肉 + 茶氨酸提升 α 放松脑波。'
        : '两者都放睡前 30–60 分钟同服，助眠协同感最佳。',
      sameSlotBonus: sameSlot,
    });
  }

  if (byId.has('vit_d3_k2') && byId.has('calcium_citrate')) {
    synergies.push({
      id: 'syn_d3_calcium',
      pairNames: ['维生素 D3+K2', '柠檬酸钙'],
      title: '领钙入骨精准闭环',
      description: 'D3 促吸收 + K2 精准引钙入骨，护骨必配！',
      sameSlotBonus: false,
    });
  }

  // Conflicts
  if (byId.has('iron_bisglycinate') && byId.has('calcium_citrate')) {
    const sameSlot = byId.get('iron_bisglycinate')!.slot === byId.get('calcium_citrate')!.slot;
    conflicts.push({
      id: 'conf_iron_calc',
      severity: sameSlot ? 'warn' : 'info',
      title: sameSlot ? '钙铁同槽冲突！会互相抢吸收' : '钙与铁已智能错峰排班',
      description: '钙离子与铁离子在肠道竞争吸收通道，同时吃会拉低铁吸收率。',
      suggestion: sameSlot
        ? '请点击「一键智能排班」，将两者错开 ≥2 小时。'
        : '当前方案已错开 ≥2 小时，放心服用！',
      autoResolved: !sameSlot,
    });
  }

  if (byId.has('zinc_picolinate') && byId.has('calcium_citrate')) {
    if (byId.get('zinc_picolinate')!.slot === byId.get('calcium_citrate')!.slot) {
      conflicts.push({
        id: 'conf_zinc_calc',
        severity: 'warn',
        title: '高剂量钙与锌同槽竞争',
        description: '同餐服用高剂量钙与锌会降低锌吸收率。',
        suggestion: '建议柠檬酸钙放午餐，吡啶甲酸锌放晚餐。',
      });
    }
  }

  if (byId.has('zinc_picolinate') && byId.has('iron_bisglycinate')) {
    if (byId.get('zinc_picolinate')!.slot === byId.get('iron_bisglycinate')!.slot) {
      conflicts.push({
        id: 'conf_zinc_iron',
        severity: 'warn',
        title: '铁与锌同槽拮抗',
        description: '铁和锌共享肠道转运蛋白，同服互相削弱吸收。',
        suggestion: '螯合铁放早间，锌放晚餐随餐，完美避开！',
      });
    }
  }

  for (const item of active) {
    const spec = SUPPLEMENTS_MAP[item.supplementId];
    if (!spec) continue;
    if (spec.withFoodRequirement === 'with_fat_meal' && (item.slot === 'morning_empty' || item.slot === 'bedtime')) {
      conflicts.push({
        id: `conf_fat_${spec.id}`,
        severity: 'warn',
        title: `${spec.name} 放在了空腹/睡前槽位`,
        description: '它属于脂溶性营养素，没有正餐油脂刺激胆汁分泌，吸收率会大打折扣。',
        suggestion: '建议调回「早餐随餐」或「午餐随餐」。',
      });
    }
    if ((spec.id === 'vit_b_complex' || spec.id === 'coq10') && item.slot === 'bedtime') {
      conflicts.push({
        id: `conf_sleep_${spec.id}`,
        severity: 'warn',
        title: `${spec.name} 放在睡前可能影响入睡`,
        description: '支持产能与神经兴奋代谢，晚间服用容易变精神。',
        suggestion: '建议改至「早餐随餐」或「午餐随餐」。',
      });
    }
  }

  // Fish allergy check on custom products
  if ((profile.allergies || []).includes('fish_shellfish')) {
    for (const prod of customProducts.filter((p) => p.enabled)) {
      if (prod.name.includes('鱼油') || prod.name.includes('磷虾')) {
        conflicts.push({
          id: `allergy_fish_${prod.id}`,
          severity: 'warn',
          title: `过敏提醒：自添产品「${prod.brand} ${prod.name}」可能含海鲜/鱼源成分`,
          description: '你在画像中标记了海鲜/鱼类过敏，请确认该瓶是否为纯植物微藻油！',
          suggestion: '如为深海鱼油，建议暂停并更换为微藻油 DHA+EPA。',
        });
      }
    }
  }

  if (
    profile.caffeine !== 'none' &&
    (byId.has('iron_bisglycinate') || byId.has('magnesium_glycinate') || byId.has('zinc_picolinate'))
  ) {
    conflicts.push({
      id: 'conf_caffeine_minerals',
      severity: 'info',
      title: '咖啡/茶饮习惯吸收提醒',
      description: '单宁与咖啡因会阻碍铁、锌吸收并加速镁流失。',
      suggestion: '矿物质类补剂请与咖啡/浓茶至少错开 1 小时，温水送服最稳！',
      autoResolved: true,
    });
  }

  return { synergies, conflicts, nutrientAudit };
}

export function optimizeStackSlots(stack: StackEntry[], profile?: UserProfile): StackEntry[] {
  const activeIds = new Set(stack.filter((s) => s.enabled).map((s) => s.supplementId));
  const hasIron = activeIds.has('iron_bisglycinate');
  const hasZinc = activeIds.has('zinc_picolinate');
  const hasCollagen = activeIds.has('collagen');
  const sensitiveStomach = Boolean(profile?.allergies?.includes('sensitive_stomach'));

  return stack.map((entry) => {
    const spec = SUPPLEMENTS_MAP[entry.supplementId];
    if (!spec) return entry;
    let optimalSlot: TimeSlotId = spec.preferredSlot;

    if (entry.supplementId === 'iron_bisglycinate' && sensitiveStomach) optimalSlot = 'breakfast';
    if (entry.supplementId === 'vit_c') {
      if (hasIron) optimalSlot = sensitiveStomach ? 'breakfast' : 'morning_empty';
      else if (hasCollagen) optimalSlot = 'breakfast';
      else optimalSlot = 'breakfast';
    }
    if (entry.supplementId === 'calcium_citrate') {
      optimalSlot = hasZinc ? 'lunch' : 'dinner';
    }
    if (entry.supplementId === 'lutein' && activeIds.has('omega3')) optimalSlot = 'lunch';
    if (entry.supplementId === 'l_theanine' && activeIds.has('magnesium_glycinate')) optimalSlot = 'bedtime';

    return { ...entry, slot: optimalSlot };
  });
}

function inferCustomFoodsAndAvoid(
  prod: CustomProduct,
  allergies: AllergyIntolerance[]
): { summary: string; foods: FoodItem[]; avoid: AvoidItem[] } {
  const keys = new Set(prod.ingredients.map((i) => i.key));
  const hasFat = prod.ingredients.some((i) => NUTRIENT_META_MAP[i.key]?.absorptionGroup === 'fat_soluble');
  const hasIron = keys.has('iron');
  const hasProbiotic = keys.has('probiotics');

  const rawFoods: FoodItem[] = [];
  const avoid: AvoidItem[] = [];

  if (hasFat) {
    rawFoods.push(
      { name: '溏心蛋 / 牛油果', iconKey: 'avocado', reason: '成分表含脂溶性营养素，随含优质脂肪正餐吸收更佳' },
      { name: '原味坚果 / 橄榄油热菜', iconKey: 'nuts', reason: '天然膳食油脂帮助脂溶性成分乳化吸收' }
    );
    avoid.push({ name: '纯空腹喝水', gapHint: '改至随餐', reason: '缺乏膳食脂肪刺激胆汁分泌' });
  }
  if (hasIron) {
    rawFoods.push({ name: '鲜橙 / 猕猴桃', iconKey: 'citrus', reason: '维 C 促进成分表中的铁元素吸收' });
    avoid.push({ name: '咖啡 / 浓茶 / 高钙奶', gapHint: '错开 ≥ 1–2 小时', reason: '单宁与高钙会抑制铁吸收' });
  }
  if (hasProbiotic) {
    rawFoods.push({ name: '常温白开水 / 燕麦', iconKey: 'water', reason: '保护活菌顺利到达肠道并提供益生元' });
    avoid.push({ name: '超过 40°C 热水', gapHint: '用常温水送服', reason: '高温会灭活益生菌' });
  }
  if (rawFoods.length === 0) {
    rawFoods.push({ name: '温凉白开水 / 常规餐食', iconKey: 'water', reason: '温和送服，按瓶身说明规律坚持' });
  }

  const summary = hasFat
    ? '自添品牌 · 含脂溶性成分，推荐随含油脂正餐服用'
    : hasIron
      ? '自添品牌 · 含铁成分，避开咖啡/奶并配维 C'
      : hasProbiotic
        ? '自添品牌 · 含活菌，用 ≤40°C 常温水送服'
        : '自添品牌 · 按自定义时段规律随餐/温水服用';

  return { summary, foods: filterFoodsForAllergies(rawFoods, allergies), avoid };
}

function buildMealInspiration(
  slotId: TimeSlotId,
  items: SlotItemView[],
  allergies: AllergyIntolerance[]
): string {
  const hasFat = items.some(
    (i) => i.spec?.withFoodRequirement === 'with_fat_meal' || i.absorptionSummary.includes('脂溶性')
  );
  const hasIron = items.some((i) => i.id === 'iron_bisglycinate' || i.absorptionSummary.includes('含铁'));
  const hasProbiotic = items.some((i) => i.id === 'probiotics' || i.absorptionSummary.includes('活菌'));
  const hasCreatine = items.some((i) => i.id === 'creatine');
  const noNuts = allergies.includes('nuts');
  const noDairy = allergies.includes('dairy_lactose');
  const noFish = allergies.includes('fish_shellfish');

  if (slotId === 'morning_empty') {
    if (hasProbiotic && hasIron) {
      return '先用常温白开水送服益生菌与铁，配两瓣鲜橙或半个猕猴桃助吸收，隔 30 分钟再吃早餐/喝咖啡。';
    }
    if (hasProbiotic) {
      return noDairy
        ? '起床先喝 200ml 常温水（勿用热水）送服活菌，20 分钟后吃燕麦或香蕉给好菌添益生元！'
        : '起床先喝 200ml 常温水（勿用热水）送服活菌，20 分钟后吃带燕麦或酸奶的早餐！';
    }
    if (hasIron) {
      return '常温水配鲜橙或猕猴桃送服，至少隔开 1 小时后再喝咖啡/茶或奶制品。';
    }
    return '晨起一杯温凉白开水轻松送服，开启高能量的一天！';
  }
  if (slotId === 'breakfast') {
    if (hasFat) {
      const fatFood = noNuts ? '鸡蛋 + 牛油果' : '鸡蛋 + 牛油果/一小把坚果';
      return `推荐「${fatFood} + 主食」，优质天然油脂把脂溶性营养的吸收率直接拉满！`;
    }
    return noDairy
      ? '推荐「燕麦粥 + 鸡蛋 + 新鲜水果」（已避开乳制品），碳水蛋白垫底温和护胃。'
      : '推荐「燕麦牛奶/酸奶 + 鸡蛋 + 新鲜水果」，碳水蛋白垫底温和护胃。';
  }
  if (slotId === 'lunch') {
    const lunchDish = noFish ? '橄榄油热炒菜 / 牛油果鸡胸沙拉' : '三文鱼 / 橄榄油热炒菜';
    if (hasFat && hasCreatine) {
      return `推荐「${lunchDish} + 杂粮米饭」，油脂助脂溶性吸收，碳水还能顺手把肌酸送进肌肉！`;
    }
    if (hasFat) {
      return `随午餐「${lunchDish}」吃到中段吞服，吸收率高还不反嗝。`;
    }
    return '随正常午餐吃到中段服用，饭后多喝一杯温水促进代谢吸收。';
  }
  if (slotId === 'dinner') {
    return '随「瘦肉/禽肉 + 焯水绿叶菜」温和晚餐服用，避开早间铁剂或浓茶咖啡。';
  }
  return '睡前 30–60 分钟温水送服，若微饿可配半根小香蕉，准备开启优质深睡！';
}

export function buildDailySchedule(
  stack: StackEntry[],
  profile: UserProfile,
  recommendations: RecommendationResult[],
  customProducts: CustomProduct[] = []
): DailySlotPlan[] {
  const recMap = new Map(recommendations.map((r) => [r.supplementId, r]));
  const activeStack = stack.filter((s) => s.enabled);
  const activeCustom = customProducts.filter((p) => p.enabled);
  const allergies = profile.allergies || [];

  return SLOT_ORDER.map((slotId) => {
    const meta = SLOT_META[slotId];

    const builtInItems: SlotItemView[] = activeStack
      .filter((e) => e.slot === slotId)
      .map((entry) => {
        const spec = SUPPLEMENTS_MAP[entry.supplementId];
        if (!spec) return null;
        const safeFoods = filterFoodsForAllergies(spec.bestFoods, allergies);
        return {
          id: spec.id,
          isCustom: false,
          name:
            spec.id === 'omega3' && allergies.includes('fish_shellfish')
              ? '纯素微藻油 Omega-3 (无鱼源)'
              : spec.name,
          doseLabel: entry.customDose,
          pillShape: spec.pillShape,
          accentColor: spec.accentColor,
          remainingServings: entry.remainingServings,
          totalServings: entry.totalServings,
          absorptionSummary: spec.absorptionSummary,
          bestFoods: safeFoods,
          avoidWith: spec.avoidWith,
          spec,
          recommendation: recMap.get(spec.id),
        } as SlotItemView;
      })
      .filter((x): x is SlotItemView => x !== null);

    const customItems: SlotItemView[] = activeCustom
      .filter((p) => p.slot === slotId)
      .map((prod) => {
        const inferred = inferCustomFoodsAndAvoid(prod, allergies);
        return {
          id: prod.id,
          isCustom: true,
          brand: prod.brand,
          name: prod.brand ? `${prod.brand} · ${prod.name}` : prod.name,
          doseLabel: prod.servingLabel,
          pillShape: prod.pillShape,
          accentColor: prod.accentColor,
          remainingServings: prod.remainingServings,
          totalServings: prod.totalServings,
          absorptionSummary: inferred.summary,
          bestFoods: inferred.foods,
          avoidWith: inferred.avoid,
          ingredientsSummary: prod.ingredients
            .map((i) => `${i.name} ${i.amount}${i.unit}`)
            .join(' · '),
        };
      });

    const entries = [...builtInItems, ...customItems];

    const foodMap = new Map<string, FoodItem>();
    const avoidMap = new Map<string, AvoidItem>();
    for (const item of entries) {
      for (const f of item.bestFoods) {
        if (!foodMap.has(f.name)) foodMap.set(f.name, f);
      }
      for (const a of item.avoidWith) {
        if (!avoidMap.has(a.name)) avoidMap.set(a.name, a);
      }
    }

    return {
      slotId,
      label: meta.label,
      subtitle: meta.subtitle,
      time: profile.routineTimes[slotId] || meta.defaultTime,
      themeColor: meta.themeColor,
      bgTint: meta.bgTint,
      entries,
      recommendedFoods: Array.from(foodMap.values()).slice(0, 4),
      avoidNotes: Array.from(avoidMap.values()).slice(0, 3),
      mealInspiration: buildMealInspiration(slotId, entries, allergies),
    };
  });
}
