import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Leaf, Search, Utensils, X } from 'lucide-react';
import { apiClient } from '../services/api';
import type { SearchResult } from '../../shared/types';

const QUICK_SUGGESTIONS = [
  'gao lut',
  'tuong miso',
  'hat mo dang',
  'ngu gio vang',
  'tieu duong',
  'trao nguoc',
];

const TYPE_LABELS: Record<string, string> = {
  food: 'Thực phẩm',
  herb: 'Dược thảo Úc',
  article: 'Bài viết',
  protocol: 'Phác đồ',
  condition: 'Tình trạng',
};

export function SearchDialog({
  isOpen,
  onClose,
  onNavigate,
}: {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => inputRef.current?.focus(), 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      apiClient
        .search(trimmed)
        .then((res) => {
          if (!cancelled) setResults(res.items || []);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, isOpen]);

  if (!isOpen) return null;

  const handleSelect = (route: string) => {
    onClose();
    setQuery('');
    onNavigate(route);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm toàn thư viện chualanh.net"
      data-testid="search-dialog"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#1C1B18]/55 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white border border-[#E2DDD2] rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-[#E2DDD2]">
          <Search className="w-5 h-5 text-[#1A4731] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm không dấu: gao lut, hat mo dang, ngu gio vang, tieu duong..."
            aria-label="Nhập từ khóa tìm kiếm"
            className="flex-1 bg-transparent text-sm sm:text-base text-[#1C1B18] placeholder:text-[#57534A] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp tìm kiếm"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#57534A] hover:bg-[#EFECE4]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-5 space-y-4">
          {!query.trim() && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#57534A]">
                Gợi ý tra cứu nhanh (hỗ trợ tiếng Việt không dấu)
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2DDD2] bg-[#F8F6F1] text-xs font-medium text-[#1C1B18] hover:border-[#1A4731]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() && loading && (
            <p className="text-sm text-[#57534A] py-4">Đang tìm kiếm trong kho tri thức...</p>
          )}

          {query.trim() && !loading && results.length === 0 && (
            <p className="text-sm text-[#57534A] py-4">
              Không tìm thấy kết quả khớp với “{query}”. Thử từ khóa ngắn hơn như “gao lut”, “miso”,
              “ngu som”.
            </p>
          )}

          {results.length > 0 && (
            <ul className="divide-y divide-[#E2DDD2]">
              {results.map((item) => {
                const Icon =
                  item.entity_type === 'food'
                    ? Utensils
                    : item.entity_type === 'herb'
                    ? Leaf
                    : BookOpen;
                return (
                  <li key={`${item.entity_type}-${item.entity_id}`}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.route)}
                      className="w-full text-left py-3 px-2 rounded-lg hover:bg-[#F8F6F1] flex items-start justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Icon className="w-4 h-4 text-[#1A4731] shrink-0 mt-1" aria-hidden="true" />
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-sm font-semibold text-[#1C1B18] truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#57534A] line-clamp-2">{item.excerpt}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 text-xs text-[#57534A] pt-0.5">
                        <span>{TYPE_LABELS[item.entity_type] || item.entity_type}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#1A4731]" aria-hidden="true" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 sm:px-5 py-2.5 bg-[#F8F6F1] border-t border-[#E2DDD2] flex items-center justify-between text-[11px] text-[#57534A]">
          <span>Phím tắt: Ctrl / Cmd + K để mở nhanh bất cứ lúc nào</span>
          <span>ESC để đóng</span>
        </div>
      </div>
    </div>
  );
}
