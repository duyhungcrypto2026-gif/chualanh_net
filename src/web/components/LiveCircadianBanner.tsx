import React, { useEffect, useState } from 'react';
import { ArrowRight, Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { useReaderPrefs } from '../hooks/useReaderPrefs';

export interface CircadianSlot {
  id: 'morning' | 'midday' | 'afternoon' | 'evening' | 'late_night';
  label: string;
  timeWindow: string;
  suggestion: string;
  actionLabel: string;
  route: string;
  suggestNightMode: boolean;
}

export function resolveCircadianSlot(date: Date): CircadianSlot {
  const minutes = date.getHours() * 60 + date.getMinutes();

  // 05:30 – 08:30 (330 – 510)
  if (minutes >= 330 && minutes <= 510) {
    return {
      id: 'morning',
      label: 'Khung giờ Vàng Buổi Sáng',
      timeWindow: '05:30 – 08:30',
      suggestion: 'Uống 250ml nước ấm, tắm nắng sớm 15 phút & chọn bữa sáng ấm nhóm Câu 5.',
      actionLabel: 'Mở Checklist Sáng',
      route: '/phac-do',
      suggestNightMode: false,
    };
  }

  // 11:00 – 13:30 (660 – 810)
  if (minutes >= 660 && minutes <= 810) {
    return {
      id: 'midday',
      label: 'Khung giờ Vàng Bữa Trưa',
      timeWindow: '11:00 – 13:30',
      suggestion: 'Ăn cơm gạo lứt nhai kỹ 40 lần & dành 5 phút thở cơ hoành 4 thì thư giãn.',
      actionLabel: 'Tra cứu Câu 3 / Câu 5',
      route: '/thuc-pham',
      suggestNightMode: false,
    };
  }

  // 16:30 – 18:30 (990 – 1110)
  if (minutes >= 990 && minutes <= 1110) {
    return {
      id: 'afternoon',
      label: 'Khung giờ Vàng Bữa Chiều',
      timeWindow: '16:30 – 18:30',
      suggestion: 'Kết thúc bữa tối nhẹ ấm bụng trước 18:30 để dạ dày nghỉ ngơi trọn vẹn ban đêm.',
      actionLabel: 'Xem gợi ý Bữa chiều',
      route: '/bai-viet/khung-gio-vang-22h-02h-va-buoc-an-toi-truoc-18h30',
      suggestNightMode: false,
    };
  }

  // 21:00 – 22:30 (1260 – 1350)
  if (minutes >= 1260 && minutes <= 1350) {
    return {
      id: 'evening',
      label: 'Chuẩn bị Giấc Ngủ Giờ Vàng',
      timeWindow: '21:00 – 22:30',
      suggestion: 'Hạ ánh sáng xanh, ngâm chân nước ấm 10 phút & đón nhịp Melatonin 22:00–02:00.',
      actionLabel: 'Nghi thức Ngủ 22h',
      route: '/phac-do',
      suggestNightMode: true,
    };
  }

  // Late night (22:31 – 05:29)
  if (minutes > 1350 || minutes < 330) {
    return {
      id: 'late_night',
      label: 'Khung giờ Phục hồi Ban Đêm',
      timeWindow: '22:00 – 05:30',
      suggestion: 'Bật Chế độ Đọc Đêm Ấm dịu mắt & ưu tiên nghỉ ngơi sớm phục hồi cơ thể.',
      actionLabel: 'Phác đồ Nhịp sinh học',
      route: '/phac-do',
      suggestNightMode: true,
    };
  }

  // Daytime bridges (08:31–10:59, 13:31–16:29, 18:31–20:59)
  if (minutes < 660) {
    return {
      id: 'morning',
      label: 'Nhịp sinh học Buổi Sáng',
      timeWindow: '08:30 – 11:00',
      suggestion: 'Giữ nhịp uống nước ấm từng ngụm nhỏ & chọn thực phẩm Câu 5 cho bữa trưa sắp tới.',
      actionLabel: 'Tra cứu Thực phẩm',
      route: '/thuc-pham',
      suggestNightMode: false,
    };
  }

  if (minutes < 990) {
    return {
      id: 'midday',
      label: 'Nhịp sinh học Buổi Chiều',
      timeWindow: '13:30 – 16:30',
      suggestion: 'Tránh nước ngọt lạnh & trà sữa chiều; chọn trà Bancha ấm hoặc 30 giây trắc nghiệm Âm–Dương.',
      actionLabel: 'Trắc nghiệm 30s',
      route: '/trac-nghiem',
      suggestNightMode: false,
    };
  }

  return {
    id: 'evening',
    label: 'Thư giãn Buổi Tối',
    timeWindow: '18:30 – 21:00',
    suggestion: 'Đi bộ thả lỏng 20 phút sau ăn & giảm dần độ sáng màn hình trước khung giờ vàng 22:00.',
    actionLabel: 'Xem Phác đồ Tối',
    route: '/phac-do',
    suggestNightMode: true,
  };
}

export function LiveCircadianBanner({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [now, setNow] = useState<Date>(() => new Date());
  const { warmNight, toggleWarmNight } = useReaderPrefs();

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const slot = resolveCircadianSlot(now);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  const Icon =
    slot.id === 'morning'
      ? Sunrise
      : slot.id === 'midday'
      ? Sun
      : slot.id === 'afternoon'
      ? Sunset
      : Moon;

  return (
    <div
      data-testid="live-circadian-banner"
      aria-label="Gợi ý nhịp sinh học theo giờ thiết bị"
      className="bg-[#ECEFE9] border-b border-[#DCE2D7]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Icon className="w-4 h-4 text-[#1E4D3B] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="font-mono tabular-nums font-semibold text-[#1E4D3B] shrink-0">
            {hh}:{mm}
          </span>
          <span className="font-semibold text-[#1D241F] truncate sm:shrink-0">
            {slot.label}
          </span>
          <span aria-hidden="true" className="hidden md:inline text-[#536058]">
            ·
          </span>
          <span className="hidden md:inline text-[#536058] truncate">{slot.suggestion}</span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleWarmNight}
            aria-label={warmNight ? 'Chuyển sang ánh sáng Ban ngày dịu nhẹ' : 'Bật Chế độ Đọc Đêm Ấm'}
            aria-pressed={warmNight}
            data-testid="warm-night-toggle"
            className="min-h-[32px] px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#DCE2D7] bg-[#FCFDFB] text-xs font-medium text-[#536058] hover:text-[#1E4D3B] hover:border-[#1E4D3B]/40 transition-colors whitespace-nowrap"
          >
            {warmNight ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#DFB169]" strokeWidth={1.5} aria-hidden="true" />
                <span>Ban ngày</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#1E4D3B]" strokeWidth={1.5} aria-hidden="true" />
                <span>Đêm ấm</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate(slot.route)}
            className="hidden sm:inline-flex items-center gap-1 font-semibold text-[#1E4D3B] hover:underline whitespace-nowrap"
          >
            <span>{slot.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
