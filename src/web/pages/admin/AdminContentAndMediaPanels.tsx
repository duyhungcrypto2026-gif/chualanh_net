import React, { useEffect, useState } from 'react';
import { Check, Plus, RefreshCw, Save, Trash2, Upload } from 'lucide-react';
import type {
  Article,
  KnowledgeUnit,
  R2MediaAsset,
  SeoGeoMetadata,
} from '../../../shared/types';
import { apiClient, ApiUnauthorizedError } from '../../services/api';
import { EditorialImage } from '../../components/CoreEditorialBlocks';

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
  const [knowledgeUnits, setKnowledgeUnits] = useState<KnowledgeUnit[]>([]);
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [geoAnswer, setGeoAnswer] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [categoryId, setCategoryId] = useState('cat-thuc-duong');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [artRes, kuRes] = await Promise.all([
        apiClient.getAdminArticles(token),
        apiClient.getKnowledgeUnits(token),
      ]);
      setArticles(artRes.items);
      setKnowledgeUnits(kuRes.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await apiClient.createArticle(token, {
        title,
        excerpt,
        geo_direct_answer: geoAnswer,
        content_markdown: markdown,
        category_id: categoryId,
        status: 'published',
      });
      setTitle('');
      setExcerpt('');
      setGeoAnswer('');
      setMarkdown('');
      setNotice('Đã xuất bản bài viết mới và tự động xóa cache KV.');
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không tạo được bài viết.');
    }
  };

  const handleToggleStatus = async (art: Article) => {
    const nextStatus = art.status === 'published' ? 'review' : 'published';
    try {
      await apiClient.updateArticle(token, art.id, { status: nextStatus });
      setNotice(`Đã chuyển "${art.title}" sang trạng thái ${nextStatus}.`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Cập nhật thất bại.');
    }
  };

  const handleDelete = async (art: Article) => {
    try {
      await apiClient.deleteArticle(token, art.id);
      setNotice(`Đã xóa bài viết "${art.title}".`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Xóa thất bại.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Biên tập Bài viết &amp; Kho Tri thức Grounding
        </h2>
        <p className="text-sm text-[#57534A]">
          Mọi bài viết đều đi qua bộ lọc YMYL tự động trước khi lưu và đồng bộ ngay với tìm kiếm FTS.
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

      {/* New Article Composer */}
      <form
        onSubmit={handleCreateArticle}
        className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">Soạn bài viết mới</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

        <div className="space-y-1">
          <label htmlFor="cms-art-md" className="block text-xs font-semibold text-[#57534A]">
            Nội dung Markdown
          </label>
          <textarea
            id="cms-art-md"
            rows={4}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            placeholder="## 1. Mở đầu&#10;&#10;Viết nội dung chuẩn YMYL..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
          />
        </div>

        <button
          type="submit"
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Xuất bản bài viết</span>
        </button>
      </form>

      {/* Articles Table */}
      <section className="space-y-3">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          Danh sách bài viết ({articles.length})
        </h3>
        <div className="bg-white border border-[#E2DDD2] rounded-xl divide-y divide-[#E2DDD2]">
          {articles.map((art) => (
            <div
              key={art.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534A]">
                  <span
                    className={
                      art.status === 'published'
                        ? 'font-semibold text-[#1A4731]'
                        : 'font-semibold text-[#78350F]'
                    }
                  >
                    {art.status === 'published' ? 'Đã xuất bản' : 'Chờ duyệt'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{art.category_name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">/bai-viet/{art.slug}</span>
                </div>
                <p className="font-serif text-lg font-semibold text-[#1C1B18]">{art.title}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(art)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18] hover:bg-[#F8F6F1]"
                >
                  {art.status === 'published' ? 'Chuyển về Review' : 'Xuất bản'}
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
          ))}
        </div>
      </section>

      {/* Knowledge Units Grounding Library */}
      <section className="space-y-3">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          Kho Đơn vị Tri thức Grounding ({knowledgeUnits.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {knowledgeUnits.map((ku) => (
            <div key={ku.id} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#57534A]">
                <span className="font-mono font-semibold text-[#1A4731]">{ku.code}</span>
                <span>{ku.pillar_slug}</span>
              </div>
              <p className="font-semibold text-[#1C1B18]">{ku.topic}</p>
              <p className="text-sm text-[#57534A]">{ku.statement}</p>
              <p className="text-xs text-[#57534A] pt-2 border-t border-[#E2DDD2]">
                <strong className="text-[#1C1B18]">Ranh giới YMYL: </strong>
                {ku.safety_boundary}
              </p>
            </div>
          ))}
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
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [kvEntries, setKvEntries] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAdminSeoGeo(token);
      setItems(res.items);
      setKvEntries(res.kvEntries);
      const next: Record<string, string> = {};
      for (const s of res.items) next[s.id] = s.geo_direct_answer;
      setDrafts(next);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleSave = async (item: SeoGeoMetadata) => {
    try {
      await apiClient.updateSeoGeo(token, item.id, {
        geo_direct_answer: drafts[item.id] ?? item.geo_direct_answer,
      });
      setNotice(`Đã cập nhật Answer-First GEO cho ${item.route_path} và làm mới /llms.txt.`);
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  const handlePurgeCache = async () => {
    try {
      const res = await apiClient.purgeKvCache(token);
      setNotice(`Đã xóa ${res.purged} khóa KV Cache & tái tạo /llms.txt, /sitemap.xml.`);
      await load();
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
            Chỉnh sửa đoạn trích dẫn Answer-First cho AI Search và làm mới bộ nhớ đệm Edge (hiện có{' '}
            <span className="font-mono tabular-nums">{kvEntries}</span> mục).
          </p>
        </div>
        <button
          type="button"
          onClick={handlePurgeCache}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Làm mới Cache KV &amp; /llms.txt</span>
        </button>
      </div>

      {notice && (
        <p className="text-sm text-[#1A4731] bg-[#EDF5F0] border border-[#C6DFD0] rounded-xl px-4 py-3">
          {notice}
        </p>
      )}

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-[#1C1B18]">{item.meta_title}</p>
              <span className="font-mono text-xs text-[#57534A]">
                {item.route_path} · {item.schema_type} · Ưu tiên {item.llms_txt_priority}
              </span>
            </div>
            <label htmlFor={`geo-${item.id}`} className="block text-xs font-semibold text-[#57534A]">
              Khối Answer-First (40–60 từ)
            </label>
            <textarea
              id={`geo-${item.id}`}
              rows={2}
              value={drafts[item.id] ?? item.geo_direct_answer}
              onChange={(e) => setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
            <button
              type="button"
              onClick={() => handleSave(item)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-[#1A4731] text-[#1A4731] text-xs font-semibold hover:bg-[#1A4731]/5"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lưu thay đổi GEO</span>
            </button>
          </div>
        ))}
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
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
        reader.readAsDataURL(file);
      });

      const res = await apiClient.uploadMedia(token, {
        fileName: file.name,
        mimeType: file.type,
        base64Data,
        entityType: 'article',
        altText: altText.trim() || file.name,
      });
      setAltText('');
      setNotice(`Đã tải ảnh lên chualanh-r2 thành công: ${res.item.public_url}`);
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

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Thư viện Media Cloudflare R2 (chualanh-r2)
        </h2>
        <p className="text-sm text-[#57534A]">
          Tải ảnh định dạng JPG, PNG, WEBP, AVIF (≤ 5MB) để phục vụ qua <code>/api/files/:key</code>{' '}
          kèm ETag và Cache-Control 1 năm.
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

      <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="flex-1 space-y-1">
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
        <label className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] cursor-pointer whitespace-nowrap shrink-0">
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden flex flex-col"
          >
            <EditorialImage src={asset.public_url} alt={asset.alt_text} aspectClass="aspect-[4/3]" />
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#1C1B18] line-clamp-1">{asset.alt_text}</p>
                <p className="font-mono text-[11px] text-[#57534A] truncate">{asset.public_url}</p>
                <p className="text-xs text-[#57534A] tabular-nums">
                  {asset.mime_type} · {Math.round(asset.size_bytes / 1024)} KB
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyUrl(asset)}
                className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18] hover:bg-[#F8F6F1]"
              >
                {copiedId === asset.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1A4731]" aria-hidden="true" />
                    <span>Đã sao chép URL</span>
                  </>
                ) : (
                  <span>Sao chép đường dẫn</span>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
