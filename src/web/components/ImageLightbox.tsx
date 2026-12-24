import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { sanitizeSvgMarkup } from '../../shared/diagramShortcode';

export type LightboxContent =
  | { type: 'image'; src: string; alt: string; caption?: string }
  | { type: 'svg'; svgHtml: string; title: string; caption?: string };

export function ImageLightbox({
  content,
  onClose,
}: {
  content: LightboxContent | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!content) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [content, onClose]);

  if (!content) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={content.type === 'image' ? content.alt : content.title}
      data-testid="image-lightbox"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-[#1D241F]/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl bg-[#FCFDFB] border border-[#DCE2D7] rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#DCE2D7]">
          <p className="font-serif text-base sm:text-lg font-semibold text-[#1D241F] truncate">
            {content.type === 'image' ? content.alt : content.title}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chế độ phóng to"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#536058] hover:bg-[#ECEFE9] transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-6 max-h-[78vh] overflow-auto flex flex-col items-center justify-center bg-[#F6F7F4]">
          {content.type === 'image' ? (
            <img
              src={content.src}
              alt={content.alt}
              className="max-w-full max-h-[68vh] object-contain rounded-xl"
            />
          ) : (
            <div
              className="cl-diagram w-full max-w-3xl [&_svg]:w-full [&_svg]:h-auto"
              dangerouslySetInnerHTML={{ __html: sanitizeSvgMarkup(content.svgHtml) }}
            />
          )}
          {content.caption && (
            <p className="mt-3 text-xs sm:text-sm text-center text-[#536058] max-w-2xl">
              {content.caption}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
