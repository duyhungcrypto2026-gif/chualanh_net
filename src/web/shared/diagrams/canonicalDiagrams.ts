import type { DiagramItem } from '../../../shared/types';

/**
 * 18 Canonical Zen-Botanical SVG Diagrams (Spec 10 — Media, Diagrams & Dedup Architecture).
 * - Each SVG uses semantic CSS variables (`--cl-*`) with hex fallbacks so Light Mode,
 *   Warm Night Mode (`data-theme="sepia-night"`), and standalone viewing all stay crisp.
 * - Zero `<script>`, zero event handlers, zero external URLs, every SVG <= 25 KB.
 */
export const CANONICAL_DIAGRAMS_18: DiagramItem[] = [
  {
    id: 'dia-01',
    slug: 'dia-4-goc-nhin',
    title: 'Hệ Quy Chiếu 4 Góc Nhìn Thống Nhất — chualanh.net',
    caption:
      'Kết nối Tây y (giải phẫu & cờ đỏ), Đông y (Âm–Dương tạng phủ), Thực dưỡng hiện đại (Câu 5) và Kinh nghiệm bếp Việt.',
    pillar_slug: 'triet-ly-loi-song-4-goc-nhin',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hệ quy chiếu 4 góc nhìn thống nhất chualanh.net">
  <rect width="720" height="340" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Hệ Quy Chiếu 4 Góc Nhìn Thống Nhất</text>
  <text x="360" y="54" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Sức khỏe đời sống đặt tại giao điểm cân bằng — Không cực đoan, tôn trọng ranh giới y khoa</text>
  <rect x="32" y="74" width="286" height="106" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="52" y="100" font-family="Georgia,serif" font-size="14" font-weight="700" fill="var(--cl-leaf,#1A4731)">1. Tây y &amp; Ranh giới Cờ đỏ</text>
  <text x="52" y="122" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Giải phẫu, sinh lý, xét nghiệm định lượng</text>
  <text x="52" y="142" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Nhận diện dấu hiệu cần đi khám ngay</text>
  <text x="52" y="162" font-family="sans-serif" font-size="11" fill="var(--cl-danger,#9F2B2B)">Không tự ý bỏ đơn thuốc bác sĩ</text>
  <rect x="402" y="74" width="286" height="106" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="422" y="100" font-family="Georgia,serif" font-size="14" font-weight="700" fill="var(--cl-leaf,#1A4731)">2. Đông y &amp; Quân bình Tạng phủ</text>
  <text x="422" y="122" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Hàn – Nhiệt, Âm – Dương theo thể trạng</text>
  <text x="422" y="142" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Tỳ Vị ấm, khí huyết thông suốt theo mùa</text>
  <text x="422" y="162" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Không gán ghép tuyệt đối cho mọi cơ địa</text>
  <rect x="32" y="206" width="286" height="106" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="52" y="232" font-family="Georgia,serif" font-size="14" font-weight="700" fill="var(--cl-leaf,#1A4731)">3. Thực dưỡng hiện đại (Câu 5)</text>
  <text x="52" y="254" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Ngũ cốc nguyên hạt, rau củ rễ, lên men</text>
  <text x="52" y="274" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Giảm Câu 3 tinh luyện, đủ đạm &amp; B12</text>
  <text x="52" y="294" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Nói không với ăn cực đoan số 7 kéo dài</text>
  <rect x="402" y="206" width="286" height="106" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="422" y="232" font-family="Georgia,serif" font-size="14" font-weight="700" fill="var(--cl-leaf,#1A4731)">4. Kinh nghiệm ông bà &amp; Bếp Việt</text>
  <text x="422" y="254" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Cháo hành tía tô, gừng ấm, canh rau tập tàng</text>
  <text x="422" y="274" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Gần gũi, dễ nấu, giữ lại tinh hoa đã kiểm chứng</text>
  <text x="422" y="294" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Loại bỏ mẹo dân gian thiếu an toàn</text>
  <circle cx="360" cy="193" r="46" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="360" y="188" text-anchor="middle" font-family="Georgia,serif" font-size="12.5" font-weight="700" fill="#FFFFFF">QUÂN BÌNH</text>
  <text x="360" y="206" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#E6F0EA">Đời sống thực</text>
</svg>`,
  },
  {
    id: 'dia-02',
    slug: 'dia-thap-tu-phuc-hoi',
    title: 'Tháp 4 Tầng Nền Tảng Tự Phục Hồi Cơ Thể',
    caption: 'Xây vững từ đáy tháp: Giấc ngủ & Hơi thở → Bữa ăn Câu 5 → Vận động & Tâm trí → Trợ phương tham khảo.',
    pillar_slug: 'triet-ly-loi-song-4-goc-nhin',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 310" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tháp 4 tầng nền tảng tự phục hồi cơ thể">
  <rect width="720" height="310" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Tháp 4 Tầng Nền Tảng Tự Phục Hồi</text>
  <rect x="200" y="56" width="320" height="46" rx="10" fill="var(--cl-warn-bg,#FEF7EA)" stroke="var(--cl-warn,#8C5A2B)"/>
  <text x="360" y="77" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-warn,#8C5A2B)">Tầng 4 (5%): Trợ phương thảo mộc tham khảo</text>
  <text x="360" y="94" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Chỉ bổ sung khi đã vững 3 tầng nền &amp; rõ tương tác thuốc</text>
  <rect x="145" y="114" width="430" height="48" rx="10" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="360" y="136" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-leaf,#1A4731)">Tầng 3 (15%): Vận động vừa sức &amp; Thư giãn thần kinh</text>
  <text x="360" y="153" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Đi bộ 20–30 phút, nắng sáng, giảm căng thẳng kéo dài</text>
  <rect x="90" y="174" width="540" height="50" rx="10" fill="var(--cl-leaf-soft,#2D5E43)"/>
  <text x="360" y="197" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Tầng 2 (35%): Bữa ăn Câu 5 — Nhai kỹ &amp; Ấm bụng</text>
  <text x="360" y="215" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#E6F0EA">50% ngũ cốc nguyên hạt · 30% rau củ rễ · 15% đạm lành · 5% lên men</text>
  <rect x="36" y="236" width="648" height="54" rx="10" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="360" y="260" text-anchor="middle" font-family="sans-serif" font-size="13.5" font-weight="700" fill="#FFFFFF">Tầng 1 (45% — Đáy tháp): Giấc ngủ Giờ Vàng 22h–02h &amp; Hơi thở cơ hoành</text>
  <text x="360" y="279" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="#E6F0EA">Ăn tối trước 18h30 · Tắt màn hình 21h30 · Ngủ trước 22h30</text>
</svg>`,
  },
  {
    id: 'dia-03',
    slug: 'dia-ranh-gioi-co-do',
    title: 'Đèn Giao Thông An Toàn — Khi Nào Tự Chăm Sóc, Khi Nào Đi Khám Ngay',
    caption: 'Cẩm nang phân tầng 3 mức: Xanh (điều chỉnh lối sống), Vàng (hẹn khám sớm), Đỏ (cấp cứu y khoa ngay).',
    pillar_slug: 'triet-ly-loi-song-4-goc-nhin',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ 3 mức đèn giao thông an toàn YMYL">
  <rect width="720" height="270" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">3 Mức Ranh Giới An Toàn Y Khoa (Cờ Đỏ)</text>
  <rect x="28" y="58" width="208" height="186" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <circle cx="132" cy="84" r="12" fill="var(--cl-leaf,#1A4731)"/>
  <text x="132" y="114" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-leaf,#1A4731)">MỨC XANH — Chủ động</text>
  <text x="132" y="138" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Mệt nhẹ do thức khuya,</text>
  <text x="132" y="156" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">đầy bụng sau ăn nhiều</text>
  <text x="132" y="182" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">→ Điều chỉnh ăn ngủ,</text>
  <text x="132" y="199" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">theo dõi 3–7 ngày</text>
  <rect x="256" y="58" width="208" height="186" rx="12" fill="var(--cl-warn-bg,#FEF7EA)" stroke="var(--cl-warn,#8C5A2B)"/>
  <circle cx="360" cy="84" r="12" fill="var(--cl-warn,#8C5A2B)"/>
  <text x="360" y="114" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-warn,#8C5A2B)">MỨC VÀNG — Hẹn khám</text>
  <text x="360" y="138" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Triệu chứng kéo dài &gt;2 tuần,</text>
  <text x="360" y="156" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">sụt cân nhẹ, mất ngủ liên tục</text>
  <text x="360" y="182" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">→ Khám chuyên khoa,</text>
  <text x="360" y="199" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">xét nghiệm nền tảng</text>
  <rect x="484" y="58" width="208" height="186" rx="12" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-danger,#9F2B2B)"/>
  <circle cx="588" cy="84" r="12" fill="var(--cl-danger,#9F2B2B)"/>
  <text x="588" y="114" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-danger,#9F2B2B)">MỨC ĐỎ — Cấp cứu ngay</text>
  <text x="588" y="138" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Đau ngực, khó thở, yếu liệt,</text>
  <text x="588" y="156" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">nôn/tiêu ra máu, sốt cao li bì</text>
  <text x="588" y="182" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-danger,#9F2B2B)">→ Gọi cấp cứu / BV ngay</text>
  <text x="588" y="199" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-danger,#9F2B2B)">Tuyệt đối không trì hoãn</text>
</svg>`,
  },
  {
    id: 'dia-04',
    slug: 'dia-hieu-lam-thuc-duong',
    title: 'So Sánh Thực Dưỡng Cực Đoan vs Thực Dưỡng Hiện Đại',
    caption: 'Phân biệt ăn số 7 cực đoan (nguy cơ thiếu đạm, B12, suy kiệt) với Thực dưỡng hiện đại cân bằng bền vững.',
    pillar_slug: 'triet-ly-loi-song-4-goc-nhin',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="So sánh thực dưỡng cực đoan và thực dưỡng hiện đại">
  <rect width="720" height="270" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Thực Dưỡng Cực Đoan vs. Thực Dưỡng Hiện Đại</text>
  <rect x="32" y="56" width="314" height="190" rx="12" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-danger,#9F2B2B)"/>
  <text x="189" y="84" text-anchor="middle" font-family="sans-serif" font-size="13.5" font-weight="700" fill="var(--cl-danger,#9F2B2B)">Cần tránh: Ăn cực đoan (Số 7 kéo dài)</text>
  <text x="52" y="114" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• Chỉ ăn gạo lứt + muối mè nhiều tuần liền</text>
  <text x="52" y="138" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• Dễ thiếu đạm, sắt, vitamin B12, sụt cơ</text>
  <text x="52" y="162" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• Nạp quá nhiều muối gây tăng huyết áp</text>
  <text x="52" y="186" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• Coi ăn kiêng như liệu pháp thay thế thuốc</text>
  <text x="52" y="218" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-danger,#9F2B2B)">Nguy cơ suy kiệt đặc biệt ở người bệnh mạn tính</text>
  <rect x="374" y="56" width="314" height="190" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="531" y="84" text-anchor="middle" font-family="sans-serif" font-size="13.5" font-weight="700" fill="var(--cl-leaf,#1A4731)">Khuyến nghị: Thực dưỡng hiện đại</text>
  <text x="394" y="114" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• 50% ngũ cốc nguyên hạt, đa dạng hạt đậu</text>
  <text x="394" y="138" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• 30% rau củ rễ theo mùa + 15% đạm sạch</text>
  <text x="394" y="162" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• Muối mè tỷ lệ nhạt (12–15 mè : 1 muối)</text>
  <text x="394" y="186" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">• Theo dõi xét nghiệm B12, sắt &amp; cân nặng</text>
  <text x="394" y="218" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-leaf,#1A4731)">Bền vững, ngon miệng, đồng hành cùng bác sĩ</text>
</svg>`,
  },
  {
    id: 'dia-05',
    slug: 'dia-quang-pho-am-duong',
    title: 'Quang Phổ Âm – Dương Thực Phẩm Quanh Điểm Quân Bình',
    caption: 'Minh họa thang chuyển từ Cực Âm (Câu 3) qua vùng Quân Bình (Câu 5) đến Cực Dương — ưu tiên vùng giữa.',
    pillar_slug: 'thuc-duong-cau-3-cau-5',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Quang phổ Âm Dương thực phẩm quanh điểm quân bình">
  <rect width="720" height="250" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Quang Phổ Âm – Dương Thực Phẩm</text>
  <rect x="36" y="68" width="144" height="58" rx="8" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-danger,#9F2B2B)"/>
  <text x="108" y="93" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-danger,#9F2B2B)">Cực Âm (Câu 3)</text>
  <text x="108" y="112" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Đường tinh, nước đá</text>
  <rect x="190" y="68" width="108" height="58" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="244" y="93" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-ink,#1C1B18)">Âm nhẹ</text>
  <text x="244" y="112" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Rau lá, trái ít ngọt</text>
  <rect x="308" y="58" width="144" height="78" rx="10" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="380" y="88" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">QUÂN BÌNH (Câu 5)</text>
  <text x="380" y="108" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#E6F0EA">Gạo lứt, củ sen,</text>
  <text x="380" y="124" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#E6F0EA">đậu đỏ, kê, Miso</text>
  <rect x="462" y="68" width="108" height="58" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="516" y="93" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-ink,#1C1B18)">Dương nhẹ</text>
  <text x="516" y="112" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Cá nhỏ, gừng, mè</text>
  <rect x="580" y="68" width="104" height="58" rx="8" fill="var(--cl-warn-bg,#FEF7EA)" stroke="var(--cl-warn,#8C5A2B)"/>
  <text x="632" y="93" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-warn,#8C5A2B)">Cực Dương</text>
  <text x="632" y="112" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Quá mặn, thịt đỏ</text>
  <line x1="60" y1="172" x2="660" y2="172" stroke="var(--cl-border,#C8D8CE)" stroke-width="2"/>
  <circle cx="380" cy="172" r="9" fill="var(--cl-leaf,#1A4731)"/>
  <text x="380" y="206" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-ink,#1C1B18)">Mục tiêu: Giữ 80% bữa ăn hằng ngày quanh vùng Quân Bình (Câu 5)</text>
  <text x="380" y="226" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Điều chỉnh mềm theo mùa nóng/lạnh và thể trạng mỗi người</text>
</svg>`,
  },
  {
    id: 'dia-06',
    slug: 'dia-dia-com-cau-5',
    title: 'Đĩa Cơm Thực Dưỡng Hiện Đại (50 / 30 / 15 / 5)',
    caption: 'Cấu trúc đĩa ăn dễ áp dụng cho gia đình Việt: 50% ngũ cốc nguyên hạt, 30% rau củ rễ, 15% đạm lành, 5% lên men.',
    pillar_slug: 'thuc-duong-cau-3-cau-5',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Đĩa cơm thực dưỡng hiện đại 50 30 15 5">
  <rect width="720" height="270" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Đĩa Cơm Thực Dưỡng Hiện Đại (50 / 30 / 15 / 5)</text>
  <circle cx="176" cy="154" r="88" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)" stroke-width="2"/>
  <path d="M176 66 A88 88 0 0 0 176 242 Z" fill="var(--cl-badge-bg,#1A4731)"/>
  <path d="M176 66 A88 88 0 0 1 259 182 L176 154 Z" fill="var(--cl-leaf-soft,#4A6B58)"/>
  <path d="M259 182 A88 88 0 0 1 204 237 L176 154 Z" fill="var(--cl-sage-mid,#6A8B76)"/>
  <path d="M204 237 A88 88 0 0 1 176 242 L176 154 Z" fill="var(--cl-warn,#8C5A2B)"/>
  <text x="132" y="159" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="700" fill="#FFFFFF">50%</text>
  <text x="220" y="128" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">30%</text>
  <text x="218" y="198" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">15%</text>
  <rect x="308" y="64" width="376" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <circle cx="328" cy="84" r="6" fill="var(--cl-leaf,#1A4731)"/>
  <text x="344" y="88" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">50% Ngũ cốc nguyên hạt: <tspan font-weight="400" fill="var(--cl-ink-muted,#57534A)">Gạo lứt đỏ, kê, yến mạch</tspan></text>
  <rect x="308" y="112" width="376" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <circle cx="328" cy="132" r="6" fill="var(--cl-leaf-soft,#4A6B58)"/>
  <text x="344" y="136" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">30% Rau củ rễ theo mùa: <tspan font-weight="400" fill="var(--cl-ink-muted,#57534A)">Củ sen, bí đỏ, cải xanh</tspan></text>
  <rect x="308" y="160" width="376" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <circle cx="328" cy="180" r="6" fill="var(--cl-sage-mid,#6A8B76)"/>
  <text x="344" y="184" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">15% Đạm thực vật/cá nhỏ: <tspan font-weight="400" fill="var(--cl-ink-muted,#57534A)">Đậu đỏ, tàu hũ, cá cơm</tspan></text>
  <rect x="308" y="208" width="376" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <circle cx="328" cy="228" r="6" fill="var(--cl-warn,#8C5A2B)"/>
  <text x="344" y="232" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">5% Gia vị lên men: <tspan font-weight="400" fill="var(--cl-ink-muted,#57534A)">Tương Miso, Tamari, muối mè</tspan></text>
</svg>`,
  },
  {
    id: 'dia-07',
    slug: 'dia-lo-trinh-chuyen-gao-lut-4-tuan',
    title: 'Lộ Trình 4 Tuần Chuyển Đổi Sang Gạo Lứt Êm Bụng',
    caption: 'Tăng tỷ lệ gạo lứt từ 25% → 50% → 75% → 100% kèm thời gian ngâm và số lần nhai kỹ.',
    pillar_slug: 'thuc-duong-cau-3-cau-5',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Lộ trình 4 tuần chuyển đổi gạo lứt êm bụng">
  <rect width="720" height="250" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Lộ Trình 4 Tuần Làm Quen Gạo Lứt Đỏ</text>
  <line x1="88" y1="112" x2="632" y2="112" stroke="var(--cl-border,#C8D8CE)" stroke-width="3"/>
  <rect x="28" y="64" width="150" height="156" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="103" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-leaf,#1A4731)">Tuần 1</text>
  <text x="103" y="122" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="700" fill="var(--cl-ink,#1C1B18)">25%</text>
  <text x="103" y="144" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Trộn gạo trắng</text>
  <text x="103" y="168" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Ngâm 6–8 tiếng</text>
  <text x="103" y="190" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-leaf,#1A4731)">Nhai 25–30 lần</text>
  <rect x="198" y="64" width="150" height="156" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="273" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-leaf,#1A4731)">Tuần 2</text>
  <text x="273" y="122" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="700" fill="var(--cl-ink,#1C1B18)">50%</text>
  <text x="273" y="144" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Cân bằng 1:1</text>
  <text x="273" y="168" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Thêm chút muối biển</text>
  <text x="273" y="190" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-leaf,#1A4731)">Nhai 35 lần</text>
  <rect x="368" y="64" width="150" height="156" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="443" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-leaf,#1A4731)">Tuần 3</text>
  <text x="443" y="122" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="700" fill="var(--cl-ink,#1C1B18)">75%</text>
  <text x="443" y="144" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Hoặc nấu cháo nhừ</text>
  <text x="443" y="168" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Kèm canh củ sen</text>
  <text x="443" y="190" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-leaf,#1A4731)">Nhai 40 lần</text>
  <rect x="538" y="64" width="154" height="156" rx="12" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="615" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#E6F0EA">Tuần 4+</text>
  <text x="615" y="122" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#FFFFFF">80–100%</text>
  <text x="615" y="144" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#E6F0EA">Gạo lứt dẻo ngon</text>
  <text x="615" y="168" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#E6F0EA">Lắng nghe phân &amp; bụng</text>
  <text x="615" y="190" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#FFFFFF">Nhai kỹ thành sữa</text>
</svg>`,
  },
  {
    id: 'dia-08',
    slug: 'dia-co-che-nhai-ky-amylase',
    title: 'Cơ Chế Nhai Kỹ 30–50 Lần & Enzyme Amylase Tiêu Hóa',
    caption: 'Nhai kỹ giúp nước bọt phân giải tinh bột ngay tại khoang miệng, giảm tải cho dạ dày và ổn định đường huyết sau ăn.',
    pillar_slug: 'thuc-duong-cau-3-cau-5',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cơ chế nhai kỹ và enzyme amylase">
  <rect width="720" height="230" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Hành Trình Miếng Cơm Khi Nhai Kỹ (30–50 Lần)</text>
  <rect x="28" y="62" width="150" height="134" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="103" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-leaf,#1A4731)">1. Khoang miệng</text>
  <text x="103" y="114" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink,#1C1B18)">Nghiền mịn cơ học</text>
  <text x="103" y="134" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink,#1C1B18)">Tiết men Amylase</text>
  <text x="103" y="160" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Tinh bột → đường ngọt nhẹ</text>
  <text x="188" y="134" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="198" y="62" width="150" height="134" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="273" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-leaf,#1A4731)">2. Dạ dày</text>
  <text x="273" y="114" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink,#1C1B18)">Giảm gánh co bóp</text>
  <text x="273" y="134" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink,#1C1B18)">Ít dư thừa acid</text>
  <text x="273" y="160" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Êm bụng, giảm đầy hơi</text>
  <text x="358" y="134" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="368" y="62" width="150" height="134" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="443" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="var(--cl-leaf,#1A4731)">3. Ruột non</text>
  <text x="443" y="114" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink,#1C1B18)">Hấp thu chậm đều</text>
  <text x="443" y="134" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink,#1C1B18)">Đường huyết êm</text>
  <text x="443" y="160" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="var(--cl-ink-muted,#57534A)">Ít buồn ngủ đầu chiều</text>
  <text x="528" y="134" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="538" y="62" width="154" height="134" rx="12" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="615" y="88" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">4. Tín hiệu no</text>
  <text x="615" y="114" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#E6F0EA">Sau 15–20 phút</text>
  <text x="615" y="134" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#E6F0EA">Não nhận đủ tín hiệu</text>
  <text x="615" y="160" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#FFFFFF">Dừng vừa no 8 phần</text>
</svg>`,
  },
  {
    id: 'dia-09',
    slug: 'dia-thay-the-gia-vi-bep-viet',
    title: 'Bảng Chuyển Đổi Gia Vị Bếp Việt Lành Mạnh',
    caption: 'Thay thế từng bước gia vị công nghiệp bằng gia vị lên men tự nhiên và độ ngọt từ rau củ hầm.',
    pillar_slug: 'thuc-duong-cau-3-cau-5',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bảng chuyển đổi gia vị bếp Việt">
  <rect width="720" height="260" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Nâng Cấp Tủ Gia Vị Bếp Việt Trong 1 Tuần</text>
  <rect x="32" y="56" width="290" height="40" rx="8" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-border,#E5B8B8)"/>
  <text x="177" y="81" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">Đường trắng tinh luyện / Siro ngô</text>
  <text x="360" y="81" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="398" y="56" width="290" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="543" y="81" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-leaf,#1A4731)">Ngọt tự nhiên từ cà rốt, bí đỏ, mạch nha</text>
  <rect x="32" y="106" width="290" height="40" rx="8" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-border,#E5B8B8)"/>
  <text x="177" y="131" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">Bột ngọt, hạt nêm hương liệu</text>
  <text x="360" y="131" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="398" y="106" width="290" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="543" y="131" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-leaf,#1A4731)">Nước dùng nấm đông cô, phổ tai, Miso sống</text>
  <rect x="32" y="156" width="290" height="40" rx="8" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-border,#E5B8B8)"/>
  <text x="177" y="181" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">Dầu tinh luyện chiên đi chiên lại</text>
  <text x="360" y="181" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="398" y="156" width="290" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="543" y="181" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-leaf,#1A4731)">Dầu mè ép lạnh, dầu phộng nguyên chất ít nhiệt</text>
  <rect x="32" y="206" width="290" height="40" rx="8" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-border,#E5B8B8)"/>
  <text x="177" y="231" text-anchor="middle" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">Nước tương pha hóa chất, muối tinh</text>
  <text x="360" y="231" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="398" y="206" width="290" height="40" rx="8" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="543" y="231" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="var(--cl-leaf,#1A4731)">Tamari ủ tự nhiên, muối biển hầm (lượng nhạt)</text>
</svg>`,
  },
  {
    id: 'dia-10',
    slug: 'dia-dong-ho-sinh-hoc-24h',
    title: 'Đồng Hồ Sinh Học 24 Giờ: Cortisol, Melatonin & Tiêu Hóa',
    caption: 'Sắp xếp ăn tối trước 18h30, tắt ánh sáng xanh lúc 21h30 và ngủ trước 22h30 để đồng bộ hormone tự nhiên.',
    pillar_slug: 'nhip-sinh-hoc-thien-nhien',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Đồng hồ sinh học 24 giờ Cortisol và Melatonin">
  <rect width="720" height="260" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Đồng Hồ Sinh Học 24 Giờ Thuận Tự Nhiên</text>
  <line x1="52" y1="138" x2="668" y2="138" stroke="var(--cl-border,#C8D8CE)" stroke-width="3"/>
  <path d="M52 178 Q170 66 320 132 T668 178" fill="none" stroke="var(--cl-warn,#8C5A2B)" stroke-width="2.5" stroke-dasharray="5 4"/>
  <path d="M52 96 Q240 205 460 156 T668 78" fill="none" stroke="var(--cl-leaf,#1A4731)" stroke-width="2.5"/>
  <circle cx="96" cy="138" r="10" fill="var(--cl-warn,#8C5A2B)"/>
  <text x="96" y="106" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">06:00–08:00</text>
  <text x="96" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Nắng sáng &amp; nước ấm</text>
  <circle cx="272" cy="138" r="10" fill="var(--cl-leaf-soft,#4A6B58)"/>
  <text x="272" y="106" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">11:30–13:00</text>
  <text x="272" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Bữa trưa đủ dưỡng</text>
  <circle cx="448" cy="138" r="10" fill="var(--cl-warn,#8C5A2B)"/>
  <text x="448" y="106" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">17:30–18:30</text>
  <text x="448" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Ăn tối nhẹ sớm</text>
  <circle cx="624" cy="138" r="10" fill="var(--cl-leaf,#1A4731)"/>
  <text x="624" y="106" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">22:00–02:00</text>
  <text x="624" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Giờ Vàng Melatonin</text>
  <text x="200" y="232" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-warn,#8C5A2B)">--- Cortisol tỉnh táo buổi sáng</text>
  <text x="510" y="232" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-leaf,#1A4731)">━━ Melatonin phục hồi ban đêm</text>
</svg>`,
  },
  {
    id: 'dia-11',
    slug: 'dia-tho-co-hoanh-4-thi',
    title: 'Chu Trình Hít Thở Cơ Hoành 4 Thì (4s – 2s – 6s – 2s)',
    caption: 'Thở ra kéo dài 6 giây giúp kích hoạt thần kinh phó giao cảm (dây phế vị), hạ nhịp tim và xoa dịu lo âu.',
    pillar_slug: 'nhip-sinh-hoc-thien-nhien',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chu trình hít thở cơ hoành 4 thì">
  <rect width="720" height="240" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Kỹ Thuật Thở Cơ Hoành 4 Thì (10 Phút Mỗi Tối)</text>
  <rect x="34" y="64" width="144" height="122" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="106" y="96" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="var(--cl-leaf,#1A4731)">4 giây</text>
  <text x="106" y="124" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">HÍT VÀO MŨI</text>
  <text x="106" y="148" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Bụng phình êm nhẹ</text>
  <text x="190" y="128" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="202" y="64" width="144" height="122" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="274" y="96" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="var(--cl-ink,#1C1B18)">2 giây</text>
  <text x="274" y="124" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">GIỮ ÊM</text>
  <text x="274" y="148" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Thả lỏng vai &amp; hàm</text>
  <text x="358" y="128" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="370" y="64" width="144" height="122" rx="12" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="442" y="96" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="#FFFFFF">6 giây</text>
  <text x="442" y="124" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#FFFFFF">THỞ RA CHẬM</text>
  <text x="442" y="148" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#E6F0EA">Bụng xẹp sâu êm ái</text>
  <text x="526" y="128" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="538" y="64" width="148" height="122" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="612" y="96" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="var(--cl-ink,#1C1B18)">2 giây</text>
  <text x="612" y="124" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">NGHỈ TĨNH</text>
  <text x="612" y="148" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Lặp lại 8–10 vòng</text>
  <text x="360" y="216" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Nhịp thở ra dài hơn nhịp hít vào giúp hệ thần kinh chuyển sang chế độ nghỉ ngơi &amp; phục hồi</text>
</svg>`,
  },
  {
    id: 'dia-12',
    slug: 'dia-tam-nang-an-toan-vn',
    title: 'Khung Giờ Tắm Nắng An Toàn & Hấp Thu Vitamin D Tại Việt Nam',
    caption: 'Ưu tiên ánh nắng dịu buổi sáng 06:30–08:30 (15–20 phút), tránh nắng gắt UV cao 10:00–15:30.',
    pillar_slug: 'nhip-sinh-hoc-thien-nhien',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Khung giờ tắm nắng an toàn tại Việt Nam">
  <rect width="720" height="240" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Khung Giờ Tắm Nắng An Toàn Theo Mức UV</text>
  <rect x="32" y="62" width="212" height="146" rx="12" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="138" y="92" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">06:30 – 08:30 (Lý tưởng)</text>
  <text x="138" y="120" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="#E6F0EA">UV thấp–trung bình (2–4)</text>
  <text x="138" y="144" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="#E6F0EA">Đi bộ 15–20 phút</text>
  <text x="138" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#FFFFFF">Chỉnh đồng hồ sinh học</text>
  <rect x="256" y="62" width="212" height="146" rx="12" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-danger,#9F2B2B)"/>
  <text x="362" y="92" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-danger,#9F2B2B)">10:00 – 15:30 (Tránh nắng)</text>
  <text x="362" y="120" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Chỉ số UV cao–rất cao (8–11)</text>
  <text x="362" y="144" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Nguy cơ cháy nắng &amp; lão hóa da</text>
  <text x="362" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-danger,#9F2B2B)">Che chắn, kính râm, bóng mát</text>
  <rect x="480" y="62" width="208" height="146" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="584" y="92" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-warn,#8C5A2B)">16:30 – 17:30 (Dịu nhẹ)</text>
  <text x="584" y="120" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Ánh hoàng hôn ấm dịu</text>
  <text x="584" y="144" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Vận động nhẹ trước bữa tối</text>
  <text x="584" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Báo hiệu cơ thể sắp vào đêm</text>
</svg>`,
  },
  {
    id: 'dia-13',
    slug: 'dia-truc-nao-ruot-stress',
    title: 'Trục Não – Ruột & Vòng Xoắn Căng Thẳng – Viêm Nhẹ',
    caption: 'Căng thẳng kéo dài làm rối loạn nhu động ruột; ngược lại thở chậm, ngủ sâu và thực phẩm lên men giúp làm dịu trục Não – Ruột.',
    pillar_slug: 'nhip-sinh-hoc-thien-nhien',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 245" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Trục não ruột và vòng xoắn căng thẳng">
  <rect width="720" height="245" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Trục Não – Ruột (Dây Thần Kinh Phế Vị)</text>
  <rect x="44" y="68" width="214" height="128" rx="14" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="151" y="98" text-anchor="middle" font-family="Georgia,serif" font-size="15" font-weight="700" fill="var(--cl-leaf,#1A4731)">Hệ Thần Kinh Trung Ương</text>
  <text x="151" y="124" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Căng thẳng → tăng Cortisol</text>
  <text x="151" y="146" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Thở 4 thì &amp; ngủ sớm</text>
  <text x="151" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-leaf,#1A4731)">→ Kích hoạt phó giao cảm</text>
  <line x1="268" y1="112" x2="452" y2="112" stroke="var(--cl-warn,#8C5A2B)" stroke-width="2.5"/>
  <text x="360" y="102" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-warn,#8C5A2B)">Tín hiệu căng thẳng ──▶</text>
  <line x1="268" y1="154" x2="452" y2="154" stroke="var(--cl-leaf,#1A4731)" stroke-width="2.5"/>
  <text x="360" y="174" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-leaf,#1A4731)">◀── Lợi khuẩn &amp; Serotonin ruột</text>
  <rect x="462" y="68" width="214" height="128" rx="14" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="569" y="98" text-anchor="middle" font-family="Georgia,serif" font-size="15" font-weight="700" fill="var(--cl-leaf,#1A4731)">Hệ Tiêu Hóa &amp; Vi Sinh</text>
  <text x="569" y="124" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Stress → co thắt, đầy hơi</text>
  <text x="569" y="146" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Chất xơ Câu 5 &amp; Miso sống</text>
  <text x="569" y="168" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-leaf,#1A4731)">→ Êm bụng &amp; dịu tinh thần</text>
  <text x="360" y="224" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Cắt vòng xoắn: Ăn chậm không nhìn điện thoại + thở 5 phút trước ăn</text>
</svg>`,
  },
  {
    id: 'dia-14',
    slug: 'dia-so-do-tieu-hoa-trao-nguoc',
    title: 'Cơ Chế Trào Ngược Dạ Dày & 5 Điều Chỉnh Lối Sống Hằng Ngày',
    caption: 'Khoảng nghỉ 3 tiếng sau bữa tối, kê cao đầu giường nhẹ 15–20° và nhai kỹ giúp giảm áp lực lên cơ thắt thực quản dưới.',
    pillar_slug: 'cham-soc-theo-he-co-quan',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cơ chế trào ngược và 5 điều chỉnh lối sống">
  <rect width="720" height="250" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">5 Điểm Tựa Lối Sống Cho Người Hay Đầy Bụng &amp; Trào Ngược</text>
  <rect x="32" y="58" width="212" height="164" rx="12" fill="var(--cl-warn-bg,#FEF7EA)" stroke="var(--cl-warn,#8C5A2B)"/>
  <text x="138" y="86" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-warn,#8C5A2B)">Tác nhân dễ gây trào ngược</text>
  <text x="48" y="114" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">• Ăn quá no rồi nằm ngay</text>
  <text x="48" y="138" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">• Cà phê đói, đồ chiên cay</text>
  <text x="48" y="162" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">• Ăn nhanh nuốt vội, nhiều hơi</text>
  <text x="48" y="186" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">• Căng thẳng kéo dài buổi tối</text>
  <rect x="262" y="58" width="426" height="164" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="475" y="86" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-leaf,#1A4731)">5 Thay Đổi Nhỏ Thực Hành Ngay</text>
  <text x="282" y="114" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">1. Kết thúc bữa tối trước giờ ngủ tối thiểu 3 tiếng</text>
  <text x="282" y="138" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">2. Chia khẩu phần vừa đủ (no 8 phần), nhai kỹ 30+ lần</text>
  <text x="282" y="162" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">3. Đi bộ chậm 10–15 phút sau bữa ăn, không nằm gập bụng</text>
  <text x="282" y="186" font-family="sans-serif" font-size="12" fill="var(--cl-ink,#1C1B18)">4. Kê cao thân trên nhẹ (15–20°) &amp; ưu tiên nằm nghiêng trái</text>
  <text x="282" y="210" font-family="sans-serif" font-size="11" fill="var(--cl-danger,#9F2B2B)">5. Cờ đỏ: Nuốt nghẹn, sụt cân, đau ngực → đi khám chuyên khoa ngay</text>
</svg>`,
  },
  {
    id: 'dia-15',
    slug: 'dia-duong-huyet-an-theo-thu-tu',
    title: 'Thứ Tự Ăn 3 Bước Giúp Đường Huyết Sau Ăn Ổn Định Hơn',
    caption: 'Ăn chất xơ (rau củ) → Đạm & chất béo lành → Tinh bột nguyên hạt sau cùng giúp làm phẳng đỉnh đường huyết sau bữa.',
    pillar_slug: 'cham-soc-theo-he-co-quan',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Thứ tự ăn 3 bước ổn định đường huyết sau ăn">
  <rect width="720" height="250" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Thứ Tự Ăn 3 Bước Làm Êm Nhịp Đường Huyết</text>
  <rect x="32" y="60" width="204" height="122" rx="12" fill="var(--cl-badge-bg,#1A4731)"/>
  <text x="134" y="88" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="#FFFFFF">BƯỚC 1: Rau củ chất xơ</text>
  <text x="134" y="116" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="#E6F0EA">Canh rau, rau luộc, củ sen</text>
  <text x="134" y="140" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#FFFFFF">Tạo lớp lưới chất xơ</text>
  <text x="134" y="160" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#E6F0EA">làm chậm hấp thu đường</text>
  <text x="247" y="126" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="258" y="60" width="204" height="122" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="360" y="88" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-leaf,#1A4731)">BƯỚC 2: Đạm &amp; chất béo tốt</text>
  <text x="360" y="116" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Đậu hũ, cá nhỏ, hạt mè</text>
  <text x="360" y="140" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Giữ no lâu, hạn chế</text>
  <text x="360" y="160" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">tăng đường đột ngột</text>
  <text x="473" y="126" text-anchor="middle" font-family="sans-serif" font-size="18" fill="var(--cl-leaf,#1A4731)">→</text>
  <rect x="484" y="60" width="204" height="122" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-border,#D8D1C2)"/>
  <text x="586" y="88" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="700" fill="var(--cl-ink,#1C1B18)">BƯỚC 3: Tinh bột nguyên hạt</text>
  <text x="586" y="116" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Cơm gạo lứt nhai thật kỹ</text>
  <text x="586" y="140" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Kết hợp đi bộ 10–15 phút</text>
  <text x="586" y="160" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">ngay sau bữa ăn</text>
  <text x="360" y="218" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink-muted,#57534A)">Lưu ý YMYL: Người đang dùng thuốc tiểu đường luôn theo dõi đường huyết &amp; giữ đơn bác sĩ</text>
</svg>`,
  },
  {
    id: 'dia-16',
    slug: 'dia-giam-muoi-bao-ve-tim-than',
    title: 'Nguồn Natri Ẩn & Chiến Lược Giảm Muối Bảo Vệ Tim – Thận',
    caption: 'Khuyến nghị WHO dưới 5g muối/ngày (~2.000mg Natri): giảm nước chấm mặn, đồ hộp và dùng vị ngọt tự nhiên từ rau củ.',
    pillar_slug: 'cham-soc-theo-he-co-quan',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chiến lược giảm muối bảo vệ tim mạch và thận">
  <rect width="720" height="250" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">Ngưỡng Muối An Toàn (&lt; 5g/Ngày) Cho Tim Mạch &amp; Thận</text>
  <rect x="32" y="60" width="314" height="162" rx="12" fill="var(--cl-warn-bg,#FEF7EA)" stroke="var(--cl-warn,#8C5A2B)"/>
  <text x="189" y="88" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-warn,#8C5A2B)">4 Nguồn Natri Ẩn Dễ Quá Liều</text>
  <text x="50" y="116" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">1. Bát nước chấm đậm + chan nước kho</text>
  <text x="50" y="140" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">2. Mì gói, giò chả, dưa cà muối quá mặn</text>
  <text x="50" y="164" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">3. Muối mè pha mặn (tỷ lệ &lt; 10:1)</text>
  <text x="50" y="188" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">4. Tương Miso / Tamari nêm quá tay</text>
  <rect x="374" y="60" width="314" height="162" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="531" y="88" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-leaf,#1A4731)">4 Cách Nấu Ngon Mà Vẫn Nhạt Muối</text>
  <text x="392" y="116" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">1. Chấm chạm nhẹ, pha loãng với chanh/tỏi</text>
  <text x="392" y="140" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">2. Tăng hương thơm bằng gừng, sả, rau thơm</text>
  <text x="392" y="164" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">3. Lấy vị ngọt từ hầm củ cải, cà rốt, nấm</text>
  <text x="392" y="188" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">4. Đo huyết áp định kỳ &amp; uống nước ấm rải đều</text>
</svg>`,
  },
  {
    id: 'dia-17',
    slug: 'dia-thang-an-toan-duoc-thao',
    title: 'Thang Phân Loại 3 Mức An Toàn Dược Thảo Úc (TGA)',
    caption: 'Phân tách rạch ròi 3 cấp độ: Low (thông dụng), Moderate Caution (cần rà tương tác thuốc) và High Toxicity Risk (khóa CTA).',
    pillar_slug: 'duoc-thao-uc-va-an-toan',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 265" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Thang phân loại 3 mức an toàn dược thảo Úc">
  <rect width="720" height="265" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-leaf,#1A4731)">3 Cấp Độ An Toàn Thư Viện Dược Thảo Úc</text>
  <rect x="28" y="58" width="208" height="182" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-leaf,#1A4731)"/>
  <text x="132" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-leaf,#1A4731)">LOW (An toàn chuẩn)</text>
  <text x="132" y="114" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Hồ sơ an toàn dài hạn,</text>
  <text x="132" y="134" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">đúng liều nhãn TGA Úc</text>
  <text x="132" y="166" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">VD: Kẽm, hỗ trợ tiêu hóa,</text>
  <text x="132" y="184" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">nghệ chuẩn hóa liều vừa</text>
  <text x="132" y="218" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-leaf,#1A4731)">Hiển thị CTA tham khảo</text>
  <rect x="256" y="58" width="208" height="182" rx="12" fill="var(--cl-warn-bg,#FEF7EA)" stroke="var(--cl-warn,#8C5A2B)"/>
  <text x="360" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-warn,#8C5A2B)">MODERATE CAUTION</text>
  <text x="360" y="114" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Có thể tương tác thuốc tây</text>
  <text x="360" y="134" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">(chống đông, huyết áp, gan)</text>
  <text x="360" y="166" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">VD: Nhóm tim mạch, mật,</text>
  <text x="360" y="184" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">nhóm ảnh hưởng đường huyết</text>
  <text x="360" y="218" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-warn,#8C5A2B)">Bắt buộc hỏi bác sĩ trước</text>
  <rect x="484" y="58" width="208" height="182" rx="12" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-danger,#9F2B2B)"/>
  <text x="588" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-danger,#9F2B2B)">HIGH TOXICITY RISK</text>
  <text x="588" y="114" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Nguy cơ ngộ độc cấp tính</text>
  <text x="588" y="134" text-anchor="middle" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">hoặc cấm lưu hành y khoa</text>
  <text x="588" y="166" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-danger,#9F2B2B)">VD: Hạt mơ đắng Úc</text>
  <text x="588" y="184" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--cl-danger,#9F2B2B)">(Amygdalin → Cyanide)</text>
  <text x="588" y="218" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-danger,#9F2B2B)">KHÓA TUYỆT ĐỐI CTA MUA</text>
</svg>`,
  },
  {
    id: 'dia-18',
    slug: 'dia-canh-bao-tuong-tac-doc-tinh',
    title: 'Cảnh Báo Tương Tác Dược Thảo – Thuốc Tây & Độc Tính Amygdalin',
    caption: 'Minh họa 4 nhóm thuốc nhạy cảm tương tác và cơ chế cảnh báo ngộ độc Cyanide khi dùng hạt mơ đắng tự phát.',
    pillar_slug: 'duoc-thao-uc-va-an-toan',
    updated_at: '2026-12-22T08:00:00Z',
    svg_content: `<svg viewBox="0 0 720 265" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cảnh báo tương tác dược thảo và độc tính Amygdalin">
  <rect width="720" height="265" rx="16" fill="var(--cl-cream,#FAF8F5)" stroke="var(--cl-border,#E2DDD2)"/>
  <text x="360" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="var(--cl-danger,#9F2B2B)">Ranh Giới An Toàn: Tương Tác Thuốc &amp; Độc Tính Cao</text>
  <rect x="32" y="58" width="318" height="182" rx="12" fill="var(--cl-surface,#FFFFFF)" stroke="var(--cl-warn,#8C5A2B)"/>
  <text x="191" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-warn,#8C5A2B)">4 Nhóm Thuốc Cần Rà Tương Tác</text>
  <text x="50" y="114" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">1. Thuốc chống đông máu (Warfarin, Aspirin)</text>
  <text x="50" y="138" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">2. Thuốc hạ đường huyết &amp; Insulin</text>
  <text x="50" y="162" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">3. Thuốc huyết áp &amp; nhịp tim</text>
  <text x="50" y="186" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">4. Phác đồ hóa trị / ức chế miễn dịch</text>
  <text x="50" y="218" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-leaf,#1A4731)">→ Luôn mang nhãn thành phần hỏi bác sĩ kê đơn</text>
  <rect x="370" y="58" width="318" height="182" rx="12" fill="var(--cl-danger-bg,#FDF4F4)" stroke="var(--cl-danger,#9F2B2B)"/>
  <text x="529" y="86" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="var(--cl-danger,#9F2B2B)">Cảnh Báo Đặc Biệt: Hạt Mơ Đắng</text>
  <text x="388" y="116" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Amygdalin (gọi nhầm là "B17")</text>
  <text x="388" y="140" font-family="sans-serif" font-size="11.5" font-weight="700" fill="var(--cl-danger,#9F2B2B)">↓ Phân giải tại đường ruột</text>
  <text x="388" y="164" font-family="sans-serif" font-size="11.5" fill="var(--cl-ink,#1C1B18)">Hydrogen Cyanide (độc tính tế bào cấp)</text>
  <text x="388" y="190" font-family="sans-serif" font-size="11" fill="var(--cl-ink-muted,#57534A)">Chưa có bằng chứng lâm sàng chữa bệnh</text>
  <text x="388" y="218" font-family="sans-serif" font-size="11" font-weight="700" fill="var(--cl-danger,#9F2B2B)">chualanh.net khóa mọi nút mua cho nhóm này</text>
</svg>`,
  },
];
