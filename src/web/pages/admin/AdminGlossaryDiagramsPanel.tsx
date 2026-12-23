import React, { useEffect, useState } from 'react';
import { BookMarked, Check, Copy, Layers, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import type { DiagramItem, GlossaryTerm } from '../../../shared/types';
import { sanitizeSvgMarkup } from '../../../shared/diagramShortcode';
import { apiClient, ApiUnauthorizedError } from '../../services/api';

const SAMPLE_SVG = `<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ minh họa">
  <rect width="640" height="200" rx="14" fill="#FAF8F5" stroke="#E2DDD2"/>
  <text x="320" y="95" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="700" fill="#1A4731">Sơ đồ biên tập chualanh.net</text>
  <text x="320" y="128" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#57534A">Chỉnh sửa mã SVG trực tiếp tại đây</text>
</svg>`;

export function AdminGlossaryDiagramsPanel({
  token,
  onUnauthorized,
  onDataMutated,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
}) {
  const [tab, setTab] = useState<'glossary' | 'diagrams'>('glossary');
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [diagrams, setDiagrams] = useState<DiagramItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Glossary Form
  const [editingTermId, setEditingTermId] = useState<string | null>(null);
  const [termName, setTermName] = useState('');
  const [termDef, setTermDef] = useState('');
  const [termRoute, setTermRoute] = useState('/thuc-pham');

  // Diagram Form
  const [editingDiagId, setEditingDiagId] = useState<string | null>(null);
  const [diagTitle, setDiagTitle] = useState('');
  const [diagSlug, setDiagSlug] = useState('');
  const [diagCaption, setDiagCaption] = useState('');
  const [diagSvg, setDiagSvg] = useState(SAMPLE_SVG);

  const load = async () => {
    try {
      const [gRes, dRes] = await Promise.all([
        apiClient.getAdminGlossary(token),
        apiClient.getAdminDiagrams(token),
      ]);
      setTerms(gRes.items);
      setDiagrams(dRes.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const resetTermForm = () => {
    setEditingTermId(null);
    setTermName('');
    setTermDef('');
    setTermRoute('/thuc-pham');
  };

  const resetDiagForm = () => {
    setEditingDiagId(null);
    setDiagTitle('');
    setDiagSlug('');
    setDiagCaption('');
    setDiagSvg(SAMPLE_SVG);
  };

  const handleSaveTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const payload = {
        term: termName,
        short_definition: termDef,
        related_route: termRoute.trim() || null,
      };
      if (editingTermId) {
        await apiClient.updateGlossaryTerm(token, editingTermId, payload);
        setNotice(`Đã cập nhật thuật ngữ "${termName}".`);
      } else {
        await apiClient.createGlossaryTerm(token, payload);
        setNotice(`Đã thêm thuật ngữ mới "${termName}" vào từ điển chạm-để-xem.`);
      }
      resetTermForm();
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Lưu thuật ngữ thất bại.');
    }
  };

  const handleDeleteTerm = async (item: GlossaryTerm) => {
    setError(null);
    try {
      await apiClient.deleteGlossaryTerm(token, item.id);
      if (editingTermId === item.id) resetTermForm();
      setNotice(`Đã xóa thuật ngữ "${item.term}".`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Xóa thuật ngữ thất bại.');
    }
  };

  const handleSaveDiagram = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const payload = {
        title: diagTitle,
        slug: diagSlug.trim() || undefined,
        caption: diagCaption,
        svg_content: diagSvg,
      };
      if (editingDiagId) {
        await apiClient.updateDiagram(token, editingDiagId, payload);
        setNotice(`Đã cập nhật sơ đồ "${diagTitle}".`);
      } else {
        await apiClient.createDiagram(token, payload);
        setNotice(`Đã thêm sơ đồ "${diagTitle}" (dùng [diagram slug="..."] trong bài viết).`);
      }
      resetDiagForm();
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Lưu sơ đồ thất bại.');
    }
  };

  const handleDeleteDiagram = async (item: DiagramItem) => {
    setError(null);
    try {
      await apiClient.deleteDiagram(token, item.id);
      if (editingDiagId === item.id) resetDiagForm();
      setNotice(`Đã xóa sơ đồ "${item.title}".`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Xóa sơ đồ thất bại.');
    }
  };

  const handleCopyShortcode = async (slug: string) => {
    try {
      await navigator.clipboard.writeText(`[diagram slug="${slug}"]`);
      setCopiedSlug(slug);
      window.setTimeout(() => setCopiedSlug(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-glossary-diagrams-panel">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
            Từ điển Chạm-để-Xem &amp; Kho Sơ đồ Biên tập (SVG)
          </h2>
          <p className="text-sm text-[#57534A]">
            Quản lý thuật ngữ tự động gạch chân trong bài viết và sơ đồ nhúng qua shortcode{' '}
            <code>[diagram slug=&quot;...&quot;]</code>.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setTab('glossary')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'glossary' ? 'bg-white text-[#1A4731] shadow-sm' : 'text-[#57534A]'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Từ điển ({terms.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('diagrams')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'diagrams' ? 'bg-white text-[#1A4731] shadow-sm' : 'text-[#57534A]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sơ đồ SVG ({diagrams.length})</span>
          </button>
        </div>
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

      {tab === 'glossary' ? (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveTerm}
            className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
                {editingTermId ? 'Chỉnh sửa thuật ngữ' : 'Thêm thuật ngữ mới'}
              </h3>
              {editingTermId && (
                <button
                  type="button"
                  onClick={resetTermForm}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534A]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hủy sửa</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="gl-term" className="block text-xs font-semibold text-[#57534A]">
                  Thuật ngữ hiển thị trong bài
                </label>
                <input
                  id="gl-term"
                  type="text"
                  value={termName}
                  onChange={(e) => setTermName(e.target.value)}
                  placeholder="Ví dụ: Câu số 5, tương Miso, Giấc ngủ Giờ Vàng..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="gl-route" className="block text-xs font-semibold text-[#57534A]">
                  Đường dẫn liên quan (tùy chọn)
                </label>
                <input
                  id="gl-route"
                  type="text"
                  value={termRoute}
                  onChange={(e) => setTermRoute(e.target.value)}
                  placeholder="/thuc-pham hoặc /phac-do"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="gl-def" className="block text-xs font-semibold text-[#57534A]">
                Giải thích ngắn (1–2 câu dễ hiểu)
              </label>
              <textarea
                id="gl-def"
                rows={2}
                value={termDef}
                onChange={(e) => setTermDef(e.target.value)}
                placeholder="Giải thích trung lập, chuẩn YMYL..."
                className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
              />
            </div>

            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
            >
              {editingTermId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingTermId ? 'Lưu cập nhật thuật ngữ' : 'Thêm vào từ điển'}</span>
            </button>
          </form>

          <div className="bg-white border border-[#E2DDD2] rounded-xl divide-y divide-[#E2DDD2]">
            {terms.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-base font-semibold text-[#1C1B18]">
                      {item.term}
                    </span>
                    <span className="font-mono text-xs text-[#57534A]">({item.slug})</span>
                    {item.related_route && (
                      <span className="font-mono text-xs text-[#1A4731]">{item.related_route}</span>
                    )}
                  </div>
                  <p className="text-sm text-[#57534A] leading-relaxed">{item.short_definition}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTermId(item.id);
                      setTermName(item.term);
                      setTermDef(item.short_definition);
                      setTermRoute(item.related_route || '');
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18] hover:bg-[#F8F6F1]"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa thuật ngữ ${item.term}`}
                    onClick={() => handleDeleteTerm(item)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5B8B8] text-[#9F2B2B] hover:bg-[#FDF4F4]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveDiagram}
            className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
                {editingDiagId ? 'Chỉnh sửa sơ đồ SVG' : 'Tạo sơ đồ SVG biên tập mới'}
              </h3>
              {editingDiagId && (
                <button
                  type="button"
                  onClick={resetDiagForm}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534A]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hủy sửa</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="diag-title" className="block text-xs font-semibold text-[#57534A]">
                  Tiêu đề sơ đồ
                </label>
                <input
                  id="diag-title"
                  type="text"
                  value={diagTitle}
                  onChange={(e) => setDiagTitle(e.target.value)}
                  placeholder="Ví dụ: Sơ đồ Nhịp thở cơ hoành 4 thì"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="diag-slug" className="block text-xs font-semibold text-[#57534A]">
                  Slug shortcode (tự sinh nếu bỏ trống)
                </label>
                <input
                  id="diag-slug"
                  type="text"
                  value={diagSlug}
                  onChange={(e) => setDiagSlug(e.target.value)}
                  placeholder="so-do-tho-4-thi"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="diag-caption" className="block text-xs font-semibold text-[#57534A]">
                Chú thích dưới sơ đồ (Caption)
              </label>
              <input
                id="diag-caption"
                type="text"
                value={diagCaption}
                onChange={(e) => setDiagCaption(e.target.value)}
                placeholder="Giải thích ngắn về sơ đồ..."
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="diag-svg" className="block text-xs font-semibold text-[#57534A]">
                Mã SVG sạch (bắt đầu bằng &lt;svg, không chứa script)
              </label>
              <textarea
                id="diag-svg"
                rows={4}
                value={diagSvg}
                onChange={(e) => setDiagSvg(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
            >
              {editingDiagId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingDiagId ? 'Lưu cập nhật sơ đồ' : 'Lưu sơ đồ mới'}</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {diagrams.map((diag) => (
              <div
                key={diag.id}
                className="bg-white border border-[#E2DDD2] rounded-xl p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-base font-semibold text-[#1C1B18]">
                        {diag.title}
                      </p>
                      <p className="font-mono text-xs text-[#1A4731]">
                        [diagram slug=&quot;{diag.slug}&quot;]
                      </p>
                    </div>
                  </div>
                  <div
                    className="w-full rounded-lg overflow-hidden border border-[#E2DDD2] [&_svg]:w-full [&_svg]:h-auto"
                    dangerouslySetInnerHTML={{ __html: sanitizeSvgMarkup(diag.svg_content) }}
                  />
                  <p className="text-xs text-[#57534A]">{diag.caption}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2DDD2]">
                  <button
                    type="button"
                    onClick={() => handleCopyShortcode(diag.slug)}
                    className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1A4731] text-xs font-semibold text-[#1A4731] hover:bg-[#1A4731]/5"
                  >
                    {copiedSlug === diag.slug ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Đã chép shortcode</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Chép shortcode</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDiagId(diag.id);
                      setDiagTitle(diag.title);
                      setDiagSlug(diag.slug);
                      setDiagCaption(diag.caption);
                      setDiagSvg(diag.svg_content || '');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18]"
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    aria-label={`Xóa sơ đồ ${diag.title}`}
                    onClick={() => handleDeleteDiagram(diag)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E5B8B8] text-[#9F2B2B]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
