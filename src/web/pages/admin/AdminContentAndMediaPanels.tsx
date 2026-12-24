import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Database,
  Eye,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Article,
  ArticleStatus,
  DiagramItem,
  R2MediaAsset,
  SeoFaqItem,
  SeoGeoMetadata,
} from '../../../shared/types';
import { auditArticleDraft } from '../../../shared/articleAudit';
import { apiClient, ApiUnauthorizedError } from '../../services/api';
import { EditorialImage, MicroHabitSwapCard } from '../../components/CoreEditorialBlocks';
import { MediaPickerModal } from '../../components/MediaPickerModal';
import { ArticleAuditPanel } from './ArticleAuditPanel';

async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

const STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: 'Bản nháp',
  review: 'Chờ duyệt',
  published: 'Đã xuất bản',
  archived: 'Lưu trữ',
};

export function AdminContentPanel({
  token,
  onUnauthorized,
  onDataMutated,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
}) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [geoAnswer, setGeoAnswer] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [categoryId, setCategoryId] = useState('cat-thuc-duong');
  const [status, setStatus] = useState<ArticleStatus>('published');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [swapBefore, setSwapBefore] = useState('');
  const [swapAfter, setSwapAfter] = useState('');
  const [swapImpact, setSwapImpact] = useState('');
  const [swapTime, setSwapTime] = useState('');

  const [uploadingCover, setUploadingCover] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [availableDiagrams, setAvailableDiagrams] = useState<DiagramItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const existingCoverUrls = useMemo(
    () =>
      articles
        .filter((a) => Boolean(a.cover_image_url?.trim()))
        .map((a) => ({
          articleId: a.id,
          title: a.title,
          url: a.cover_image_url!.trim(),
        })),
    [articles]
  );

  const liveAudit = useMemo(
    () =>
      auditArticleDraft({
        title,
        excerpt,
        geo_direct_answer: geoAnswer,
        content_markdown: markdown,
        cover_image_url: coverImageUrl,
        currentArticleId: editingId,
        existingCoverUrls,
        healthSensitive: categoryId === 'cat-duoc-thao',
        micro_habit_swap:
          swapBefore.trim() || swapAfter.trim()
            ? {
                before: swapBefore,
                after: swapAfter,
                impact: swapImpact,
                timeNeeded: swapTime,
              }
            : null,
      }),
    [
      title,
      excerpt,
      geoAnswer,
      markdown,
      coverImageUrl,
      editingId,
      existingCoverUrls,
      categoryId,
      swapBefore,
      swapAfter,
      swapImpact,
      swapTime,
    ]
  );

  const insertSnippet = (snippet: string) => {
    setMarkdown((prev) => (prev.trim() ? `${prev.trimEnd()}\n\n${snippet}` : snippet));
  };

  const load = async () => {
    try {
      const [artRes, diagRes] = await Promise.all([
        apiClient.getAdminArticles(token),
        apiClient.getAdminDiagrams(token),
      ]);
      setArticles(artRes.items);
      setAvailableDiagrams(diagRes.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setExcerpt('');
    setGeoAnswer('');
    setMarkdown('');
    setCategoryId('cat-thuc-duong');
    setStatus('published');
    setCoverImageUrl('');
    setSwapBefore('');
    setSwapAfter('');
    setSwapImpact('');
    setSwapTime('');
  };

  const startEdit = (art: Article) => {
    setEditingId(art.id);
    setTitle(art.title);
    setExcerpt(art.excerpt);
    setGeoAnswer(art.geo_direct_answer);
    setMarkdown(art.content_markdown);
    setCategoryId(art.category_id);
    setStatus(art.status);
    setCoverImageUrl(art.cover_image_url || '');
    setSwapBefore(art.micro_habit_swap?.before || '');
    setSwapAfter(art.micro_habit_swap?.after || '');
    setSwapImpact(art.micro_habit_swap?.impact || '');
    setSwapTime(art.micro_habit_swap?.timeNeeded || '');
    setNotice(null);
    setError(null);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const base64Data = await readFileAsDataUrl(file);
      const res = await apiClient.uploadMedia(token, {
        fileName: file.name,
        mimeType: file.type,
        base64Data,
        entityType: 'article',
        altText: title.trim() || file.name,
      });
      setCoverImageUrl(res.item.public_url);
      setNotice(`Đã tải ảnh bìa lên R2: ${res.item.public_url}`);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSubmitArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const payload: Partial<Article> = {
      title,
      excerpt,
      geo_direct_answer: geoAnswer,
      content_markdown: markdown,
      category_id: categoryId,
      status,
      cover_image_url: coverImageUrl || undefined,
      micro_habit_swap:
        swapBefore.trim() || swapAfter.trim()
          ? {
              before: swapBefore.trim() || 'Thói quen cũ chưa đều đặn',
              after: swapAfter.trim() || 'Thực hành từng bước nhỏ mỗi ngày',
              impact: swapImpact.trim() || 'Cân bằng tiêu hóa và năng lượng bền vững',
              timeNeeded: swapTime.trim() || '5–10 phút/ngày',
            }
          : undefined,
    };

    try {
      if (editingId) {
        await apiClient.updateArticle(token, editingId, payload);
        setNotice(`Đã cập nhật bài viết "${title}" (${STATUS_LABELS[status]}) và đồng bộ FTS/KV.`);
      } else {
        await apiClient.createArticle(token, payload);
        setNotice(`Đã lưu bài viết "${title}" (${STATUS_LABELS[status]}) và tự động làm mới cache KV.`);
      }
      resetForm();
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không lưu được bài viết.');
    }
  };

  const handleCycleStatus = async (art: Article) => {
    const nextStatus: ArticleStatus =
      art.status === 'draft' ? 'review' : art.status === 'review' ? 'published' : 'review';
    try {
      await apiClient.updateArticle(token, art.id, { status: nextStatus });
      setNotice(`Đã chuyển "${art.title}" sang trạng thái ${STATUS_LABELS[nextStatus]}.`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Cập nhật trạng thái thất bại.');
    }
  };

  const handleDelete = async (art: Article) => {
    try {
      await apiClient.deleteArticle(token, art.id);
      if (editingId === art.id) resetForm();
      setNotice(`Đã xóa bài viết "${art.title}".`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Xóa thất bại.');
    }
  };

  const filteredArticles = articles.filter((art) => {
    const matchStatus = statusFilter === 'all' || art.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      art.title.toLowerCase().includes(q) ||
      art.title_unsigned.toLowerCase().includes(q) ||
      art.slug.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Quản lý Bài viết &amp; Thẻ Đổi Thói Quen
        </h2>
        <p className="text-sm text-[#57534A]">
          Biên tập quy trình draft → review → published, chỉnh sửa Micro-Habit Swap và tải ảnh bìa trực tiếp lên R2.
        </p>
      </div>

      {notice && (
        <p className="text-sm text-[#1A4731] bg-[#EDF5F0] border border-[#C6DFD0] rounded-xl px-4 py-3">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-[#9F2B2B] bg-[#FDF4F4] border border-[#E5B8B8] rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {/* Article Create / Edit Composer + Side-by-Side Live Audit */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmitArticle}
        className="xl:col-span-8 bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
            {editingId ? 'Chỉnh sửa bài viết đang chọn' : 'Soạn bài viết mới'}
          </h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPreviewMode((prev) => !prev)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18] hover:bg-[#F8F6F1]"
            >
              <Eye className="w-3.5 h-3.5 text-[#1A4731]" aria-hidden="true" />
              <span>{previewMode ? 'Quay lại trình soạn thảo' : 'Xem trước trang đọc'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534A] hover:text-[#1C1B18]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hủy sửa</span>
              </button>
            )}
          </div>
        </div>

        <div
          data-testid="live-ymyl-status"
          className={`flex items-start gap-2 text-xs rounded-lg px-3.5 py-2.5 border ${
            liveAudit.blockers.length === 0
              ? 'bg-[#EDF5F0] border-[#C6DFD0] text-[#1A4731]'
              : 'bg-[#FDF4F4] border-[#E5B8B8] text-[#9F2B2B]'
          }`}
        >
          {liveAudit.blockers.length === 0 ? (
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>
            <strong>
              Điểm chất lượng trực tiếp: {liveAudit.score}/100 —{' '}
            </strong>
            {liveAudit.blockers.length === 0
              ? 'Không phát hiện vi phạm YMYL hay tuyên bố cực đoan.'
              : `${liveAudit.blockers[0].label} — ${liveAudit.blockers[0].detail}`}
          </span>
        </div>

        {previewMode && (
          <div className="bg-[#F8F6F1] border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4">
            <p className="text-xs font-semibold text-[#1A4731]">
              Xem trước bố cục trang đọc công khai · Ban Biên Tập chualanh.net
            </p>
            <h4 className="font-serif text-2xl font-semibold text-[#1C1B18]">
              {title.trim() || '(Chưa có tiêu đề bài viết)'}
            </h4>
            {excerpt.trim() && <p className="text-sm text-[#57534A]">{excerpt}</p>}
            {geoAnswer.trim() && (
              <div className="bg-[#EFECE4] border border-[#D8D1C2] rounded-lg p-4 text-sm text-[#1C1B18]">
                <strong className="block text-xs text-[#1A4731] mb-1">Answer-First (GEO):</strong>
                {geoAnswer}
              </div>
            )}
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#1C1B18]">
              {markdown.trim() || '(Chưa có nội dung Markdown)'}
            </div>
            {(swapBefore.trim() || swapAfter.trim()) && (
              <MicroHabitSwapCard
                swap={{
                  before: swapBefore.trim() || 'Thói quen cũ',
                  after: swapAfter.trim() || 'Thói quen mới',
                  impact: swapImpact.trim() || 'Cải thiện thể trạng bền vững',
                  timeNeeded: swapTime.trim() || '5–10 phút/ngày',
                }}
              />
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2 space-y-1">
            <label htmlFor="cms-art-title" className="block text-xs font-semibold text-[#57534A]">
              Tiêu đề bài viết
            </label>
            <input
              id="cms-art-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Cách nấu trà gạo lứt rang ấm bụng cho buổi chiều..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="cms-art-cat" className="block text-xs font-semibold text-[#57534A]">
              Chuyên mục
            </label>
            <select
              id="cms-art-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            >
              <option value="cat-thuc-duong">Thực dưỡng hiện đại</option>
              <option value="cat-nhip-sinh-hoc">Nhịp sinh học &amp; Thói quen</option>
              <option value="cat-duoc-thao">Dược thảo Úc tham khảo</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="cms-art-status" className="block text-xs font-semibold text-[#57534A]">
              Trạng thái xuất bản
            </label>
            <select
              id="cms-art-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ArticleStatus)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            >
              <option value="draft">Bản nháp (draft)</option>
              <option value="review">Chờ duyệt (review)</option>
              <option value="published">Đã xuất bản (published)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="cms-art-excerpt" className="block text-xs font-semibold text-[#57534A]">
              Mô tả ngắn (Excerpt)
            </label>
            <input
              id="cms-art-excerpt"
              type="text"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Tóm tắt 1-2 câu về lợi ích thói quen..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="cms-art-geo" className="block text-xs font-semibold text-[#57534A]">
              Khối GEO Answer-First (40–60 từ)
            </label>
            <input
              id="cms-art-geo"
              type="text"
              value={geoAnswer}
              onChange={(e) => setGeoAnswer(e.target.value)}
              placeholder="Trả lời thẳng vào câu hỏi chính cho AI Search..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="cms-art-md" className="block text-xs font-semibold text-[#57534A]">
              Nội dung Markdown
            </label>
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Thanh công cụ chèn nhanh">
              <button
                type="button"
                onClick={() => insertSnippet('## Tiêu đề mục mới')}
                className="px-2 py-1 rounded border border-[#D8D1C2] bg-[#F8F6F1] text-[11px] font-semibold text-[#1C1B18] hover:border-[#1A4731]"
              >
                + H2
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('**Nội dung nhấn mạnh**')}
                className="px-2 py-1 rounded border border-[#D8D1C2] bg-[#F8F6F1] text-[11px] font-semibold text-[#1C1B18] hover:border-[#1A4731]"
              >
                + Đậm
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet('- Mục thứ nhất\n- Mục thứ hai\n- Mục thứ ba')
                }
                className="px-2 py-1 rounded border border-[#D8D1C2] bg-[#F8F6F1] text-[11px] font-semibold text-[#1C1B18] hover:border-[#1A4731]"
              >
                + Danh sách
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet(
                    ':::story Tình huống đời thực\nMô tả ngắn gọn tình huống thực tế của độc giả trước và sau khi điều chỉnh một thói quen nhỏ...\n:::'
                  )
                }
                className="px-2 py-1 rounded border border-[#D8D1C2] bg-[#F8F6F1] text-[11px] font-semibold text-[#1C1B18] hover:border-[#1A4731]"
              >
                + Tình huống
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet(
                    ':::counterpoint Góc nhìn phản biện công tâm\nNêu rõ giới hạn của phương pháp, ai chưa phù hợp và ranh giới cần tham khảo bác sĩ chuyên khoa...\n:::'
                  )
                }
                className="px-2 py-1 rounded border border-[#D8D1C2] bg-[#FBF4E7] text-[11px] font-semibold text-[#8C5A2B] hover:border-[#8C5A2B]"
              >
                + Phản biện
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet(
                    ':::experiment Thử nghiệm nhỏ 7 ngày\nChọn 1 thay đổi nhỏ nhất trong 7 ngày tới và theo dõi 3 dấu hiệu: giấc ngủ, tiêu hóa và mức tỉnh táo...\n:::'
                  )
                }
                className="px-2 py-1 rounded border border-[#C6DFD0] bg-[#EDF5F0] text-[11px] font-semibold text-[#1A4731] hover:border-[#1A4731]"
              >
                + Thử nghiệm
              </button>
              <button
                type="button"
                onClick={() =>
                  insertSnippet(
                    '| Khung giờ | Nhóm Câu 5 nên chọn | Nhóm Câu 3 tạm giảm | Ghi chú |\n| --- | --- | --- | --- |\n| Sáng | Cháo gạo lứt, trà Bancha | Đồ ngọt tinh luyện | Uống nước ấm |'
                  )
                }
                className="px-2 py-1 rounded border border-[#D8D1C2] bg-[#F8F6F1] text-[11px] font-semibold text-[#1C1B18] hover:border-[#1A4731]"
              >
                + Bảng 4 cột
              </button>
              {availableDiagrams.length > 0 && (
                <select
                  aria-label="Chèn sơ đồ SVG vào bài viết"
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    insertSnippet(`[diagram slug="${e.target.value}"]`);
                    e.target.value = '';
                  }}
                  className="px-2 py-1 rounded border border-[#1A4731]/50 bg-[#EDF5F0] text-[11px] font-semibold text-[#1A4731]"
                >
                  <option value="">+ Chèn sơ đồ...</option>
                  {availableDiagrams.map((d) => (
                    <option key={d.id} value={d.slug}>
                      {d.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <textarea
            id="cms-art-md"
            rows={7}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            placeholder="## 1. Mở đầu&#10;&#10;Viết nội dung chuẩn YMYL... (Hỗ trợ [diagram slug=&quot;...&quot;] và bảng so sánh)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm font-sans"
          />
        </div>

        {/* Micro-Habit Swap Editor */}
        <div className="border-t border-[#E2DDD2] pt-4 space-y-3">
          <p className="text-xs font-semibold text-[#1A4731]">
            Thẻ Đổi Thói Quen Nhỏ (micro_habit_swap_json)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              aria-label="Thói quen cũ"
              value={swapBefore}
              onChange={(e) => setSwapBefore(e.target.value)}
              placeholder="Thói quen cũ (VD: Ăn tối sau 20h kèm nước ngọt)"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
            <input
              type="text"
              aria-label="Thói quen mới thay thế"
              value={swapAfter}
              onChange={(e) => setSwapAfter(e.target.value)}
              placeholder="Thói quen mới (VD: Ăn chiều trước 18h30 & trà ấm)"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
            <input
              type="text"
              aria-label="Tác động tích cực"
              value={swapImpact}
              onChange={(e) => setSwapImpact(e.target.value)}
              placeholder="Lợi ích thực tế (VD: Ngủ sâu khung giờ vàng 22h–02h)"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
            <input
              type="text"
              aria-label="Thời gian thực hiện"
              value={swapTime}
              onChange={(e) => setSwapTime(e.target.value)}
              placeholder="Thời gian cần (VD: 10 phút mỗi tối)"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
          >
            {editingId ? <Save className="w-4 h-4" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
            <span>{editingId ? 'Lưu cập nhật bài viết' : 'Lưu bài viết'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#1A4731] text-sm font-medium text-[#1A4731] hover:bg-[#1A4731]/5"
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>Chọn ảnh từ Thư viện R2</span>
          </button>

          <label className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D8D1C2] text-sm font-medium text-[#1C1B18] hover:bg-[#F8F6F1] cursor-pointer">
            <Upload className="w-4 h-4 text-[#1A4731]" aria-hidden="true" />
            <span>
              {uploadingCover ? 'Đang tải ảnh R2...' : coverImageUrl ? 'Tải ảnh bìa mới' : 'Tải nhanh lên R2'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleCoverUpload}
              disabled={uploadingCover}
              className="sr-only"
            />
          </label>
          {coverImageUrl && (
            <span className="font-mono text-xs text-[#57534A] truncate max-w-[240px]">
              {coverImageUrl}
            </span>
          )}
        </div>
      </form>

      <div className="xl:col-span-4">
        <ArticleAuditPanel report={liveAudit} />
      </div>
      </div>

      <MediaPickerModal
        isOpen={pickerOpen}
        token={token}
        entityType="article"
        selectedUrl={coverImageUrl}
        onSelect={(asset) => {
          setCoverImageUrl(asset.public_url);
          setNotice(`Đã chèn ảnh bìa từ R2: ${asset.public_url}`);
        }}
        onClose={() => setPickerOpen(false)}
        onUnauthorized={onUnauthorized}
      />

      {/* Search & Status Filter */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#57534A] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm bài viết trong quản trị"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tiêu đề hoặc đường dẫn bài viết..."
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[#D8D1C2] bg-white text-sm"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg overflow-x-auto">
            {(
              [
                ['all', 'Tất cả'],
                ['draft', 'Bản nháp'],
                ['review', 'Chờ duyệt'],
                ['published', 'Đã xuất bản'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  statusFilter === val ? 'bg-white text-[#1A4731] font-semibold' : 'text-[#57534A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E2DDD2] rounded-xl divide-y divide-[#E2DDD2]">
          {filteredArticles.length === 0 ? (
            <p className="p-6 text-sm text-[#57534A] text-center">
              Không có bài viết nào khớp với bộ lọc hiện tại.
            </p>
          ) : (
            filteredArticles.map((art) => (
              <div
                key={art.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534A]">
                    <span
                      className={
                        art.status === 'published'
                          ? 'font-semibold text-[#1A4731]'
                          : 'font-semibold text-[#78350F]'
                      }
                    >
                      {STATUS_LABELS[art.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{art.category_name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">/bai-viet/{art.slug}</span>
                  </div>
                  <p className="font-serif text-lg font-semibold text-[#1C1B18]">{art.title}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(art)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18] hover:bg-[#F8F6F1]"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(art)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#1A4731] text-xs font-semibold text-[#1A4731] hover:bg-[#1A4731]/5"
                  >
                    {art.status === 'published'
                      ? 'Chuyển Review'
                      : art.status === 'review'
                      ? 'Xuất bản'
                      : 'Gửi duyệt'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa bài viết ${art.title}`}
                    onClick={() => handleDelete(art)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E5B8B8] text-[#9F2B2B] hover:bg-[#FDF4F4]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export function AdminSeoGeoPanel({
  token,
  onUnauthorized,
}: {
  token: string;
  onUnauthorized: () => void;
}) {
  const [items, setItems] = useState<SeoGeoMetadata[]>([]);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [draftPriorities, setDraftPriorities] = useState<Record<string, number>>({});
  const [draftFaqs, setDraftFaqs] = useState<Record<string, SeoFaqItem[]>>({});
  const [kvEntries, setKvEntries] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAdminSeoGeo(token);
      setItems(res.items);
      setKvEntries(res.kvEntries);
      const nextAns: Record<string, string> = {};
      const nextPrio: Record<string, number> = {};
      const nextFaq: Record<string, SeoFaqItem[]> = {};
      for (const s of res.items) {
        nextAns[s.id] = s.geo_direct_answer;
        nextPrio[s.id] = s.llms_txt_priority;
        nextFaq[s.id] = s.faq || [];
      }
      setDraftAnswers(nextAns);
      setDraftPriorities(nextPrio);
      setDraftFaqs(nextFaq);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleSave = async (item: SeoGeoMetadata) => {
    try {
      const cleanedFaq = (draftFaqs[item.id] || []).filter((f) => f.q.trim() && f.a.trim());
      await apiClient.updateSeoGeo(token, item.id, {
        geo_direct_answer: draftAnswers[item.id] ?? item.geo_direct_answer,
        llms_txt_priority: Number(draftPriorities[item.id] ?? item.llms_txt_priority),
        faq: cleanedFaq,
      });
      setNotice(`Đã cập nhật Answer-First GEO, FAQ & ưu tiên llms.txt cho ${item.route_path}.`);
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  const handleAddFaqRow = (id: string) => {
    setDraftFaqs((prev) => ({
      ...prev,
      [id]: [...(prev[id] || []), { q: '', a: '' }],
    }));
  };

  const handleFaqField = (id: string, idx: number, field: 'q' | 'a', value: string) => {
    setDraftFaqs((prev) => {
      const list = [...(prev[id] || [])];
      list[idx] = { ...list[idx], [field]: value };
      return { ...prev, [id]: list };
    });
  };

  const handleRemoveFaqRow = (id: string, idx: number) => {
    setDraftFaqs((prev) => ({
      ...prev,
      [id]: (prev[id] || []).filter((_, i) => i !== idx),
    }));
  };

  const handlePurgeCache = async () => {
    try {
      const res = await apiClient.purgeKvCache(token);
      setNotice(`Đã xóa ${res.purged} khóa KV Cache & tái tạo /sitemap.xml, /llms.txt, /llms-full.txt.`);
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  const handleRebuildSearch = async () => {
    try {
      const res = await apiClient.rebuildSearchIndex(token);
      setNotice(`Đã dựng lại chỉ mục tìm kiếm không dấu FTS5 cho ${res.indexed} mục nội dung.`);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
            Quản trị SEO + GEO &amp; Cloudflare KV Cache
          </h2>
          <p className="text-sm text-[#57534A]">
            Chỉnh sửa Answer-First, câu hỏi FAQ Schema, thứ tự ưu tiên <code>/llms.txt</code> và làm mới cache Edge (
            <span className="font-mono tabular-nums">{kvEntries}</span> khóa).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRebuildSearch}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#1A4731] text-[#1A4731] text-sm font-semibold hover:bg-[#1A4731]/5 whitespace-nowrap"
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            <span>Dựng lại chỉ mục FTS5</span>
          </button>
          <button
            type="button"
            onClick={handlePurgeCache}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Làm mới Cache &amp; llms.txt</span>
          </button>
        </div>
      </div>

      {notice && (
        <p className="text-sm text-[#1A4731] bg-[#EDF5F0] border border-[#C6DFD0] rounded-xl px-4 py-3">
          {notice}
        </p>
      )}

      <div className="space-y-4">
        {items.map((item) => {
          const faqs = draftFaqs[item.id] || [];
          return (
            <div key={item.id} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-[#1C1B18]">{item.meta_title}</p>
                <span className="font-mono text-xs text-[#57534A]">
                  {item.route_path} · {item.schema_type}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-9 space-y-1">
                  {(() => {
                    const ansVal = draftAnswers[item.id] ?? item.geo_direct_answer;
                    const words = ansVal.trim().split(/\s+/).filter(Boolean).length;
                    const inTarget = words >= 40 && words <= 60;
                    return (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor={`geo-${item.id}`} className="block text-xs font-semibold text-[#57534A]">
                            Khối Answer-First (40–60 từ)
                          </label>
                          <span
                            className={`font-mono text-[11px] tabular-nums font-semibold ${
                              inTarget ? 'text-[#1A4731]' : 'text-[#78350F]'
                            }`}
                          >
                            {words} từ {inTarget ? '(Chuẩn GEO)' : '(Khuyến nghị 40–60 từ)'}
                          </span>
                        </div>
                        <textarea
                          id={`geo-${item.id}`}
                          rows={2}
                          value={ansVal}
                          onChange={(e) => setDraftAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
                        />
                      </>
                    );
                  })()}
                </div>
                <div className="md:col-span-3 space-y-1">
                  <label htmlFor={`prio-${item.id}`} className="block text-xs font-semibold text-[#57534A]">
                    Ưu tiên llms.txt (0–100)
                  </label>
                  <input
                    id={`prio-${item.id}`}
                    type="number"
                    min={0}
                    max={100}
                    value={draftPriorities[item.id] ?? item.llms_txt_priority}
                    onChange={(e) =>
                      setDraftPriorities((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] font-mono tabular-nums text-sm"
                  />
                </div>
              </div>

              {/* FAQ JSON Editor */}
              <div className="space-y-2 border-t border-[#E2DDD2] pt-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#57534A]">
                    Câu hỏi FAQ chuẩn FAQPage Schema ({faqs.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => handleAddFaqRow(item.id)}
                    className="text-xs font-semibold text-[#1A4731] hover:underline"
                  >
                    + Thêm câu hỏi FAQ
                  </button>
                </div>
                {faqs.map((faq, idx) => (
                  <div key={`${item.id}-faq-${idx}`} className="grid grid-cols-1 md:grid-cols-12 gap-2">
                    <input
                      type="text"
                      aria-label={`Câu hỏi FAQ ${idx + 1}`}
                      value={faq.q}
                      onChange={(e) => handleFaqField(item.id, idx, 'q', e.target.value)}
                      placeholder="Câu hỏi..."
                      className="md:col-span-5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-xs"
                    />
                    <input
                      type="text"
                      aria-label={`Trả lời FAQ ${idx + 1}`}
                      value={faq.a}
                      onChange={(e) => handleFaqField(item.id, idx, 'a', e.target.value)}
                      placeholder="Câu trả lời ngắn gọn chuẩn YMYL..."
                      className="md:col-span-6 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveFaqRow(item.id, idx)}
                      className="md:col-span-1 min-h-[38px] px-2 rounded-lg border border-[#E5B8B8] text-[#9F2B2B] text-xs hover:bg-[#FDF4F4]"
                    >
                      Xóa
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleSave(item)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-[#1A4731] text-[#1A4731] text-xs font-semibold hover:bg-[#1A4731]/5"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lưu thay đổi SEO/GEO</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminMediaR2Panel({
  token,
  onUnauthorized,
}: {
  token: string;
  onUnauthorized: () => void;
}) {
  const [assets, setAssets] = useState<R2MediaAsset[]>([]);
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAdminMedia(token);
      setAssets(res.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    if (file.size > 5 * 1024 * 1024) {
      setError('Dung lượng ảnh tối đa là 5MB.');
      return;
    }

    setUploading(true);
    try {
      const base64Data = await readFileAsDataUrl(file);
      const res = await apiClient.uploadMedia(token, {
        fileName: file.name,
        mimeType: file.type,
        base64Data,
        entityType: 'article',
        altText: altText.trim() || file.name,
        caption: caption.trim() || undefined,
      });
      setAltText('');
      setCaption('');
      setNotice(
        res.deduplicated
          ? `Ảnh trùng mã SHA-256 với tệp đã có — tái sử dụng URL cũ (0 byte lưu trữ thêm): ${res.item.public_url}`
          : `Đã tải ảnh lên chualanh-r2 thành công: ${res.item.public_url}`
      );
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Tải lên thất bại.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCopyUrl = async (asset: R2MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.public_url);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleDeleteAsset = async (asset: R2MediaAsset) => {
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteMedia(token, asset.id);
      setNotice(`Đã xóa đồng thời tệp "${asset.object_key}" trên chualanh-r2 và D1.`);
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Xóa ảnh thất bại.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Thư viện Media Cloudflare R2 (chualanh-r2)
        </h2>
        <p className="text-sm text-[#57534A]">
          Tải ảnh định dạng JPG, PNG, WEBP, AVIF (≤ 5MB) phục vụ qua <code>/api/files/:key</code> kèm ETag và Cache-Control 1 năm (0đ băng thông egress).
        </p>
      </div>

      {notice && (
        <p className="text-sm text-[#1A4731] bg-[#EDF5F0] border border-[#C6DFD0] rounded-xl px-4 py-3">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-[#9F2B2B] bg-[#FDF4F4] border border-[#E5B8B8] rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5 space-y-1">
          <label htmlFor="r2-alt-input" className="block text-xs font-semibold text-[#57534A]">
            Mô tả ảnh chuẩn SEO (Alt text)
          </label>
          <input
            id="r2-alt-input"
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Ví dụ: Bát cơm gạo lứt đỏ kèm muối mè rang mộc..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
          />
        </div>
        <div className="md:col-span-4 space-y-1">
          <label htmlFor="r2-caption-input" className="block text-xs font-semibold text-[#57534A]">
            Chú thích ảnh (Caption)
          </label>
          <input
            id="r2-caption-input"
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Ghi chú nguồn hoặc ngữ cảnh..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
          />
        </div>
        <div className="md:col-span-3">
          <label className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] cursor-pointer whitespace-nowrap">
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{uploading ? 'Đang tải lên...' : 'Chọn ảnh tải lên R2'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden flex flex-col"
          >
            <EditorialImage src={asset.public_url} alt={asset.alt_text} aspectClass="aspect-video" watermarked={false} />
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#1C1B18] line-clamp-1">{asset.alt_text}</p>
                {asset.caption && (
                  <p className="text-xs text-[#57534A] line-clamp-1">{asset.caption}</p>
                )}
                <p className="font-mono text-[11px] text-[#57534A] truncate">{asset.public_url}</p>
                <p className="text-xs text-[#57534A] tabular-nums">
                  {asset.mime_type} · {Math.round(asset.size_bytes / 1024)} KB
                  {typeof asset.usage_count === 'number' && (
                    <>
                      {' · '}
                      <span
                        className={
                          asset.usage_count > 0
                            ? 'font-semibold text-[#1A4731]'
                            : 'text-[#6E695E]'
                        }
                      >
                        {asset.usage_count > 0
                          ? `Đang dùng ở ${asset.usage_count} bài`
                          : 'Chưa gắn bài viết'}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(asset)}
                  className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18] hover:bg-[#F8F6F1]"
                >
                  {copiedId === asset.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1A4731]" aria-hidden="true" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <span>Sao chép URL</span>
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Xóa ảnh ${asset.alt_text}`}
                  onClick={() => handleDeleteAsset(asset)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5B8B8] text-[#9F2B2B] hover:bg-[#FDF4F4]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
