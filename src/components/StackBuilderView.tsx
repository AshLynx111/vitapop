import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  Zap,
} from 'lucide-react';
import { SLOT_META, SLOT_ORDER, SUPPLEMENTS, SUPPLEMENTS_MAP } from '../data/supplements';
import type {
  ConflictAlert,
  CustomProduct,
  FemaleStage,
  NutrientTotalSummary,
  RecommendationResult,
  StackEntry,
  SynergyAlert,
  TimeSlotId,
  UserProfile,
} from '../types/supplement';
import { FoodIllustration, PillIllustration, VitaMascot } from './AnimeArt';
import { CustomBrandStudio } from './CustomBrandStudio';

interface StackBuilderViewProps {
  profile: UserProfile;
  stack: StackEntry[];
  customProducts: CustomProduct[];
  recommendations: RecommendationResult[];
  synergies: SynergyAlert[];
  conflicts: ConflictAlert[];
  nutrientAudit: NutrientTotalSummary[];
  calendarNeedsSync: boolean;
  onToggleSupplement: (supplementId: string, rec?: RecommendationResult) => void;
  onUpdateEntry: (supplementId: string, patch: Partial<StackEntry>) => void;
  onAddCustomProduct: (product: CustomProduct) => void;
  onToggleCustomProduct: (id: string) => void;
  onUpdateCustomProduct: (id: string, patch: Partial<CustomProduct>) => void;
  onDeleteCustomProduct: (id: string) => void;
  onOptimizeSlots: () => void;
  onClearBuiltInStack: () => void;
  onRetakeQuiz: () => void;
  onGoToHistory: () => void;
  onExportCalendar: () => void;
  onChangeFemaleStage: (stage: FemaleStage) => void;
}

const TIER_LABEL: Record<
  RecommendationResult['tier'],
  { text: string; bg: string; color: string }
> = {
  essential: { text: '核心推荐', bg: '#58CC02', color: '#FFFFFF' },
  boost: { text: '进阶加分', bg: '#FFC800', color: '#5C3D00' },
  optional: { text: '百科可选', bg: '#F2F2F2', color: '#555555' },
};

export const StackBuilderView: React.FC<StackBuilderViewProps> = ({
  profile,
  stack,
  customProducts,
  recommendations,
  synergies,
  conflicts,
  nutrientAudit,
  calendarNeedsSync,
  onToggleSupplement,
  onUpdateEntry,
  onAddCustomProduct,
  onToggleCustomProduct,
  onUpdateCustomProduct,
  onDeleteCustomProduct,
  onOptimizeSlots,
  onClearBuiltInStack,
  onRetakeQuiz,
  onGoToHistory,
  onExportCalendar,
  onChangeFemaleStage,
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | 'essential' | 'boost' | 'optional'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const recMap = useMemo(
    () => new Map(recommendations.map((r) => [r.supplementId, r])),
    [recommendations]
  );

  const activeStack = useMemo(() => stack.filter((s) => s.enabled), [stack]);
  const activeCustomCount = useMemo(
    () => customProducts.filter((p) => p.enabled).length,
    [customProducts]
  );
  const activeIdSet = useMemo(() => new Set(activeStack.map((s) => s.supplementId)), [activeStack]);

  const warnConflicts = conflicts.filter((c) => c.severity === 'warn');

  const catalogList = useMemo(() => {
    return recommendations.filter((rec) => {
      const spec = SUPPLEMENTS_MAP[rec.supplementId];
      if (!spec) return false;
      if (tierFilter !== 'all' && rec.tier !== tierFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          spec.name.toLowerCase().includes(q) ||
          spec.enName.toLowerCase().includes(q) ||
          spec.category.toLowerCase().includes(q) ||
          spec.tagline.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [recommendations, tierFilter, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero */}
      <div
        className="duo-card"
        style={{
          padding: 20,
          background: 'linear-gradient(135deg, #F1FAEB 0%, #FFFFFF 60%, #DDF4FF 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, minWidth: 260 }}>
          <VitaMascot mood={warnConflicts.length > 0 ? 'thinking' : 'cheer'} size={92} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="duo-badge" style={{ background: '#D7FFB8', color: '#2F7200' }}>
                <Sparkles size={13} /> {profile.nickname} 的私人药箱
              </span>
              <span className="duo-badge" style={{ background: '#DDF4FF', color: '#1899D6' }}>
                手头已有 {activeStack.length} 款常见单方 + {activeCustomCount} 瓶自购品牌
              </span>
              {profile.ageGroup === '12-17' && (
                <span className="duo-badge" style={{ background: '#FFF5CC', color: '#8A5600' }}>
                  🛡️ 青少年安全降剂模式
                </span>
              )}
              {profile.ageGroup === 'under-12' && (
                <span className="duo-badge" style={{ background: '#FFDFE0', color: '#EA2B2B' }}>
                  👶 12岁以下儿科保护模式
                </span>
              )}
            </div>
            <h2 style={{ fontSize: 22, marginBottom: 5 }}>我的补剂药箱 & 品牌成分表</h2>
            <p style={{ fontSize: 13, color: '#777777', fontWeight: 600, lineHeight: 1.5 }}>
              支持录入自购品牌成分表，实时做跨瓶安全上限（UL）审计、过敏避坑与协同/拮抗排班！
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="duo-btn" onClick={onRetakeQuiz}>
            <RefreshCw size={15} /> 重新勾选手头补剂 / 过敏项
          </button>
          <button type="button" className="duo-btn duo-btn-green" onClick={onGoToHistory}>
            <CalendarPlus size={15} /> 导出系统日历
          </button>
        </div>
      </div>

      {/* Smart Calendar Out-of-Sync Reminder Banner */}
      {calendarNeedsSync && (
        <div
          className="duo-card-sm"
          style={{
            padding: '12px 16px',
            background: '#FFF5CC',
            borderColor: '#FFC800',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: '#5C3D00' }}>
            🔄 <strong>方案已更新</strong>（今日闯关已自动同步）！点击右侧一键重新导出 `.ics`，固定 UID 会自动覆盖手机旧日程不重复。
          </div>
          <button
            type="button"
            className="duo-btn duo-btn-blue"
            style={{ padding: '7px 14px', fontSize: 12.5 }}
            onClick={onExportCalendar}
          >
            <CalendarPlus size={14} /> 一键更新系统日历 (.ics)
          </button>
        </div>
      )}

      {/* Quick Female Stage Switcher (only shown for female users >= 12) */}
      {profile.sex === 'female' && profile.ageGroup !== 'under-12' && (
        <div
          className="duo-card-sm"
          style={{
            padding: '12px 16px',
            background: '#FFF8FA',
            borderColor: '#FFC2D4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 900, color: '#B5385A' }}>
            🌸 女性周期/阶段快捷切换（自动同步安全禁忌与剂量）：
          </span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                ['none', '日常期'],
                ['menstruation', '🩸 生理期'],
                ['trying_to_conceive', '🌱 备孕期'],
                ['pregnancy', '🤰 孕期'],
                ['breastfeeding', '🍼 哺乳期'],
              ] as Array<[FemaleStage, string]>
            )
              .filter(
                ([st]) =>
                  !(
                    profile.ageGroup === '12-17' &&
                    (st === 'trying_to_conceive' || st === 'pregnancy' || st === 'breastfeeding')
                  )
              )
              .map(([st, label]) => {
                const active = (profile.femaleStage || 'none') === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onChangeFemaleStage(st)}
                    className={`duo-btn ${active ? 'duo-btn-green' : ''}`}
                    style={{ padding: '6px 12px', fontSize: 12 }}
                  >
                    {label}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Under-12 Pediatric Notice */}
      {profile.ageGroup === 'under-12' && (
        <div
          className="duo-card"
          style={{
            padding: 18,
            background: '#FFF5CC',
            borderColor: '#FFC800',
            color: '#5C3D00',
            fontSize: 13.5,
            fontWeight: 700,
            lineHeight: 1.6,
          }}
        >
          👶 <strong>当前处于 12 岁以下儿童保护模式：</strong>
          为确保未成年人用药与营养安全，系统已自动锁定全部成人自助补剂推荐。日常请以三餐食补为主，基础维 D3（如 400 IU 滴剂）或铁/锌/钙补充请务必遵儿科医生或专业营养师评估执行！
        </div>
      )}

      {/* Custom Brand Studio & Cross-Bottle UL Auditor */}
      <CustomBrandStudio
        customProducts={customProducts}
        nutrientAudit={nutrientAudit}
        isTeen={profile.ageGroup === '12-17'}
        onAddProduct={onAddCustomProduct}
        onToggleProduct={onToggleCustomProduct}
        onUpdateProduct={onUpdateCustomProduct}
        onDeleteProduct={onDeleteCustomProduct}
      />

      {/* Synergy & Conflict Cards */}
      <div className="grid-2">
        <div className="duo-card" style={{ padding: 18, background: '#FAFFF5' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Zap size={18} color="#58CC02" fill="#58CC02" /> 黄金协同增效 ({synergies.length})
            </h3>
            <span className="duo-badge" style={{ background: '#D7FFB8', color: '#2F7200' }}>
              1 + 1 &gt; 2
            </span>
          </div>
          {synergies.length === 0 ? (
            <p style={{ fontSize: 13, color: '#777777', fontWeight: 600 }}>
              再加入如「维 D3+K2 + 甘氨酸镁」或「维 C + 螯合铁/胶原」即可激活协同增效搭配！
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {synergies.map((syn) => (
                <div key={syn.id} className="duo-card-sm" style={{ padding: 12, background: '#FFFFFF' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{ fontWeight: 900, fontSize: 14 }}>{syn.title}</span>
                    <span className="duo-badge" style={{ background: '#D7FFB8', color: '#2F7200', fontSize: 11 }}>
                      {syn.pairNames[0]} × {syn.pairNames[1]}
                    </span>
                  </div>
                  <p style={{ fontSize: 12.5, color: '#555555', lineHeight: 1.5 }}>{syn.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          className="duo-card"
          style={{
            padding: 18,
            background: warnConflicts.length > 0 ? '#FFF6F6' : '#FFFFFF',
            borderColor: warnConflicts.length > 0 ? '#FF4B4B' : '#E5E5E5',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
              <AlertTriangle size={18} color={warnConflicts.length > 0 ? '#FF4B4B' : '#FFC800'} />
              拮抗与避坑检查
            </h3>
            {warnConflicts.length > 0 && (
              <button
                type="button"
                className="duo-btn duo-btn-gold"
                style={{ padding: '6px 12px', fontSize: 12 }}
                onClick={onOptimizeSlots}
              >
                <Wand2 size={14} /> 一键错峰排班
              </button>
            )}
          </div>

          {conflicts.length === 0 ? (
            <div className="duo-card-sm" style={{ padding: 14, background: '#D7FFB8', color: '#2F7200', fontSize: 13, fontWeight: 800 }}>
              🎉 太棒了！你当前的补剂搭配、跨瓶剂量与时段安排零冲突！
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {conflicts.map((conf) => (
                <div
                  key={conf.id}
                  className="duo-card-sm"
                  style={{
                    padding: 12,
                    background: conf.severity === 'warn' ? '#FFDFE0' : '#FAFAFA',
                    borderColor: conf.severity === 'warn' ? '#FF4B4B' : '#E5E5E5',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <span
                      className="duo-badge"
                      style={{
                        background: conf.severity === 'warn' ? '#FF4B4B' : '#FFC800',
                        color: conf.severity === 'warn' ? '#FFFFFF' : '#5C3D00',
                        fontSize: 11,
                      }}
                    >
                      {conf.severity === 'warn' ? '需注意' : '贴士'}
                    </span>
                    <span style={{ fontWeight: 900, fontSize: 13.5 }}>{conf.title}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: '#555555', lineHeight: 1.45, marginBottom: 4 }}>
                    {conf.description}
                  </p>
                  <p style={{ fontSize: 12.5, fontWeight: 800, color: '#3C3C3C' }}>💡 {conf.suggestion}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Active Owned Stack */}
      <div className="duo-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 18 }}>📦 我手头正在吃的常见补剂（可调剂量与时段）</h3>
            <p style={{ fontSize: 12.5, color: '#777777', marginTop: 2 }}>
              仅包含你亲自添加的补剂，点击「智能重排最佳时段」可自动完成矿物质错峰与随餐排班
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {activeStack.length > 0 && (
              <button
                type="button"
                className="duo-btn"
                style={{ padding: '8px 12px', fontSize: 12.5, color: '#EA2B2B', borderColor: '#FFD0D0' }}
                onClick={onClearBuiltInStack}
              >
                <Trash2 size={14} /> 清空清单
              </button>
            )}
            <button type="button" className="duo-btn duo-btn-green" onClick={onOptimizeSlots}>
              <Wand2 size={15} /> 智能重排最佳时段
            </button>
          </div>
        </div>

        {activeStack.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: '#777777', fontWeight: 700, background: '#F7F7F7', borderRadius: 14 }}>
            还没有勾选常见单方～你可以直接在上方拍照录入你买的品牌瓶，或在下方 16 种补剂列表里点「+ 我有这款」加入药箱！
          </div>
        ) : (
          <div className="grid-2">
            {activeStack.map((entry) => {
              const spec = SUPPLEMENTS_MAP[entry.supplementId];
              const rec = recMap.get(entry.supplementId);
              if (!spec) return null;
              return (
                <div
                  key={entry.supplementId}
                  className="duo-card-sm"
                  style={{ padding: 14, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <PillIllustration shape={spec.pillShape} color={spec.accentColor} size={46} />
                      <div>
                        <div style={{ fontWeight: 900, fontSize: 15 }}>
                          {spec.id === 'omega3' && (profile.allergies || []).includes('fish_shellfish')
                            ? '纯素微藻油 Omega-3 (无鱼源)'
                            : spec.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#777777', fontWeight: 600 }}>
                          {spec.absorptionSummary}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      title="移出方案"
                      onClick={() => onToggleSupplement(spec.id, rec)}
                      style={{ border: 'none', background: '#FFDFE0', color: '#EA2B2B', borderRadius: 10, padding: 7, display: 'flex' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {rec?.stageNote && (
                    <div style={{ fontSize: 12, fontWeight: 800, background: '#FFF0F5', color: '#B5385A', borderRadius: 10, padding: '7px 10px' }}>
                      {rec.stageNote}
                    </div>
                  )}

                  {rec?.allergyNote && (
                    <div style={{ fontSize: 12, fontWeight: 800, background: '#FFF5CC', color: '#8A5600', borderRadius: 10, padding: '7px 10px' }}>
                      🛡️ {rec.allergyNote}
                    </div>
                  )}

                  {rec?.safetyNotice && (
                    <div style={{ fontSize: 12, fontWeight: 800, background: '#FFDFE0', color: '#EA2B2B', borderRadius: 10, padding: '7px 10px' }}>
                      ⚠️ {rec.safetyNotice}
                    </div>
                  )}

                  <div className="grid-2" style={{ gap: 8 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#777777', display: 'block', marginBottom: 4 }}>
                        每日剂量
                      </label>
                      <input
                        className="duo-input"
                        style={{ padding: '7px 10px', fontSize: 13 }}
                        value={entry.customDose}
                        onChange={(e) => onUpdateEntry(spec.id, { customDose: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 800, color: '#777777', display: 'block', marginBottom: 4 }}>
                        服用时段
                      </label>
                      <select
                        className="duo-input"
                        style={{ padding: '7px 10px', fontSize: 13 }}
                        value={entry.slot}
                        onChange={(e) => onUpdateEntry(spec.id, { slot: e.target.value as TimeSlotId })}
                      >
                        {SLOT_ORDER.map((sid) => (
                          <option key={sid} value={sid}>
                            {SLOT_META[sid].label} ({profile.routineTimes[sid]})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full 16-Supplement Catalog */}
      <div className="duo-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: 18 }}>📚 常见补剂速选 & 选购参考（共 {SUPPLEMENTS.length} 种）</h3>
            <p style={{ fontSize: 12.5, color: '#777777', marginTop: 2 }}>
              手头已有某款就点「+ 我有这款」加入药箱排班；还没买也可以按标签当选购参考（绝不自动塞进闯关）
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: 190 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#777777' }} />
              <input
                className="duo-input"
                style={{ padding: '7px 10px 7px 32px', fontSize: 13 }}
                placeholder="搜补剂名称 / 功效..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {(
              [
                ['all', '全部'],
                ['essential', '核心推荐'],
                ['boost', '进阶加分'],
                ['optional', '按需可选'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTierFilter(k)}
                className={`duo-btn ${tierFilter === k ? 'duo-btn-blue' : ''}`}
                style={{ padding: '6px 12px', fontSize: 12 }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-2">
          {catalogList.map((rec) => {
            const spec = SUPPLEMENTS_MAP[rec.supplementId];
            if (!spec) return null;
            const inStack = activeIdSet.has(spec.id);
            const tierStyle = TIER_LABEL[rec.tier];
            const isOpen = expandedId === spec.id;

            return (
              <div
                key={spec.id}
                className="duo-card-sm"
                style={{
                  padding: 15,
                  background: inStack ? '#FAFFF5' : '#FFFFFF',
                  borderColor: inStack ? '#58CC02' : '#E5E5E5',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PillIllustration shape={spec.pillShape} color={spec.accentColor} size={46} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 900, fontSize: 15 }}>{spec.name}</span>
                        <span className="duo-badge" style={{ background: tierStyle.bg, color: tierStyle.color, fontSize: 11 }}>
                          {tierStyle.text}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#777777', marginTop: 2 }}>{spec.tagline}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={rec.blockedBySafety}
                    onClick={() => onToggleSupplement(spec.id, rec)}
                    className={`duo-btn ${inStack ? 'duo-btn-green' : 'duo-btn-blue'}`}
                    style={{ padding: '6px 12px', fontSize: 12, flexShrink: 0 }}
                  >
                    {rec.blockedBySafety ? (
                      '安全拦截'
                    ) : inStack ? (
                      <>
                        <Check size={14} strokeWidth={3} /> 已在药箱
                      </>
                    ) : (
                      <>
                        <Plus size={14} strokeWidth={3} /> 我有这款
                      </>
                    )}
                  </button>
                </div>

                <div style={{ background: '#F7F7F7', borderRadius: 12, padding: '9px 11px', fontSize: 12.5, lineHeight: 1.5 }}>
                  <div style={{ fontWeight: 800, marginBottom: 3, color: '#3C3C3C' }}>
                    🎯 推荐剂量：{rec.personalizedDose}
                  </div>
                  {rec.reasons.map((r, i) => (
                    <div key={i} style={{ color: '#555555' }}>• {r}</div>
                  ))}
                  {rec.stageNote && (
                    <div style={{ color: '#B5385A', fontWeight: 800, marginTop: 4 }}>{rec.stageNote}</div>
                  )}
                  {rec.allergyNote && (
                    <div style={{ color: '#9A6000', fontWeight: 800, marginTop: 4 }}>🛡️ {rec.allergyNote}</div>
                  )}
                  {rec.safetyNotice && (
                    <div style={{ color: '#EA2B2B', fontWeight: 800, marginTop: 4 }}>⚠️ {rec.safetyNotice}</div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : spec.id)}
                  style={{ background: 'transparent', border: 'none', padding: 0, textAlign: 'left', fontSize: 12.5, fontWeight: 800, color: '#1CB0F6' }}
                >
                  {isOpen ? '▲ 收起随餐食物与科学原理' : '▼ 查看随餐食物、避坑指南与安全上限'}
                </button>

                {isOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8, borderTop: '2px solid #EEEEEE', fontSize: 12.5 }}>
                    <div>
                      <strong>🍽️ 随餐食物推荐：</strong>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 5 }}>
                        {spec.bestFoods.map((f) => (
                          <div key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <FoodIllustration iconKey={f.iconKey} size={24} />
                            <span><strong>{f.name}</strong>：{f.reason}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ background: '#F5E8FF', padding: '8px 10px', borderRadius: 10 }}>
                      <strong>🔬 维小熊科普：</strong>
                      {spec.scienceTip}
                      <div style={{ marginTop: 3, fontWeight: 700 }}>🛡️ {spec.upperLimit}</div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
