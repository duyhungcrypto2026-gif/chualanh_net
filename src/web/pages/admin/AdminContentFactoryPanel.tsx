import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  apiClient,
  ApiUnauthorizedError,
  type ContentFactoryStatusResponse,
} from '../../services/api';

const PILLAR_OPTIONS = [
  { slug: 'chua-lanh-tu-nhien', label: 'Triết lý & Lối sống' },
  { slug: 'thuc-duong-hien-dai', label: 'Thực dưỡng Hiện đại' },
  { slug: 'thuc-pham-quan-binh', label: 'Thực phẩm Quân bình' },
  { slug: 'loi-song-sinh-hoc', label: 'Nhịp sinh học' },
  { slug: 'benh-ly-tham-khao', label: 'Bệnh lý tham khảo' },
  { slug: 'duoc-thao-uc', label: 'Dược thảo Úc & An toàn' },
];

const RISK_OPTIONS = [
  { value: 'low', label: 'Thấp (Lối sống / Thực phẩm)' },
  { value: 'moderate_ymyl', label: 'Trung bình YMYL (Cần 2 banner YMYL)' },
  { value: 'high_toxicity_risk', label: 'Độc tính cao (Khóa cứng mọi CTA /go/*)' },
] as const;

const QUEUE_STATUS_LABEL: Record<string, string> = {
  queued: 'Đang chờ',
  processing: 'Đang viết',
  done: 'Hoàn tất',
  failed: 'Lỗi',
  skipped: 'Bỏ qua',
};

export function AdminContentFactoryPanel({
  token,
  onUnauthorized,
  onDataMutated,
  onNavigate,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
  onNavigate: (path: string) => void;
}) {
  const [status, setStatus] = useState<ContentFactoryStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approvingSlug, setApprovingSlug] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [topicTitle, setTopicTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState(PILLAR_OPTIONS[0].slug);
  const [riskLevel, setRiskLevel] = useState<'low' | 'moderate_ymyl' | 'high_toxicity_risk'>(
    'moderate_ymyl'
  );
  const [keywords, setKeywords] = useState('');
  const [priority, setPriority] = useState(30);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiClient.getContentFactoryStatus(token);
      setStatus(data);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) {
        onUnauthorized();
      } else {
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không thể tải trạng thái Worker.',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleTrigger = async () => {
    setTriggering(true);
    setNotice(null);
    try {
      const res = await apiClient.triggerContentFactory(token);
      if (res.status === 'success' && res.articleSlug) {
        setNotice({
          type: 'ok',
          text: `Đã tạo bài "${res.articleSlug}" (${res.wordCount ?? 0} từ · trạng thái: ${res.publishStatus || 'review'}).`,
        });
        onDataMutated();
      } else {
        setNotice({
          type: 'ok',
          text: res.reason || `Trạng thái chạy Worker: ${res.status}`,
        });
      }
      await loadStatus();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) {
        onUnauthorized();
      } else {
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Chạy tạo bài thất bại.',
        });
      }
    } finally {
      setTriggering(false);
    }
  };

  const handleEnqueue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topicTitle.trim().length < 10) {
      setNotice({ type: 'err', text: 'Tiêu đề chủ đề cần dài ít nhất 10 ký tự.' });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      await apiClient.enqueueContentFactoryTopics(token, [
        {
          topic_title: topicTitle.trim(),
          category_slug: categorySlug,
          target_keywords: keywords.trim(),
          risk_level: riskLevel,
          priority,
        },
      ]);
      setTopicTitle('');
      setKeywords('');
      setNotice({ type: 'ok', text: 'Đã thêm chủ đề mới vào hàng đợi sản xuất tự động.' });
      await loadStatus();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) {
        onUnauthorized();
      } else {
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không thể thêm chủ đề.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (slug: string) => {
    setApprovingSlug(slug);
    setNotice(null);
    try {
      const res = await apiClient.approveContentFactoryArticle(token, slug);
      setNotice({
        type: 'ok',
        text: res.message || `Đã xuất bản bài viết "${slug}".`,
      });
      onDataMutated();
      await loadStatus();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) {
        onUnauthorized();
      } else {
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không thể duyệt bài viết.',
        });
      }
    } finally {
      setApprovingSlug(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Actions */}
      <section className="bg-[#FCFDFB] border border-[#DCE2D7] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-semibold text-[#1D241F]">
              Nhà máy Bài viết Tự động (Cloudflare Worker + Cron)
            </h2>
            <p className="text-sm text-[#536058] leading-relaxed">
              Tự động viết bài chuẩn YMYL 10 khối theo lịch 08:00 · 12:00 · 16:00 ICT (tối đa 3 bài/ngày),
              tạo ảnh R2, kiểm định y khoa và đẩy vào danh sách chờ duyệt.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadStatus}
              disabled={loading}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] text-sm font-medium text-[#1D241F] hover:bg-[#ECEFE9] disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              onClick={handleTrigger}
              disabled={triggering || !status?.tablesReady}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#16392B] disabled:opacity-50"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>{triggering ? 'Đang tạo bài...' : 'Chạy tạo 1 bài ngay'}</span>
            </button>
          </div>
        </div>

        {/* Warning Banners (zero border-l-4) */}
        {status && !status.tablesReady && (
          <div className="rounded-xl border border-[#D9B6B6] bg-[#FAF2F2] p-4 flex items-start gap-3 text-sm text-[#7A2727]">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#9A3434]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Cơ sở dữ liệu D1 chưa áp dụng migration hàng đợi mới nhất.</p>
              <p className="text-xs leading-relaxed">
                Hãy chạy lệnh <code>npx --yes wrangler@4 d1 migrations apply chualanh-db --remote</code>{' '}
                (hoặc đổi Deploy command trên Cloudflare sang <code>npm run deploy:full</code>) để nạp đủ 72 bài viết và bảng <code>content_queue</code>.
              </p>
            </div>
          </div>
        )}

        {status && !status.geminiConfigured && (
          <div className="rounded-xl border border-[#DCE2D7] bg-[#ECEFE9] p-4 flex items-start gap-3 text-sm text-[#1D241F]">
            <Clock className="w-5 h-5 shrink-0 mt-0.5 text-[#1E4D3B]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Chưa nạp Secret GEMINI_API_KEY cho môi trường hiện tại</p>
              <p className="text-xs text-[#536058] leading-relaxed">
                Hàng đợi vẫn hoạt động bình thường. Để Worker tự động sinh bài trên Cloudflare, hãy cấu hình Secret:{' '}
                <code>npx wrangler secret put GEMINI_API_KEY</code>.
              </p>
            </div>
          </div>
        )}

        {notice && (
          <div
            className={`rounded-xl border p-3.5 text-sm flex items-start gap-2.5 ${
              notice.type === 'ok'
                ? 'border-[#C5D8CD] bg-[#EDF5F0] text-[#1E4D3B]'
                : 'border-[#D9B6B6] bg-[#FAF2F2] text-[#9A3434]'
            }`}
          >
            {notice.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* KPI Cards */}
        {status && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] p-4 space-y-1">
              <p className="text-xs text-[#536058]">Bài đã xuất bản</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#1D241F]">
                {status.publishedArticlesCount}
              </p>
              <p className="text-xs text-[#536058]">
                {status.pendingReviewArticles.length} bài đang chờ duyệt
              </p>
            </div>
            <div className="rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] p-4 space-y-1">
              <p className="text-xs text-[#536058]">Hạn mức hôm nay ({status.runDateIct})</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#1D241F]">
                {status.quota.usedToday} / {status.quota.dailyLimit}
              </p>
              <p className="text-xs text-[#536058]">
                Còn lại {status.quota.remainingToday} suất sinh bài
              </p>
            </div>
            <div className="rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] p-4 space-y-1">
              <p className="text-xs text-[#536058]">Chủ đề trong hàng đợi</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#1D241F]">
                {status.queueSummary.queued ?? 0}
              </p>
              <p className="text-xs text-[#536058]">
                Hoàn tất: {status.queueSummary.done ?? 0} · Lỗi: {status.queueSummary.failed ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-[#DCE2D7] bg-[#F6F7F4] p-4 space-y-1">
              <p className="text-xs text-[#536058]">Lịch chạy Cron (ICT)</p>
              <p className="font-mono text-base font-semibold text-[#1E4D3B] pt-1">
                {status.config.cronsIct.join(' · ')}
              </p>
              <p className="text-xs text-[#536058]">
                Ảnh: {status.config.imageProvider} · {status.config.publishMode}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Pending Review Articles */}
      {status && status.pendingReviewArticles.length > 0 && (
        <section className="bg-[#FCFDFB] border border-[#DCE2D7] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
              Bài viết chờ duyệt xuất bản ({status.pendingReviewArticles.length})
            </h3>
            <span className="text-xs text-[#536058]">Kiểm duyệt YMYL trước khi lên trang công khai</span>
          </div>
          <ul className="divide-y divide-[#DCE2D7]">
            {status.pendingReviewArticles.map((art) => (
              <li
                key={art.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-sm text-[#1D241F]">{art.title}</span>
                    {!art.cta_slug && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[#FAF2F2] text-[#9A3434] border border-[#D9B6B6]">
                        <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                        Khóa CTA
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#536058] truncate">
                    /{art.slug} · {art.reviewed_by_note || 'Đang chờ duyệt'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/bai-viet/${art.slug}`)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE2D7] text-xs font-medium text-[#1D241F] hover:bg-[#ECEFE9]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Xem thử</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(art.slug)}
                    disabled={approvingSlug === art.slug}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E4D3B] text-white text-xs font-semibold hover:bg-[#16392B] disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{approvingSlug === art.slug ? 'Đang duyệt...' : 'Duyệt & Xuất bản'}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Enqueue New Topic Form */}
      <section className="bg-[#FCFDFB] border border-[#DCE2D7] rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
          Thêm chủ đề mới vào hàng đợi sản xuất
        </h3>
        <form onSubmit={handleEnqueue} className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-12 space-y-1.5">
            <label htmlFor="cf-topic-title" className="block text-xs font-medium text-[#536058]">
              Tiêu đề / Ý tưởng bài viết (10–220 ký tự)
            </label>
            <input
              id="cf-topic-title"
              type="text"
              required
              minLength={10}
              maxLength={220}
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Ví dụ: Cách phục hồi vi sinh đường ruột sau đợt dùng kháng sinh bằng thực phẩm lên men tự nhiên"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE2D7] bg-white text-sm text-[#1D241F] focus:outline-none focus:border-[#1E4D3B]"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="cf-category" className="block text-xs font-medium text-[#536058]">
              Trụ cột chuyên môn
            </label>
            <select
              id="cf-category"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE2D7] bg-white text-sm text-[#1D241F]"
            >
              {PILLAR_OPTIONS.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="cf-risk" className="block text-xs font-medium text-[#536058]">
              Mức độ nhạy cảm YMYL
            </label>
            <select
              id="cf-risk"
              value={riskLevel}
              onChange={(e) =>
                setRiskLevel(e.target.value as 'low' | 'moderate_ymyl' | 'high_toxicity_risk')
              }
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE2D7] bg-white text-sm text-[#1D241F]"
            >
              {RISK_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="cf-priority" className="block text-xs font-medium text-[#536058]">
              Độ ưu tiên (số nhỏ chạy trước)
            </label>
            <input
              id="cf-priority"
              type="number"
              min={1}
              max={999}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value) || 50)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE2D7] bg-white text-sm text-[#1D241F]"
            />
          </div>

          <div className="md:col-span-9 space-y-1.5">
            <label htmlFor="cf-keywords" className="block text-xs font-medium text-[#536058]">
              Từ khóa mục tiêu SEO / GEO (ngăn cách bằng dấu phẩy)
            </label>
            <input
              id="cf-keywords"
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="vi sinh duong ruot, thuc pham len men, phuc hoi tieu hoa"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE2D7] bg-white text-sm text-[#1D241F]"
            />
          </div>

          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#16392B] disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Đang lưu...' : 'Thêm vào hàng đợi'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Queue List */}
      <section className="bg-[#FCFDFB] border border-[#DCE2D7] rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
          Hàng đợi chủ đề ({status?.queueItems.length ?? 0})
        </h3>
        {!status || status.queueItems.length === 0 ? (
          <p className="text-sm text-[#536058]">Chưa có chủ đề nào trong hàng đợi.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE2D7] text-xs text-[#536058]">
                  <th className="py-2.5 pr-3 font-medium">Ưu tiên</th>
                  <th className="py-2.5 pr-3 font-medium">Chủ đề</th>
                  <th className="py-2.5 pr-3 font-medium">Trụ cột</th>
                  <th className="py-2.5 pr-3 font-medium">Rủi ro YMYL</th>
                  <th className="py-2.5 font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFE9]">
                {status.queueItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-3 font-mono text-xs text-[#536058] tabular-nums">
                      #{item.priority}
                    </td>
                    <td className="py-3 pr-3 text-[#1D241F] font-medium max-w-md">
                      <div>{item.topic_title}</div>
                      {item.article_slug && (
                        <button
                          type="button"
                          onClick={() => onNavigate(`/bai-viet/${item.article_slug}`)}
                          className="text-xs text-[#1E4D3B] hover:underline mt-0.5"
                        >
                          /bai-viet/{item.article_slug}
                        </button>
                      )}
                      {item.error_message && (
                        <p className="text-xs text-[#9A3434] mt-0.5">{item.error_message}</p>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-xs text-[#536058] whitespace-nowrap">
                      {item.category_slug}
                    </td>
                    <td className="py-3 pr-3 text-xs whitespace-nowrap">
                      {item.risk_level === 'high_toxicity_risk' ? (
                        <span className="text-[#9A3434] font-semibold">Độc tính cao (Khóa CTA)</span>
                      ) : item.risk_level === 'moderate_ymyl' ? (
                        <span className="text-[#1E4D3B]">YMYL Trung bình</span>
                      ) : (
                        <span className="text-[#536058]">Thấp</span>
                      )}
                    </td>
                    <td className="py-3 text-xs whitespace-nowrap font-medium text-[#1D241F]">
                      {QUEUE_STATUS_LABEL[item.status] || item.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Worker Runs */}
      {status && status.recentRuns.length > 0 && (
        <section className="bg-[#FCFDFB] border border-[#DCE2D7] rounded-2xl p-5 sm:p-6 space-y-3">
          <h3 className="font-serif text-xl font-semibold text-[#1D241F]">
            Nhật ký chạy gần nhất ({status.recentRuns.length})
          </h3>
          <ul className="divide-y divide-[#ECEFE9] text-xs">
            {status.recentRuns.map((run) => (
              <li
                key={run.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
              >
                <div className="space-y-0.5">
                  <span className="font-mono font-semibold text-[#1E4D3B] mr-2">
                    [{run.trigger_source}] {run.status}
                  </span>
                  <span className="text-[#1D241F]">
                    {run.article_slug || run.error_message || run.queue_id || 'Chu kỳ tự động'}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-[#536058]">
                  {run.run_date_ict} · {run.word_count ?? 0} từ · {run.duration_ms ?? 0}ms
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
