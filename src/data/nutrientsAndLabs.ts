import type { CustomProduct, NutrientAmount, NutrientKey } from '../types/supplement';

export interface NutrientMeta {
  key: NutrientKey;
  name: string;
  defaultUnit: string;
  upperLimit: number | null;
  teenUpperLimit?: number | null;
  ulNote: string;
  absorptionGroup: 'fat_soluble' | 'water_soluble' | 'mineral' | 'probiotic' | 'amino';
}

export const NUTRIENT_CATALOG: NutrientMeta[] = [
  { key: 'vit_d3', name: '维生素 D3', defaultUnit: 'IU', upperLimit: 4000, teenUpperLimit: 2000, ulNote: '成人上限 4000 IU / 青少年建议 ≤ 2000 IU', absorptionGroup: 'fat_soluble' },
  { key: 'vit_k2', name: '维生素 K2 (MK-7)', defaultUnit: 'mcg', upperLimit: null, teenUpperLimit: null, ulNote: '安全性高，服抗凝药需遵医嘱', absorptionGroup: 'fat_soluble' },
  { key: 'omega3_epa_dha', name: 'Omega-3 (EPA+DHA)', defaultUnit: 'mg', upperLimit: 3000, teenUpperLimit: 1500, ulNote: '成人 ≤ 3000 mg / 青少年建议 ≤ 1500 mg', absorptionGroup: 'fat_soluble' },
  { key: 'magnesium', name: '元素镁', defaultUnit: 'mg', upperLimit: 350, teenUpperLimit: 250, ulNote: '补剂来源元素镁成人上限 350 mg / 青少年 ≤ 250 mg', absorptionGroup: 'mineral' },
  { key: 'vit_c', name: '维生素 C', defaultUnit: 'mg', upperLimit: 2000, teenUpperLimit: 1200, ulNote: '成人上限 2000 mg / 青少年上限 1200 mg', absorptionGroup: 'water_soluble' },
  { key: 'zinc', name: '元素锌', defaultUnit: 'mg', upperLimit: 40, teenUpperLimit: 25, ulNote: '成人上限 40 mg / 青少年建议 ≤ 25 mg', absorptionGroup: 'mineral' },
  { key: 'iron', name: '元素铁', defaultUnit: 'mg', upperLimit: 45, teenUpperLimit: 40, ulNote: '成人上限 45 mg / 青少年上限 40 mg', absorptionGroup: 'mineral' },
  { key: 'calcium', name: '元素钙', defaultUnit: 'mg', upperLimit: 2000, teenUpperLimit: 2000, ulNote: '含饮食总钙耐受上限 2000 mg/天', absorptionGroup: 'mineral' },
  { key: 'vit_b6', name: '维生素 B6', defaultUnit: 'mg', upperLimit: 50, teenUpperLimit: 30, ulNote: '成人长期 ≤ 50 mg / 青少年 ≤ 30 mg', absorptionGroup: 'water_soluble' },
  { key: 'vit_b12', name: '维生素 B12', defaultUnit: 'mcg', upperLimit: null, teenUpperLimit: null, ulNote: '水溶性高安全度', absorptionGroup: 'water_soluble' },
  { key: 'folate', name: '叶酸 (5-MTHF)', defaultUnit: 'mcg', upperLimit: 1000, teenUpperLimit: 800, ulNote: '合成叶酸成人上限 1000 mcg / 青少年 800 mcg', absorptionGroup: 'water_soluble' },
  { key: 'lutein', name: '叶黄素', defaultUnit: 'mg', upperLimit: 40, teenUpperLimit: 20, ulNote: '成人 ≤ 40 mg / 青少年建议 ≤ 20 mg', absorptionGroup: 'fat_soluble' },
  { key: 'coq10', name: '辅酶 Q10', defaultUnit: 'mg', upperLimit: 300, teenUpperLimit: 0, ulNote: '成人日常 100–200 mg，青少年不建议自用', absorptionGroup: 'fat_soluble' },
  { key: 'creatine', name: '一水肌酸', defaultUnit: 'g', upperLimit: 10, teenUpperLimit: 0, ulNote: '成人维持 3–5 g，未成年人不建议自行服用', absorptionGroup: 'amino' },
  { key: 'collagen', name: '胶原蛋白肽', defaultUnit: 'g', upperLimit: null, teenUpperLimit: null, ulNote: '成人日常 5–15 g', absorptionGroup: 'amino' },
  { key: 'l_theanine', name: 'L-茶氨酸', defaultUnit: 'mg', upperLimit: 600, teenUpperLimit: 0, ulNote: '成人 200–400 mg，未成年人不建议自用', absorptionGroup: 'amino' },
  { key: 'curcumin', name: '姜黄素', defaultUnit: 'mg', upperLimit: 1500, teenUpperLimit: 0, ulNote: '成人 500–1000 mg，未成年及孕哺期不建议使用', absorptionGroup: 'fat_soluble' },
  { key: 'probiotics', name: '益生菌活菌', defaultUnit: '亿CFU', upperLimit: null, teenUpperLimit: null, ulNote: '日常 100–500 亿 CFU', absorptionGroup: 'probiotic' },
  { key: 'other', name: '其他自定义成分', defaultUnit: 'mg', upperLimit: null, teenUpperLimit: null, ulNote: '参考瓶身建议剂量', absorptionGroup: 'water_soluble' },
];

export const NUTRIENT_META_MAP: Record<NutrientKey, NutrientMeta> = Object.fromEntries(
  NUTRIENT_CATALOG.map((n) => [n.key, n])
) as Record<NutrientKey, NutrientMeta>;

export const BUILTIN_SUPP_NUTRIENTS: Record<string, NutrientAmount[]> = {
  vit_d3_k2: [
    { key: 'vit_d3', name: '维生素 D3', amount: 2000, unit: 'IU' },
    { key: 'vit_k2', name: '维生素 K2 (MK-7)', amount: 90, unit: 'mcg' },
  ],
  omega3: [{ key: 'omega3_epa_dha', name: 'Omega-3 (EPA+DHA)', amount: 1000, unit: 'mg' }],
  magnesium_glycinate: [{ key: 'magnesium', name: '元素镁', amount: 250, unit: 'mg' }],
  vit_b_complex: [
    { key: 'vit_b6', name: '维生素 B6', amount: 10, unit: 'mg' },
    { key: 'vit_b12', name: '维生素 B12', amount: 100, unit: 'mcg' },
    { key: 'folate', name: '叶酸 (5-MTHF)', amount: 400, unit: 'mcg' },
  ],
  vit_c: [{ key: 'vit_c', name: '维生素 C', amount: 500, unit: 'mg' }],
  lutein: [{ key: 'lutein', name: '叶黄素', amount: 20, unit: 'mg' }],
  probiotics: [{ key: 'probiotics', name: '益生菌活菌', amount: 250, unit: '亿CFU' }],
  zinc_picolinate: [{ key: 'zinc', name: '元素锌', amount: 15, unit: 'mg' }],
  iron_bisglycinate: [{ key: 'iron', name: '元素铁', amount: 20, unit: 'mg' }],
  coq10: [{ key: 'coq10', name: '辅酶 Q10', amount: 100, unit: 'mg' }],
  creatine: [{ key: 'creatine', name: '一水肌酸', amount: 5, unit: 'g' }],
  collagen: [{ key: 'collagen', name: '胶原蛋白肽', amount: 10, unit: 'g' }],
  l_theanine: [{ key: 'l_theanine', name: 'L-茶氨酸', amount: 200, unit: 'mg' }],
  calcium_citrate: [{ key: 'calcium', name: '元素钙', amount: 400, unit: 'mg' }],
  vit_b12: [{ key: 'vit_b12', name: '维生素 B12', amount: 500, unit: 'mcg' }],
  curcumin: [{ key: 'curcumin', name: '姜黄素', amount: 500, unit: 'mg' }],
};

export const BRAND_PRODUCT_PRESETS: Array<Omit<CustomProduct, 'id'>> = [
  {
    brand: 'Swisse',
    name: '女士/男士复合维生素多维片',
    pillShape: 'tablet',
    accentColor: '#FF9600',
    servingLabel: '1 片 / 天',
    slot: 'breakfast',
    enabled: true,
    remainingServings: 60,
    totalServings: 60,
    ingredients: [
      { key: 'vit_d3', name: '维生素 D3', amount: 1000, unit: 'IU' },
      { key: 'vit_c', name: '维生素 C', amount: 165, unit: 'mg' },
      { key: 'zinc', name: '元素锌', amount: 15, unit: 'mg' },
      { key: 'vit_b6', name: '维生素 B6', amount: 25, unit: 'mg' },
      { key: 'vit_b12', name: '维生素 B12', amount: 50, unit: 'mcg' },
      { key: 'calcium', name: '元素钙', amount: 200, unit: 'mg' },
    ],
    note: '含多种维矿，随早餐吃更温和且减少与单方重复超标',
  },
  {
    brand: 'Sports Research',
    name: '三倍浓缩 rTG 深海鱼油',
    pillShape: 'softgel',
    accentColor: '#1CB0F6',
    servingLabel: '1 粒 / 天',
    slot: 'lunch',
    enabled: true,
    remainingServings: 90,
    totalServings: 90,
    ingredients: [
      { key: 'omega3_epa_dha', name: 'Omega-3 (EPA+DHA)', amount: 1055, unit: 'mg' },
    ],
    note: '单粒高纯度 rTG，随午餐热菜吞服吸收好不反嗝',
  },
  {
    brand: "Doctor's Best",
    name: '高吸收螯合甘氨酸镁',
    pillShape: 'tablet',
    accentColor: '#CE82FF',
    servingLabel: '2 片 / 睡前',
    slot: 'bedtime',
    enabled: true,
    remainingServings: 60,
    totalServings: 60,
    ingredients: [
      { key: 'magnesium', name: '元素镁', amount: 200, unit: 'mg' },
    ],
    note: '每 2 片含 200mg 元素镁，温和护胃助眠',
  },
  {
    brand: 'Thorne',
    name: 'Basic B Complex 活性 B 族',
    pillShape: 'capsule',
    accentColor: '#58CC02',
    servingLabel: '1 粒 / 早餐',
    slot: 'breakfast',
    enabled: true,
    remainingServings: 60,
    totalServings: 60,
    ingredients: [
      { key: 'vit_b6', name: '维生素 B6', amount: 10, unit: 'mg' },
      { key: 'vit_b12', name: '维生素 B12', amount: 400, unit: 'mcg' },
      { key: 'folate', name: '叶酸 (5-MTHF)', amount: 667, unit: 'mcg' },
    ],
    note: '全活性甲基化 B 族，适合抗疲劳代谢支持',
  },
];
