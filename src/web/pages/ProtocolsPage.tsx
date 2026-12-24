import React, { useState } from 'react';
import { ArrowRight, CalendarPlus, Check, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { FunnelCtaMapping, HealingProtocol, HealthCondition } from '../../shared/types';
import { useHabitChecklist } from '../hooks/useHabitChecklist';
import { EDITORIAL_IMAGES } from '../../data/seedData';
import {
  EditorialImage,
  FunnelCtaBox,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function buildSleepReminderIcs(): string {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const stamp = `${yyyy}${mm}${dd}T000000Z`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//chualanh.net//Loi Song Thuan Tu Nhien//VI',
    'BEGIN:VEVENT',
    `UID:chualanh-sleep-${yyyy}${mm}${dd}@chualanh.net`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${yyyy}${mm}${dd}T211500`,
    `DTEND:${yyyy}${mm}${dd}T213000`,
    'RRULE:FREQ=DAILY;COUNT=7',
    'SUMMARY:chualanh.net — Tắt màn hình & chuẩn bị ngủ sớm trước 22h',
    'DESCRIPTION:Nhịp sinh học 7 ngày: Hạ ánh sáng xanh, thở cơ hoành 5 phút để ngủ sâu khung giờ vàng 22h-02h.',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function ProtocolsPage({
  protocols,
  conditions,
  ctas,
  onNavigate,
}: {
  protocols: HealingProtocol[];
  conditions: HealthCondition[];
  ctas: FunnelCtaMapping[];
  onNavigate?: (path: string) => void;
}) {
  const [activeProtocolId, setActiveProtocolId] = useState<string>(
    protocols[0]?.id || 'proto-7-buoc'
  );
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const handleDetailNav = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };
  const {
    selectedDay,
    setSelectedDay,
    completedToday,
    toggleHabit,
    committedHabits,
    removeCommittedHabit,
    resetProgress,
    importProgress,
    progress,
    totalCompletedAllDays,
  } = useHabitChecklist();

  const handleExportJson = () => {
    const payload = JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), progress },
      null,
      2
    );
    triggerFileDownload(
      'chualanh-checklist-7-ngay.json',
      payload,
      'application/json;charset=utf-8'
    );
    setBackupNotice('Đã tải xuống bản sao lưu JSON tiến độ 7 ngày.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { progress?: unknown } | Record<string, unknown>;
      const target =
        parsed && typeof parsed === 'object' && 'progress' in parsed ? parsed.progress : parsed;
      const ok = importProgress(target);
      setBackupNotice(
        ok
          ? 'Đã khôi phục tiến độ checklist 7 ngày từ tệp JSON thành công.'
          : 'Tệp JSON không đúng định dạng sao lưu của chualanh.net.'
      );
    } catch {
      setBackupNotice('Không thể đọc tệp JSON sao lưu. Vui lòng kiểm tra lại tệp.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadIcs = () => {
    triggerFileDownload(
      'chualanh-nhac-ngu-som-21h15.ics',
      buildSleepReminderIcs(),
      'text/calendar;charset=utf-8'
    );
    setBackupNotice('Đã tải tệp lịch nhắc ngủ sớm 21:15 hằng ngày (.ics).');
  };

  const currentProtocol =
    protocols.find((p) => p.id === activeProtocolId) || protocols[0] || null;
  const totalSteps = currentProtocol?.steps.length || 0;
  const doneInProtocolToday = currentProtocol
    ? currentProtocol.steps.filter((s) => completedToday.includes(s.habit_key)).length
    : 0;
  const percentToday = totalSteps > 0 ? Math.round((doneInProtocolToday / totalSteps) * 100) : 0;

  const consultCta = ctas.find((c) => c.cta_slug === 'tu-van-lo-trinh-7-ngay') || null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-12">
      {/* Header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold text-[#1E4D3B]">
            Hệ điều hành Thói quen 7 ngày · Lưu trực tiếp trên trình duyệt
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F] leading-tight">
            Phác đồ Quân bình &amp; Checklist Thực hành Mỗi ngày
          </h1>
          <p className="text-base leading-[1.75] text-[#536058] max-w-2xl">
            Chạm để đánh dấu từng thói quen thuận tự nhiên bạn hoàn thành trong ngày. Tiến độ được
            lưu tự động trên thiết bị mà không cần đăng ký tài khoản.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#DCE2D7] bg-[#FCFDFB]">
          <EditorialImage
            src={EDITORIAL_IMAGES.protocol}
            alt="Nhật ký thói quen buổi sáng và tách trà ấm bên ánh nắng sớm"
            aspectClass="aspect-[4/3]"
          />
        </div>
      </section>

      {/* Protocol Switcher */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#ECEFE9] border border-[#DCE2D7] rounded-2xl w-full sm:w-fit">
        {protocols.map((proto) => {
          const active = proto.id === currentProtocol?.id;
          return (
            <button
              key={proto.id}
              type="button"
              onClick={() => setActiveProtocolId(proto.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#FCFDFB] text-[#1E4D3B] font-semibold shadow-sm'
                  : 'text-[#536058] hover:text-[#1D241F]'
              }`}
            >
              {proto.title}
            </button>
          );
        })}
      </div>

      {/* 7-Day Interactive Checklist Panel */}
      {currentProtocol && (
        <section
          aria-label="Checklist thực hành 7 ngày"
          className="sanctuary-card rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE2D7] pb-5">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-[#536058]">
                {currentProtocol.category} · Lộ trình {currentProtocol.duration_days} ngày
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D241F]">
                <a
                  href={`/phac-do/${currentProtocol.slug}`}
                  onClick={(e) => handleDetailNav(e, `/phac-do/${currentProtocol.slug}`)}
                  className="hover:text-[#1E4D3B] transition-colors"
                >
                  {currentProtocol.title}
                </a>
              </h2>
              <p className="text-sm leading-relaxed text-[#536058]">
                {currentProtocol.geo_direct_answer}
              </p>
              <div className="pt-1">
                <a
                  href={`/phac-do/${currentProtocol.slug}`}
                  onClick={(e) => handleDetailNav(e, `/phac-do/${currentProtocol.slug}`)}
                  data-testid={`protocol-detail-link-${currentProtocol.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4D3B] hover:underline"
                >
                  <span>Xem chi tiết phác đồ</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="flex items-center gap-5 shrink-0">
              <div className="text-left md:text-right">
                <p className="text-xs text-[#536058]">Ngày {selectedDay} hoàn thành</p>
                <p
                  data-testid="habit-progress-summary"
                  className="font-mono tabular-nums text-2xl font-semibold text-[#1E4D3B]"
                >
                  {doneInProtocolToday}/{totalSteps} ({percentToday}%)
                </p>
              </div>
              <button
                type="button"
                onClick={resetProgress}
                aria-label="Đặt lại toàn bộ tiến độ 7 ngày"
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE2D7] text-xs font-medium text-[#536058] hover:text-[#1D241F] hover:bg-[#F6F7F4] inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đặt lại</span>
              </button>
            </div>
          </div>

          {/* Gentle Daily Completion Bar */}
          <div className="space-y-2">
            <div
              aria-hidden="true"
              className="h-2 w-full rounded-full bg-[#ECEFE9] overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[#1E4D3B] transition-[width] duration-300 ease-out"
                style={{ width: `${percentToday}%` }}
              />
            </div>
          </div>

          {/* Horizontal 7-Day Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => {
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`min-h-[44px] min-w-[78px] px-3.5 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#1E4D3B] text-white font-semibold'
                      : 'bg-[#F6F7F4] text-[#536058] border border-[#DCE2D7] hover:border-[#1E4D3B]/40'
                  }`}
                >
                  Ngày {day}
                </button>
              );
            })}
          </div>

          {/* Step Checkboxes */}
          <ul className="divide-y divide-[#DCE2D7]">
            {currentProtocol.steps.map((step) => {
              const checked = completedToday.includes(step.habit_key);
              return (
                <li key={step.id} className="py-4 first:pt-2 last:pb-0">
                  <label className="flex items-start gap-4 cursor-pointer group">
                    <span className="pt-0.5 shrink-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleHabit(step.habit_key)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[#1E4D3B] border-[#1E4D3B] text-white'
                            : 'bg-[#F6F7F4] border-[#C8D2C2] group-hover:border-[#1E4D3B]'
                        }`}
                      >
                        {checked && <Check className="w-4 h-4" />}
                      </span>
                    </span>

                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span
                          className={`text-base font-semibold transition-colors ${
                            checked ? 'line-through text-[#536058]' : 'text-[#1D241F]'
                          }`}
                        >
                          {String(step.step_number).padStart(2, '0')}. {step.title}
                        </span>
                        {step.time_window && (
                          <span className="font-mono text-xs text-[#536058] tabular-nums">
                            {step.time_window}
                          </span>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed text-[#536058]">{step.action_detail}</p>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>

          <div className="pt-4 border-t border-[#DCE2D7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#536058] tabular-nums">
              Tổng lượt thói quen bạn đã hoàn thành trong 7 ngày:{' '}
              <strong className="text-[#1D241F]">{totalCompletedAllDays}</strong>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#C8D2C2] bg-[#F6F7F4] text-xs font-medium text-[#1D241F] hover:border-[#1E4D3B] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                <span>Xuất sao lưu JSON</span>
              </button>
              <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#C8D2C2] bg-[#F6F7F4] text-xs font-medium text-[#1D241F] hover:border-[#1E4D3B] cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
                <span>Nhập JSON</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#1E4D3B] text-xs font-semibold text-[#1E4D3B] hover:bg-[#E6EFE9]/60 transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lịch nhắc ngủ 21:15 (.ics)</span>
              </button>
            </div>
          </div>

          {backupNotice && (
            <p className="text-xs text-[#1E4D3B] bg-[#E6EFE9] border border-[#BDD6C6] rounded-xl px-4 py-2.5">
              {backupNotice}
            </p>
          )}
        </section>
      )}

      {/* Committed Micro-Habits synced from Articles & 3-Pillar Pathways */}
      {committedHabits.length > 0 && (
        <section
          aria-label="Thói quen nhỏ bạn đã cam kết thử hôm nay"
          data-testid="committed-habits-section"
          className="sanctuary-card rounded-3xl p-6 sm:p-8 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#DCE2D7]">
            <div>
              <p className="text-xs font-semibold text-[#1E4D3B]">
                Cam kết 1 chạm từ bài viết &amp; Lộ trình 3 cột
              </p>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D241F]">
                Thói quen nhỏ bạn đã lưu (Ngày {selectedDay})
              </h2>
            </div>
            <span className="font-mono text-xs text-[#536058] tabular-nums">
              {committedHabits.length} mục đã lưu
            </span>
          </div>

          <ul className="divide-y divide-[#DCE2D7]">
            {committedHabits.map((item) => {
              const checked = completedToday.includes(item.id);
              return (
                <li key={item.id} className="py-3.5 flex items-start justify-between gap-4">
                  <label className="flex items-start gap-3.5 cursor-pointer flex-1 group">
                    <span className="pt-0.5 shrink-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleHabit(item.id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[#1E4D3B] border-[#1E4D3B] text-white'
                            : 'bg-[#F6F7F4] border-[#C8D2C2] group-hover:border-[#1E4D3B]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </span>
                    <div className="space-y-1">
                      <p
                        className={`text-sm sm:text-base font-semibold ${
                          checked ? 'line-through text-[#536058]' : 'text-[#1D241F]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs sm:text-sm text-[#536058] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </label>

                  <button
                    type="button"
                    onClick={() => removeCommittedHabit(item.id)}
                    aria-label={`Xóa thói quen ${item.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#536058] hover:text-[#9A3434] hover:bg-[#FBF2F2] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Health Conditions Educational Reference */}
      <section aria-label="Tình trạng sức khỏe tham khảo lối sống" className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D241F]">
            Hồ sơ Lối sống theo Tình trạng Thường gặp
          </h2>
          <p className="text-sm text-[#536058]">
            Gợi ý điều chỉnh bữa ăn và nhịp sinh học bổ trợ (luôn song hành cùng thăm khám y khoa).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {conditions.map((cond) => (
            <article
              key={cond.id}
              className="sanctuary-card sanctuary-card-interactive rounded-2xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#1E4D3B]">{cond.organ_system}</p>
                  <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
                    <a
                      href={`/benh-ly/${cond.slug}`}
                      onClick={(e) => handleDetailNav(e, `/benh-ly/${cond.slug}`)}
                      className="hover:text-[#1E4D3B] transition-colors"
                    >
                      {cond.name}
                    </a>
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-[#536058]">{cond.geo_direct_answer}</p>
                <p className="text-sm leading-relaxed text-[#1D241F]">
                  <strong className="font-semibold">Trọng tâm thói quen: </strong>
                  {cond.lifestyle_focus}
                </p>
              </div>
              <div className="pt-3 border-t border-[#DCE2D7] space-y-3">
                <p className="text-xs leading-relaxed text-[#536058]">
                  {cond.medical_disclaimer}
                </p>
                <a
                  href={`/benh-ly/${cond.slug}`}
                  onClick={(e) => handleDetailNav(e, `/benh-ly/${cond.slug}`)}
                  data-testid={`condition-detail-link-${cond.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4D3B] hover:underline"
                >
                  <span>Xem hồ sơ lối sống</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <FunnelCtaBox cta={consultCta} fallbackSlug="tu-van-lo-trinh-7-ngay" />
      <YmylDisclaimerBanner />
    </div>
  );
}
