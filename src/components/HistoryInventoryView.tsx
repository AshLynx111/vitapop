import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  CalendarPlus,
  Clock,
  Download,
  Flame,
  Package,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { SLOT_META, SLOT_ORDER, SUPPLEMENTS_MAP } from '../data/supplements';
import { getRecentDateKeys, getTodayKey } from '../store/storage';
import type {
  CustomProduct,
  DailyCheckIns,
  DailySlotPlan,
  ReminderSettings,
  RoutineTimes,
  StackEntry,
  TimeSlotId,
  UserProfile,
} from '../types/supplement';
import { playPopChime } from '../utils/ics';
import { PillIllustration, VitaMascot } from './AnimeArt';

interface HistoryInventoryViewProps {
  profile: UserProfile;
  schedule: DailySlotPlan[];
  stack: StackEntry[];
  customProducts: CustomProduct[];
  checkIns: DailyCheckIns;
  streakDays: number;
  reminders: ReminderSettings;
  calendarNeedsSync: boolean;
  calendarSynced: boolean;
  onUpdateRoutineTime: (slotId: TimeSlotId, time: string) => void;
  onUpdateReminders: (patch: Partial<ReminderSettings>) => void;
  onExportCalendar: () => void;
  onCancelCalendar: () => void;
  onRefillStock: (itemId: string, isCustom: boolean, addDays: number) => void;
  onRetakeQuiz: () => void;
  onNotifyToast: (msg: string) => void;
}

export const HistoryInventoryView: React.FC<HistoryInventoryViewProps> = ({
  profile,
  schedule,
  stack,
  customProducts,
  checkIns,
  streakDays,
  reminders,
  calendarNeedsSync,
  calendarSynced,
  onUpdateRoutineTime,
  onUpdateReminders,
  onExportCalendar,
  onCancelCalendar,
  onRefillStock,
  onRetakeQuiz,
  onNotifyToast,
}) => {
  const [showCalOptions, setShowCalOptions] = useState(false);

  const activeSlots = useMemo(() => schedule.filter((s) => s.entries.length > 0), [schedule]);

  const activeBottles = useMemo(() => {
    const builtIn = stack
      .filter((s) => s.enabled && SUPPLEMENTS_MAP[s.supplementId])
      .map((s) => {
        const spec = SUPPLEMENTS_MAP[s.supplementId];
        return {
          id: spec.id,
          isCustom: false,
          name:
            spec.id === 'omega3' && (profile.allergies || []).includes('fish_shellfish')
              ? '纯素微藻油 Omega-3 (无鱼源)'
              : spec.name,
          pillShape: spec.pillShape,
          accentColor: spec.accentColor,
          remainingServings: s.remainingServings,
          totalServings: s.totalServings,
        };
      });
    const custom = customProducts
      .filter((p) => p.enabled)
      .map((p) => ({
        id: p.id,
        isCustom: true,
        name: p.brand ? `${p.brand} · ${p.name}` : p.name,
        pillShape: p.pillShape,
        accentColor: p.accentColor,
        remainingServings: p.remainingServings,
        totalServings: p.totalServings,
      }));
    return [...builtIn, ...custom];
  }, [stack, customProducts, profile.allergies]);

  const activeIds = useMemo(() => activeBottles.map((b) => b.id), [activeBottles]);
  const todayKey = getTodayKey();

  const last28Days = useMemo(() => {
    const keys = getRecentDateKeys(28);
    return keys.map((dateKey) => {
      const dayLog = checkIns[dateKey] || {};
      const done = activeIds.filter((id) => dayLog[id]).length;
      const total = activeIds.length;
      const ratio = total > 0 ? done / total : 0;
      const [, mm, dd] = dateKey.split('-');
      return {
        dateKey,
        shortLabel: `${Number(mm)}/${Number(dd)}`,
        done,
        total,
        ratio,
        isToday: dateKey === todayKey,
      };
    });
  }, [checkIns, activeIds, todayKey]);

  const last7Avg = useMemo(() => {
    const slice = last28Days.slice(-7);
    if (slice.length === 0) return 0;
    const sum = slice.reduce((acc, d) => acc + d.ratio, 0);
    return Math.round((sum / slice.length) * 100);
  }, [last28Days]);

  const perfectDaysCount = last28Days.filter((d) => d.total > 0 && d.ratio >= 1).length;

  const handleToggleBrowserNotify = async () => {
    if (!('Notification' in window)) {
      onNotifyToast('当前浏览器不支持系统通知，直接点击「一键导出到系统日历」更省心！');
      return;
    }
    if (!reminders.browserNotificationsEnabled) {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateReminders({ browserNotificationsEnabled: true });
        if (reminders.soundEnabled) playPopChime();
        onNotifyToast('🔔 网页实时提醒已开启！');
      } else {
        onNotifyToast('未获取浏览器通知权限，推荐直接导出 .ics 写入系统日历。');
      }
    } else {
      onUpdateReminders({ browserNotificationsEnabled: false });
      onNotifyToast('已关闭网页实时提醒');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Compact One-Click System Calendar Sync Card */}
      <div
        className="duo-card"
        style={{
          padding: 18,
          background: 'linear-gradient(135deg, #DDF4FF 0%, #FFFFFF 65%, #F1FAEB 100%)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 240 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                background: '#1CB0F6',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CalendarPlus size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 900, fontSize: 16 }}>
                  同步提醒到手机 / 电脑系统日历
                </span>
                {calendarNeedsSync && (
                  <span className="duo-badge" style={{ background: '#FFF5CC', color: '#8A5600', fontSize: 11 }}>
                    🔄 清单有变化，建议重新导出更新
                  </span>
                )}
                {calendarSynced && (
                  <span className="duo-badge" style={{ background: '#D7FFB8', color: '#2F7200', fontSize: 11 }}>
                    ✓ 已同步最新方案
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: '#666666', fontWeight: 600, marginTop: 2 }}>
                已打包 {activeSlots.length} 个每日循环时段（固定 UID，修改补剂后重新导入自动覆盖不重复）。
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`duo-btn ${calendarNeedsSync ? 'duo-btn-gold' : 'duo-btn-blue'}`}
              onClick={onExportCalendar}
            >
              <Download size={16} /> {calendarNeedsSync ? '更新系统日历 (.ics)' : '一键导出到系统日历 (.ics)'}
            </button>
            <button
              type="button"
              className="duo-btn"
              style={{ padding: '10px 14px', fontSize: 13 }}
              onClick={() => setShowCalOptions((v) => !v)}
            >
              <SlidersHorizontal size={15} /> {showCalOptions ? '收起管理' : '调时间 / 删除日程'}
            </button>
          </div>
        </div>

        {/* Collapsible Time & Alarm Options */}
        {showCalOptions && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '2px dashed #DCEBF5',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
              {SLOT_ORDER.map((slotId) => (
                <div key={slotId} className="duo-card-sm" style={{ padding: '8px 10px' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#666666', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> {SLOT_META[slotId].label}
                  </div>
                  <input
                    type="time"
                    className="duo-input"
                    style={{ padding: '6px 8px', fontSize: 13 }}
                    value={profile.routineTimes[slotId as keyof RoutineTimes]}
                    onChange={(e) => onUpdateRoutineTime(slotId, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 800, color: '#555555' }}>日历提前响铃：</span>
                {[
                  [0, '准点'],
                  [5, '提前 5 分钟'],
                  [15, '提前 15 分钟'],
                ].map(([mins, label]) => (
                  <button
                    key={String(mins)}
                    type="button"
                    onClick={() => onUpdateReminders({ icsAlarmMinutesBefore: Number(mins) })}
                    className={`duo-btn ${reminders.icsAlarmMinutesBefore === Number(mins) ? 'duo-btn-green' : ''}`}
                    style={{ padding: '6px 11px', fontSize: 12 }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`duo-btn ${reminders.browserNotificationsEnabled ? 'duo-btn-green' : ''}`}
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={handleToggleBrowserNotify}
                >
                  <Bell size={13} /> {reminders.browserNotificationsEnabled ? '网页通知已开启' : '开启电脑网页通知'}
                </button>
                <button
                  type="button"
                  className="duo-btn"
                  style={{ padding: '6px 12px', fontSize: 12, color: '#EA2B2B', borderColor: '#FFD0D0', background: '#FFF5F5' }}
                  onClick={onCancelCalendar}
                >
                  <Trash2 size={13} /> 导出取消日程 (.ics)
                </button>
              </div>
            </div>

            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 12,
                padding: '9px 12px',
                border: '1.5px solid #E5E5E5',
                fontSize: 12,
                color: '#555555',
                lineHeight: 1.55,
              }}
            >
              💡 <strong>如何 1 秒全删系统日历日程？</strong> 导入 `.ics` 时推荐在手机日历里新建一个独立分组「<strong>维小熊补剂</strong>」；以后想全清只需删除这一个日历分组即可（macOS 日历 / Outlook 也可直接点击上方「导出取消日程 .ics」批量移除）。
            </div>
          </div>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid-3">
        <div className="duo-card" style={{ padding: 18, background: '#FFF5CC', borderColor: '#FFC800' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 13, color: '#B37400' }}>
            <Flame size={18} color="#FF9600" /> 当前连胜天数
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, marginTop: 6 }}>
            {streakDays} <span style={{ fontSize: 14 }}>天</span>
          </div>
          <div style={{ fontSize: 12, color: '#777777', fontWeight: 600 }}>每日完成任意补剂打卡即延续连胜</div>
        </div>

        <div className="duo-card" style={{ padding: 18, background: '#F1FAEB', borderColor: '#58CC02' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 13, color: '#2F7200' }}>
            <TrendingUp size={18} color="#58CC02" /> 近 7 天平均依从率
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, marginTop: 6 }}>
            {last7Avg}
            <span style={{ fontSize: 16 }}>%</span>
          </div>
          <div style={{ fontSize: 12, color: '#777777', fontWeight: 600 }}>补剂起效重在连续 4–12 周规律坚持</div>
        </div>

        <div className="duo-card" style={{ padding: 18, background: '#F5E8FF', borderColor: '#CE82FF' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 13, color: '#8A4EC2' }}>
            <Award size={18} color="#CE82FF" /> 近 28 天满贯天数
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, marginTop: 6 }}>
            {perfectDaysCount} <span style={{ fontSize: 14 }}>天</span>
          </div>
          <div style={{ fontSize: 12, color: '#777777', fontWeight: 600 }}>每一颗星星都是给身体存的健康复利</div>
        </div>
      </div>

      {/* 28-Day Sticker Calendar */}
      <div className="duo-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <h3 style={{ fontSize: 18 }}>📅 近 28 天连胜打卡贴纸墙</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, fontWeight: 700, color: '#555555' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 12, height: 12, borderRadius: 4, background: '#58CC02' }} /> 100% 满贯
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 12, height: 12, borderRadius: 4, background: '#FFC800' }} /> 部分完成
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 12, height: 12, borderRadius: 4, background: '#F2F2F2' }} /> 未打卡
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 8 }}>
          {last28Days.map((day) => {
            const bg = day.ratio >= 1 ? '#58CC02' : day.ratio > 0 ? '#FFC800' : '#F7F7F7';
            const fg = day.ratio >= 1 ? '#FFFFFF' : day.ratio > 0 ? '#5C3D00' : '#999999';
            return (
              <div
                key={day.dateKey}
                style={{
                  padding: '10px 6px',
                  borderRadius: 14,
                  border: day.isToday ? '2.5px solid #1CB0F6' : '2px solid transparent',
                  background: bg,
                  color: fg,
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.9 }}>{day.shortLabel}</div>
                <div style={{ fontSize: 15, fontWeight: 900, marginTop: 2 }}>
                  {day.ratio >= 1 ? '★' : day.ratio > 0 ? `${day.done}/${day.total}` : '·'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottle Inventory */}
      <div className="duo-card" style={{ padding: 20 }}>
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Package size={19} color="#1CB0F6" /> 瓶装余量与补货管家（含自购品牌瓶）
          </h3>
          <p style={{ fontSize: 12.5, color: '#777777', marginTop: 2 }}>
            每次今日打卡自动扣减 1 天余量，余量 ≤7 天自动预警
          </p>
        </div>

        <div className="grid-2">
          {activeBottles.map((bottle) => {
            const pct = Math.min(100, Math.round((bottle.remainingServings / Math.max(1, bottle.totalServings)) * 100));
            const low = bottle.remainingServings <= 7;
            return (
              <div
                key={bottle.id}
                className="duo-card-sm"
                style={{
                  padding: 14,
                  background: low ? '#FFF5F5' : '#FFFFFF',
                  borderColor: low ? '#FF4B4B' : '#E5E5E5',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PillIllustration shape={bottle.pillShape} color={bottle.accentColor} size={42} />
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 14.5 }}>{bottle.name}</div>
                      <div style={{ fontSize: 12, color: low ? '#EA2B2B' : '#777777', fontWeight: 800 }}>
                        {low ? '⚠️ 即将耗尽：' : '剩余约 '}
                        {bottle.remainingServings} 天份
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="duo-btn duo-btn-green"
                      style={{ padding: '5px 10px', fontSize: 11.5 }}
                      onClick={() => onRefillStock(bottle.id, bottle.isCustom, 30)}
                    >
                      <Plus size={12} /> 30天
                    </button>
                    <button
                      type="button"
                      className="duo-btn duo-btn-blue"
                      style={{ padding: '5px 10px', fontSize: 11.5 }}
                      onClick={() => onRefillStock(bottle.id, bottle.isCustom, 60)}
                    >
                      <Plus size={12} /> 60天
                    </button>
                  </div>
                </div>
                <div className="progress-track" style={{ height: 12 }}>
                  <div className="progress-fill" style={{ width: `${pct}%`, background: low ? '#FF4B4B' : undefined }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reassess CTA */}
      <div
        className="duo-card"
        style={{
          padding: 18,
          background: '#F1FAEB',
          borderColor: '#B6F08A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 240 }}>
          <VitaMascot mood="happy" size={76} />
          <div>
            <h4 style={{ fontSize: 16, marginBottom: 4 }}>🔄 换季或作息变化后，随时更新你的闭环方案！</h4>
            <p style={{ fontSize: 12.5, color: '#555555', fontWeight: 600 }}>
              每 8–12 周根据新的日照、饮食与状态重新评测一次，保持「精准不冗余」。
            </p>
          </div>
        </div>
        <button type="button" className="duo-btn duo-btn-green" onClick={onRetakeQuiz}>
          <RefreshCw size={15} /> 重新评测画像
        </button>
      </div>
    </div>
  );
};
