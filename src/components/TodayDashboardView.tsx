import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CalendarPlus,
  Camera,
  Check,
  CheckCheck,
  ListChecks,
  Star,
  Utensils,
} from 'lucide-react';
import type { DailySlotPlan, TimeSlotId, UserProfile } from '../types/supplement';
import {
  FoodIllustration,
  PillIllustration,
  SlotSceneIcon,
  VitaMascot,
  type MascotMood,
} from './AnimeArt';

interface TodayDashboardViewProps {
  profile: UserProfile;
  schedule: DailySlotPlan[];
  todayChecks: Record<string, boolean>;
  streakDays: number;
  calendarNeedsSync: boolean;
  calendarSynced: boolean;
  onToggleCheck: (itemId: string, isCustom: boolean) => void;
  onCheckAllInSlot: (items: Array<{ id: string; isCustom: boolean }>, markChecked: boolean) => void;
  onExportCalendar: () => void;
  onGoToStack: () => void;
  onOpenOwnedPicker: () => void;
}

function getNextUpcomingSlot(
  slots: DailySlotPlan[],
  todayChecks: Record<string, boolean>
): DailySlotPlan | null {
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const active = slots.filter((s) => s.entries.length > 0);
  for (const s of active) {
    const allDone = s.entries.every((e) => todayChecks[e.id]);
    if (allDone) continue;
    const [hh, mm] = s.time.split(':').map(Number);
    const slotMins = (hh || 0) * 60 + (mm || 0);
    if (slotMins >= nowMins - 30) return s;
  }
  return active.find((s) => !s.entries.every((e) => todayChecks[e.id])) || null;
}

const NODE_COLORS: Record<TimeSlotId, { main: string; depth: string }> = {
  morning_empty: { main: '#FFC800', depth: '#E5A800' },
  breakfast: { main: '#58CC02', depth: '#46A302' },
  lunch: { main: '#1CB0F6', depth: '#1899D6' },
  dinner: { main: '#FF9600', depth: '#DD7D00' },
  bedtime: { main: '#CE82FF', depth: '#A568CC' },
};

export const TodayDashboardView: React.FC<TodayDashboardViewProps> = ({
  profile,
  schedule,
  todayChecks,
  streakDays,
  calendarNeedsSync,
  calendarSynced,
  onToggleCheck,
  onCheckAllInSlot,
  onExportCalendar,
  onGoToStack,
  onOpenOwnedPicker,
}) => {
  const activeSlots = useMemo(() => schedule.filter((s) => s.entries.length > 0), [schedule]);
  const allActiveItems = useMemo(() => activeSlots.flatMap((s) => s.entries), [activeSlots]);

  const totalCount = allActiveItems.length;
  const doneCount = allActiveItems.filter((item) => todayChecks[item.id]).length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const nextSlot = useMemo(
    () => getNextUpcomingSlot(activeSlots, todayChecks),
    [activeSlots, todayChecks]
  );

  const [focusedSlotId, setFocusedSlotId] = useState<TimeSlotId | null>(null);
  const selectedSlot =
    activeSlots.find((s) => s.slotId === focusedSlotId) || nextSlot || activeSlots[0] || null;

  const lowStockItems = allActiveItems.filter((item) => item.remainingServings <= 7);

  const hour = new Date().getHours();
  let mascotMood: MascotMood = 'happy';
  let mascotSpeech = `嗨 ${profile.nickname}！我是维小熊，头顶小橘子陪你按点闯关补元气！`;

  if (totalCount === 0) {
    mascotMood = 'thinking';
    mascotSpeech = '你的药箱还是空的哦～先去「我的药箱」挑几款补剂或录入自购品牌吧！';
  } else if (progressPct === 100) {
    mascotMood = 'proud';
    mascotSpeech = `太强了！今日 ${totalCount} 项补给 100% 通关！连胜 +1，元气值拉满 ✨`;
  } else if (hour >= 22) {
    mascotMood = 'sleepy';
    mascotSpeech = nextSlot
      ? `夜深啦～完成「${nextSlot.label}」就可以安心睡觉咯！`
      : '今晚的舒缓补给准备就绪，祝好梦～';
  } else if (doneCount > 0) {
    mascotMood = 'cheer';
    mascotSpeech = `太棒了！已经完成 ${doneCount}/${totalCount} 项！下一关是 ${nextSlot ? `${nextSlot.time} ${nextSlot.label}` : '今日收官'}～`;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Unit Banner */}
      <div
        style={{
          background: progressPct === 100 ? '#FFC800' : '#58CC02',
          color: progressPct === 100 ? '#5C3D00' : '#FFFFFF',
          borderRadius: 22,
          padding: '18px 22px',
          borderBottom: `5px solid ${progressPct === 100 ? '#E5A800' : '#46A302'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 900, opacity: 0.9, letterSpacing: '0.06em' }}>
            DAILY QUEST · 连续打卡 {streakDays} 天
          </div>
          <h2
            style={{
              fontSize: 22,
              fontWeight: 900,
              color: progressPct === 100 ? '#5C3D00' : '#FFFFFF',
              marginTop: 2,
            }}
          >
            {progressPct === 100 ? '🏆 今日元气补给全满贯！' : '今日补给闯关路线'}
          </h2>
          <div style={{ fontSize: 13.5, fontWeight: 700, opacity: 0.94, marginTop: 4 }}>
            已完成 {doneCount} / {totalCount} 项（{progressPct}%）
          </div>
        </div>

        <button
          type="button"
          className={`duo-btn ${calendarNeedsSync ? 'duo-btn-gold' : 'duo-btn-blue'}`}
          onClick={onExportCalendar}
        >
          <CalendarPlus size={15} />
          {calendarNeedsSync
            ? '🔄 方案已变，更新日历 (.ics)'
            : calendarSynced
              ? '✓ 系统日历已同步'
              : '导出到系统日历 (.ics)'}
        </button>
      </div>

      {/* Progress Bar + Stepping-Stone Path + Bear Mascot */}
      <div className="duo-card" style={{ padding: 20 }}>
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, marginBottom: 6 }}>
            <span>今日元气进度条</span>
            <span style={{ color: '#58CC02' }}>{progressPct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {activeSlots.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
              flexWrap: 'wrap',
              padding: '10px 6px 4px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                flexWrap: 'wrap',
                flex: 1,
                minWidth: 260,
                paddingTop: 22,
              }}
            >
              {activeSlots.map((slot, idx) => {
                const slotDone = slot.entries.every((e) => todayChecks[e.id]);
                const isNext = nextSlot?.slotId === slot.slotId;
                const isSelected = selectedSlot?.slotId === slot.slotId;
                const palette = slotDone
                  ? { main: '#FFC800', depth: '#E5A800' }
                  : NODE_COLORS[slot.slotId];
                const yOffset = idx % 2 === 1 ? 10 : -4;

                return (
                  <div
                    key={slot.slotId}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 7,
                      transform: `translateY(${yOffset}px)`,
                      position: 'relative',
                    }}
                  >
                    {isNext && !slotDone && (
                      <div
                        className="animate-hop"
                        style={{
                          position: 'absolute',
                          top: -34,
                          background: '#FFFFFF',
                          color: '#58CC02',
                          border: '2px solid #E5E5E5',
                          borderRadius: 10,
                          padding: '3px 10px',
                          fontSize: 11,
                          fontWeight: 900,
                          boxShadow: '0 2px 0 #E5E5E5',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        START
                      </div>
                    )}

                    <button
                      type="button"
                      className="duo-path-node"
                      onClick={() => setFocusedSlotId(slot.slotId)}
                      style={{
                        background: palette.main,
                        boxShadow: `0 6px 0 ${palette.depth}${isSelected ? ', 0 0 0 5px #DDF4FF' : ''}`,
                        color: '#FFFFFF',
                      }}
                      title={`${slot.label} ${slot.time}`}
                    >
                      {slotDone ? (
                        <Star size={30} fill="#FFFFFF" color="#FFFFFF" />
                      ) : (
                        <Check size={30} strokeWidth={3.5} color="#FFFFFF" />
                      )}
                    </button>

                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 900, fontSize: 12.5 }}>{slot.label}</div>
                      <div style={{ fontSize: 11.5, color: '#777777', fontWeight: 700 }}>{slot.time}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: 380 }}>
              <VitaMascot mood={mascotMood} size={96} className="animate-float" />
              <div className="speech-bubble" style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.5 }}>
                {mascotSpeech}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <div
          className="duo-card-sm"
          style={{
            padding: '11px 16px',
            background: '#FFDFE0',
            borderColor: '#FF4B4B',
            color: '#EA2B2B',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 800,
          }}
        >
          <AlertCircle size={18} />
          <span>
            补货预警：
            {lowStockItems.map((i) => `${i.name}（余 ${i.remainingServings} 天）`).join('、')}
            快吃完啦，记得提前补货！
          </span>
        </div>
      )}

      {/* Daily Timeline Slots */}
      {profile.ageGroup === 'under-12' && activeSlots.length === 0 ? (
        <div className="duo-card" style={{ padding: 28, textAlign: 'center', background: '#FFFDF2', borderColor: '#FFC800' }}>
          <h3 style={{ fontSize: 18, marginBottom: 8 }}>👶 12 岁以下儿童儿科安全保护</h3>
          <p style={{ fontSize: 13.5, color: '#5C3D00', lineHeight: 1.6, maxWidth: 560, margin: '0 auto 14px' }}>
            12 岁以下儿童的补剂剂量高度依赖体重与发育曲线，维小熊不会自动推送成人胶囊方案。日常优先三餐食补，如需记录儿科医生开具的维 D3 滴剂等，可在「我的药箱」中手动录入按时打卡。
          </p>
          <button type="button" className="duo-btn duo-btn-gold" onClick={onGoToStack}>
            查看说明或修改年龄段
          </button>
        </div>
      ) : activeSlots.length === 0 ? (
        <div className="duo-card" style={{ padding: 28, textAlign: 'center', background: 'linear-gradient(135deg, #FAFFF5 0%, #FFFFFF 60%, #F4FBFF 100%)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
            <VitaMascot mood="happy" size={102} className="animate-float" />
          </div>
          <h3 style={{ fontSize: 20, marginBottom: 8 }}>先把你手头已经买的补剂放进药箱吧！</h3>
          <p style={{ fontSize: 13.5, color: '#666666', lineHeight: 1.6, maxWidth: 520, margin: '0 auto 18px', fontWeight: 600 }}>
            维小熊不会自作主张假定你吃什么～把你桌上正在吃的补剂勾出来，或者直接拍照录入你的品牌瓶，我立刻帮你排好<strong>什么时候吃、配什么食物吸收最好、绝对不能和什么一起吃</strong>！
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="duo-btn duo-btn-green" onClick={onOpenOwnedPicker}>
              <ListChecks size={16} /> 勾选我手头已有的补剂
            </button>
            <button type="button" className="duo-btn duo-btn-blue" onClick={onGoToStack}>
              <Camera size={16} /> 拍照 / 录入我买的品牌瓶
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {activeSlots.map((slot) => {
            const slotItems = slot.entries.map((e) => ({ id: e.id, isCustom: e.isCustom }));
            const slotDoneCount = slot.entries.filter((e) => todayChecks[e.id]).length;
            const slotAllDone = slotDoneCount === slot.entries.length;
            const isHighlighted = selectedSlot?.slotId === slot.slotId;

            return (
              <div
                key={slot.slotId}
                className="duo-card"
                style={{
                  overflow: 'hidden',
                  borderColor: slotAllDone ? '#58CC02' : isHighlighted ? '#84D8FF' : '#E5E5E5',
                  boxShadow: isHighlighted ? '0 4px 0 #84D8FF' : undefined,
                }}
              >
                <div
                  style={{
                    background: slotAllDone ? '#F1FAEB' : '#FAFAFA',
                    borderBottom: '2px solid #EEEEEE',
                    padding: '13px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <SlotSceneIcon slotId={slot.slotId} size={38} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: 17 }}>{slot.label}</h3>
                        <span
                          className="duo-badge"
                          style={{
                            background: NODE_COLORS[slot.slotId].main,
                            color: slot.slotId === 'morning_empty' ? '#5C3D00' : '#FFFFFF',
                          }}
                        >
                          {slot.time}
                        </span>
                        {slotAllDone && (
                          <span className="duo-badge" style={{ background: '#D7FFB8', color: '#2F7200' }}>
                            ★ 已通关
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: '#777777', fontWeight: 600, marginTop: 2 }}>
                        {slot.mealInspiration}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`duo-btn ${slotAllDone ? 'duo-btn-gold' : 'duo-btn-green'}`}
                    style={{ padding: '8px 16px', fontSize: 13 }}
                    onClick={() => onCheckAllInSlot(slotItems, !slotAllDone)}
                  >
                    <CheckCheck size={16} />
                    {slotAllDone ? '本关已完成 ✓' : `一键打卡 (${slotDoneCount}/${slot.entries.length})`}
                  </button>
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="grid-2" style={{ gap: 12 }}>
                    {slot.entries.map((item) => {
                      const checked = Boolean(todayChecks[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleCheck(item.id, item.isCustom)}
                          className={`duo-choice ${checked ? 'selected-green animate-pop' : ''}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                            <PillIllustration shape={item.pillShape} color={item.accentColor} size={46} />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    fontWeight: 900,
                                    fontSize: 14.5,
                                    textDecoration: checked ? 'line-through' : 'none',
                                  }}
                                >
                                  {item.name}
                                </span>
                                {item.isCustom && (
                                  <span className="duo-badge" style={{ background: '#DDF4FF', color: '#1899D6', fontSize: 10.5 }}>
                                    自添品牌
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1899D6', marginTop: 2 }}>
                                剂量：{item.doseLabel}
                              </div>
                              <div style={{ fontSize: 11.5, color: '#777777', fontWeight: 600 }}>
                                余 {item.remainingServings} 天 ·{' '}
                                {item.bestFoods[0]?.name ? `配 ${item.bestFoods[0].name}` : '温水送服'}
                              </div>
                            </div>
                          </div>

                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 11,
                              border: `2px solid ${checked ? '#46A302' : '#DCDCDC'}`,
                              background: checked ? '#58CC02' : '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {checked && <Check size={18} strokeWidth={3.5} color="#FFFFFF" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Clear 2-Column Food Pairing & Do-Not-Mix Avoidance Strip */}
                  {(slot.recommendedFoods.length > 0 || slot.avoidNotes.length > 0) && (
                    <div
                      className="grid-2"
                      style={{
                        gap: 10,
                        paddingTop: 12,
                        borderTop: '2px dashed #EEEEEE',
                      }}
                    >
                      <div
                        style={{
                          background: '#FAFFF5',
                          border: '1.5px solid #D7FFB8',
                          borderRadius: 14,
                          padding: '10px 12px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 900,
                            color: '#2F7200',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            marginBottom: 7,
                          }}
                        >
                          <Utensils size={13} /> 随餐配这些吸收更好
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {slot.recommendedFoods.slice(0, 3).map((food) => (
                            <span
                              key={food.name}
                              className="duo-badge"
                              style={{ background: '#FFFFFF', border: '1.5px solid #D7FFB8', padding: '3px 9px 3px 5px', fontSize: 11.5 }}
                              title={food.reason}
                            >
                              <FoodIllustration iconKey={food.iconKey} size={19} />
                              {food.name}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div
                        style={{
                          background: slot.avoidNotes.length > 0 ? '#FFF5F5' : '#FAFAFA',
                          border: `1.5px solid ${slot.avoidNotes.length > 0 ? '#FFD0D0' : '#EEEEEE'}`,
                          borderRadius: 14,
                          padding: '10px 12px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 900,
                            color: slot.avoidNotes.length > 0 ? '#EA2B2B' : '#777777',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            marginBottom: 6,
                          }}
                        >
                          <Ban size={13} /> 避雷！不能一起吃的食物/饮品
                        </div>
                        {slot.avoidNotes.length === 0 ? (
                          <div style={{ fontSize: 11.5, color: '#666666', fontWeight: 600 }}>
                            这个时段比较温和百搭，温水或正常随餐吃即可！
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {slot.avoidNotes.map((avoid) => (
                              <div key={avoid.name} style={{ fontSize: 11.5, lineHeight: 1.4, color: '#555555' }}>
                                <strong style={{ color: '#EA2B2B' }}>🚫 {avoid.name}</strong>
                                <span style={{ color: '#8A5600', fontWeight: 800 }}>（{avoid.gapHint}）</span>
                                ：{avoid.reason}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
