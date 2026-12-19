import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ClipboardPaste,
  Image as ImageIcon,
  PackagePlus,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  BRAND_PRODUCT_PRESETS,
  NUTRIENT_CATALOG,
  NUTRIENT_META_MAP,
} from '../data/nutrientsAndLabs';
import { SLOT_META, SLOT_ORDER } from '../data/supplements';
import type {
  CustomProduct,
  NutrientAmount,
  NutrientKey,
  NutrientTotalSummary,
  PillShape,
  TimeSlotId,
} from '../types/supplement';
import {
  parseSupplementLabelText,
  preprocessImageForOcr,
  SAMPLE_LABEL_OCR_TEXT,
} from '../utils/labelParser';
import { PillIllustration, VitaMascot } from './AnimeArt';

interface CustomBrandStudioProps {
  customProducts: CustomProduct[];
  nutrientAudit: NutrientTotalSummary[];
  onAddProduct: (product: CustomProduct) => void;
  onToggleProduct: (id: string) => void;
  onUpdateProduct: (id: string, patch: Partial<CustomProduct>) => void;
  onDeleteProduct: (id: string) => void;
}

const SHAPE_OPTIONS: Array<[PillShape, string]> = [
  ['tablet', '片剂'],
  ['capsule', '胶囊'],
  ['softgel', '软胶囊'],
  ['powder', '粉剂'],
  ['gummy', '软糖'],
  ['drop', '滴剂'],
];

const COLOR_SWATCHES = ['#58CC02', '#1CB0F6', '#FF9600', '#CE82FF', '#FF4B4B', '#FFC800'];

export const CustomBrandStudio: React.FC<CustomBrandStudioProps> = ({
  customProducts,
  nutrientAudit,
  onAddProduct,
  onToggleProduct,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');

  // OCR State
  const [ocrLang, setOcrLang] = useState<'eng' | 'chi_sim+eng'>('chi_sim+eng');
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStage, setScanStage] = useState('');
  const [previewImgUrl, setPreviewImgUrl] = useState<string | null>(null);
  const [rawOcrText, setRawOcrText] = useState('');
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const albumInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [servingLabel, setServingLabel] = useState('1 粒 / 天');
  const [pillShape, setPillShape] = useState<PillShape>('capsule');
  const [accentColor, setAccentColor] = useState('#1CB0F6');
  const [slot, setSlot] = useState<TimeSlotId>('breakfast');
  const [totalServings, setTotalServings] = useState(60);
  const [note, setNote] = useState('');
  const [ingredients, setIngredients] = useState<NutrientAmount[]>([
    { key: 'vit_d3', name: '维生素 D3', amount: 1000, unit: 'IU' },
  ]);

  const applyParsedResult = (text: string) => {
    const parsed = parseSupplementLabelText(text);
    setBrand(parsed.brand);
    setName(parsed.name);
    setServingLabel(parsed.servingLabel);
    setPillShape(parsed.pillShape);
    setAccentColor(parsed.accentColor);
    setSlot(parsed.slot);
    setTotalServings(parsed.totalServings);
    setIngredients(parsed.ingredients);
    setScanNotice(parsed.confidenceNote);
    setShowForm(true);
    setShowPasteBox(false);
  };

  const handlePhotoSelected = async (file?: File | null) => {
    if (!file) return;
    setScanError(null);
    setScanNotice(null);
    setIsScanning(true);
    setScanProgress(8);
    setScanStage('正在优化照片清晰度与对比度...');

    const objectUrl = URL.createObjectURL(file);
    setPreviewImgUrl(objectUrl);

    try {
      const processedDataUrl = await preprocessImageForOcr(file);
      setScanProgress(18);
      setScanStage(
        ocrLang === 'eng'
          ? '正在加载英文成分表识别引擎...'
          : '正在加载中英双语识别模型（首次约需数秒）...'
      );

      // Lazy-load tesseract.js so initial page load stays super lightweight
      const Tesseract = await import('tesseract.js');
      const result = await Tesseract.recognize(processedDataUrl, ocrLang, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setScanStage('正在逐行读取瓶身成分表与剂量...');
            setScanProgress(Math.min(96, Math.round(35 + m.progress * 60)));
          } else if (m.status?.includes('loading')) {
            setScanProgress(26);
          }
        },
      });

      const extracted = result.data.text || '';
      setRawOcrText(extracted);
      setScanProgress(100);
      setScanStage('识别完成！');
      applyParsedResult(extracted);
    } catch (err) {
      console.error('OCR error:', err);
      setScanError(
        '照片识别遇到网络或图片格式问题，请重试拍一张光线充足的瓶身照片，或使用「粘贴成分文字」秒解析！'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const addIngredientRow = () => {
    setIngredients((prev) => [...prev, { key: 'zinc', name: '元素锌', amount: 15, unit: 'mg' }]);
  };

  const updateIngredientRow = (index: number, patch: Partial<NutrientAmount>) => {
    setIngredients((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (patch.key && patch.key !== row.key) {
          const meta = NUTRIENT_META_MAP[patch.key];
          return {
            ...row,
            key: patch.key,
            name: patch.key === 'other' ? '' : meta.name,
            unit: meta.defaultUnit,
          };
        }
        return { ...row, ...patch };
      })
    );
  };

  const removeIngredientRow = (index: number) => {
    setIngredients((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleApplyPreset = (preset: Omit<CustomProduct, 'id'>) => {
    setBrand(preset.brand);
    setName(preset.name);
    setServingLabel(preset.servingLabel);
    setPillShape(preset.pillShape);
    setAccentColor(preset.accentColor);
    setSlot(preset.slot);
    setTotalServings(preset.totalServings);
    setNote(preset.note || '');
    setIngredients(preset.ingredients.map((i) => ({ ...i })));
    setScanNotice(null);
    setPreviewImgUrl(null);
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const validIngredients = ingredients.filter((i) => i.amount > 0 && i.name.trim() !== '');
    const product: CustomProduct = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      brand: brand.trim() || '自购品牌',
      name: name.trim(),
      pillShape,
      accentColor,
      servingLabel: servingLabel.trim() || '1 份 / 天',
      slot,
      enabled: true,
      remainingServings: totalServings || 60,
      totalServings: totalServings || 60,
      ingredients: validIngredients,
      note: note.trim() || undefined,
    };
    onAddProduct(product);
    setShowForm(false);
    setBrand('');
    setName('');
    setNote('');
    setScanNotice(null);
    setPreviewImgUrl(null);
    setRawOcrText('');
    setIngredients([{ key: 'vit_d3', name: '维生素 D3', amount: 1000, unit: 'IU' }]);
  };

  const ulWarnings = nutrientAudit.filter((n) => n.status === 'exceeds_ul');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Custom Brand Bottle Cabinet + Photo OCR Scanner */}
      <div className="duo-card" style={{ padding: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <h3 style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
              <PackagePlus size={20} color="#1CB0F6" /> 我买的品牌补剂成分表（已添 {customProducts.length} 瓶）
            </h3>
            <p style={{ fontSize: 13, color: '#777777', marginTop: 2 }}>
              直接对准瓶身「成分表 (Supplement Facts)」拍照或传图，自动提取营养素与剂量，跨瓶算总摄入防超标！
            </p>
          </div>
        </div>

        {/* Hidden native camera & photo file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={(e) => {
            handlePhotoSelected(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <input
          ref={albumInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            handlePhotoSelected(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {/* Prominent Photo OCR & Quick Action Strip */}
        <div
          className="duo-card-sm"
          style={{
            padding: 14,
            background: 'linear-gradient(135deg, #F1FAEB 0%, #FFFFFF 60%, #DDF4FF 100%)',
            borderColor: '#B6F08A',
            marginBottom: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isScanning}
                className="duo-btn duo-btn-green"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera size={16} /> 📷 拍照识别瓶身
              </button>
              <button
                type="button"
                disabled={isScanning}
                className="duo-btn duo-btn-blue"
                onClick={() => albumInputRef.current?.click()}
              >
                <ImageIcon size={16} /> 从相册传图
              </button>
              <button
                type="button"
                disabled={isScanning}
                className="duo-btn duo-btn-gold"
                onClick={() => setShowPasteBox((v) => !v)}
              >
                <ClipboardPaste size={15} /> 粘贴成分文字
              </button>
              <button
                type="button"
                className="duo-btn"
                onClick={() => setShowForm((v) => !v)}
              >
                {showForm ? <X size={15} /> : <Plus size={15} />}
                {showForm ? '收起表单' : '手动填写'}
              </button>
            </div>

            {/* OCR Language Speed Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800 }}>
              <span style={{ color: '#666666' }}>瓶身语言：</span>
              <button
                type="button"
                onClick={() => setOcrLang('chi_sim+eng')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 99,
                  border: '2px solid',
                  borderColor: ocrLang === 'chi_sim+eng' ? '#58CC02' : '#E5E5E5',
                  background: ocrLang === 'chi_sim+eng' ? '#D7FFB8' : '#FFFFFF',
                  color: ocrLang === 'chi_sim+eng' ? '#2F7200' : '#777777',
                  fontSize: 11.5,
                  fontWeight: 800,
                }}
              >
                中英双语
              </button>
              <button
                type="button"
                onClick={() => setOcrLang('eng')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 99,
                  border: '2px solid',
                  borderColor: ocrLang === 'eng' ? '#1CB0F6' : '#E5E5E5',
                  background: ocrLang === 'eng' ? '#DDF4FF' : '#FFFFFF',
                  color: ocrLang === 'eng' ? '#1899D6' : '#777777',
                  fontSize: 11.5,
                  fontWeight: 800,
                }}
              >
                纯英文瓶(极速)
              </button>
            </div>
          </div>

          {/* Live OCR Scanning Progress Box */}
          {isScanning && (
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 14,
                border: '2px solid #84D8FF',
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                flexWrap: 'wrap',
              }}
            >
              <VitaMascot mood="thinking" size={74} className="animate-float" />
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontWeight: 900, fontSize: 14, marginBottom: 6, color: '#0B6FA4' }}>
                  🔍 维小熊正在读取瓶身成分表... {scanProgress}%
                </div>
                <div className="progress-track" style={{ height: 14, marginBottom: 6 }}>
                  <div className="progress-fill" style={{ width: `${scanProgress}%`, background: '#1CB0F6' }} />
                </div>
                <div style={{ fontSize: 12, color: '#777777', fontWeight: 700 }}>{scanStage}</div>
              </div>
              {previewImgUrl && (
                <img
                  src={previewImgUrl}
                  alt="上传瓶身预览"
                  style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 12, border: '2px solid #E5E5E5' }}
                />
              )}
            </div>
          )}

          {scanError && (
            <div
              style={{
                background: '#FFDFE0',
                color: '#EA2B2B',
                borderRadius: 12,
                padding: '10px 12px',
                fontSize: 12.5,
                fontWeight: 800,
              }}
            >
              ⚠️ {scanError}
            </div>
          )}

          {/* Paste Product Description / Label Text Box */}
          {showPasteBox && (
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 14,
                border: '2px solid #FFC800',
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 900 }}>
                  📋 粘贴淘宝 / 京东 / iHerb 详情页的成分表文字，0.1 秒自动提取！
                </span>
                <button
                  type="button"
                  className="duo-btn"
                  style={{ padding: '5px 10px', fontSize: 11.5 }}
                  onClick={() => setPasteText(SAMPLE_LABEL_OCR_TEXT)}
                >
                  <Sparkles size={12} color="#FF9600" /> 填入示例鱼油成分表试试
                </button>
              </div>
              <textarea
                className="duo-input"
                rows={4}
                style={{ resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
                placeholder="例如：Sports Research Omega-3，每份1粒，90粒装，EPA 690 mg，DHA 310 mg..."
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="duo-btn" style={{ padding: '7px 14px' }} onClick={() => setShowPasteBox(false)}>
                  取消
                </button>
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  className="duo-btn duo-btn-green"
                  style={{ padding: '7px 16px' }}
                  onClick={() => {
                    setRawOcrText(pasteText);
                    applyParsedResult(pasteText);
                  }}
                >
                  <Wand2 size={15} /> 一键解析并填入表单
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Popular Brand Presets */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#777777', marginBottom: 8 }}>
            ⚡ 或直接点常见大牌预设（一键载入后可修改）：
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {BRAND_PRODUCT_PRESETS.map((preset) => (
              <button
                key={`${preset.brand}-${preset.name}`}
                type="button"
                className="duo-btn"
                style={{ padding: '7px 12px', fontSize: 12.5 }}
                onClick={() => handleApplyPreset(preset)}
              >
                <Sparkles size={13} color="#FF9600" />
                {preset.brand} · {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Add Custom Brand Bottle Form (auto-filled by OCR / Paste / Preset) */}
        {showForm && (
          <form
            onSubmit={handleSave}
            className="duo-card-sm"
            style={{
              padding: 18,
              background: '#F7FBFF',
              borderColor: '#84D8FF',
              marginBottom: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ fontWeight: 900, fontSize: 15, color: '#0B6FA4' }}>
                🏷️ 核对瓶身信息与营养成分表 (Supplement Facts)
              </div>
              {previewImgUrl && (
                <img
                  src={previewImgUrl}
                  alt="已扫描瓶身"
                  style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10, border: '2px solid #84D8FF' }}
                />
              )}
            </div>

            {scanNotice && (
              <div
                style={{
                  background: '#D7FFB8',
                  color: '#2F7200',
                  borderRadius: 12,
                  padding: '9px 12px',
                  fontSize: 12.5,
                  fontWeight: 800,
                }}
              >
                ✨ {scanNotice}
              </div>
            )}

            <div className="grid-3">
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, marginBottom: 5 }}>
                  品牌名称
                </label>
                <input
                  className="duo-input"
                  placeholder="例如：Swisse / Thorne / 汤臣倍健"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, marginBottom: 5 }}>
                  产品名称 *
                </label>
                <input
                  className="duo-input"
                  required
                  placeholder="例如：女士综合多维片 / 三倍鱼油"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, marginBottom: 5 }}>
                  每次服用量描述
                </label>
                <input
                  className="duo-input"
                  placeholder="例如：2 粒 / 天"
                  value={servingLabel}
                  onChange={(e) => setServingLabel(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3">
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, marginBottom: 5 }}>
                  安排服用时段
                </label>
                <select
                  className="duo-input"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value as TimeSlotId)}
                >
                  {SLOT_ORDER.map((sid) => (
                    <option key={sid} value={sid}>
                      {SLOT_META[sid].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, marginBottom: 5 }}>
                  剂型外观
                </label>
                <select
                  className="duo-input"
                  value={pillShape}
                  onChange={(e) => setPillShape(e.target.value as PillShape)}
                >
                  {SHAPE_OPTIONS.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 800, marginBottom: 5 }}>
                  一瓶总份数（天）
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  className="duo-input"
                  value={totalServings}
                  onChange={(e) => setTotalServings(Number(e.target.value) || 60)}
                />
              </div>
            </div>

            {/* Color picker */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#777777' }}>瓶身徽章色：</span>
              {COLOR_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 99,
                    background: c,
                    border: accentColor === c ? '3px solid #3C3C3C' : '2px solid #FFFFFF',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
                  }}
                  aria-label={`选择颜色 ${c}`}
                />
              ))}
            </div>

            {/* Multi-Row Ingredient Table */}
            <div
              style={{
                background: '#FFFFFF',
                border: '2px solid #E5E5E5',
                borderRadius: 16,
                padding: 14,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <span style={{ fontWeight: 900, fontSize: 13.5 }}>
                  🧪 瓶身单份成分表（支持复合多维多行，自动跨瓶算安全上限）
                </span>
                <button
                  type="button"
                  className="duo-btn duo-btn-green"
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={addIngredientRow}
                >
                  <Plus size={14} /> 添加一行成分
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ingredients.map((row, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        row.key === 'other'
                          ? '1.2fr 1.1fr 0.8fr 0.6fr auto'
                          : '1.6fr 0.9fr 0.6fr auto',
                      gap: 8,
                      alignItems: 'center',
                    }}
                  >
                    <select
                      className="duo-input"
                      style={{ padding: '8px 10px', fontSize: 13 }}
                      value={row.key}
                      onChange={(e) =>
                        updateIngredientRow(idx, { key: e.target.value as NutrientKey })
                      }
                    >
                      {NUTRIENT_CATALOG.map((n) => (
                        <option key={n.key} value={n.key}>
                          {n.name} ({n.defaultUnit})
                        </option>
                      ))}
                    </select>

                    {row.key === 'other' && (
                      <input
                        className="duo-input"
                        style={{ padding: '8px 10px', fontSize: 13 }}
                        placeholder="成分名称"
                        value={row.name}
                        onChange={(e) => updateIngredientRow(idx, { name: e.target.value })}
                      />
                    )}

                    <input
                      type="number"
                      step="any"
                      min={0}
                      className="duo-input"
                      style={{ padding: '8px 10px', fontSize: 13 }}
                      placeholder="含量"
                      value={row.amount}
                      onChange={(e) =>
                        updateIngredientRow(idx, { amount: Number(e.target.value) || 0 })
                      }
                    />

                    <input
                      className="duo-input"
                      style={{ padding: '8px 10px', fontSize: 13 }}
                      value={row.unit}
                      onChange={(e) => updateIngredientRow(idx, { unit: e.target.value })}
                    />

                    <button
                      type="button"
                      onClick={() => removeIngredientRow(idx)}
                      disabled={ingredients.length <= 1}
                      style={{
                        border: 'none',
                        background: '#FFDFE0',
                        color: '#EA2B2B',
                        borderRadius: 10,
                        padding: 8,
                        display: 'flex',
                      }}
                      title="删除此行"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {rawOcrText && (
              <details style={{ fontSize: 12, color: '#666666' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 800 }}>
                  查看原始识别文字（如数字有误可直接在上方微调）
                </summary>
                <pre
                  style={{
                    marginTop: 6,
                    padding: 10,
                    background: '#FFFFFF',
                    borderRadius: 10,
                    border: '1.5px solid #E5E5E5',
                    whiteSpace: 'pre-wrap',
                    fontSize: 11.5,
                    maxHeight: 140,
                    overflowY: 'auto',
                  }}
                >
                  {rawOcrText}
                </pre>
              </details>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="duo-btn" onClick={() => setShowForm(false)}>
                取消
              </button>
              <button type="submit" className="duo-btn duo-btn-green">
                <Check size={16} /> 保存并加入我的每日闭环
              </button>
            </div>
          </form>
        )}

        {/* Saved Custom Brand Products List */}
        {customProducts.length === 0 ? (
          <div
            style={{
              padding: 18,
              borderRadius: 16,
              background: '#F7F7F7',
              textAlign: 'center',
              fontSize: 13,
              fontWeight: 700,
              color: '#777777',
            }}
          >
            还没有录入自购品牌瓶～点上方「📷 拍照识别瓶身」或「粘贴成分文字」3 秒自动填好！
          </div>
        ) : (
          <div className="grid-2">
            {customProducts.map((prod) => (
              <div
                key={prod.id}
                className="duo-card-sm"
                style={{
                  padding: 14,
                  background: prod.enabled ? '#FAFFF5' : '#F7F7F7',
                  borderColor: prod.enabled ? '#58CC02' : '#E5E5E5',
                  opacity: prod.enabled ? 1 : 0.7,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PillIllustration shape={prod.pillShape} color={prod.accentColor} size={46} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="duo-badge" style={{ background: '#DDF4FF', color: '#1899D6' }}>
                          {prod.brand}
                        </span>
                        <span style={{ fontWeight: 900, fontSize: 15 }}>{prod.name}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#777777', fontWeight: 700, marginTop: 2 }}>
                        每次 {prod.servingLabel} · 余 {prod.remainingServings} 天
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`duo-btn ${prod.enabled ? 'duo-btn-green' : ''}`}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => onToggleProduct(prod.id)}
                    >
                      {prod.enabled ? '服用中' : '已暂停'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(prod.id)}
                      style={{
                        border: 'none',
                        background: '#FFDFE0',
                        color: '#EA2B2B',
                        borderRadius: 12,
                        padding: '6px 8px',
                        display: 'flex',
                      }}
                      title="删除此品牌补剂"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#777777' }}>时段：</span>
                  <select
                    className="duo-input"
                    style={{ padding: '6px 10px', fontSize: 12.5, width: 'auto' }}
                    value={prod.slot}
                    onChange={(e) => onUpdateProduct(prod.id, { slot: e.target.value as TimeSlotId })}
                  >
                    {SLOT_ORDER.map((sid) => (
                      <option key={sid} value={sid}>
                        {SLOT_META[sid].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {prod.ingredients.map((ing, i) => (
                    <span
                      key={i}
                      className="duo-badge"
                      style={{ background: '#FFFFFF', border: '1.5px solid #E5E5E5', fontSize: 11.5 }}
                    >
                      {ing.name} {ing.amount}
                      {ing.unit}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cross-Bottle Cumulative Nutrient & UL Safety Auditor */}
      {nutrientAudit.length > 0 && (
        <div
          className="duo-card"
          style={{
            padding: 20,
            borderColor: ulWarnings.length > 0 ? '#FF4B4B' : '#E5E5E5',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div>
              <h3 style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                {ulWarnings.length > 0 ? (
                  <AlertTriangle size={20} color="#FF4B4B" />
                ) : (
                  <ShieldCheck size={20} color="#58CC02" />
                )}
                跨瓶每日营养素总摄入 & 安全上限 (UL) 审计
              </h3>
              <p style={{ fontSize: 12.5, color: '#777777', marginTop: 2 }}>
                自动把「系统推荐补剂」与「自购品牌多维/单方」叠加求和，一眼看清有没有重复吃超标！
              </p>
            </div>
            <span
              className="duo-badge"
              style={{
                background: ulWarnings.length > 0 ? '#FFDFE0' : '#D7FFB8',
                color: ulWarnings.length > 0 ? '#EA2B2B' : '#2F7200',
              }}
            >
              {ulWarnings.length > 0 ? `⚠️ ${ulWarnings.length} 项超过安全上限` : '✓ 全部在安全上限内'}
            </span>
          </div>

          <div className="grid-3" style={{ gap: 10 }}>
            {nutrientAudit.map((item) => {
              const ratio = item.upperLimit
                ? Math.min(100, Math.round((item.totalAmount / item.upperLimit) * 100))
                : 40;
              const barColor =
                item.status === 'exceeds_ul'
                  ? '#FF4B4B'
                  : item.status === 'near_ul'
                    ? '#FF9600'
                    : '#58CC02';

              return (
                <div
                  key={item.key}
                  className="duo-card-sm"
                  style={{
                    padding: 12,
                    background:
                      item.status === 'exceeds_ul'
                        ? '#FFF5F5'
                        : item.sources.length > 1
                          ? '#FFFDF2'
                          : '#FFFFFF',
                    borderColor: item.status === 'exceeds_ul' ? '#FF4B4B' : '#E5E5E5',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 900, fontSize: 13.5 }}>{item.name}</span>
                    {item.sources.length > 1 && (
                      <span className="duo-badge" style={{ background: '#FFF5CC', color: '#B37400', fontSize: 10.5 }}>
                        {item.sources.length} 瓶叠加
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 900, color: barColor, marginTop: 4 }}>
                    {item.totalAmount} {item.unit}
                    {item.upperLimit && (
                      <span style={{ fontSize: 11.5, color: '#777777', fontWeight: 700 }}>
                        {' '}
                        / 上限 {item.upperLimit}
                      </span>
                    )}
                  </div>
                  {item.upperLimit && (
                    <div
                      style={{
                        height: 8,
                        background: '#EEEEEE',
                        borderRadius: 99,
                        overflow: 'hidden',
                        marginTop: 6,
                      }}
                    >
                      <div
                        style={{
                          width: `${ratio}%`,
                          height: '100%',
                          background: barColor,
                          borderRadius: 99,
                        }}
                      />
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: '#777777', marginTop: 6, lineHeight: 1.4 }}>
                    来源：{item.sources.map((s) => `${s.label}(${s.amount})`).join(' + ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
