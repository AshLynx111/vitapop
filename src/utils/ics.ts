import type { DailySlotPlan, ReminderSettings } from '../types/supplement';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatLocalDateTime(date: Date, hh: number, mm: number): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}${m}${d}T${pad2(hh)}${pad2(mm)}00`;
}

function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

function foldIcsLine(line: string): string {
  if (line.length <= 70) return line;
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < line.length) {
    const sliceLen = cursor === 0 ? 70 : 69;
    const part = line.slice(cursor, cursor + sliceLen);
    chunks.push(cursor === 0 ? part : ` ${part}`);
    cursor += sliceLen;
  }
  return chunks.join('\r\n');
}

export function generateIcsContent(
  slots: DailySlotPlan[],
  settings: ReminderSettings,
  nickname?: string
): string {
  const activeSlots = slots.filter((s) => s.entries.length > 0);
  const now = new Date();
  const dtStamp = formatUtcStamp(now);
  const calTitle = settings.calendarName || `VitaPop ${nickname ? nickname + '的' : ''}每日补剂提醒`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VitaPop Supplement App//ZH-CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calTitle)}`,
  ];

  for (const slot of activeSlots) {
    const [hhStr, mmStr] = slot.time.split(':');
    const hh = Number(hhStr) || 8;
    const mm = Number(mmStr) || 0;

    const endTotalMin = hh * 60 + mm + 15;
    const endH = Math.floor(endTotalMin / 60) % 24;
    const endM = endTotalMin % 60;

    const dtStart = formatLocalDateTime(now, hh, mm);
    const dtEnd = formatLocalDateTime(now, endH, endM);

    const suppSummary = slot.entries.map((e) => e.name).join(' + ');
    const summary = `💊 [${slot.label}] ${suppSummary}`;

    const detailLines = [
      `【今日补给清单】`,
      ...slot.entries.map((e) => `• ${e.name}：${e.doseLabel}`),
      '',
      `【推荐随餐搭配】`,
      slot.recommendedFoods.length > 0
        ? slot.recommendedFoods.map((f) => `• ${f.name}（${f.reason}）`).join('\n')
        : '• 温凉白开水送服即可',
      '',
      `【吃法小贴士】`,
      slot.mealInspiration,
    ];

    if (slot.avoidNotes.length > 0) {
      detailLines.push(
        '',
        '【避坑提醒】',
        ...slot.avoidNotes.map((a) => `⚠️ 避开 ${a.name}（${a.gapHint}）`)
      );
    }

    const description = detailLines.join('\n');
    const trigger =
      settings.icsAlarmMinutesBefore > 0
        ? `-PT${settings.icsAlarmMinutesBefore}M`
        : 'PT0M';

    lines.push(
      'BEGIN:VEVENT',
      `UID:vitapop-${slot.slotId}-${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}@vitapop.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'BEGIN:VALARM',
      `TRIGGER:${trigger}`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`到点补充啦！${slot.label}：${suppSummary}`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

export function downloadIcsFile(content: string, filename = 'vitapop-supplement-schedule.ics'): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Duolingo-inspired bright rising victory chime */
export function playPopChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5 bright Duolingo-style triad!
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = ctx.currentTime + idx * 0.08;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.15, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch {
    // Ignore audio context restrictions
  }
}
