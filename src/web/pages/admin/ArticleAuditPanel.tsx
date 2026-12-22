import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ArticleAuditReport } from '../../../shared/types';

export function ArticleAuditPanel({ report }: { report: ArticleAuditReport }) {
  const canPublish = report.blockers.length === 0;
  const scoreColor =
    report.blockers.length > 0
      ? 'text-[#9F2B2B]'
      : report.score >= 80
      ? 'text-[#1A4731]'
      : 'text-[#8C5A2B]';

  const barColor =
    report.blockers.length > 0
      ? 'bg-[#9F2B2B]'
      : report.score >= 80
      ? 'bg-[#1A4731]'
      : 'bg-[#B47B38]';

  return (
    <aside
      aria-label="Kiểm toán chất lượng bài viết trực tiếp"
      data-testid="article-audit-panel"
      className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4 sticky top-20"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#E2DDD2] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534A]">
            Kiểm toán SEO · GEO · YMYL
          </p>
          <p className="text-xs text-[#57534A] mt-0.5 tabular-nums">
            {report.passes.length} tiêu chí đạt · {report.warnings.length} gợi ý
          </p>
        </div>
        <div className="text-right">
          <span
            data-testid="article-audit-score"
            className={`font-mono tabular-nums text-2xl font-bold ${scoreColor}`}
          >
            {report.score}
          </span>
          <span className="font-mono text-xs text-[#57534A]">/100</span>
        </div>
      </div>

      <div className="h-2 rounded-full bg-[#EFECE4] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-200 ${barColor}`}
          style={{ width: `${report.score}%` }}
        />
      </div>

      <div
        className={`flex items-center gap-2 text-xs font-semibold rounded-lg px-3 py-2 border ${
          canPublish
            ? 'bg-[#EDF5F0] border-[#C6DFD0] text-[#1A4731]'
            : 'bg-[#FDF4F4] border-[#E5B8B8] text-[#9F2B2B]'
        }`}
      >
        {canPublish ? (
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {canPublish
            ? 'Sẵn sàng xuất bản chuẩn YMYL (0 lỗi chặn)'
            : `Cần sửa ${report.blockers.length} lỗi chặn trước khi xuất bản`}
        </span>
      </div>

      {report.blockers.length > 0 && (
        <div className="space-y-2" data-testid="article-audit-blockers">
          <p className="text-xs font-bold text-[#9F2B2B]">
            Lỗi chặn xuất bản ({report.blockers.length})
          </p>
          <ul className="space-y-1.5">
            {report.blockers.map((item) => (
              <li
                key={item.code}
                className="flex items-start gap-2 text-xs text-[#4E1A1A] bg-[#FDF4F4] border border-[#E5B8B8] rounded-lg px-2.5 py-2"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-[#9F2B2B] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="font-semibold">{item.label}:</strong> {item.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.warnings.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#8C5A2B]">
            Cảnh báo tối ưu ({report.warnings.length})
          </p>
          <ul className="space-y-1.5">
            {report.warnings.map((item) => (
              <li
                key={item.code}
                className="flex items-start gap-2 text-xs text-[#57534A] bg-[#FAF6EE] border border-[#E6DAC2] rounded-lg px-2.5 py-2"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#8C5A2B] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-[#1C1B18]">{item.label}:</strong> {item.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.passes.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-[#E2DDD2]">
          <p className="text-xs font-semibold text-[#1A4731]">
            Tiêu chí đã đạt ({report.passes.length})
          </p>
          <ul className="space-y-1">
            {report.passes.map((item) => (
              <li key={item.code} className="flex items-start gap-1.5 text-xs text-[#57534A]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1A4731] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-[#1C1B18]">{item.label}</strong> — {item.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}
