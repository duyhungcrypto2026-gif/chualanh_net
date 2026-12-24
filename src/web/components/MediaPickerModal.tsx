import React, { useEffect, useState } from 'react';
import { Check, Image as ImageIcon, Search, Trash2, Upload, X } from 'lucide-react';
import type { R2MediaAsset } from '../../shared/types';
import { apiClient, ApiUnauthorizedError } from '../services/api';
import { EditorialImage } from './CoreEditorialBlocks';

async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

export function MediaPickerModal({
  isOpen,
  token,
  entityType,
  selectedUrl,
  onSelect,
  onClose,
  onUnauthorized,
}: {
  isOpen: boolean;
  token: string;
  entityType: 'article' | 'food' | 'herb' | 'protocol';
  selectedUrl?: string | null;
  onSelect: (asset: R2MediaAsset) => void;
  onClose: () => void;
  onUnauthorized: () => void;
}) {
  const [assets, setAssets] = useState<R2MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const res = await apiClient.getAdminMedia(token);
      setAssets(res.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không tải được thư viện ảnh R2.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setNotice(null);
      loadAssets();
    }
  }, [isOpen, token]);

  if (!isOpen) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    if (file.size > 5 * 1024 * 1024) {
      setError('Dung lượng ảnh tối đa là 5MB.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const base64Data = await readFileAsDataUrl(file);
      const res = await apiClient.uploadMedia(token, {
        fileName: file.name,
        mimeType: file.type,
        base64Data,
        entityType,
        altText: altText.trim() || file.name,
        caption: caption.trim() || undefined,
      });
      setAltText('');
      setCaption('');
      setNotice(`Đã tải lên chualanh-r2: ${res.item.public_url}`);
      await loadAssets();
      onSelect(res.item);
      onClose();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Tải ảnh lên R2 thất bại.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (e: React.MouseEvent, asset: R2MediaAsset) => {
    e.stopPropagation();
    setError(null);
    try {
      await apiClient.deleteMedia(token, asset.id);
      setAssets((prev) => prev.filter((item) => item.id !== asset.id));
      setNotice(`Đã xóa ảnh khỏi R2 (${asset.object_key}).`);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Xóa ảnh thất bại.');
    }
  };

  const filtered = assets.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.alt_text.toLowerCase().includes(q) ||
      item.object_key.toLowerCase().includes(q) ||
      item.entity_type.toLowerCase().includes(q)
    );
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D241F]/55 backdrop-blur-sm"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#F6F7F4] border border-[#DCE2D7] rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#FCFDFB] border-b border-[#DCE2D7] flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h3 id="media-picker-title" className="font-serif text-xl font-semibold text-[#1D241F]">
              Thư viện Ảnh Cloudflare R2 (chualanh-r2)
            </h3>
            <p className="text-xs text-[#536058]">
              Chọn ảnh có sẵn hoặc tải ảnh mới (WEBP, JPG, PNG, AVIF ≤ 5MB) để chèn vào nội dung.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thư viện chọn ảnh"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#536058] hover:bg-[#ECEFE9] transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* Upload & Search Bar */}
        <div className="px-5 sm:px-6 py-4 bg-[#FCFDFB]/90 border-b border-[#DCE2D7] space-y-3">
          {notice && (
            <p className="text-xs text-[#1E4D3B] bg-[#E6EFE9] border border-[#BDD6C6] rounded-xl px-3.5 py-2">
              {notice}
            </p>
          )}
          {error && (
            <p role="alert" className="text-xs text-[#9A3434] bg-[#FBF2F2] border border-[#E6CACA] rounded-xl px-3.5 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5 space-y-1">
              <label htmlFor="picker-alt" className="block text-xs font-semibold text-[#536058]">
                Alt text chuẩn SEO cho ảnh tải mới
              </label>
              <input
                id="picker-alt"
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Mô tả nội dung ảnh..."
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C8D2C2] bg-[#F6F7F4] text-sm text-[#1D241F]"
              />
            </div>
            <div className="md:col-span-4 space-y-1">
              <label htmlFor="picker-caption" className="block text-xs font-semibold text-[#536058]">
                Chú thích ảnh (tùy chọn)
              </label>
              <input
                id="picker-caption"
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Nguồn hoặc ghi chú minh họa..."
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C8D2C2] bg-[#F6F7F4] text-sm text-[#1D241F]"
              />
            </div>
            <div className="md:col-span-3">
              <label className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#1E4D3B] text-white text-xs sm:text-sm font-semibold hover:bg-[#163B2D] cursor-pointer whitespace-nowrap transition-colors">
                <Upload className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>{uploading ? 'Đang tải lên...' : 'Tải ảnh mới & Chọn'}</span>
                <input
                  type="file"
                  accept="image/webp,image/jpeg,image/png,image/avif"
                  onChange={handleUpload}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#536058] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm ảnh trong thư viện R2"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo alt text, nhóm hoặc đường dẫn R2..."
              className="w-full min-h-[40px] pl-10 pr-3.5 rounded-xl border border-[#C8D2C2] bg-[#FCFDFB] text-sm text-[#1D241F]"
            />
          </div>
        </div>

        {/* Media Grid */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <p className="text-sm text-[#536058] text-center py-10">Đang tải danh sách ảnh trên R2...</p>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 space-y-2 text-[#536058]">
              <ImageIcon className="w-8 h-8 mx-auto text-[#1E4D3B]/50" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-sm">Chưa có ảnh khớp trong thư viện R2. Hãy tải ảnh mới ở thanh phía trên.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((asset) => {
                const isSelected = selectedUrl === asset.public_url;
                return (
                  <div
                    key={asset.id}
                    className={`bg-[#FCFDFB] border rounded-2xl overflow-hidden flex flex-col transition-colors ${
                      isSelected ? 'border-[#1E4D3B] ring-2 ring-[#1E4D3B]/20' : 'border-[#DCE2D7]'
                    }`}
                  >
                    <EditorialImage src={asset.public_url} alt={asset.alt_text} aspectClass="aspect-video" watermarked={false} />
                    <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-[#1D241F] line-clamp-1">
                          {asset.alt_text}
                        </p>
                        <p className="font-mono text-[11px] text-[#536058] truncate">
                          {asset.public_url}
                        </p>
                        <p className="text-[11px] text-[#536058] tabular-nums">
                          {asset.entity_type} · {Math.round(asset.size_bytes / 1024)} KB
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(asset);
                            onClose();
                          }}
                          className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'bg-[#1E4D3B] text-white'
                              : 'border border-[#1E4D3B] text-[#1E4D3B] hover:bg-[#1E4D3B]/5'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>{isSelected ? 'Đang chọn' : 'Chèn ảnh này'}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Xóa ảnh ${asset.alt_text}`}
                          onClick={(e) => handleDelete(e, asset)}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#E6CACA] text-[#9A3434] hover:bg-[#FBF2F2] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
