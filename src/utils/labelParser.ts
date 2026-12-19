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
];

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

    // Special smart conversions:
    // Vitamin D3: if label shows mcg (e.g., "50 mcg"), convert to IU (×40) for consistent UL auditing!
    if (key === 'vit_d3' && unit === 'mcg') {
      amount = Math.round(rawVal * 40);
      unit = 'IU';
    }
    // Collagen / Creatine: if label shows mg (e.g., "5000 mg"), convert to g
    if ((key === 'creatine' || key === 'collagen') && unit === 'mg' && rawVal >= 500) {
      amount = Math.round((rawVal / 1000) * 10) / 10;
      unit = 'g';
    }
    // Probiotics: if "Billion", keep as 亿CFU (1 Billion = 10 亿)
    if (key === 'probiotics' && /billion/i.test(rawUnit)) {
      amount = Math.round(rawVal * 10);
      unit = '亿CFU';
    }

    return {
      key,
      name: meta.name,
      amount,
      unit,
    };
  }
  return null;
}

/**
 * Parse OCR text or pasted product Supplement Facts (Chinese + English) into structured bottle info.
 */
export function parseSupplementLabelText(rawText: string): ParsedLabelResult {
  const text = rawText.replace(/\r/g, '\n');

  // 1. Detect Brand
  let brand = '';
  for (const [re, label] of KNOWN_BRANDS) {
    if (re.test(text)) {
      brand = label;
      break;
    }
  }

  // 2. Detect Pill Shape & Servings
  const pillShape = detectPillShape(text);
  const { servingLabel, totalServings } = detectServingAndTotal(text);

  // 3. Extract Standardized Nutrients
  const found: NutrientAmount[] = [];
  const pushIfFound = (item: NutrientAmount | null) => {
    if (item && !found.some((f) => f.key === item.key)) {
      found.push(item);
    }
  };

  // Vitamin D3 — check IU first (handles "Vitamin D3 50 mcg (2,000 IU)" cleanly!)
  pushIfFound(
    extractNutrientAmount(
      text,
      [
        /(?:vitamin\s*d-?3?|维生素\s*d3?|维\s*d3?|胆钙化醇)[^\n]{0,36}?(\d[\d,.]*)\s*(iu|i\.u\.|国际单位)/i,
        /(?:vitamin\s*d-?3?|维生素\s*d3?|维\s*d3?)[^\d\n]{0,28}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i,
      ],
      'vit_d3'
    )
  );

  // Vitamin K2
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:vitamin\s*k-?2|mk-?7|menaquinone|维生素\s*k2)[^\d\n]{0,28}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i],
      'vit_k2'
    )
  );

  // Omega-3: sum separate EPA + DHA if present, otherwise match combined Omega-3
  const epaMatch = text.match(/(?:\bepa\b|二十碳五烯酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i);
  const dhaMatch = text.match(/(?:\bdha\b|二十二碳六烯酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i);
  if (epaMatch || dhaMatch) {
    const epa = epaMatch ? parseNumber(epaMatch[1]) : 0;
    const dha = dhaMatch ? parseNumber(dhaMatch[1]) : 0;
    const total = Math.round(epa + dha);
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

  // Magnesium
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

  // Vitamin C
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:vitamin\s*c|ascorbic\s*acid|维生素\s*c|维\s*c|抗坏血酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i],
      'vit_c'
    )
  );

  // Zinc
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:zinc|吡啶甲酸锌|葡萄糖酸锌|元素锌|锌)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i],
      'zinc'
    )
  );

  // Iron
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:\biron\b|螯合铁|甘氨酸亚铁|元素铁|铁\s*[:：])[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i],
      'iron'
    )
  );

  // Calcium
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:calcium|柠檬酸钙|碳酸钙|元素钙|钙\s*[:：])[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i],
      'calcium'
    )
  );

  // Vitamin B6
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:vitamin\s*b-?6|pyridoxine|p-?5-?p|维生素\s*b6|维\s*b6)[^\d\n]{0,48}(\d[\d,.]*)\s*(mg|毫克)/i],
      'vit_b6'
    )
  );

  // Vitamin B12
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:vitamin\s*b-?12|methylcobalamin|cyanocobalamin|甲钴胺|维生素\s*b12|维\s*b12)[^\d\n]{0,48}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i],
      'vit_b12'
    )
  );

  // Folate
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:folate|folic\s*acid|5-?mthf|叶酸)[^\d\n]{0,48}(\d[\d,.]*)\s*(mcg|ug|μg|µg|微克)/i],
      'folate'
    )
  );

  // Lutein
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:lutein|叶黄素)[^\d\n]{0,28}(\d[\d,.]*)\s*(mg|毫克)/i],
      'lutein'
    )
  );

  // CoQ10
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:coq-?10|coenzyme\s*q-?10|ubiquinol|辅酶\s*q10)[^\d\n]{0,28}(\d[\d,.]*)\s*(mg|毫克)/i],
      'coq10'
    )
  );

  // Creatine
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:creatine|一水肌酸|肌酸)[^\d\n]{0,28}(\d[\d,.]*)\s*(g|mg|克|毫克)/i],
      'creatine'
    )
  );

  // Collagen
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:collagen|胶原蛋白肽?)[^\d\n]{0,28}(\d[\d,.]*)\s*(g|mg|克|毫克)/i],
      'collagen'
    )
  );

  // L-Theanine
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:l-?theanine|suntheanine|茶氨酸)[^\d\n]{0,28}(\d[\d,.]*)\s*(mg|毫克)/i],
      'l_theanine'
    )
  );

  // Curcumin
  pushIfFound(
    extractNutrientAmount(
      text,
      [/(?:curcumin|turmeric|姜黄素)[^\d\n]{0,28}(\d[\d,.]*)\s*(mg|毫克)/i],
      'curcumin'
    )
  );

  // Probiotics
  pushIfFound(
    extractNutrientAmount(
      text,
      [
        /(?:probiotic|益生菌|活菌)[^\d\n]{0,32}(\d[\d,.]*)\s*(billion|亿\s*cfu|亿)/i,
        /(\d[\d,.]*)\s*(billion\s*cfu|亿\s*cfu)/i,
      ],
      'probiotics'
    )
  );

  // 4. Smart Product Name Inference
  let name = '';
  if (found.length >= 4) {
    name = '复合多维营养片';
  } else if (found.length > 0) {
    name = found
      .slice(0, 2)
      .map((f) => f.name.replace(/\s*\(.*?\)/g, ''))
      .join(' + ');
  } else {
    const firstLine = text
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length >= 3 && !/supplement\s*facts|serving/i.test(l));
    name = firstLine ? firstLine.slice(0, 28) : '自购营养补剂';
  }

  // 5. Infer Optimal Slot & Accent Color from Detected Nutrients
  const keys = new Set(found.map((f) => f.key));
  let slot: TimeSlotId = 'breakfast';
  let accentColor = '#1CB0F6';

  if (keys.has('probiotics') && found.length === 1) {
    slot = 'morning_empty';
    accentColor = '#58CC02';
  } else if ((keys.has('magnesium') || keys.has('l_theanine')) && found.length <= 2) {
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
      : '未能从文字中直接匹配到标准营养素数值，请对照瓶身手动补充成分行，或重新拍一张光线清晰的成分表照片。';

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
 * Lightly preprocess a bottle photo on an offscreen canvas (resize + grayscale contrast boost)
 * so Tesseract OCR reads small Supplement Facts print faster and more accurately.
 */
export async function preprocessImageForOcr(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxDim = 1500;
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
        // Grayscale + gentle contrast stretch to make fine label text pop
        for (let i = 0; i < data.length; i += 4) {
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const contrasted = Math.max(0, Math.min(255, (gray - 128) * 1.28 + 128));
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

export const SAMPLE_LABEL_OCR_TEXT = `Sports Research Triple Strength Omega-3 Fish Oil
Serving Size: 1 Liquid Softgel
Servings Per Container: 90
Fish Oil Concentrate 1,250 mg
Total Omega-3 Fatty Acids 1,055 mg
EPA (Eicosapentaenoic Acid) 690 mg
DHA (Docosahexaenoic Acid) 310 mg`;
