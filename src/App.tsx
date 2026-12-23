import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Flame,
  Gem,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SUPPLEMENTS_MAP } from './data/supplements';
import {
  analyzeStackInteractions,
  buildDailySchedule,
  buildInitialStack,
  evaluateRecommendations,
  optimizeStackSlots,
} from './engine/recommender';
import { getRecentDateKeys, getTodayKey, loadAppState, saveAppState } from './store/storage';
import type {
  AppState,
  CustomProduct,
  FemaleStage,
  RecommendationResult,
  ReminderSettings,
  StackEntry,
  TimeSlotId,
  UserProfile,
} from './types/supplement';
import {
  computeScheduleFingerprint,
  downloadIcsFile,
  generateCancelIcsContent,
  generateIcsContent,
  playPopChime,
} from './utils/ics';
import { AssessmentWizard } from './components/AssessmentWizard';
import { HistoryInventoryView } from './components/HistoryInventoryView';
import { StackBuilderView } from './components/StackBuilderView';
import { TodayDashboardView } from './components/TodayDashboardView';

type TabId = 'today' | 'stack' | 'history';

const NAV_TABS: Array<{ id: TabId; label: string; shortLabel: string; icon: React.ReactNode }> = [
  { id: 'today', label: '今日闯关', shortLabel: '闯关', icon: <CheckCircle2 size={17} /> },
  { id: 'stack', label: '我的药箱', shortLabel: '药箱', icon: <ClipboardList size={17} /> },
  { id: 'history', label: '打卡记录', shortLabel: '记录', icon: <CalendarDays size={17} /> },
];

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [showWizard, setShowWizard] = useState<boolean>(
    () => !loadAppState().profile.completedOnboarding
  );
  const [toast, setToast] = useState<string | null>(null);
  const lastNotifiedMinuteRef = useRef<string>('');

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const recommendations = useMemo(
    () => evaluateRecommendations(state.profile),
    [state.profile]
  );

  const { synergies, conflicts, nutrientAudit } = useMemo(
    () => analyzeStackInteractions(state.stack, state.profile, state.customProducts),
    [state.stack, state.profile, state.customProducts]
  );

  const schedule = useMemo(
    () => buildDailySchedule(state.stack, state.profile, recommendations, state.customProducts),
    [state.stack, state.profile, recommendations, state.customProducts]
  );

  const scheduleFingerprint = useMemo(
    () => computeScheduleFingerprint(schedule, state.reminders),
    [schedule, state.reminders]
  );

  const calendarNeedsSync =
    Boolean(state.reminders.lastSyncedFingerprint) &&
    state.reminders.lastSyncedFingerprint !== scheduleFingerprint;

  const calendarSynced =
    Boolean(state.reminders.lastSyncedFingerprint) &&
    state.reminders.lastSyncedFingerprint === scheduleFingerprint;

  const todayKey = getTodayKey();
  const todayChecks = state.checkIns[todayKey] || {};

  const streakDays = useMemo(() => {
    const activeIds = [
      ...state.stack.filter((s) => s.enabled).map((s) => s.supplementId),
      ...state.customProducts.filter((p) => p.enabled).map((p) => p.id),
    ];
    if (activeIds.length === 0) return 0;
    const recent = getRecentDateKeys(60).reverse();
    let streak = 0;
    for (let i = 0; i < recent.length; i++) {
      const log = state.checkIns[recent[i]] || {};
      const anyDone = activeIds.some((id) => log[id]);
      if (anyDone) streak++;
      else if (i === 0) continue;
      else break;
    }
    return streak;
  }, [state.checkIns, state.stack, state.customProducts]);

  const warnCount = conflicts.filter((c) => c.severity === 'warn').length;

  useEffect(() => {
    const checkDueReminders = () => {
      if (!state.reminders.browserNotificationsEnabled) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (lastNotifiedMinuteRef.current === hhmm) return;

      const dueSlot = schedule.find((s) => s.entries.length > 0 && s.time === hhmm);
      if (dueSlot) {
        lastNotifiedMinuteRef.current = hhmm;
        const names = dueSlot.entries.map((e) => e.name).join(' + ');
        if (state.reminders.soundEnabled) playPopChime();
        showToast(`⏰ [${dueSlot.label}] 到点啦！准备补充：${names}`);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`VitaPop 维小熊提醒 · ${dueSlot.label}`, {
            body: `现在可以吃：${names}。随餐参考：${dueSlot.recommendedFoods.map((f) => f.name).join('/') || '温水送服'}`,
          });
        }
      }
    };
    const timer = setInterval(checkDueReminders, 20000);
    return () => clearInterval(timer);
  }, [schedule, state.reminders]);

  const handleQuickExportCalendar = () => {
    const activeSlots = schedule.filter((s) => s.entries.length > 0);
    if (activeSlots.length === 0) {
      showToast('药箱里还没有启用的补剂，先去「我的药箱」挑几款吧！');
      return;
    }
    const nextSeq = (state.reminders.icsSequence || 0) + 1;
    const updatedReminders: ReminderSettings = {
      ...state.reminders,
      icsSequence: nextSeq,
      lastSyncedFingerprint: scheduleFingerprint,
    };
    const ics = generateIcsContent(activeSlots, updatedReminders, state.profile.nickname);
    downloadIcsFile(ics, 'vitapop-daily-supplements.ics');
    setState((prev) => ({
      ...prev,
      reminders: updatedReminders,
    }));
    if (state.reminders.soundEnabled) playPopChime();
    showToast(
      `📅 已导出最新 ${activeSlots.length} 个每日提醒 (.ics，固定 UID 自动覆盖更新不重复)！`
    );
  };

  const handleCancelSystemCalendar = () => {
    const nextSeq = Math.max(2, (state.reminders.icsSequence || 1) + 1);
    const ics = generateCancelIcsContent(
      { ...state.reminders, icsSequence: nextSeq },
      state.profile.routineTimes
    );
    downloadIcsFile(ics, 'vitapop-cancel-supplements.ics');
    setState((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        icsSequence: nextSeq,
        lastSyncedFingerprint: undefined,
      },
    }));
    showToast('🗑️ 已导出「取消日程 (.ics)」！macOS/Outlook 打开可批量取消；iPhone 建议直接删除「维小熊补剂」日历分组 1 秒全清。');
  };

  const handleChangeFemaleStage = (nextStage: FemaleStage) => {
    const nextProfile: UserProfile = { ...state.profile, femaleStage: nextStage };
    const freshRecs = evaluateRecommendations(nextProfile);
    const recMap = new Map(freshRecs.map((r) => [r.supplementId, r]));

    setState((prev) => {
      // Automatically disable newly blocked items (e.g. Curcumin in pregnancy) and refresh personalized doses
      const updated = prev.stack.map((entry) => {
        const rec = recMap.get(entry.supplementId);
        if (!rec) return entry;
        if (rec.blockedBySafety) return { ...entry, enabled: false };
        return { ...entry, customDose: rec.personalizedDose };
      });
      // For pregnancy/breastfeeding/menstruation/TTC, ensure top essential (e.g. Folate/DHA/Iron) is ready if user has < 5 active
      const activeCount = updated.filter((s) => s.enabled).length;
      const existingIds = new Set(updated.map((s) => s.supplementId));
      const extras: StackEntry[] = [];
      if (nextStage !== 'none' && activeCount < 5) {
        for (const r of freshRecs.filter((x) => !x.blockedBySafety && x.tier === 'essential')) {
          if (activeCount + extras.length >= 5) break;
          if (!existingIds.has(r.supplementId)) {
            const spec = SUPPLEMENTS_MAP[r.supplementId];
            if (spec) {
              extras.push({
                supplementId: spec.id,
                enabled: true,
                customDose: r.personalizedDose,
                slot: spec.preferredSlot,
                remainingServings: spec.defaultSupplyDays,
                totalServings: spec.defaultSupplyDays,
              });
            }
          }
        }
      }
      return {
        ...prev,
        profile: nextProfile,
        stack: optimizeStackSlots([...updated, ...extras], nextProfile),
      };
    });

    const stageNames: Record<FemaleStage, string> = {
      none: '日常期',
      menstruation: '🩸 生理期养护',
      trying_to_conceive: '🌱 备孕期',
      pregnancy: '🤰 孕期安全护航',
      breastfeeding: '🍼 哺乳期护航',
    };
    if (state.reminders.soundEnabled) playPopChime();
    showToast(`🌸 已切换至「${stageNames[nextStage]}」，安全禁忌与推荐剂量已自动同步！`);
  };

  const handleCompleteAssessment = (newProfile: UserProfile) => {
    const recs = evaluateRecommendations(newProfile);
    const newStack = buildInitialStack(recs, newProfile);
    setState((prev) => ({
      ...prev,
      profile: newProfile,
      stack: newStack,
      xp: prev.xp + 30,
    }));
    setShowWizard(false);
    setActiveTab('today');
    if (state.reminders.soundEnabled) playPopChime();
    showToast(`✨ 太棒了！已为 ${newProfile.nickname} 生成专属避坑方案（+30 宝石）！`);
  };

  const handleToggleSupplement = (supplementId: string, rec?: RecommendationResult) => {
    setState((prev) => {
      const existing = prev.stack.find((s) => s.supplementId === supplementId);
      if (existing) {
        return {
          ...prev,
          stack: prev.stack.map((s) =>
            s.supplementId === supplementId ? { ...s, enabled: !s.enabled } : s
          ),
        };
      }
      const spec = SUPPLEMENTS_MAP[supplementId];
      if (!spec) return prev;
      const newEntry: StackEntry = {
        supplementId,
        enabled: true,
        customDose: rec?.personalizedDose || spec.defaultDose,
        slot: spec.preferredSlot,
        remainingServings: spec.defaultSupplyDays,
        totalServings: spec.defaultSupplyDays,
      };
      return {
        ...prev,
        stack: optimizeStackSlots([...prev.stack, newEntry], prev.profile),
      };
    });
  };

  const handleUpdateEntry = (supplementId: string, patch: Partial<StackEntry>) => {
    setState((prev) => ({
      ...prev,
      stack: prev.stack.map((s) => (s.supplementId === supplementId ? { ...s, ...patch } : s)),
    }));
  };

  const handleAddCustomProduct = (product: CustomProduct) => {
    setState((prev) => ({
      ...prev,
      customProducts: [product, ...prev.customProducts],
      xp: prev.xp + 20,
    }));
    if (state.reminders.soundEnabled) playPopChime();
    showToast(`🏷️ 已添加「${product.brand} ${product.name}」并完成跨瓶 UL 安全审计（+20 宝石）！`);
  };

  const handleToggleCustomProduct = (id: string) => {
    setState((prev) => ({
      ...prev,
      customProducts: prev.customProducts.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p)),
    }));
  };

  const handleUpdateCustomProduct = (id: string, patch: Partial<CustomProduct>) => {
    setState((prev) => ({
      ...prev,
      customProducts: prev.customProducts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const handleDeleteCustomProduct = (id: string) => {
    setState((prev) => ({
      ...prev,
      customProducts: prev.customProducts.filter((p) => p.id !== id),
    }));
    showToast('已移出该自定义品牌补剂');
  };

  const handleOptimizeSlots = () => {
    setState((prev) => ({
      ...prev,
      stack: optimizeStackSlots(prev.stack, prev.profile),
    }));
    if (state.reminders.soundEnabled) playPopChime();
    showToast('🪄 已自动完成矿物质错峰与温和随餐排班！');
  };

  const handleToggleCheck = (itemId: string, isCustom: boolean) => {
    const wasChecked = Boolean(todayChecks[itemId]);
    const nextChecked = !wasChecked;
    setState((prev) => {
      const dayLog = { ...(prev.checkIns[todayKey] || {}), [itemId]: nextChecked };
      const delta = nextChecked ? -1 : 1;
      return {
        ...prev,
        stack: isCustom
          ? prev.stack
          : prev.stack.map((e) =>
              e.supplementId === itemId
                ? { ...e, remainingServings: Math.max(0, e.remainingServings + delta) }
                : e
            ),
        customProducts: isCustom
          ? prev.customProducts.map((p) =>
              p.id === itemId
                ? { ...p, remainingServings: Math.max(0, p.remainingServings + delta) }
                : p
            )
          : prev.customProducts,
        checkIns: { ...prev.checkIns, [todayKey]: dayLog },
        xp: Math.max(0, prev.xp + (nextChecked ? 10 : -10)),
      };
    });
    if (nextChecked && state.reminders.soundEnabled) playPopChime();
  };

  const handleCheckAllInSlot = (
    items: Array<{ id: string; isCustom: boolean }>,
    markChecked: boolean
  ) => {
    setState((prev) => {
      const prevDayLog = prev.checkIns[todayKey] || {};
      const nextDayLog = { ...prevDayLog };
      const builtInDelta = new Map<string, number>();
      const customDelta = new Map<string, number>();
      let changedCount = 0;

      for (const item of items) {
        const prevVal = Boolean(prevDayLog[item.id]);
        if (prevVal !== markChecked) {
          nextDayLog[item.id] = markChecked;
          changedCount++;
          const d = markChecked ? -1 : 1;
          if (item.isCustom) customDelta.set(item.id, d);
          else builtInDelta.set(item.id, d);
        }
      }

      return {
        ...prev,
        stack: prev.stack.map((e) => {
          const d = builtInDelta.get(e.supplementId) || 0;
          return d ? { ...e, remainingServings: Math.max(0, e.remainingServings + d) } : e;
        }),
        customProducts: prev.customProducts.map((p) => {
          const d = customDelta.get(p.id) || 0;
          return d ? { ...p, remainingServings: Math.max(0, p.remainingServings + d) } : p;
        }),
        checkIns: { ...prev.checkIns, [todayKey]: nextDayLog },
        xp: Math.max(0, prev.xp + (markChecked ? changedCount * 10 : -changedCount * 10)),
      };
    });
    if (markChecked) {
      if (state.reminders.soundEnabled) playPopChime();
      showToast('🎉 太棒了！本关补剂全部打卡完成（+宝石）！');
    }
  };

  const handleUpdateRoutineTime = (slotId: TimeSlotId, time: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        routineTimes: { ...prev.profile.routineTimes, [slotId]: time },
      },
    }));
  };

  const handleUpdateReminders = (patch: Partial<ReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      reminders: { ...prev.reminders, ...patch },
    }));
  };

  const handleRefillStock = (itemId: string, isCustom: boolean, addDays: number) => {
    setState((prev) => ({
      ...prev,
      stack: isCustom
        ? prev.stack
        : prev.stack.map((s) =>
            s.supplementId === itemId
              ? {
                  ...s,
                  remainingServings: s.remainingServings + addDays,
                  totalServings: Math.max(s.totalServings, s.remainingServings + addDays),
                }
              : s
          ),
      customProducts: isCustom
        ? prev.customProducts.map((p) =>
            p.id === itemId
              ? {
                  ...p,
                  remainingServings: p.remainingServings + addDays,
                  totalServings: Math.max(p.totalServings, p.remainingServings + addDays),
                }
              : p
          )
        : prev.customProducts,
    }));
    showToast(`📦 已成功补货 +${addDays} 天份！`);
  };

  return (
    <div className="app-shell">
      {toast && (
        <div className="toast-banner" role="status">
          <Sparkles size={18} color="#58CC02" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="top-header">
        <div
          className="brand-lockup"
          onClick={() => {
            setShowWizard(false);
            setActiveTab('today');
          }}
        >
          <img
            src="./favicon.svg"
            alt="VitaPop 维小熊 Icon"
            style={{ width: 42, height: 42, borderRadius: 12 }}
          />
          <div>
            <div className="brand-title">
              <span>vitapop</span>
              <span className="duo-badge" style={{ background: '#FFF1DB', color: '#CC6E00', fontSize: 11 }}>
                维小熊补给站
              </span>
            </div>
            <div className="brand-sub">科学选配 · 过敏避坑 · 品牌成分表 · 随餐打卡</div>
          </div>
        </div>

        {!showWizard ? (
          <div className="gamified-stats">
            <button
              type="button"
              className="stat-chip"
              style={{ color: '#FF9600' }}
              onClick={() => setActiveTab('history')}
              title="连续打卡天数"
            >
              <Flame size={17} fill="#FF9600" color="#FF9600" />
              <span>{streakDays}</span>
            </button>
            <button
              type="button"
              className="stat-chip"
              style={{ color: '#1CB0F6' }}
              onClick={() => setActiveTab('today')}
              title="元气宝石 XP"
            >
              <Gem size={16} fill="#1CB0F6" color="#1CB0F6" />
              <span>{state.xp}</span>
            </button>
            <button
              type="button"
              className="stat-chip"
              style={{
                color: warnCount > 0 ? '#EA2B2B' : '#58CC02',
                borderColor: warnCount > 0 ? '#FF4B4B' : '#E5E5E5',
              }}
              onClick={() => setActiveTab('stack')}
              title="方案安全审计状态"
            >
              <ShieldCheck size={17} />
              <span>{warnCount > 0 ? `${warnCount}项预警` : '安全通过'}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="duo-btn duo-btn-blue"
            style={{ padding: '8px 14px', fontSize: 12.5 }}
            onClick={() => {
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, completedOnboarding: true },
              }));
              setShowWizard(false);
              setActiveTab('today');
            }}
          >
            跳过评测，直接进入闯关 →
          </button>
        )}
      </header>

      {/* Ultra-Clean 3-Tab Navigation */}
      {!showWizard && (
        <nav className="nav-pills desktop-nav" aria-label="主导航">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`nav-pill ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      )}

      {/* Main Content */}
      <main>
        {showWizard ? (
          <AssessmentWizard
            initialProfile={state.profile}
            onComplete={handleCompleteAssessment}
            onCancel={state.profile.completedOnboarding ? () => setShowWizard(false) : undefined}
          />
        ) : (
          <>
            {activeTab === 'today' && (
              <TodayDashboardView
                profile={state.profile}
                schedule={schedule}
                todayChecks={todayChecks}
                streakDays={streakDays}
                calendarNeedsSync={calendarNeedsSync}
                calendarSynced={calendarSynced}
                onToggleCheck={handleToggleCheck}
                onCheckAllInSlot={handleCheckAllInSlot}
                onExportCalendar={handleQuickExportCalendar}
                onGoToStack={() => setActiveTab('stack')}
              />
            )}

            {activeTab === 'stack' && (
              <StackBuilderView
                profile={state.profile}
                stack={state.stack}
                customProducts={state.customProducts}
                recommendations={recommendations}
                synergies={synergies}
                conflicts={conflicts}
                nutrientAudit={nutrientAudit}
                calendarNeedsSync={calendarNeedsSync}
                onToggleSupplement={handleToggleSupplement}
                onUpdateEntry={handleUpdateEntry}
                onAddCustomProduct={handleAddCustomProduct}
                onToggleCustomProduct={handleToggleCustomProduct}
                onUpdateCustomProduct={handleUpdateCustomProduct}
                onDeleteCustomProduct={handleDeleteCustomProduct}
                onOptimizeSlots={handleOptimizeSlots}
                onRetakeQuiz={() => setShowWizard(true)}
                onGoToHistory={() => setActiveTab('history')}
                onExportCalendar={handleQuickExportCalendar}
                onChangeFemaleStage={handleChangeFemaleStage}
              />
            )}

            {activeTab === 'history' && (
              <HistoryInventoryView
                profile={state.profile}
                schedule={schedule}
                stack={state.stack}
                customProducts={state.customProducts}
                checkIns={state.checkIns}
                streakDays={streakDays}
                reminders={state.reminders}
                calendarNeedsSync={calendarNeedsSync}
                calendarSynced={calendarSynced}
                onUpdateRoutineTime={handleUpdateRoutineTime}
                onUpdateReminders={handleUpdateReminders}
                onExportCalendar={handleQuickExportCalendar}
                onCancelCalendar={handleCancelSystemCalendar}
                onRefillStock={handleRefillStock}
                onRetakeQuiz={() => setShowWizard(true)}
                onNotifyToast={showToast}
              />
            )}
          </>
        )}
      </main>

      <footer
        style={{
          marginTop: 28,
          textAlign: 'center',
          fontSize: 12,
          color: '#999999',
          fontWeight: 600,
          lineHeight: 1.6,
        }}
      >
        🛡️ VitaPop 维小熊补给站 · 数据纯本地保存在你的浏览器中 · 膳食营养建议参考公开循证资料，不替代医疗诊断。
      </footer>

      {!showWizard && (
        <nav className="mobile-bottom-nav" aria-label="底部导航">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`mobile-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.shortLabel}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

export default App;
