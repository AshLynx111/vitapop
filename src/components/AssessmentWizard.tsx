import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, ShieldCheck, Sparkles, X } from 'lucide-react';
import { GOAL_OPTIONS, SLOT_META, SLOT_ORDER } from '../data/supplements';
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
import { VitaMascot } from './AnimeArt';

interface AssessmentWizardProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile) => void;
  onCancel?: () => void;
}

const STEP_TITLES = [
  { num: 1, title: '先认识一下你和作息时间', speech: '嗨！我是维小熊～告诉我你的作息，我会把每日补给排进最顺手的时刻！' },
  { num: 2, title: '你最想提升哪些状态？', speech: '勾选 1～4 个你最关心的目标，我来按循证权重挑出最值得吃的！' },
  { num: 3, title: '日常晒太阳和饮食习惯', speech: '晒太阳、外卖、喝咖啡的习惯，会直接影响剂量和矿物质错峰方案哦！' },
  { num: 4, title: '有没有过敏、不耐受或忌口？', speech: '最后一步！告诉我你对哪些食物或成分敏感，我会自动帮你替换剂型并避开过敏随餐食材～' },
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
  ['none', '日常非特殊期', '按常规女性营养需求推荐'],
  ['menstruation', '🩸 生理期养护', '温和补铁 + 甘氨酸镁/B6 舒缓痛经与疲惫'],
  ['trying_to_conceive', '🌱 备孕期', '活性叶酸 400–800mcg 核心必选 + DHA/铁储备'],
  ['pregnancy', '🤰 孕期护航', '严格启用孕期白名单，排除草本并提醒核对孕维'],
  ['breastfeeding', '🍼 哺乳期护航', '高 DHA + 补钙防骨量流失 + 维 D3，排除禁忌成分'],
];

const ALLERGY_OPTIONS: Array<[AllergyIntolerance, string, string]> = [
  ['none', '都没有，不挑食', '常规食物与剂型都可以安心搭配'],
  ['fish_shellfish', '海鲜 / 鱼类过敏', '自动把鱼油切换为植物微藻油，避开海产胶原'],
  ['dairy_lactose', '乳糖 / 奶制品不耐受', '随餐避开牛奶酸奶，推荐无乳益生菌与柠檬酸钙'],
  ['nuts', '坚果 / 花生过敏', '随餐食物自动过滤坚果，改用牛油果/鸡蛋/橄榄油'],
  ['soy_gluten', '大豆 / 麸质敏感', '避开全麦豆浆搭配，提醒避开大豆油辅料胶囊'],
  ['sensitive_stomach', '肠胃敏感 / 空腹易反胃', '铁/锌/维 C 自动改温和随餐形态，不空腹伤胃'],
  ['caffeine_sensitive', '易失眠 / 怕提神成分', 'B 族与辅酶 Q10 严格锁定在早餐，绝不影响睡眠'],
];

export const AssessmentWizard: React.FC<AssessmentWizardProps> = ({
  initialProfile,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<UserProfile>({
    ...initialProfile,
    allergies: initialProfile.allergies?.length ? initialProfile.allergies : ['none'],
  });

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
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      {/* Top Progress Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18, padding: '0 4px' }}>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            style={{ border: 'none', background: 'transparent', color: '#AFAFAF', padding: 4, display: 'flex' }}
            aria-label="关闭评测"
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
          mood={step === 4 ? 'cheer' : step === 2 ? 'thinking' : 'happy'}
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
      <div className="duo-card" style={{ padding: 24, marginBottom: 18 }}>
        {step === 1 && (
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
                  生理性别（用于铁/锌推荐参考）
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
                  儿童肝肾代谢与体重差异大，切勿直接套用成人胶囊或片剂。日常以均衡三餐与奶蛋蔬果为主；基础营养（如维 D3 400 IU 滴剂、儿科铁/锌剂）请务必按体检生长曲线遵儿科医生指导补充！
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
                  🛡️ 已开启「青少年安全模式」：系统将自动屏蔽辅酶 Q10、肌酸、姜黄素、茶氨酸、胶原肽等成人功能补剂，并按 12–17 岁标准下调剂量与 UL 上限（建议在家长知情下使用）。
                </div>
              )}
            </div>

            {draft.sex === 'female' && draft.ageGroup !== 'under-12' && (
              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: 14, marginBottom: 8 }}>
                  🌸 女性当前阶段（精准调整铁、叶酸、DHA、钙镁与孕哺安全禁忌）
                </label>
                <div className="grid-2" style={{ gap: 8 }}>
                  {FEMALE_STAGE_OPTIONS.filter(
                    ([st]) => !(draft.ageGroup === '12-17' && (st === 'trying_to_conceive' || st === 'pregnancy' || st === 'breastfeeding'))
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
                        <div style={{ fontSize: 11.5, color: '#777777', fontWeight: 600, marginTop: 2 }}>
                          {desc}
                        </div>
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
                  日常用餐与睡前时间（同步到日历提醒与随餐时间表）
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

        {step === 2 && (
          <div>
            <div style={{ marginBottom: 14, fontSize: 13.5, fontWeight: 700, color: '#777777' }}>
              可多选，已选 <strong style={{ color: '#58CC02' }}>{draft.goals.length}</strong> 项健康目标：
            </div>
            <div className="grid-2">
              {GOAL_OPTIONS.map((goal) => {
                const selected = draft.goals.includes(goal.id);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => toggleGoal(goal.id)}
                    className={`duo-choice ${selected ? 'selected' : ''}`}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: 99,
                            background: goal.color,
                            display: 'inline-block',
                          }}
                        />
                        <span style={{ fontWeight: 900, fontSize: 16 }}>{goal.label}</span>
                      </div>
                      <div style={{ fontSize: 13, color: '#777777', fontWeight: 600 }}>{goal.shortDesc}</div>
                    </div>
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 99,
                        background: selected ? '#1CB0F6' : '#F2F2F2',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {selected && <Check size={16} strokeWidth={3.5} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <label style={{ display: 'block', fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
                ☀️ 平时晒太阳情况（影响维生素 D3 剂量）
              </label>
              <div className="grid-3">
                {(
                  [
                    ['low', '长期室内 / 通勤防晒', '每天户外直晒 < 15 分钟'],
                    ['moderate', '偶尔晒太阳', '每周户外晒 2–3 次'],
                    ['high', '户外活动很多', '每天都有充足阳光照射'],
                  ] as Array<[SunExposure, string, string]>
                ).map(([val, title, desc]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDraft({ ...draft, sunExposure: val })}
                    className={`duo-choice ${draft.sunExposure === val ? 'selected-green' : ''}`}
                  >
                    <div style={{ fontWeight: 900, fontSize: 14.5, marginBottom: 4 }}>{title}</div>
                    <div style={{ fontSize: 12, color: '#777777', fontWeight: 600 }}>{desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
                🍱 你的饮食画像（可多选）
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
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
                      style={{ padding: '10px 16px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      {selected && <Check size={15} strokeWidth={3} />}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid-2">
              <div>
                <label style={{ display: 'block', fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
                  ☕ 咖啡 / 浓茶习惯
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
                  🏃 运动频率
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
                      style={{ padding: '10px 12px', fontWeight: 800 }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Allergies & Intolerances */}
            <div>
              <label style={{ display: 'block', fontWeight: 800, fontSize: 15, marginBottom: 10 }}>
                🥜 过敏与不耐受情况（可多选，自动帮你避坑并替换随餐食材）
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

            {/* Compact Special Safety Status */}
            <div style={{ paddingTop: 14, borderTop: '2px dashed #EEEEEE' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <ShieldCheck size={18} color="#58CC02" />
                <span style={{ fontWeight: 800, fontSize: 14 }}>特殊生理期 / 用药安全确认（可多选）</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {(
                  [
                    ['none', '均无特殊用药/病史'],
                    ['anticoagulant', '正在服抗凝血/处方药'],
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
                      style={{ padding: '9px 14px', fontWeight: 800, fontSize: 13 }}
                    >
                      {selected ? '✓ ' : ''}
                      {label}
                    </button>
                  );
                })}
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
              返回当前方案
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
            继续 <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="duo-btn duo-btn-green"
            style={{ padding: '13px 26px', fontSize: 15 }}
            onClick={() => onComplete({ ...draft, completedOnboarding: true })}
          >
            <Sparkles size={18} /> 生成我的专属补给方案！
          </button>
        )}
      </div>
    </div>
  );
};
