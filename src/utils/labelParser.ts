import { NUTRIENT_META_MAP } from '../data/nutrientsAndLabs';
import type { NutrientAmount, NutrientKey, PillShape, TimeSlotId } from '../types/supplement';

export interface ParsedLabelResult {
  brand: string;
  name: string;
  servingLabel: string;
  pillShape: PillShape;
  accentColor: string;
  slot: TimeSlotId;
  totalServings: number;
  ingredients: NutrientAmount[];
  confidenceNote: string;
}

export type VisionProvider = 'gemini' | 'openai_compatible';

export interface VisionAiConfig {
  enabled: boolean;
  provider: VisionProvider;
  apiKey: string;
  baseUrl: string; // e.g. https://open.bigmodel.cn/api/paas/v4 or https://dashscope.aliyuncs.com/compatible-mode/v1
  model: string;   // e.g. gemini-3.5-flash, glm-4v-flash, qwen-vl-plus
}

const VISION_STORAGE_KEY = 'vitapop_vision_ai_config_v1';

export function loadVisionConfig(): VisionAiConfig {
  try {
    const raw = localStorage.getItem(VISION_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as VisionAiConfig;
  } catch {
    // ignore
  }
  return {
    enabled: false,
    provider: 'openai_compatible',
    apiKey: '',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4v-flash',
  };
}

export function saveVisionConfig(cfg: VisionAiConfig): void {
  try {
    localStorage.setItem(VISION_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

const KNOWN_BRANDS: Array<[RegExp, string]> = [
  [/sports\s*research/i, 'Sports Research'],
  [/doctor'?s\s*best/i, "Doctor's Best"],
  [/swisse|斯维诗/i, 'Swisse'],
  [/thorne/i, 'Thorne'],
  [/now\s*foods?|\bnow\b/i, 'NOW Foods'],
  [/nature\s*made/i, 'Nature Made'],
  [/nature'?s\s*bounty|自然之宝/i, "Nature's Bounty"],
  [/blackmores|澳佳宝/i, 'Blackmores'],
  [/centrum|善存/i, '善存 Centrum'],
  [/汤臣倍健|by-?health/i, '汤臣倍健'],
  [/move\s*free|益节/i, 'Move Free'],
  [/life\s*extension/i, 'Life Extension'],
  [/jarrow/i, 'Jarrow Formulas'],
  [/garden\s*of\s*life/i, 'Garden of Life'],
  [/nordic\s*naturals/i, 'Nordic Naturals'],
  [/carlson/i, 'Carlson'],
  [/kirkland/i, 'Kirkland'],
  [/\bgnc\b|健安喜/i, 'GNC'],
  [/puritan'?s\s*pride|普丽普莱/i, "Puritan's Pride"],
  [/solgar/i, 'Solgar'],
  [/california\s*gold/i, 'California Gold Nutrition'],
  [/olly/i, 'OLLY'],
  [/culturelle|康萃乐/i, 'Culturelle'],
  [/jamieson|健美生/i, 'Jamieson'],
  [/fancl/i, 'FANCL'],
  [/\bdhc\b/i, 'DHC'],
  [/nutrilite|纽崔莱/i, '纽崔莱 Nutrilite'],
  [/nature'?s\s*way/i, "Nature's Way"],
  [/pure\s*encapsulations/i, 'Pure Encapsulations'],
];

/** Repair common Tesseract OCR misreads on curved cylindrical bottles */
function repairOcrText(raw: string): string {
  return raw
    .replace(/\r/g, '\n')
    .replace(/suppl[a-z\s]{1,5}nt\s*facts/gi, 'Supplement Facts')
    .replace(/vitarnin/gi, 'Vitamin')
    .replace(/magnesiurn/gi, 'Magnesium')
    .replace(/calciurn/gi, 'Calcium')
    .replace(/potassiurn/gi, 'Potassium')
    .replace(/seleniurn/gi, 'Selenium')
    .replace(/(\d)\s*mq\b/gi, '$1 mg')
    .replace(/(\d)\s*mcq\b/gi, '$1 mcg')
    .replace(/(\d)\s*lU\b/g, '$1 IU')
    .replace(/(\d)\s*1U\b/g, '$1 IU')
    .replace(/(\d)\s*I\.U\./gi, '$1 IU');
}

function parseNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, '').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function normalizeUnit(unitRaw: string, fallback: string): string {
  const u = unitRaw.toLowerCase().trim();
  if (u === 'iu' || u === 'i.u.' || u === '国际单位') return 'IU';
  if (u === 'mcg' || u === 'ug' || u === 'μg' || u === 'µg' || u === '微克') return 'mcg';
  if (u === 'mg' || u === '毫克') return 'mg';
  if (u === 'g' || u === '克') return 'g';
  if (u.includes('billion') || u.includes('亿')) return '亿CFU';
  return fallback;
}

function detectPillShape(text: string): PillShape {
  if (/softgel|软胶囊|液体胶囊/i.test(text)) return 'softgel';
  if (/gumm(?:y|ies)|软糖/i.test(text)) return 'gummy';
  if (/powder|scoop|粉剂|蛋白粉|克\/勺/i.test(text)) return 'powder';
  if (/drop|liquid|滴剂|口服液/i.test(text)) return 'drop';
  if (/tablet|caplet|片剂|片\b|咀嚼片/i.test(text)) return 'tablet';
  if (/capsule|veggie\s*cap|胶囊|粒/i.test(text)) return 'capsule';
  return 'capsule';
}

function detectServingAndTotal(text: string): { servingLabel: string; totalServings: number } {
  let servingCount = 1;
  let unitWord = '粒';

  if (/softgel|软胶囊/i.test(text)) unitWord = '粒';
  else if (/tablet|caplet|片/i.test(text)) unitWord = '片';
  else if (/gumm|软糖/i.test(text)) unitWord = '颗';
  else if (/scoop|勺|粉/i.test(text)) unitWord = '勺';

  const servingEn = text.match(
    /serving\s*size[:\s]*(\d+)\s*(softgels?|capsules?|veggie\s*caps?|tablets?|gummies|gummy|scoops?|drops?)/i
  );
  const servingZh = text.match(/(?:每份|每次|每日|食用方法)[^\d\n]{0,12}(\d+)\s*(粒|片|颗|勺|滴|袋)/);

  if (servingEn) {
    servingCount = Math.max(1, Number(servingEn[1]) || 1);
  } else if (servingZh) {
    servingCount = Math.max(1, Number(servingZh[1]) || 1);
    unitWord = servingZh[2];
  }

  let totalServings = 60;
  const perContainer = text.match(/servings\s*per\s*container[:\s~≈]*(\d+)/i);
  const totalCountMatch = text.match(/(\d{2,3})\s*(?:softgels?|capsules?|tablets?|gummies|粒|片|颗|袋)/i);

  if (perContainer) {
    totalServings = Math.max(1, Number(perContainer[1]) || 60);
  } else if (totalCountMatch) {
    const rawCount = Number(totalCountMatch[1]) || 60;
    totalServings = Math.max(1, Math.round(rawCount / servingCount));
  }

  return {
    servingLabel: `${servingCount} ${unitWord} / 天`,
    totalServings,
  };
}

function extractNutrientAmount(
  text: string,
  patterns: RegExp[],
  key: NutrientKey
): NutrientAmount | null {
  const meta = NUTRIENT_META_MAP[key];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (!match) continue;
    const rawVal = parseNumber(match[1]);
    if (rawVal <= 0) continue;
    const rawUnit = match[2] || meta.defaultUnit;
    let amount = rawVal;
    let unit = normalizeUnit(rawUnit, meta.defaultUnit);

    if (key === 'vit_d3' && unit === 'mcg') {
      amount = Math.round(rawVal * 40);
      unit = 'IU';
    }
    if ((key === 'creatine' || key === 'collagen') && unit === 'mg' && rawVal >= 500) {
      amount = Math.round((rawVal / 1000) * 10) / 10;
      unit = 'g';
    }
    if (key === 'probiotics' && /billion/i.test(rawUnit)) {
      amount = Math.round(rawVal * 10);
      unit = '亿CFU';
    }

    return { key, name: meta.name, amount, unit };
  }
  return null;
}

/** Additional popular supplements outside the core 18 UL keys */
const EXTRA_SUPPLEMENTS: Array<{ name: string; regex: RegExp; defaultUnit: string }> = [
  { name: '奶蓟草 / 水飞蓟素', regex: /(?:milk\s*thistle|silymarin|奶蓟草|水飞蓟)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '氨糖 (氨基葡萄糖)', regex: /(?:glucosamine|氨糖|氨基葡萄糖)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '软骨素 (Chondroitin)', regex: /(?:chondroitin|软骨素)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '虾青素 (Astaxanthin)', regex: /(?:astaxanthin|虾青素)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '褪黑素 (Melatonin)', regex: /(?:melatonin|褪黑素)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|mcg|毫克|微克)/i, defaultUnit: 'mg' },
  { name: '生物素 (Biotin)', regex: /(?:biotin|生物素)[^\d\n]{0,42}(\d[\d,.]*)\s*(mcg|ug|μg|mg|微克)/i, defaultUnit: 'mcg' },
  { name: '维生素 E', regex: /(?:vitamin\s*e|tocopherol|维生素\s*e)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|iu|毫克)/i, defaultUnit: 'mg' },
  { name: '维生素 A', regex: /(?:vitamin\s*a|retinol|beta-?carotene|维生素\s*a)[^\d\n]{0,42}(\d[\d,.]*)\s*(mcg|iu|微克)/i, defaultUnit: 'mcg' },
  { name: '硒 (Selenium)', regex: /(?:selenium|元素硒|硒\s*[:：])[^\d\n]{0,42}(\d[\d,.]*)\s*(mcg|ug|μg|微克)/i, defaultUnit: 'mcg' },
  { name: '钾 (Potassium)', regex: /(?:potassium|元素钾|钾\s*[:：])[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '南非醉茄 (Ashwagandha)', regex: /(?:ashwagandha|ksm-?66|南非醉茄)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '葡萄籽提取物', regex: /(?:grape\s*seed|opc|葡萄籽)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: 'N-乙酰半胱氨酸 (NAC)', regex: /(?:\bnac\b|n-?acetyl\s*cysteine|乙酰半胱氨酸)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '槲皮素 (Quercetin)', regex: /(?:quercetin|槲皮素)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '辅酶 / NMN', regex: /(?:\bnmn\b|nicotinamide\s*mononucleotide)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '维生素 B1 (硫胺素)', regex: /(?:vitamin\s*b-?1|thiamin|维生素\s*b1)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
  { name: '维生素 B2 (核黄素)', regex: /(?:vitamin\s*b-?2|riboflavin|维生素\s*b2)[^\d\n]{0,42}(\d[\d,.]*)\s*(mg|毫克)/i, defaultUnit: 'mg' },
];

const GARBAGE_LINE_RE =
  /supplement|facts|serving|amount\s*per|daily\s*value|other\s*ingredients|distributed|manufactured|warning|keep\s*out|directions|suggested\s*use|^[—\-_|.,\s\d%]+$/i;

export function parseSupplementLabelText(rawText: string): ParsedLabelResult {
  const text = repairOcrText(rawText);

  let brand = '';
  for (const [re, label] of KNOWN_BRANDS) {
    if (re.test(text)) {
      brand = label;
      break;
    }
  }

  const pillShape = detectPillShape(text);
  const { servingLabel, totalServings } = detectServingAndTotal(text);

  const found: NutrientAmount[] = [];
  const pushIfFound = (item: NutrientAmount | null) => {
    if (item && !found.some((f) => f.key === item.key && f.name === item.name)) {
      found.push(item);
    }
  };

  pushIfFound(
    extractNutrientAmount(
      text,
      [
        /(?:vitamin\s*d-?3?|维生素\s*d3?|维\s*d3?|胆钙化醇)[^\n]{0,44}?(\d[\d,.]*)\s*(iu|i\.u\.|国际单位)/i,
        /(?:vitamin\s*d-?3?|维生素\s*d3?|维\s*d3?)[^\d\n]{0,44}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i,
      ],
      'vit_d3'
    )
  );

  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:vitamin\s*k-?2|mk-?7|menaquinone|维生素\s*k2)[^\d\n]{0,44}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i],
      'vit_k2'
    )
  );

  const epaMatch = text.match(/(?:\bepa\b|二十碳五烯酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i);
  const dhaMatch = text.match(/(?:\bdha\b|二十二碳六烯酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i);
  if (epaMatch || dhaMatch) {
    const total = Math.round(
      (epaMatch ? parseNumber(epaMatch[1]) : 0) + (dhaMatch ? parseNumber(dhaMatch[1]) : 0)
    );
    if (total > 0) {
      found.push({
        key: 'omega3_epa_dha',
        name: NUTRIENT_META_MAP.omega3_epa_dha.name,
        amount: total,
        unit: 'mg',
      });
    }
  } else {
    pushIfFound(
      extractNutrientAmount(
        text,
        [/(?:omega-?\s*3|total\s*omega|欧米伽\s*3|epa\s*\+\s*dha)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i],
        'omega3_epa_dha'
      )
    );
  }

  pushIfFound(
    extractNutrientAmount(
      text,
      [
        /(?:magnesium|元素镁|甘氨酸镁|镁)[^\n]{0,56}?(\d[\d,.]*)\s*(mg|毫克)(?!\s*(?:glycinate|oxide|citrate|malate|chelate))/i,
        /(?:magnesium|元素镁|镁)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i,
      ],
      'magnesium'
    )
  );
  pushIfFound(extractNutrientAmount(text, [/(?:vitamin\s*c|ascorbic\s*acid|维生素\s*c|维\s*c|抗坏血酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i], 'vit_c'));
  pushIfFound(extractNutrientAmount(text, [/(?:zinc|吡啶甲酸锌|葡萄糖酸锌|元素锌|锌)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i], 'zinc'));
  pushIfFound(extractNutrientAmount(text, [/(?:\biron\b|螯合铁|甘氨酸亚铁|元素铁|铁\s*[:：])[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i], 'iron'));
  pushIfFound(extractNutrientAmount(text, [/(?:calcium|柠檬酸钙|碳酸钙|元素钙|钙\s*[:：])[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i], 'calcium'));
  pushIfFound(extractNutrientAmount(text, [/(?:vitamin\s*b-?6|pyridoxine|p-?5-?p|维生素\s*b6|维\s*b6)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i], 'vit_b6'));
  pushIfFound(extractNutrientAmount(text, [/(?:vitamin\s*b-?12|methylcobalamin|cyanocobalamin|甲钴胺|维生素\s*b12|维\s*b12)[^\d\n]{0,48}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i], 'vit_b12'));
  pushIfFound(extractNutrientAmount(text, [/(?:folate|folic\s*acid|5-?mthf|叶酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i], 'folate'));
  pushIfFound(extractNutrientAmount(text, [/(?:lutein|叶黄素)[^\d\n]{0,44}(\d[\d,.]*)\s*(mg|毫克)/i], 'lutein'));
  pushIfFound(extractNutrientAmount(text, [/(?:coq-?10|coenzyme\s*q-?10|ubiquinol|辅酶\s*q10)[^\d\n]{0,44}(\d[\d,.]*)\s*(mg|毫克)/i], 'coq10'));
  pushIfFound(extractNutrientAmount(text, [/(?:creatine|一水肌酸|肌酸)[^\d\n]{0,44}(\d[\d,.]*)\s*(g|mg|克|毫克)/i], 'creatine'));
  pushIfFound(extractNutrientAmount(text, [/(?:collagen|胶原蛋白肽?)[^\d\n]{0,44}(\d[\d,.]*)\s*(g|mg|克|毫克)/i], 'collagen'));
  pushIfFound(extractNutrientAmount(text, [/(?:l-?theanine|suntheanine|茶氨酸)[^\d\n]{0,44}(\d[\d,.]*)\s*(mg|毫克)/i], 'l_theanine'));
  pushIfFound(extractNutrientAmount(text, [/(?:curcumin|turmeric|姜黄素)[^\d\n]{0,44}(\d[\d,.]*)\s*(mg|毫克)/i], 'curcumin'));
  pushIfFound(
    extractNutrientAmount(
      text,
      [
        /(?:probiotic|益生菌|活菌)[^\d\n]{0,44}(\d[\d,.]*)\s*(billion|亿\s*cfu|亿)/i,
        /(\d[\d,.]*)\s*(billion\s*cfu|亿\s*cfu)/i,
      ],
      'probiotics'
    )
  );

  // Also detect extra popular supplements (Milk Thistle, Glucosamine, Astaxanthin, Melatonin, Biotin, etc.)
  for (const extra of EXTRA_SUPPLEMENTS) {
    const m = text.match(extra.regex);
    if (!m) continue;
    const val = parseNumber(m[1]);
    if (val <= 0) continue;
    pushIfFound({
      key: 'other',
      name: extra.name,
      amount: val,
      unit: normalizeUnit(m[2] || extra.defaultUnit, extra.defaultUnit),
    });
  }

  let name = '';
  if (found.length >= 4) {
    name = '复合多维营养片';
  } else if (found.length > 0) {
    name = found
      .slice(0, 2)
      .map((f) => f.name.replace(/\s*\(.*?\)/g, ''))
      .join(' + ');
  } else {
    const cleanLine = text
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 4 && !GARBAGE_LINE_RE.test(l));
    name = cleanLine ? cleanLine.slice(0, 26) : '自购营养补剂';
  }

  const keys = new Set(found.map((f) => f.key));
  let slot: TimeSlotId = 'breakfast';
  let accentColor = '#1CB0F6';

  if (keys.has('probiotics') && found.length === 1) {
    slot = 'morning_empty';
    accentColor = '#58CC02';
  } else if (
    (keys.has('magnesium') || keys.has('l_theanine') || found.some((f) => f.name.includes('褪黑素'))) &&
    found.length <= 2
  ) {
    slot = 'bedtime';
    accentColor = '#CE82FF';
  } else if (keys.has('omega3_epa_dha') || keys.has('lutein') || keys.has('curcumin')) {
    slot = 'lunch';
    accentColor = '#1CB0F6';
  } else if (keys.has('zinc') && !keys.has('vit_b6') && found.length <= 2) {
    slot = 'dinner';
    accentColor = '#FF9600';
  } else if (keys.has('iron') && found.length <= 2) {
    slot = 'morning_empty';
    accentColor = '#FF4B4B';
  } else if (found.length >= 4) {
    slot = 'breakfast';
    accentColor = '#FF9600';
  }

  const confidenceNote =
    found.length > 0
      ? `成功识别出 ${found.length} 项营养成分${brand ? `（品牌：${brand}）` : ''}，已自动匹配最佳服用时段，请核对数值后点保存！`
      : '弯曲瓶身小字离线 OCR 识别有限：建议拉近只拍「Supplement Facts 表格区域」，或开启上方「✨ AI 超清识图」/「粘贴成分文字」瞬间搞定！';

  return {
    brand: brand || '自购品牌',
    name,
    servingLabel,
    pillShape,
    accentColor,
    slot,
    totalServings,
    ingredients:
      found.length > 0
        ? found
        : [{ key: 'vit_d3', name: '维生素 D3', amount: 1000, unit: 'IU' }],
    confidenceNote,
  };
}

/**
 * High-res image preprocessing for local Tesseract OCR (keeps fine 5pt bottle text crisp).
 */
export async function preprocessImageForOcr(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxDim = 2200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const contrasted = Math.max(0, Math.min(255, (gray - 128) * 1.4 + 128));
          data[i] = contrasted;
          data[i + 1] = contrasted;
          data[i + 2] = contrasted;
        }
        ctx.putImageData(imageData, 0, 0);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

async function compressImageToJpegBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve(dataUrl.split(',')[1] || '');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

const VISION_PROMPT = `请仔细识别这张保健品/膳食补剂瓶身照片（可能是弯曲的圆柱瓶），提取营养成分表并严格只输出 JSON（不要 markdown 代码块，不要多余解释）：
{
  "brand": "品牌名，如未看到写 自购品牌",
  "name": "简洁中文产品名，如 奶蓟草护肝片 / 维生素D3",
  "servingLabel": "每次服用量，如 2 粒 / 天",
  "pillShape": "capsule|softgel|tablet|powder|gummy|drop 之一",
  "totalServings": 60,
  "slot": "morning_empty|breakfast|lunch|dinner|bedtime 之一（脂溶性选breakfast/lunch，镁/褪黑素选bedtime，益生菌选morning_empty）",
  "ingredients": [
    {
      "key": "必须是以下枚举之一: vit_d3, vit_k2, omega3_epa_dha, magnesium, vit_c, zinc, iron, calcium, vit_b6, vit_b12, folate, lutein, coq10, creatine, collagen, l_theanine, curcumin, probiotics, other",
      "name": "成分中文名",
      "amount": 数字,
      "unit": "IU|mg|mcg|g|亿CFU"
    }
  ]
}
注意：如果看到 EPA 和 DHA，请合并相加放进一条 omega3_epa_dha；如果维生素D写的是mcg，请乘40换算为IU。`;

const VALID_KEYS = new Set<string>(Object.keys(NUTRIENT_META_MAP));

/**
 * Optional Ultra-Accurate AI Vision Scanner (works directly from browser with user's own API key).
 * Supports China-accessible OpenAI-compatible Vision APIs (GLM-4V / Qwen-VL) AND Gemini 3.5 Flash.
 */
export async function analyzeLabelWithAiVision(
  file: File,
  config: VisionAiConfig
): Promise<{ parsed: ParsedLabelResult; rawResponse: string }> {
  const base64 = await compressImageToJpegBase64(file);
  let rawText = '';

  if (config.provider === 'gemini') {
    const model = config.model.trim() || 'gemini-3.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: VISION_PROMPT },
              { inline_data: { mime_type: 'image/jpeg', data: base64 } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Gemini Vision HTTP ${res.status}`);
    const data = await res.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    const base = config.baseUrl.replace(/\/+$/, '');
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model.trim() || 'glm-4v-flash',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: VISION_PROMPT },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
            ],
          },
        ],
        temperature: 0.1,
      }),
    });
    if (!res.ok) throw new Error(`Vision API HTTP ${res.status}`);
    const data = await res.json();
    rawText = data?.choices?.[0]?.message?.content || '';
  }

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('AI 未返回有效 JSON 格式');
  const obj = JSON.parse(jsonMatch[0]);

  const ingredients: NutrientAmount[] = Array.isArray(obj.ingredients)
    ? obj.ingredients
        .filter((i: { amount?: number; name?: string }) => Number(i.amount) > 0 && i.name)
        .map((i: { key?: string; name: string; amount: number; unit?: string }) => {
          const k = (VALID_KEYS.has(String(i.key)) ? i.key : 'other') as NutrientKey;
          return {
            key: k,
            name: k === 'other' ? String(i.name) : NUTRIENT_META_MAP[k].name,
            amount: Number(i.amount),
            unit: String(i.unit || NUTRIENT_META_MAP[k].defaultUnit),
          };
        })
    : [];

  return {
    rawResponse: rawText,
    parsed: {
      brand: String(obj.brand || '自购品牌'),
      name: String(obj.name || '自购营养补剂'),
      servingLabel: String(obj.servingLabel || '1 粒 / 天'),
      pillShape: (['capsule', 'softgel', 'tablet', 'powder', 'gummy', 'drop'].includes(obj.pillShape)
        ? obj.pillShape
        : 'capsule') as PillShape,
      accentColor: '#58CC02',
      slot: (['morning_empty', 'breakfast', 'lunch', 'dinner', 'bedtime'].includes(obj.slot)
        ? obj.slot
        : 'breakfast') as TimeSlotId,
      totalServings: Math.max(1, Number(obj.totalServings) || 60),
      ingredients:
        ingredients.length > 0
          ? ingredients
          : [{ key: 'vit_d3', name: '维生素 D3', amount: 1000, unit: 'IU' }],
      confidenceNote: `✨ AI 超清视觉识别完成！已提取 ${ingredients.length} 项成分与剂量，请核对一眼后点击保存！`,
    },
  };
}

export const SAMPLE_LABEL_OCR_TEXT = `Sports Research Triple Strength Omega-3 Fish Oil
Serving Size: 1 Liquid Softgel
Servings Per Container: 90
Fish Oil Concentrate 1,250 mg
Total Omega-3 Fatty Acids 1,055 mg
EPA (Eicosapentaenoic Acid) 690 mg
DHA (Docosahexaenoic Acid) 310 mg`;
