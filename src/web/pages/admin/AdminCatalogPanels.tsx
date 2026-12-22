import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Search, ShieldAlert, Trash2, Upload } from 'lucide-react';
import type {
  AustralianHerb,
  FoodClassification,
  FoodItem,
  HealingProtocol,
  HerbRiskLevel,
  KnowledgeUnit,
  YinYangScore,
} from '../../../shared/types';
import { apiClient, ApiUnauthorizedError } from '../../services/api';
import { MediaPickerModal } from '../../components/MediaPickerModal';

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.readAsDataURL(file);
  });
}

export function AdminFoodsPanel({
  token,
  onUnauthorized,
  onDataMutated,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
}) {
  const [items, setItems] = useState<FoodItem[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | FoodClassification>('all');
  const [name, setName] = useState('');
  const [classification, setClassification] = useState<FoodClassification>('prefer_q5');
  const [yinYang, setYinYang] = useState<YinYangScore>('balanced');
  const [foodGroup, setFoodGroup] = useState('Ngũ cốc nguyên hạt');
  const [summary, setSummary] = useState('');
  const [cookingTip, setCookingTip] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAdminFoods(token);
      setItems(res.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const base64Data = await fileToDataUrl(file);
      const res = await apiClient.uploadMedia(token, {
        fileName: file.name,
        mimeType: file.type,
        base64Data,
        entityType: 'food',
        altText: name.trim() || file.name,
      });
      setImageUrl(res.item.public_url);
      setNotice(`Đã tải ảnh lên R2: ${res.item.public_url}`);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await apiClient.createFood(token, {
        name,
        classification,
        yin_yang_score: yinYang,
        food_group: foodGroup,
        summary,
        cooking_tip: cookingTip,
        image_url: imageUrl || null,
      });
      setName('');
      setSummary('');
      setCookingTip('');
      setImageUrl('');
      setNotice('Đã thêm thực phẩm mới và đồng bộ kho tra cứu công khai.');
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không thêm được thực phẩm.');
    }
  };

  const handleDelete = async (item: FoodItem) => {
    try {
      await apiClient.deleteFood(token, item.id);
      setNotice(`Đã xóa thực phẩm "${item.name}".`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  const visible = items.filter((item) => {
    const matchFilter = filter === 'all' || item.classification === filter;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.name_unsigned.toLowerCase().includes(q) ||
      item.food_group.toLowerCase().includes(q);
    return matchFilter && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Quản lý Thực phẩm Thực dưỡng (Câu 3 &amp; Câu 5)
        </h2>
        <p className="text-sm text-[#57534A]">
          Thêm, phân loại Âm–Dương và tự động tắt nút CTA mua hàng với nhóm Câu 3 cần tạm tránh.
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

      <form onSubmit={handleCreate} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">Thêm thực phẩm mới</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 space-y-1">
            <label htmlFor="food-name" className="block text-xs font-semibold text-[#57534A]">
              Tên thực phẩm
            </label>
            <input
              id="food-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Trà gạo lứt rang đậu đỏ"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="food-class" className="block text-xs font-semibold text-[#57534A]">
              Phân nhóm
            </label>
            <select
              id="food-class"
              value={classification}
              onChange={(e) => setClassification(e.target.value as FoodClassification)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            >
              <option value="prefer_q5">Câu 5 — Nên ưu tiên</option>
              <option value="avoid_q3">Câu 3 — Nên tạm tránh</option>
              <option value="conditional">Dùng có điều kiện</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="food-yy" className="block text-xs font-semibold text-[#57534A]">
              Tính Âm–Dương
            </label>
            <select
              id="food-yy"
              value={yinYang}
              onChange={(e) => setYinYang(e.target.value as YinYangScore)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            >
              <option value="balanced">Quân bình</option>
              <option value="yang">Dương ôn hòa</option>
              <option value="yin">Âm dịu</option>
              <option value="strongly_yin">Âm mạnh</option>
              <option value="strongly_yang">Dương mạnh</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="food-group" className="block text-xs font-semibold text-[#57534A]">
              Nhóm nguyên liệu
            </label>
            <input
              id="food-group"
              type="text"
              value={foodGroup}
              onChange={(e) => setFoodGroup(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="food-tip" className="block text-xs font-semibold text-[#57534A]">
              Mẹo chế biến
            </label>
            <input
              id="food-tip"
              type="text"
              value={cookingTip}
              onChange={(e) => setCookingTip(e.target.value)}
              placeholder="Cách nấu hoặc kết hợp dễ tiêu hóa..."
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="food-summary" className="block text-xs font-semibold text-[#57534A]">
            Mô tả công dụng tham khảo
          </label>
          <textarea
            id="food-summary"
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Giải thích ngắn gọn vai trò dinh dưỡng và tác động lên tiêu hóa..."
            className="w-full px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Thêm thực phẩm</span>
          </button>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#1A4731] text-sm font-medium text-[#1A4731] hover:bg-[#1A4731]/5"
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>Chọn ảnh R2</span>
          </button>
          <label className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D8D1C2] text-sm font-medium text-[#1C1B18] hover:bg-[#F8F6F1] cursor-pointer">
            <Upload className="w-4 h-4 text-[#1A4731]" aria-hidden="true" />
            <span>{uploading ? 'Đang tải lên R2...' : imageUrl ? 'Đã gắn ảnh R2' : 'Tải nhanh lên R2'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleUploadImage}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </div>
      </form>

      <MediaPickerModal
        isOpen={pickerOpen}
        token={token}
        entityType="food"
        selectedUrl={imageUrl}
        onSelect={(asset) => {
          setImageUrl(asset.public_url);
          setNotice(`Đã chọn ảnh thực phẩm từ R2: ${asset.public_url}`);
        }}
        onClose={() => setPickerOpen(false)}
        onUnauthorized={onUnauthorized}
      />

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#57534A] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            aria-label="Tìm thực phẩm trong quản trị"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên thực phẩm hoặc nhóm..."
            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[#D8D1C2] bg-white text-sm"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg overflow-x-auto">
          {(
            [
              ['all', 'Tất cả'],
              ['prefer_q5', 'Câu 5'],
              ['avoid_q3', 'Câu 3'],
              ['conditional', 'Điều kiện'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                filter === val ? 'bg-white text-[#1A4731] font-semibold' : 'text-[#57534A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E2DDD2] rounded-xl divide-y divide-[#E2DDD2]">
        {visible.map((item) => (
          <div key={item.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs text-[#57534A]">
                <span className="font-semibold text-[#1A4731]">
                  {item.classification === 'prefer_q5'
                    ? 'Câu 5 ưu tiên'
                    : item.classification === 'avoid_q3'
                    ? 'Câu 3 tạm tránh'
                    : 'Có điều kiện'}
                </span>
                {' · '}
                {item.food_group}
                {' · '}
                <span className="font-mono">/thuc-pham/{item.slug}</span>
              </p>
              <p className="font-serif text-base font-semibold text-[#1C1B18] truncate">{item.name}</p>
            </div>
            <button
              type="button"
              aria-label={`Xóa thực phẩm ${item.name}`}
              onClick={() => handleDelete(item)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E5B8B8] text-[#9F2B2B] hover:bg-[#FDF4F4] shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminHerbsPanel({
  token,
  onUnauthorized,
  onDataMutated,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
}) {
  const [items, setItems] = useState<AustralianHerb[]>([]);
  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | HerbRiskLevel>('all');
  const [name, setName] = useState('');
  const [englishName, setEnglishName] = useState('');
  const [organSystem, setOrganSystem] = useState('Hệ miễn dịch & Phục hồi thể trạng');
  const [riskLevel, setRiskLevel] = useState<HerbRiskLevel>('low');
  const [priceVnd, setPriceVnd] = useState('1200000');
  const [spec, setSpec] = useState('Lọ 60 viên nang · Xuất xứ Úc');
  const [summary, setSummary] = useState('');
  const [warning, setWarning] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAdminHerbs(token);
      setItems(res.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.createHerb(token, {
        name,
        english_name: englishName || name,
        organ_system: organSystem,
        risk_level: riskLevel,
        reference_price_vnd: riskLevel === 'high_toxicity_risk' ? 0 : Number(priceVnd || 0),
        specification: spec,
        summary,
        safety_warning: warning || 'Thực phẩm tham khảo, không thay thế thuốc bác sĩ.',
        image_url: imageUrl || null,
        cta_slug: riskLevel === 'high_toxicity_risk' ? null : 'mua-immune-reviver',
      });
      setName('');
      setEnglishName('');
      setSummary('');
      setWarning('');
      setImageUrl('');
      setNotice(
        res.item.risk_level === 'high_toxicity_risk'
          ? `Đã lưu hồ sơ cảnh báo độc tính cao "${res.item.name}" — tự động khóa toàn bộ CTA thương mại.`
          : `Đã thêm hồ sơ dược thảo Úc "${res.item.name}".`
      );
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không thêm được dược thảo.');
    }
  };

  const handleDelete = async (item: AustralianHerb) => {
    try {
      await apiClient.deleteHerb(token, item.id);
      setNotice(`Đã xóa hồ sơ "${item.name}".`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  const visible = items.filter((h) => {
    const matchRisk = riskFilter === 'all' || h.risk_level === riskFilter;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      h.name.toLowerCase().includes(q) ||
      h.english_name.toLowerCase().includes(q) ||
      h.organ_system.toLowerCase().includes(q);
    return matchRisk && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Quản lý Hồ sơ Dược thảo Úc &amp; An toàn YMYL
        </h2>
        <p className="text-sm text-[#57534A]">
          Nhóm <span className="font-mono">high_toxicity_risk</span> luôn tự động gỡ nút mua hàng ở tầng máy chủ.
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

      <form onSubmit={handleCreate} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">Thêm hồ sơ dược thảo Úc</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="herb-name" className="block text-xs font-semibold text-[#57534A]">
              Tên dược thảo
            </label>
            <input
              id="herb-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Olive Leaf Extract Úc"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="herb-organ" className="block text-xs font-semibold text-[#57534A]">
              Hệ cơ quan
            </label>
            <input
              id="herb-organ"
              type="text"
              value={organSystem}
              onChange={(e) => setOrganSystem(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="herb-risk" className="block text-xs font-semibold text-[#57534A]">
              Mức rủi ro YMYL
            </label>
            <select
              id="herb-risk"
              value={riskLevel}
              onChange={(e) => setRiskLevel(e.target.value as HerbRiskLevel)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            >
              <option value="low">Rủi ro thấp (Cho phép CTA)</option>
              <option value="moderate_caution">Thận trọng tương tác thuốc</option>
              <option value="high_toxicity_risk">Độc tính cao (Khóa CTA tuyệt đối)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label htmlFor="herb-en" className="block text-xs font-semibold text-[#57534A]">
              Tên tiếng Anh / Khoa học
            </label>
            <input
              id="herb-en"
              type="text"
              value={englishName}
              onChange={(e) => setEnglishName(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="herb-price" className="block text-xs font-semibold text-[#57534A]">
              Giá tham khảo (VNĐ)
            </label>
            <input
              id="herb-price"
              type="number"
              disabled={riskLevel === 'high_toxicity_risk'}
              value={riskLevel === 'high_toxicity_risk' ? '0' : priceVnd}
              onChange={(e) => setPriceVnd(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] font-mono tabular-nums text-sm disabled:opacity-50"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="herb-spec" className="block text-xs font-semibold text-[#57534A]">
              Quy cách đóng gói
            </label>
            <input
              id="herb-spec"
              type="text"
              value={spec}
              onChange={(e) => setSpec(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
        </div>

        {riskLevel === 'high_toxicity_risk' && (
          <div
            role="alert"
            className="flex items-start gap-2.5 text-xs text-[#9F2B2B] bg-[#FDF4F4] border border-[#E5B8B8] rounded-lg px-3.5 py-2.5"
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>Khóa cứng an toàn YMYL:</strong> Trường <code>cta_slug</code> và giá bán bị
              vô hiệu hóa hoàn toàn cho nhóm <code>high_toxicity_risk</code>; hồ sơ chỉ hiển thị
              cảnh báo độc tính thuần giáo dục.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="herb-summary" className="block text-xs font-semibold text-[#57534A]">
              Tổng quan hồ sơ
            </label>
            <textarea
              id="herb-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="herb-warn" className="block text-xs font-semibold text-[#57534A]">
              Cảnh báo an toàn &amp; tương tác
            </label>
            <textarea
              id="herb-warn"
              rows={2}
              value={warning}
              onChange={(e) => setWarning(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Lưu hồ sơ dược thảo</span>
          </button>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#1A4731] text-sm font-medium text-[#1A4731] hover:bg-[#1A4731]/5"
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>{imageUrl ? 'Đổi ảnh R2 đã chọn' : 'Chọn ảnh từ Thư viện R2'}</span>
          </button>
        </div>
      </form>

      <MediaPickerModal
        isOpen={pickerOpen}
        token={token}
        entityType="herb"
        selectedUrl={imageUrl}
        onSelect={(asset) => {
          setImageUrl(asset.public_url);
          setNotice(`Đã chọn ảnh dược thảo từ R2: ${asset.public_url}`);
        }}
        onClose={() => setPickerOpen(false)}
        onUnauthorized={onUnauthorized}
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#57534A] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            aria-label="Tìm dược thảo trong quản trị"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên thảo mộc hoặc hệ cơ quan..."
            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-lg border border-[#D8D1C2] bg-white text-sm"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg overflow-x-auto">
          {(
            [
              ['all', 'Tất cả'],
              ['low', 'Rủi ro thấp'],
              ['moderate_caution', 'Thận trọng'],
              ['high_toxicity_risk', 'Độc tính cao'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setRiskFilter(val)}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                riskFilter === val ? 'bg-white text-[#1A4731] font-semibold' : 'text-[#57534A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E2DDD2] rounded-xl divide-y divide-[#E2DDD2]">
        {visible.map((herb) => (
          <div key={herb.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534A]">
                {herb.risk_level === 'high_toxicity_risk' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#9F2B2B]">
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    Độc tính cao (CTA đã khóa)
                  </span>
                ) : (
                  <span className="font-semibold text-[#1A4731]">
                    {herb.risk_level === 'moderate_caution' ? 'Thận trọng' : 'Rủi ro thấp'}
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span>{herb.organ_system}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {herb.reference_price_vnd > 0
                    ? `${herb.reference_price_vnd.toLocaleString('vi-VN')} đ`
                    : 'Không kinh doanh'}
                </span>
              </div>
              <p className="font-serif text-base font-semibold text-[#1C1B18] truncate">{herb.name}</p>
            </div>
            <button
              type="button"
              aria-label={`Xóa dược thảo ${herb.name}`}
              onClick={() => handleDelete(herb)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E5B8B8] text-[#9F2B2B] hover:bg-[#FDF4F4] shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminKnowledgeAndProtocolsPanel({
  token,
  onUnauthorized,
  onDataMutated,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
}) {
  const [units, setUnits] = useState<KnowledgeUnit[]>([]);
  const [protocols, setProtocols] = useState<HealingProtocol[]>([]);
  const [topic, setTopic] = useState('');
  const [pillarSlug, setPillarSlug] = useState('thuc-duong-hien-dai');
  const [statement, setStatement] = useState('');
  const [practicalHabit, setPracticalHabit] = useState('');
  const [safetyBoundary, setSafetyBoundary] = useState('');
  const [pickingProtocolId, setPickingProtocolId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [kuRes, protoRes] = await Promise.all([
        apiClient.getKnowledgeUnits(token),
        apiClient.getAdminProtocols(token),
      ]);
      setUnits(kuRes.items);
      setProtocols(protoRes.items);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleCreateKu = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await apiClient.createKnowledgeUnit(token, {
        topic,
        pillar_slug: pillarSlug,
        statement,
        practical_habit: practicalHabit,
        safety_boundary: safetyBoundary,
      });
      setTopic('');
      setStatement('');
      setPracticalHabit('');
      setSafetyBoundary('');
      setNotice('Đã bổ sung Đơn vị Tri thức gốc vào kho Grounding AI.');
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không thêm được đơn vị tri thức.');
    }
  };

  const handleDeleteKu = async (ku: KnowledgeUnit) => {
    try {
      await apiClient.deleteKnowledgeUnit(token, ku.id);
      setNotice(`Đã xóa đơn vị tri thức ${ku.code}.`);
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          Kho Tri thức Gốc (Grounding RAG) &amp; Phác đồ
        </h2>
        <p className="text-sm text-[#57534A]">
          Nguồn dữ liệu duy nhất mà AI Content Factory được phép trích xuất khi lập dàn ý và soạn thảo bài mới.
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

      <form onSubmit={handleCreateKu} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">Thêm Đơn vị Tri thức Gốc</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 space-y-1">
            <label htmlFor="ku-topic" className="block text-xs font-semibold text-[#57534A]">
              Chủ đề tri thức
            </label>
            <input
              id="ku-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ví dụ: Nguyên tắc kết hợp tương Miso không đun sôi"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ku-pillar" className="block text-xs font-semibold text-[#57534A]">
              Trụ cột áp dụng
            </label>
            <select
              id="ku-pillar"
              value={pillarSlug}
              onChange={(e) => setPillarSlug(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            >
              <option value="thuc-duong-hien-dai">Thực dưỡng hiện đại</option>
              <option value="nhip-sinh-hoc">Nhịp sinh học</option>
              <option value="duoc-thao-an-toan">Dược thảo an toàn</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="ku-stmt" className="block text-xs font-semibold text-[#57534A]">
            Nội dung tri thức chuẩn xác
          </label>
          <textarea
            id="ku-stmt"
            rows={2}
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="ku-habit" className="block text-xs font-semibold text-[#57534A]">
              Thói quen thực hành đề xuất
            </label>
            <input
              id="ku-habit"
              type="text"
              value={practicalHabit}
              onChange={(e) => setPracticalHabit(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ku-safe" className="block text-xs font-semibold text-[#57534A]">
              Ranh giới YMYL bắt buộc
            </label>
            <input
              id="ku-safe"
              type="text"
              value={safetyBoundary}
              onChange={(e) => setSafetyBoundary(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Lưu vào kho Grounding</span>
        </button>
      </form>

      <section className="space-y-3">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          Đơn vị Tri thức hiện có ({units.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {units.map((ku) => (
            <div key={ku.id} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#57534A]">
                <span className="font-mono font-semibold text-[#1A4731]">
                  {ku.code} · {ku.pillar_slug}
                </span>
                <button
                  type="button"
                  aria-label={`Xóa tri thức ${ku.code}`}
                  onClick={() => handleDeleteKu(ku)}
                  className="text-[#9F2B2B] hover:underline"
                >
                  Xóa
                </button>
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

      <section className="space-y-3">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          Phác đồ lối sống đang kích hoạt ({protocols.length})
        </h3>
        <div className="bg-white border border-[#E2DDD2] rounded-xl divide-y divide-[#E2DDD2]">
          {protocols.map((p) => (
            <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-[#57534A]">
                  <span className="font-semibold text-[#1A4731]">{p.category}</span>
                  {' · '}
                  <span className="font-mono tabular-nums">{p.duration_days} ngày</span>
                  {' · '}
                  <span className="font-mono tabular-nums">{p.steps.length} bước thói quen</span>
                </p>
                <p className="font-serif text-base font-semibold text-[#1C1B18]">{p.title}</p>
                <p className="text-xs text-[#57534A]">{p.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setPickingProtocolId(p.id)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#1A4731] text-xs font-semibold text-[#1A4731] hover:bg-[#1A4731]/5 whitespace-nowrap shrink-0"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{p.image_url ? 'Đổi ảnh bìa R2' : 'Gắn ảnh R2'}</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      <MediaPickerModal
        isOpen={pickingProtocolId !== null}
        token={token}
        entityType="protocol"
        selectedUrl={protocols.find((p) => p.id === pickingProtocolId)?.image_url}
        onSelect={async (asset) => {
          if (!pickingProtocolId) return;
          try {
            await apiClient.updateProtocol(token, pickingProtocolId, { image_url: asset.public_url });
            setNotice(`Đã cập nhật ảnh bìa R2 cho phác đồ: ${asset.public_url}`);
            await load();
            onDataMutated();
          } catch (err) {
            if (err instanceof ApiUnauthorizedError) onUnauthorized();
            else setError(err instanceof Error ? err.message : 'Cập nhật ảnh phác đồ thất bại.');
          }
        }}
        onClose={() => setPickingProtocolId(null)}
        onUnauthorized={onUnauthorized}
      />
    </div>
  );
}
