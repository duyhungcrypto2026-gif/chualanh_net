import React, { useEffect, useState } from 'react';
import { Check, CheckSquare, Pause, Play, RotateCcw, Wind } from 'lucide-react';
import { useHabitChecklist } from '../hooks/useHabitChecklist';

interface BreathPhase {
  id: 'inhale' | 'hold_in' | 'exhale' | 'hold_out';
  label: string;
  cue: string;
  seconds: number;
  scale: number;
  outerOpacity: number;
}

const BREATH_PHASES: BreathPhase[] = [
  {
    id: 'inhale',
    label: 'Hít vào nhẹ bằng mũi',
    cue: 'Cảm nhận bụng dưới phình êm, vai thả lỏng hoàn toàn.',
    seconds: 4,
    scale: 1.18,
    outerOpacity: 0.55,
  },
  {
    id: 'hold_in',
    label: 'Giữ hơi êm dịu',
    cue: 'Không gồng cổ hay ngực — để oxy lan tỏa nhẹ nhàng.',
    seconds: 2,
    scale: 1.2,
    outerOpacity: 0.65,
  },
  {
    id: 'exhale',
    label: 'Thở ra thật chậm',
    cue: 'Kéo dài hơi thở ra để hệ thần kinh phó giao cảm được nghỉ ngơi.',
    seconds: 6,
    scale: 0.82,
    outerOpacity: 0.22,
  },
  {
    id: 'hold_out',
    label: 'Nghỉ trong tĩnh lặng',
    cue: 'Lắng nghe nhịp tim dịu lại trước khi bắt đầu vòng mới.',
    seconds: 2,
    scale: 0.8,
    outerOpacity: 0.16,
  },
];

const TOTAL_CYCLES = 4;
const BREATH_HABIT_TITLE = 'Thở cơ hoành 4 thì (4-2-6-2) trong 2 phút giữa ngày';

export function BreathingSanctuaryCard({ onNavigate }: { onNavigate?: (path: string) => void }) {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [remaining, setRemaining] = useState(BREATH_PHASES[0].seconds);
  const [cycle, setCycle] = useState(1);
  const [completedSession, setCompletedSession] = useState(false);

  const { commitMicroHabit, hasCommittedHabit } = useHabitChecklist();
  const committed = hasCommittedHabit(BREATH_HABIT_TITLE);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev > 1) return prev - 1;

        const nextPhaseIdx = (phaseIdx + 1) % BREATH_PHASES.length;
        if (nextPhaseIdx === 0) {
          if (cycle >= TOTAL_CYCLES) {
            setRunning(false);
            setCompletedSession(true);
            setPhaseIdx(0);
            return BREATH_PHASES[0].seconds;
          }
          setCycle((c) => c + 1);
        }
        setPhaseIdx(nextPhaseIdx);
        return BREATH_PHASES[nextPhaseIdx].seconds;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running, phaseIdx, cycle]);

  const currentPhase = BREATH_PHASES[phaseIdx];

  const handleToggle = () => {
    if (completedSession) {
      setCompletedSession(false);
      setCycle(1);
      setPhaseIdx(0);
      setRemaining(BREATH_PHASES[0].seconds);
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  };

  const handleReset = () => {
    setRunning(false);
    setCompletedSession(false);
    setPhaseIdx(0);
    setCycle(1);
    setRemaining(BREATH_PHASES[0].seconds);
  };

  const orbScale = running ? currentPhase.scale : 0.94;
  const ringOpacity = running ? currentPhase.outerOpacity : 0.28;

  return (
    <section
      aria-label="Góc dừng lại 1 phút thở cơ hoành"
      data-testid="breathing-sanctuary-card"
      className="sanctuary-card rounded-3xl p-6 sm:p-8 lg:p-10 bg-[#FCFDFB]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Calm Editorial Copy & Controls */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E4D3B]">
            <Wind className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>Góc tĩnh lặng 1 phút · Hơi thở cơ hoành 4 thì (4 – 2 – 6 – 2)</span>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D241F] leading-snug">
              {completedSession
                ? 'Bạn vừa hoàn thành 4 vòng thở sâu êm dịu'
                : 'Dừng lại một nhịp trước khi tiếp tục tra cứu'}
            </h2>
            <p className="text-[15px] leading-relaxed text-[#536058] max-w-xl">
              {running
                ? currentPhase.cue
                : completedSession
                ? 'Hãy cảm nhận bờ vai mềm xuống và hơi ấm ở bàn tay. Duy trì đều đặn mỗi trưa giúp hạ nhịp căng thẳng và hỗ trợ tiêu hóa nhẹ nhàng hơn.'
                : 'Hít vào 4 giây, giữ êm 2 giây và thở ra chậm 6 giây giúp làm dịu hệ thần kinh, giảm đầy hơi và đưa cơ thể về trạng thái tự phục hồi.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleToggle}
              data-testid="breathing-toggle-btn"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] transition-colors whitespace-nowrap"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>{completedSession ? 'Thở thêm 1 lượt nữa' : 'Bắt đầu 1 phút thở sâu'}</span>
                </>
              )}
            </button>

            {(running || cycle > 1 || completedSession) && (
              <button
                type="button"
                onClick={handleReset}
                aria-label="Đặt lại nhịp thở"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] text-sm font-medium text-[#536058] hover:text-[#1D241F] hover:border-[#1E4D3B]/40 transition-colors"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Đặt lại</span>
              </button>
            )}

            {!committed ? (
              <button
                type="button"
                onClick={() =>
                  commitMicroHabit({
                    title: BREATH_HABIT_TITLE,
                    detail: 'Hít vào 4 giây · Giữ 2 giây · Thở ra 6 giây · Nghỉ 2 giây (4 vòng mỗi trưa).',
                    timeNeeded: '1–2 phút mỗi trưa',
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium text-[#1E4D3B] hover:bg-[#E6EFE9]/70 transition-colors"
              >
                <CheckSquare className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Lưu vào Checklist 7 ngày</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate?.('/phac-do')}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E6EFE9] border border-[#BDD6C6] text-sm font-medium text-[#1E4D3B] transition-colors"
              >
                <Check className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Đã lưu trong Checklist</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Calm Concentric Botanical Breathing Orb */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center py-4">
          <div className="relative w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center">
            {/* Soft Outer Mist Ring */}
            <div
              aria-hidden="true"
              className="breath-orb absolute inset-2 rounded-full bg-[#E6EFE9]"
              style={{
                transform: `scale(${orbScale})`,
                opacity: ringOpacity,
              }}
            />
            {/* Middle Sage Ring */}
            <div
              aria-hidden="true"
              className="breath-orb absolute inset-7 rounded-full border border-[#1E4D3B]/25 bg-[#E6EFE9]/75"
              style={{
                transform: `scale(${0.92 + (orbScale - 0.8) * 0.65})`,
              }}
            />
            {/* Core Breathing Sanctuary Circle */}
            <div className="relative z-10 w-32 h-32 rounded-full bg-[#FCFDFB] border border-[#DCE2D7] shadow-sm flex flex-col items-center justify-center text-center px-3">
              <span className="font-mono tabular-nums text-2xl font-semibold text-[#1E4D3B]">
                {running ? `${remaining}s` : completedSession ? '4/4' : '4·2·6'}
              </span>
              <span className="text-xs font-medium text-[#1D241F] leading-tight mt-1">
                {running
                  ? currentPhase.label
                  : completedSession
                  ? 'Tâm trí dịu nhẹ'
                  : 'Nhịp thở tự nhiên'}
              </span>
              <span className="text-[11px] text-[#536058] mt-1 font-mono tabular-nums">
                {running ? `Vòng ${cycle}/${TOTAL_CYCLES}` : '1 phút thư giãn'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
