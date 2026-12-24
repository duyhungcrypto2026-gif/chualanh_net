import React from 'react';
import { ArrowLeft, CheckCircle2, FileCheck2, Lock, Mail, ShieldCheck } from 'lucide-react';
import type {
  AustralianHerb,
  FoodItem,
  FunnelCtaMapping,
  HealingProtocol,
  HealthCondition,
} from '../../shared/types';
import { resolveSafeHerbCtaSlug, YMYL_GLOBAL_DISCLAIMER } from '../../shared/ymyl';
import {
  EditorialImage,
  FunnelCtaBox,
  ToxicityAlertCard,
  YmylDisclaimerBanner,
} from '../components/CoreEditorialBlocks';
import { ThreePillarPathway } from '../components/ThreePillarPathway';
import { EvidenceBadge, TrustPromiseBlock } from '../components/TrustSignals';

export type TrustRoutePath =
  | '/gioi-thieu'
  | '/quy-trinh-bien-tap'
  | '/chinh-sach-rieng-tu'
  | '/mien-tru-trach-nhiem'
  | '/lien-he';

export function TrustPageView({
  routePath,
  onNavigate,
}: {
  routePath: TrustRoutePath;
  onNavigate: (path: string) => void;
}) {
  const configs: Record<
    TrustRoutePath,
    {
      kicker: string;
      title: string;
      lead: string;
      icon: React.ComponentType<{ className?: string }>;
      sections: Array<{ heading: string; paragraphs: string[] }>;
    }
  > = {
    '/gioi-thieu': {
      kicker: 'Giới thiệu xuất bản độc lập',
      title: 'Ban Biên Tập chualanh.net',
      lead: 'Nền tảng tri thức giáo dục lối sống thuận tự nhiên, thực dưỡng hiện đại và tra cứu an toàn dược thảo Úc dành cho gia đình Việt.',
      icon: ShieldCheck,
      sections: [
        {
          heading: 'Sứ mệnh biên tập',
          paragraphs: [
            'chualanh.net ra đời với mục tiêu hệ thống hóa tri thức ăn lành – ngủ đủ – thở đều – sống quân bình bằng ngôn ngữ tiếng Việt sáng rõ, dễ thực hành từng bước nhỏ mỗi ngày trên điện thoại.',
            'Toàn bộ chuyên mục, từ bảng tra cứu thực phẩm Câu 3 & Câu 5 đến phác đồ 7 bước quân bình và hồ sơ dược thảo Úc, đều do Ban Biên Tập chualanh.net tự biên soạn, đối chiếu và chịu trách nhiệm nội dung.',
          ],
        },
        {
          heading: 'Nguyên tắc độc lập thương hiệu & YMYL',
          paragraphs: [
            'chualanh.net vận hành như một thư viện tri thức độc lập, không gắn tên cá nhân bên ngoài và không sử dụng lời hứa thổi phồng hay tuyên bố chữa khỏi bệnh 100%.',
            'Mọi liên kết gợi ý tham khảo sản phẩm đi qua hệ thống điều hướng /go/ đều được gắn nhãn tiết lộ thương mại minh bạch và bị khóa cứng hoàn toàn ở nhóm thảo mộc có độc tính cao.',
          ],
        },
      ],
    },
    '/quy-trinh-bien-tap': {
      kicker: 'Tiêu chuẩn chất lượng nội dung sức khỏe (YMYL)',
      title: 'Quy trình Biên tập & Kiểm duyệt 6 Bước',
      lead: 'Cách Ban Biên Tập chualanh.net đối chiếu tri thức, kiểm tra ranh giới an toàn y khoa và cập nhật định kỳ mọi bài viết.',
      icon: FileCheck2,
      sections: [
        {
          heading: '1. Chuẩn hóa nguồn tri thức gốc (Grounded Knowledge Units)',
          paragraphs: [
            'Mỗi bài viết chuyên đề chỉ được xây dựng từ kho Đơn vị Tri thức nội bộ đã rà soát, bảng thực phẩm Câu 3/Câu 5 và hồ sơ cảnh báo dược thảo. Hệ thống hiển thị mã nguồn nội bộ để dễ kiểm tra và hiệu đính.',
          ],
        },
        {
          heading: '2. Bộ lọc an toàn YMYL tự động & biên tập viên duyệt tay',
          paragraphs: [
            'Mọi bản thảo đều đi qua bộ kiểm duyệt từ khóa cấm (chặn cụm từ như "chữa khỏi 100%", "thay thế thuốc bác sĩ", "trị dứt điểm ung thư"). Không có bài viết nào được tự động xuất bản khi chưa có xác nhận của biên tập viên.',
          ],
        },
        {
          heading: '3. Rà soát định kỳ & tách biệt hoàn toàn với liên kết thương mại',
          paragraphs: [
            'Mỗi trang hồ sơ thực phẩm, dược thảo, phác đồ và bài viết đều hiển thị ngày rà soát lần cuối. Nhóm dược thảo có cảnh báo độc tính cao (high_toxicity_risk) bị khóa nút mua hàng ở cả tầng cơ sở dữ liệu lẫn giao diện.',
          ],
        },
      ],
    },
    '/chinh-sach-rieng-tu': {
      kicker: 'Quyền riêng tư tối thiểu dữ liệu',
      title: 'Chính sách Riêng tư & Dữ liệu Thiết bị',
      lead: 'chualanh.net thiết kế theo nguyên tắc ưu tiên quyền riêng tư: bạn không cần tạo tài khoản để đọc tài liệu hay theo dõi thói quen.',
      icon: Lock,
      sections: [
        {
          heading: 'Dữ liệu thói quen lưu cục bộ trên thiết bị của bạn',
          paragraphs: [
            'Tiến độ Checklist 7 bước quân bình và kết quả Trắc nghiệm Âm – Dương 30 giây được lưu trực tiếp trong trình duyệt cá nhân (localStorage) và không tự động gửi về máy chủ.',
            'Bạn có thể tự xuất (Export) hoặc nhập (Import) bản sao lưu JSON trên trang Phác đồ bất cứ lúc nào khi muốn chuyển thiết bị.',
          ],
        },
        {
          heading: 'Thống kê lượt chuyển hướng ẩn danh',
          paragraphs: [
            'Khi người đọc chủ động bấm vào liên kết gợi ý /go/..., hệ thống chỉ ghi nhận mã CTA, nhóm thiết bị (di động/máy tính) và đường dẫn trang giới thiệu (không lưu truy vấn cá nhân hay địa chỉ IP). Bản ghi cũ hơn 180 ngày được dọn dẹp tự động.',
          ],
        },
        {
          heading: 'Quảng cáo Google AdSense & quản lý cookie bên thứ ba',
          paragraphs: [
            'Để duy trì chi phí vận hành thư viện miễn phí, chualanh.net có thể hiển thị quảng cáo tự động thông qua Google AdSense trên các trang nội dung công khai. Google và các đối tác quảng cáo có thể sử dụng cookie để phân phối quảng cáo phù hợp dựa trên lịch sử truy cập của bạn.',
            'Bạn luôn có thể tắt cá nhân hóa quảng cáo tại phần Cài đặt Quảng cáo của Google (adssettings.google.com) hoặc quản lý cookie trực tiếp trong trình duyệt. Quảng cáo không được hiển thị trên trang quản trị (/admin) và các khung nhúng (/embed).',
          ],
        },
      ],
    },
    '/mien-tru-trach-nhiem': {
      kicker: 'Ranh giới giáo dục & Minh bạch liên kết',
      title: 'Miễn trừ Trách nhiệm Y khoa (YMYL) & Tiết lộ Thương mại',
      lead: YMYL_GLOBAL_DISCLAIMER,
      icon: ShieldCheck,
      sections: [
        {
          heading: 'Ranh giới giáo dục lối sống',
          paragraphs: [
            'Các bài viết, phân loại thực phẩm Câu 3/Câu 5, phác đồ thói quen và hồ sơ dược thảo Úc trên chualanh.net chỉ nhằm mục đích tham khảo giáo dục về lối sống thuận tự nhiên.',
            'Thông tin tại đây không cấu thành tư vấn y khoa, chẩn đoán lâm sàng hay phác đồ điều trị. Người có bệnh lý nền, phụ nữ mang thai hoặc đang dùng thuốc kê đơn luôn cần trao đổi trực tiếp với bác sĩ chuyên khoa.',
          ],
        },
        {
          heading: 'Tiết lộ mối quan hệ thương mại',
          paragraphs: [
            'Một số bài viết hoặc hồ sơ sản phẩm an toàn có thể chứa liên kết giới thiệu sang trang mua sắm đối tác/phân phối thông qua đường dẫn /go/.... chualanh.net có thể nhận doanh thu duy trì nền tảng khi bạn thực hiện giao dịch, nhưng điều này không làm thay đổi nhận định biên tập hay cảnh báo an toàn.',
            'Tuyệt đối không gắn liên kết thương mại hoặc giá bán đối với các mục có cảnh báo độc tính cao như Hạt mơ đắng Úc chứa Amygdalin.',
          ],
        },
      ],
    },
    '/lien-he': {
      kicker: 'Tiếp nhận hiệu đính & Phản hồi YMYL',
      title: 'Liên hệ Ban Biên Tập chualanh.net',
      lead: 'Chúng tôi trân trọng mọi góp ý hiệu đính học thuật, báo cáo lỗi hiển thị hoặc đề xuất bổ sung thực phẩm, thảo mộc vào thư viện tra cứu.',
      icon: Mail,
      sections: [
        {
          heading: 'Kênh tiếp nhận chính thức',
          paragraphs: [
            'Email Ban Biên Tập & Hiệu đính YMYL: bientap@chualanh.net',
            'Thời gian phản hồi dự kiến: trong vòng 2–3 ngày làm việc đối với yêu cầu hiệu đính nội dung và trong vòng 24 giờ đối với phản hồi liên quan tới cảnh báo an toàn sức khỏe.',
          ],
        },
        {
          heading: 'Thông tin nên đính kèm khi góp ý',
          paragraphs: [
            'Vui lòng ghi rõ đường dẫn trang cần hiệu đính, đoạn nội dung liên quan và tài liệu tham khảo (nếu có) để Ban Biên Tập đối chiếu và cập nhật ngày rà soát mới nhất.',
          ],
        },
      ],
    },
  };

  const page = configs[routePath];
  const Icon = page.icon;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#536058] hover:text-[#1E4D3B] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Quay lại Trang chủ</span>
      </button>

      <header className="space-y-4 border-b border-[#DCE2D7] pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1E4D3B]">
          <Icon className="w-4 h-4" aria-hidden="true" />
          <span>{page.kicker}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-[#1D241F]">
          {page.title}
        </h1>
        <p className="text-base sm:text-lg leading-relaxed text-[#536058]">{page.lead}</p>
        <p className="text-xs text-[#536058]">
          Ban Biên Tập chualanh.net · Rà soát lần cuối: 2026-12-20
        </p>
      </header>

      <div className="space-y-8">
        {page.sections.map((sec, idx) => (
          <section key={idx} className="space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-[#1D241F]">{sec.heading}</h2>
            {sec.paragraphs.map((p, pi) => (
              <p key={pi} className="text-base leading-[1.82] text-[#1D241F]">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      {routePath === '/gioi-thieu' && <TrustPromiseBlock variant="editorial" />}

      <YmylDisclaimerBanner />
    </article>
  );
}

export function NotFoundPage({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate: (path: string) => void;
}) {
  return (
    <section
      aria-label="Không tìm thấy trang"
      className="max-w-2xl mx-auto px-4 sm:px-6 pt-16 pb-12 text-center space-y-6"
    >
      <p className="text-xs font-semibold text-[#536058]">Mã lỗi 404</p>
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F]">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="text-base leading-relaxed text-[#536058]">
        Đường dẫn <code className="text-[#1D241F] bg-[#ECEFE9] px-2 py-0.5 rounded-lg">{pathname}</code>{' '}
        không tồn tại hoặc đã được chuyển vị trí trong thư viện chualanh.net.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] transition-colors"
        >
          Về Trang chủ
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/thuc-pham')}
          className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#DCE2D7] bg-[#FCFDFB] text-sm font-semibold text-[#1D241F] hover:border-[#1E4D3B] transition-colors"
        >
          Tra cứu Thực phẩm
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/duoc-thao-uc')}
          className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#DCE2D7] bg-[#FCFDFB] text-sm font-semibold text-[#1D241F] hover:border-[#1E4D3B] transition-colors"
        >
          Hồ sơ Dược thảo Úc
        </button>
      </div>
    </section>
  );
}

export function FoodDetailPage({
  slug,
  foods,
  ctas,
  onNavigate,
}: {
  slug: string;
  foods: FoodItem[];
  ctas: FunnelCtaMapping[];
  onNavigate: (path: string) => void;
}) {
  const food = foods.find((f) => f.slug === slug);
  if (!food) return <NotFoundPage pathname={`/thuc-pham/${slug}`} onNavigate={onNavigate} />;

  const matchedCta =
    food.classification !== 'avoid_q3' && food.cta_slug
      ? ctas.find((c) => c.cta_slug === food.cta_slug) || null
      : null;

  const classLabel =
    food.classification === 'prefer_q5'
      ? 'Nhóm Câu 5 — Nên ưu tiên'
      : food.classification === 'avoid_q3'
      ? 'Nhóm Câu 3 — Nên tạm tránh'
      : 'Nhóm dùng có điều kiện';

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/thuc-pham')}
        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#536058] hover:text-[#1E4D3B]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Quay lại bảng Thực phẩm Câu 3 &amp; Câu 5</span>
      </button>

      <header className="space-y-3 border-b border-[#DCE2D7] pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#536058]">
          <span className="font-semibold text-[#1E4D3B]">{classLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{food.food_group}</span>
          <span aria-hidden="true">·</span>
          <span>Rà soát lần cuối: {(food.updated_at || '2026-12-20').slice(0, 10)}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F]">{food.name}</h1>
        <div>
          <EvidenceBadge kind="food" classification={food.classification} />
        </div>
        <p className="text-base sm:text-lg leading-relaxed text-[#536058]">{food.summary}</p>
      </header>

      {food.image_url && (
        <div className="rounded-3xl overflow-hidden border border-[#DCE2D7]">
          <EditorialImage src={food.image_url} alt={food.name} aspectClass="aspect-[16/9]" />
        </div>
      )}

      <section className="sanctuary-card rounded-2xl p-6 space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#1D241F]">Gợi ý chế biến &amp; sử dụng</h2>
        <p className="text-base leading-relaxed text-[#1D241F]">{food.cooking_tip}</p>
        {food.caution_note && (
          <div className="pt-4 border-t border-[#DCE2D7] text-sm text-[#536058]">
            <strong className="font-semibold text-[#1D241F]">Lưu ý thể trạng: </strong>
            {food.caution_note}
          </div>
        )}
      </section>

      {food.classification !== 'avoid_q3' && (
        <FunnelCtaBox cta={matchedCta} fallbackSlug={food.cta_slug} />
      )}
      <YmylDisclaimerBanner />
    </article>
  );
}

export function HerbDetailPage({
  slug,
  herbs,
  ctas,
  onNavigate,
}: {
  slug: string;
  herbs: AustralianHerb[];
  ctas: FunnelCtaMapping[];
  onNavigate: (path: string) => void;
}) {
  const herb = herbs.find((h) => h.slug === slug);
  if (!herb) return <NotFoundPage pathname={`/duoc-thao-uc/${slug}`} onNavigate={onNavigate} />;

  const safeCtaSlug = resolveSafeHerbCtaSlug(herb);
  const matchedCta = safeCtaSlug ? ctas.find((c) => c.cta_slug === safeCtaSlug) || null : null;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/duoc-thao-uc')}
        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#536058] hover:text-[#1E4D3B]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Quay lại Hồ sơ Dược thảo Úc</span>
      </button>

      <header className="space-y-3 border-b border-[#DCE2D7] pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#536058]">
          <span className="font-semibold text-[#1E4D3B]">{herb.organ_system}</span>
          <span aria-hidden="true">·</span>
          <span>{herb.english_name}</span>
          <span aria-hidden="true">·</span>
          <span>Rà soát lần cuối: {(herb.updated_at || '2026-12-20').slice(0, 10)}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F]">{herb.name}</h1>
        <div>
          <EvidenceBadge kind="herb" riskLevel={herb.risk_level} />
        </div>
        <p className="text-base sm:text-lg leading-relaxed text-[#536058]">{herb.summary}</p>
      </header>

      {herb.risk_level === 'high_toxicity_risk' && (
        <ToxicityAlertCard herbName={herb.name} warningText={herb.safety_warning} />
      )}

      {herb.image_url && (
        <div className="rounded-3xl overflow-hidden border border-[#DCE2D7]">
          <EditorialImage src={herb.image_url} alt={herb.name} aspectClass="aspect-[16/9]" />
        </div>
      )}

      <section className="sanctuary-card rounded-2xl p-6 space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#1D241F]">Hướng dẫn tham khảo &amp; Ranh giới an toàn</h2>
        <p className="text-base leading-relaxed text-[#1D241F]">{herb.usage_guide}</p>
        {herb.risk_level !== 'high_toxicity_risk' && (
          <p className="pt-4 border-t border-[#DCE2D7] text-sm text-[#536058]">
            <strong className="font-semibold text-[#1D241F]">Cảnh báo tương tác: </strong>
            {herb.safety_warning}
          </p>
        )}
      </section>

      {safeCtaSlug && <FunnelCtaBox cta={matchedCta} fallbackSlug={safeCtaSlug} />}
      <YmylDisclaimerBanner />
    </article>
  );
}

export function ProtocolDetailPage({
  slug,
  protocols,
  onNavigate,
}: {
  slug: string;
  protocols: HealingProtocol[];
  onNavigate: (path: string) => void;
}) {
  const protocol = protocols.find((p) => p.slug === slug);
  if (!protocol) return <NotFoundPage pathname={`/phac-do/${slug}`} onNavigate={onNavigate} />;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/phac-do')}
        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#536058] hover:text-[#1E4D3B]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Mở Checklist 7 bước thực hành</span>
      </button>

      <header className="space-y-3 border-b border-[#DCE2D7] pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#536058]">
          <span className="font-semibold text-[#1E4D3B]">{protocol.category}</span>
          <span aria-hidden="true">·</span>
          <span>Lộ trình {protocol.duration_days} ngày</span>
          <span aria-hidden="true">·</span>
          <span>Rà soát lần cuối: {(protocol.updated_at || '2026-12-20').slice(0, 10)}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F]">
          {protocol.title}
        </h1>
        <p className="text-base sm:text-lg leading-relaxed text-[#536058]">{protocol.geo_direct_answer}</p>
      </header>

      <ol className="space-y-4">
        {protocol.steps.map((step) => (
          <li
            key={step.id}
            className="sanctuary-card rounded-2xl p-5 flex items-start gap-4"
          >
            <CheckCircle2 className="w-5 h-5 text-[#1E4D3B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-semibold text-[#1D241F]">
                  Bước {step.step_number}: {step.title}
                </h2>
                {step.time_window && (
                  <span className="text-xs text-[#536058]">({step.time_window})</span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-[#536058]">{step.action_detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <YmylDisclaimerBanner />
    </article>
  );
}

export function ConditionDetailPage({
  slug,
  conditions,
  foods = [],
  herbs = [],
  ctas,
  onNavigate,
}: {
  slug: string;
  conditions: HealthCondition[];
  foods?: FoodItem[];
  herbs?: AustralianHerb[];
  ctas: FunnelCtaMapping[];
  onNavigate: (path: string) => void;
}) {
  const condition = conditions.find((c) => c.slug === slug);
  if (!condition) return <NotFoundPage pathname={`/benh-ly/${slug}`} onNavigate={onNavigate} />;

  const matchedCta = condition.cta_slug
    ? ctas.find((c) => c.cta_slug === condition.cta_slug) || null
    : null;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/phac-do')}
        className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-medium text-[#536058] hover:text-[#1E4D3B]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Quay lại Phác đồ &amp; Hồ sơ Lối sống</span>
      </button>

      <header className="space-y-3 border-b border-[#DCE2D7] pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#536058]">
          <span className="font-semibold text-[#1E4D3B]">{condition.organ_system}</span>
          <span aria-hidden="true">·</span>
          <span>Rà soát lần cuối: {(condition.updated_at || '2026-12-20').slice(0, 10)}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1D241F]">
          {condition.name}
        </h1>
        <p className="text-base sm:text-lg leading-relaxed text-[#536058]">{condition.summary}</p>
      </header>

      <section className="bg-[#ECEFE9] border border-[#DCE2D7] rounded-2xl p-6 space-y-2">
        <p className="text-xs font-semibold text-[#1E4D3B]">Tóm tắt trọng tâm (Answer-First)</p>
        <p className="text-base leading-relaxed text-[#1D241F]">{condition.geo_direct_answer}</p>
      </section>

      <ThreePillarPathway
        title="Phối hợp 3 trụ cột hỗ trợ lối sống"
        subtitle="Kết hợp bữa ăn Câu 5, nhịp sinh học thuận tự nhiên và trợ phương thảo mộc an toàn (song hành theo dõi cùng bác sĩ chuyên khoa)."
        foods={foods}
        herbs={herbs}
        circadianHabit="Ăn tối nhẹ trước 18:30 & Ngủ khung giờ vàng 22:00–02:00"
        circadianDetail={condition.lifestyle_focus}
        onNavigate={onNavigate}
      />

      <section className="sanctuary-card rounded-2xl p-6 space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#1D241F]">Trọng tâm điều chỉnh lối sống</h2>
        <p className="text-base leading-relaxed text-[#1D241F]">{condition.lifestyle_focus}</p>
        <p className="pt-4 border-t border-[#DCE2D7] text-sm text-[#536058]">
          <strong className="font-semibold text-[#1D241F]">Ranh giới y khoa: </strong>
          {condition.medical_disclaimer}
        </p>
      </section>

      <FunnelCtaBox cta={matchedCta} fallbackSlug={condition.cta_slug} />
      <YmylDisclaimerBanner />
    </article>
  );
}
