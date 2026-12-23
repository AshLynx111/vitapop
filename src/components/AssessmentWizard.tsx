import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { GOAL_OPTIONS, SLOT_META, SLOT_ORDER, SUPPLEMENTS } from '../data/supplements';
import type {
  AgeGroup,
  AllergyIntolerance,
  CaffeineHabit,
  DietHabit,
  ExerciseLevel,
  FemaleStage,
  GoalId,
  SafetyFlag,
  Sex,
  SunExposure,
  UserProfile,
} from '../types/supplement';
import { PillIllustration, VitaMascot } from './AnimeArt';

interface AssessmentWizardProps {
  initialProfile: UserProfile;
  initialOwnedIds: string[];
  onComplete: (profile: UserProfile, ownedIds: string[], openCabinetAfter?: boolean) => void;
  onCancel?: () => void;
}

const STEP_TITLES = [
  {
    num: 1,
    title: '你手头已经买了哪些补剂？',
    speech: '嗨！我是维小熊～把你桌上正在吃或刚买回来的补剂勾出来，我只为你真正拥有的补剂排班搭配和避雷，绝不乱塞！',
  },
  {
    num: 2,
    title: '你的作息时间与基本画像',
    speech: '告诉我每天吃饭和睡觉的时间，再选一下年龄/女性阶段，我来把它们安排在最利于吸收的时刻！',
  },
  {
    num: 3,
    title: '咖啡习惯与过敏 / 不耐受',
    speech: '喝咖啡吗？有过敏或肠胃敏感吗？这些决定哪些补剂绝对不能和某些食物/饮品一起吃哦！',
  },
  {
    num: 4,
    title: '健康方向参考 & 安全确认',
    speech: '最后一步！这里选的目标仅用于「我的药箱」里的选购参考，绝不会擅自塞进你的今日闯关～',
  },
];

const AGE_OPTIONS: Array<[AgeGroup, string, string]> = [
  ['under-12', '12 岁以下', '儿科安全提示'],
  ['12-17', '12–17 岁', '青少年降剂模式'],
  ['18-29', '18–29 岁', '青年'],
  ['30-44', '30–44 岁', '轻熟龄'],
  ['45-59', '45–59 岁', '熟龄'],
  ['60+', '60+ 岁', '长辈养护'],
];

const FEMALE_STAGE_OPTIONS: Array<[FemaleStage, string, string]> = [
  ['none', '日常非特殊期', '按常规女性营养需求排班'],
  ['menstruation', '🩸 生理期养护', '关注补铁/镁/B6 与经期大经量避坑提示'],
  ['trying_to_conceive', '🌱 备孕期', '活性叶酸核心必选，自动排除草本禁忌'],
  ['pregnancy', '🤰 孕期护航', '严格启用孕期白名单并提醒核对孕维'],
  ['breastfeeding', '🍼 哺乳期护航', '高 DHA + 补钙防流失，排除哺乳禁忌'],
];

const ALLERGY_OPTIONS: Array<[AllergyIntolerance, string, string]> = [
  ['none', '都没有，不挑食', '常规食物与剂型都可以安心搭配'],
  ['fish_shellfish', '海鲜 / 鱼类过敏', '自动提示换用微藻油，随餐过滤鱼虾'],
  ['dairy_lactose', '乳糖 / 奶制品不耐受', '随餐避开牛奶酸奶，提醒选无乳益生菌'],
  ['nuts', '坚果 / 花生过敏', '随餐食物自动过滤坚果，改用牛油果/鸡蛋'],
  ['soy_gluten', '大豆 / 麸质敏感', '避开全麦豆浆搭配，提醒避开大豆油胶囊'],
  ['sensitive_stomach', '肠胃敏感 / 空腹易反胃', '铁/锌/维 C 自动改温和随餐，不空腹伤胃'],
  ['caffeine_sensitive', '易失眠 / 怕提神成分', 'B 族与 CoQ10 严格锁定早餐，不影响睡眠'],
];

export const AssessmentWizard: React.FC<AssessmentWizardProps> = ({
  initialProfile,
  initialOwnedIds,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState(1);
  const [ownedIds, setOwnedIds] = useState<string[]>(initialOwnedIds);
  const [draft, setDraft] = useState<UserProfile>({
    ...initialProfile,
    allergies: initialProfile.allergies?.length ? initialProfile.allergies : ['none'],
  });

  const toggleOwned = (id: string) => {
    setOwnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleGoal = (goalId: GoalId) => {
    setDraft((prev) => {
      const exists = prev.goals.includes(goalId);
      const next = exists ? prev.goals.filter((g) => g !== goalId) : [...prev.goals, goalId];
      return { ...prev, goals: next.length > 0 ? next : [goalId] };
    });
  };

  const toggleDiet = (habit: DietHabit) => {
    setDraft((prev) => {
      if (habit === 'balanced') return { ...prev, dietHabits: ['balanced'] };
      const cleaned = prev.dietHabits.filter((d) => d !== 'balanced');
      const exists = cleaned.includes(habit);
      const next = exists ? cleaned.filter((d) => d !== habit) : [...cleaned, habit];
      return { ...prev, dietHabits: next.length > 0 ? next : ['balanced'] };
    });
  };

  const toggleAllergy = (item: AllergyIntolerance) => {
    setDraft((prev) => {
      if (item === 'none') return { ...prev, allergies: ['none'] };
      const cleaned = prev.allergies.filter((a) => a !== 'none');
      const exists = cleaned.includes(item);
      const next = exists ? cleaned.filter((a) => a !== item) : [...cleaned, item];
      return { ...prev, allergies: next.length > 0 ? next : ['none'] };
    });
  };

  const toggleSafety = (flag: SafetyFlag) => {
    setDraft((prev) => {
      if (flag === 'none') return { ...prev, safetyFlags: ['none'] };
      const cleaned = prev.safetyFlags.filter((f) => f !== 'none');
      const exists = cleaned.includes(flag);
      const next = exists ? cleaned.filter((f) => f !== flag) : [...cleaned, flag];
      return { ...prev, safetyFlags: next.length > 0 ? next : ['none'] };
    });
  };

  const currentMeta = STEP_TITLES[step - 1];
  const progressPct = Math.round((step / 4) * 100);

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      {/* Top Progress Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18, padding: '0 4px' }}>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            style={{ border: 'none', background: 'transparent', color: '#AFAFAF', padding: 4, display: 'flex' }}
            aria-label="关闭设置"
          >
            <X size={24} strokeWidth={3} />
          </button>
        )}
        <div className="progress-track" style={{ flex: 1 }}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <span style={{ fontWeight: 900, fontSize: 13, color: '#58CC02' }}>{step} / 4</span>
      </div>

      {/* Mascot & Speech Bubble */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18, flexWrap: 'wrap' }}>
        <VitaMascot
          mood={step === 4 ? 'cheer' : step === 1 ? 'happy' : 'thinking'}
          size={92}
          className="animate-float"
        />
        <div style={{ flex: 1, minWidth: 230 }}>
          <h2 style={{ fontSize: 22, marginBottom: 8 }}>{currentMeta.title}</h2>
          <div className="speech-bubble" style={{ fontSize: 14, fontWeight: 700 }}>
            {currentMeta.speech}
          </div>
        </div>
      </div>

      {/* Step Card */}
      <div className="duo-card" style={{ padding: 22, marginBottom: 18 }}>
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Shortcut for Brand Bottle Photo Scan */}
            <div
              className="duo-card-sm"
              style={{
                padding: '12px 14px',
                background: 'linear-gradient(135deg, #DDF4FF 0%, #F1FAEB 100%)',
                borderColor: '#84D8FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800, color: '#0B6FA4' }}>
                📷 买的是复合多维或具体品牌瓶（如 Swisse / Sports Research / 奶蓟草）？也可以直接去「我的药箱」拍照识别瓶身！
              </div>
              <button
                type="button"
                className="duo-btn duo-btn-blue"
                style={{ padding: '7px 14px', fontSize: 12.5 }}
                onClick={() => onComplete({ ...draft, completedOnboarding: true }, ownedIds, true)}
              >
                <Camera size={14} /> 直接去拍照录入品牌瓶 →
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: '#555555' }}>
                勾选你手头正在吃 / 刚买的常见补剂（已选 <strong style={{ color: '#58CC02' }}>{ownedIds.length}</strong> 种；如果还没买可留空直接点继续）：
              </span>
              {ownedIds.length > 0 && (
                <button
                  type="button"
                  className="duo-btn duo-btn-ghost"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setOwnedIds([])}
                >
                  清空已选
                </button>
              )}
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              {SUPPLEMENTS.map((spec) => {
                const selected = ownedIds.includes(spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => toggleOwned(spec.id)}
                    className={`duo-choice ${selected ? 'selected-green' : ''}`}
                    style={{
                      padding: '11px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <PillIllustration shape={spec.pillShape} color={spec.accentColor} size={40} />
                      <div>
                        <div style={{ fontWeight: 900, fontSize: 14 }}>{spec.name}</div>
                        <div style={{ fontSize: 11.5, color: '#777777', fontWeight: 600 }}>
                          {spec.category} · {spec.tagline}
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 99,
                        background: selected ? '#58CC02' : '#F2F2F2',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {selected && <Check size={15} strokeWidth={3.5} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid-2">
              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                  怎么称呼你？
                </label>
                <input
                  className="duo-input"
                  value={draft.nickname}
                  onChange={(e) => setDraft({ ...draft, nickname: e.target.value })}
                  placeholder="例如：元气小新"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                  生理性别（用于安全剂量与女性周期护航）
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(
                    [
                      ['female', '女生'],
                      ['male', '男生'],
                      ['other', '保密'],
                    ] as Array<[Sex, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraft({ ...draft, sex: val })}
                      className={`duo-choice ${draft.sex === val ? 'selected' : ''}`}
                      style={{ flex: 1, textAlign: 'center', padding: '10px 8px', fontWeight: 800 }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                年龄阶段（12–17 岁自动启用青少年安全降剂量；12 岁以下提供儿科安全指引）
              </label>
              <div className="grid-3" style={{ gap: 8 }}>
                {AGE_OPTIONS.map(([age, label, sub]) => (
                  <button
                    key={age}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        ageGroup: age,
                        femaleStage: age === 'under-12' ? 'none' : draft.femaleStage,
                      })
                    }
                    className={`duo-choice ${draft.ageGroup === age ? 'selected-green' : ''}`}
                    style={{ textAlign: 'center', padding: '10px 8px' }}
                  >
                    <div style={{ fontWeight: 900, fontSize: 14 }}>{label}</div>
                    <div style={{ fontSize: 11.5, color: '#777777', fontWeight: 700, marginTop: 2 }}>{sub}</div>
                  </button>
                ))}
              </div>

              {draft.ageGroup === 'under-12' && (
                <div
                  className="duo-card-sm"
                  style={{
                    marginTop: 12,
                    padding: 14,
                    background: '#FFF5CC',
                    borderColor: '#FFC800',
                    fontSize: 13,
                    fontWeight: 700,
                    lineHeight: 1.55,
                    color: '#5C3D00',
                  }}
                >
                  👶 <strong>12 岁以下儿童儿科安全提示：</strong>
                  儿童肝肾代谢与体重差异大，切勿直接套用成人胶囊或片剂。基础维 D3 (400 IU 滴剂) 或铁/锌请务必遵儿科医生指导！
                </div>
              )}

              {draft.ageGroup === '12-17' && (
                <div
                  className="duo-card-sm"
                  style={{
                    marginTop: 12,
                    padding: 12,
                    background: '#DDF4FF',
                    borderColor: '#84D8FF',
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: '#0B6FA4',
                  }}
                >
                  🛡️ 已开启「青少年安全模式」：系统将自动屏蔽成人功能补剂，并按 12–17 岁标准下调剂量与 UL 上限。
                </div>
              )}
            </div>

            {draft.sex === 'female' && draft.ageGroup !== 'under-12' && (
              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                  🌸 女性当前阶段（精准校验孕哺禁忌与经期搭配）
                </label>
                <div className="grid-2" style={{ gap: 8 }}>
                  {FEMALE_STAGE_OPTIONS.filter(
                    ([st]) =>
                      !(
                        draft.ageGroup === '12-17' &&
                        (st === 'trying_to_conceive' || st === 'pregnancy' || st === 'breastfeeding')
                      )
                  ).map(([stageKey, title, desc]) => {
                    const selected = (draft.femaleStage || 'none') === stageKey;
                    return (
                      <button
                        key={stageKey}
                        type="button"
                        onClick={() => setDraft({ ...draft, femaleStage: stageKey })}
                        className={`duo-choice ${selected ? 'selected' : ''}`}
                        style={{ padding: '11px 13px' }}
                      >
                        <div style={{ fontWeight: 900, fontSize: 14 }}>
                          {selected ? '✓ ' : ''}
                          {title}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#777777', fontWeight: 600, marginTop: 2 }}>{desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Clock size={18} color="#1CB0F6" />
                <span style={{ fontWeight: 800, fontSize: 14 }}>
                  日常用餐与睡前时间（同步到今日闯关与 `.ics` 日历提醒）
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                {SLOT_ORDER.map((slotId) => (
                  <div key={slotId} className="duo-card-sm" style={{ padding: 10, background: '#FAFAFA' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6, color: '#555555' }}>
                      {SLOT_META[slotId].label}
                    </div>
                    <input
                      type="time"
                      className="duo-input"
                      style={{ padding: '7px 8px', fontSize: 14 }}
                      value={draft.routineTimes[slotId]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          routineTimes: { ...draft.routineTimes, [slotId]: e.target.value },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid-2">
              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
                  ☕ 咖啡 / 浓茶习惯（影响铁/锌/镁避雷）
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['none', '基本不喝'],
                      ['moderate', '每天 1 杯'],
                      ['heavy', '每天 2+ 杯'],
                    ] as Array<[CaffeineHabit, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraft({ ...draft, caffeine: val })}
                      className={`duo-choice ${draft.caffeine === val ? 'selected' : ''}`}
                      style={{ flex: 1, textAlign: 'center', padding: '10px 8px', fontWeight: 800 }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
                  ☀️ 平时晒太阳情况
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['low', '长期室内'],
                      ['moderate', '偶尔晒太阳'],
                      ['high', '户外较多'],
                    ] as Array<[SunExposure, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraft({ ...draft, sunExposure: val })}
                      className={`duo-choice ${draft.sunExposure === val ? 'selected-green' : ''}`}
                      style={{ flex: 1, textAlign: 'center', padding: '10px 8px', fontWeight: 800 }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
                🥜 过敏与不耐受情况（自动过滤随餐过敏食材 & 调整温和吃法）
              </label>
              <div className="grid-2" style={{ gap: 10 }}>
                {ALLERGY_OPTIONS.map(([key, title, desc]) => {
                  const selected = draft.allergies.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAllergy(key)}
                      className={`duo-choice ${selected ? (key === 'none' ? 'selected-green' : 'selected') : ''}`}
                    >
                      <div style={{ fontWeight: 900, fontSize: 14.5, marginBottom: 3 }}>
                        {selected ? '✓ ' : ''}
                        {title}
                      </div>
                      <div style={{ fontSize: 12, color: '#777777', fontWeight: 600 }}>{desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                🍱 平时饮食习惯（可选）
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {(
                  [
                    ['takeout', '经常点外卖 / 食堂'],
                    ['low_fish', '很少吃深海鱼类'],
                    ['vegetarian', '素食 / 极少吃红肉'],
                    ['dairy_free', '少喝奶 / 不太喝牛奶'],
                    ['balanced', '自己做饭、比较均衡'],
                  ] as Array<[DietHabit, string]>
                ).map(([val, label]) => {
                  const selected = draft.dietHabits.includes(val);
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => toggleDiet(val)}
                      className={`duo-choice ${selected ? 'selected' : ''}`}
                      style={{ padding: '8px 14px', fontWeight: 800, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      {selected && <Check size={14} strokeWidth={3} />}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                <span style={{ fontWeight: 800, fontSize: 15 }}>
                  🎯 想改善的方向（仅用于药箱选购参考，不会擅自塞进闯关）
                </span>
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                {GOAL_OPTIONS.map((goal) => {
                  const selected = draft.goals.includes(goal.id);
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => toggleGoal(goal.id)}
                      className={`duo-choice ${selected ? 'selected' : ''}`}
                      style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span style={{ width: 10, height: 10, borderRadius: 99, background: goal.color, display: 'inline-block' }} />
                          <span style={{ fontWeight: 900, fontSize: 14.5 }}>{goal.label}</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#777777', fontWeight: 600, marginTop: 2 }}>{goal.shortDesc}</div>
                      </div>
                      {selected && <Check size={16} strokeWidth={3} color="#1CB0F6" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid-2" style={{ paddingTop: 14, borderTop: '2px dashed #EEEEEE' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <ShieldCheck size={17} color="#58CC02" />
                  <span style={{ fontWeight: 800, fontSize: 14 }}>用药 / 特殊病史确认</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {(
                    [
                      ['none', '均无特殊用药/病史'],
                      ['anticoagulant', '抗凝血/处方药'],
                      ['thyroid', '甲状腺注意事项'],
                      ['kidney', '肾脏/结石注意事项'],
                    ] as Array<[SafetyFlag, string]>
                  ).map(([flag, label]) => {
                    const selected = draft.safetyFlags.includes(flag);
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() => toggleSafety(flag)}
                        className={`duo-choice ${selected ? (flag === 'none' ? 'selected-green' : 'selected') : ''}`}
                        style={{ padding: '8px 12px', fontWeight: 800, fontSize: 12.5 }}
                      >
                        {selected ? '✓ ' : ''}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8 }}>🏃 运动频率</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {(
                    [
                      ['sedentary', '久坐为主'],
                      ['light', '每周 1–2 次'],
                      ['active', '每周 3–4 次'],
                      ['intense', '高强度 5+ 次'],
                    ] as Array<[ExerciseLevel, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraft({ ...draft, exercise: val })}
                      className={`duo-choice ${draft.exercise === val ? 'selected-green' : ''}`}
                      style={{ padding: '8px 12px', fontWeight: 800, fontSize: 12.5 }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          {step > 1 ? (
            <button type="button" className="duo-btn" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft size={16} /> 上一步
            </button>
          ) : onCancel ? (
            <button type="button" className="duo-btn duo-btn-ghost" onClick={onCancel}>
              返回当前药箱
            </button>
          ) : null}
        </div>

        {step < 4 ? (
          <button
            type="button"
            className="duo-btn duo-btn-green"
            style={{ minWidth: 150 }}
            onClick={() => setStep((s) => s + 1)}
          >
            {step === 1
              ? ownedIds.length > 0
                ? `下一步（已选 ${ownedIds.length} 种）`
                : '暂不勾选，下一步'
              : '继续'}{' '}
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="duo-btn duo-btn-green"
            style={{ padding: '13px 24px', fontSize: 15 }}
            onClick={() =>
              onComplete(
                { ...draft, completedOnboarding: true },
                ownedIds,
                ownedIds.length === 0
              )
            }
          >
            <Sparkles size={18} />
            {ownedIds.length > 0
              ? `为我这 ${ownedIds.length} 款补剂排班与避雷！`
              : '进入我的药箱（去拍照录入或选购）'}
          </button>
        )}
      </div>
    </div>
  );
};
