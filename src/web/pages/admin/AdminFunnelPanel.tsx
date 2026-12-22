import React, { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink, Save } from 'lucide-react';
import type { FunnelClickEvent, FunnelCtaMapping, FunnelDestination } from '../../../shared/types';
import { apiClient, ApiUnauthorizedError } from '../../services/api';

export function AdminFunnelPanel({
  token,
  onUnauthorized,
  onDataMutated,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
}) {
  const [destinations, setDestinations] = useState<FunnelDestination[]>([]);
  const [ctas, setCtas] = useState<FunnelCtaMapping[]>([]);
  const [clicks, setClicks] = useState<FunnelClickEvent[]>([]);
  const [draftUrls, setDraftUrls] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAdminFunnel(token);
      setDestinations(res.destinations);
      setCtas(res.ctas);
      setClicks(res.recentClicks);
      const nextDrafts: Record<string, string> = {};
      for (const d of res.destinations) {
        nextDrafts[d.id] = d.base_url;
      }
      setDraftUrls(nextDrafts);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không tải được cấu hình phễu.');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleSaveDestination = async (dest: FunnelDestination) => {
    setSavingId(dest.id);
    setNotice(null);
    setError(null);
    try {
      const nextUrl = (draftUrls[dest.id] || '').trim();
      if (!nextUrl) {
        setError('Vui lòng nhập đường dẫn đích hợp lệ.');
        return;
      }
      const isPlaceholder = /^https:\/\/\[[A-Z0-9_]+\]$/.test(nextUrl);
      if (!isPlaceholder && !/^https:\/\/[^/\s]+/i.test(nextUrl)) {
        setError('Đường dẫn đích bán hàng phải bắt đầu bằng https:// và trỏ tới tên miền hợp lệ.');
        return;
      }
      await apiClient.updateFunnelDestination(token, dest.id, {
        ...dest,
        base_url: nextUrl,
      });
      setNotice(`Đã cập nhật đích phễu "${dest.label}" — áp dụng ngay cho toàn bộ liên kết /go/*.`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Cập nhật thất bại.');
    } finally {
      setSavingId(null);
    }
  };

  const placeholderDestinations = destinations.filter(
    (d) => d.base_url.includes('[') || d.base_url.includes(']')
  );

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Quản trị Phễu Đại Dương Sâu (/go/:ctaSlug)
        </h2>
        <p className="text-sm text-[#57534A]">
          Thay đổi 3 đích bán hàng tập trung 1 lần duy nhất tại đây để tự động cập nhật toàn site
          kèm tham số UTM và ghi nhận click bất đồng bộ.
        </p>
      </div>

      {placeholderDestinations.length > 0 && (
        <div
          role="alert"
          data-testid="funnel-placeholder-warning"
          className="flex items-start gap-3 text-sm text-[#9F2B2B] bg-[#FDF4F4] border border-[#E5B8B8] rounded-xl px-4 py-3.5"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              Cảnh báo trước khi Go-Live: Còn {placeholderDestinations.length} đích phễu đang dùng URL placeholder ([...])
            </p>
            <p className="text-xs leading-relaxed text-[#7F1D1D]">
              Vui lòng thay thế bằng tên miền <code>https://</code> thực tế cho:{' '}
              {placeholderDestinations.map((d) => d.label).join(', ')}.
            </p>
          </div>
        </div>
      )}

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

      {/* 3 Central Funnel Destinations */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          01. Ba đích bán hàng &amp; tư vấn tập trung
        </h3>
        <div className="space-y-4">
          {destinations.map((dest) => {
            const hasPlaceholder = (draftUrls[dest.id] ?? dest.base_url).includes('[');
            return (
            <div
              key={dest.id}
              className={`bg-white border rounded-xl p-5 space-y-3 ${
                hasPlaceholder ? 'border-[#E5B8B8]' : 'border-[#E2DDD2]'
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#1C1B18]">{dest.label}</p>
                  <p className="text-xs text-[#57534A]">{dest.description}</p>
                </div>
                <span className="font-mono text-xs text-[#57534A]">{dest.code}</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <label className="sr-only" htmlFor={`dest-url-${dest.id}`}>
                  Đường dẫn cho {dest.label}
                </label>
                <input
                  id={`dest-url-${dest.id}`}
                  type="text"
                  value={draftUrls[dest.id] ?? dest.base_url}
                  onChange={(e) =>
                    setDraftUrls((prev) => ({ ...prev, [dest.id]: e.target.value }))
                  }
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] font-mono text-sm text-[#1C1B18] focus:outline-none focus:border-[#1A4731]"
                />
                <button
                  type="button"
                  disabled={savingId === dest.id}
                  onClick={() => handleSaveDestination(dest)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{savingId === dest.id ? 'Đang lưu...' : 'Lưu đường dẫn'}</span>
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </section>

      {/* Contextual CTA Mappings */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          02. Ánh xạ CTA ngữ cảnh (/go/:ctaSlug)
        </h3>
        <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2DDD2] bg-[#F8F6F1] text-xs text-[#57534A]">
              <tr>
                <th className="py-3 px-4 font-semibold">Đường dẫn Edge</th>
                <th className="py-3 px-4 font-semibold">Tiêu đề hộp CTA</th>
                <th className="py-3 px-4 font-semibold">Chiến dịch UTM</th>
                <th className="py-3 px-4 font-semibold">Kiểm thử</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD2]">
              {ctas.map((cta) => (
                <tr key={cta.id}>
                  <td className="py-3 px-4 font-mono text-xs text-[#1A4731]">
                    /go/{cta.cta_slug}
                  </td>
                  <td className="py-3 px-4 text-[#1C1B18] font-medium">{cta.headline}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[#57534A]">
                    {cta.utm_campaign}
                  </td>
                  <td className="py-3 px-4">
                    <a
                      href={`/go/${encodeURIComponent(cta.cta_slug)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A4731] hover:underline"
                    >
                      <span>Mở thử</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Funnel Click Events */}
      <section className="space-y-3">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          03. Nhật ký lượt nhấp gần đây ({clicks.length})
        </h3>
        <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E2DDD2] bg-[#F8F6F1] text-xs text-[#57534A]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Thời gian</th>
                <th className="py-2.5 px-4 font-semibold">CTA Slug</th>
                <th className="py-2.5 px-4 font-semibold">Trang nguồn</th>
                <th className="py-2.5 px-4 font-semibold">Thiết bị</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD2]">
              {clicks.slice(0, 10).map((clk) => (
                <tr key={clk.id}>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#57534A] tabular-nums">
                    {clk.clicked_at.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#1C1B18]">{clk.cta_slug}</td>
                  <td className="py-2.5 px-4 text-xs text-[#57534A]">{clk.referrer_path}</td>
                  <td className="py-2.5 px-4 text-xs text-[#57534A]">{clk.user_agent_group}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
