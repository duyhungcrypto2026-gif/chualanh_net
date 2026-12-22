import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Play, Plus, Save, ShieldAlert, ShieldCheck } from 'lucide-react';
import type {
  AiContentPillar,
  AiEditorialJob,
  AiPromptTemplate,
  Article,
} from '../../../shared/types';
import { apiClient, ApiConflictError, ApiUnauthorizedError } from '../../services/api';
import { MicroHabitSwapCard } from '../../components/CoreEditorialBlocks';

const STATUS_LABELS: Record<AiEditorialJob['status'], string> = {
  queued: 'Trong hàng đợi',
  running: 'Đang chạy 6 bước',
  pending_human_review: 'Chờ duyệt 1 chạm',
  published: 'Đã xuất bản',
  failed: 'Lỗi xử lý',
};

const STEP_LABELS: Record<string, string> = {
  outline_brief: 'Bước 1 · Lập dàn ý hướng thói quen (outline_brief)',
  draft_writer: 'Bước 2 · Soạn bản thảo & Micro-Habit Swap (draft_writer)',
  ymyl_fact_checker: 'Bước 3 · Kiểm duyệt ranh giới YMYL (ymyl_fact_checker)',
  seo_geo_optimizer: 'Bước 4 · Tối ưu Answer-First & FAQ (seo_geo_optimizer)',
};

export function AdminAiStudioPanel({
  token,
  onUnauthorized,
  onDataMutated,
}: {
  token: string;
  onUnauthorized: () => void;
  onDataMutated: () => void;
}) {
  const [viewMode, setViewMode] = useState<'queue' | 'prompts'>('queue');
  const [pillars, setPillars] = useState<AiContentPillar[]>([]);
  const [templates, setTemplates] = useState<AiPromptTemplate[]>([]);
  const [draftTemplates, setDraftTemplates] = useState<
    Record<string, { system_prompt: string; user_prompt_template: string }>
  >({});
  const [jobs, setJobs] = useState<AiEditorialJob[]>([]);
  const [draftArticles, setDraftArticles] = useState<Record<string, Article>>({});
  const [expandedPreviewJobId, setExpandedPreviewJobId] = useState<string | null>(null);

  const [selectedPillar, setSelectedPillar] = useState('pillar-thuc-duong');
  const [topicTitle, setTopicTitle] = useState('');
  const [runningJobId, setRunningJobId] = useState<string | null>(null);
  const [approvingJobId, setApprovingJobId] = useState<string | null>(null);
  const [overrideJobId, setOverrideJobId] = useState<string | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [savingTplId, setSavingTplId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAiStudio(token);
      setPillars(res.pillars);
      setTemplates(res.templates);
      setJobs(res.jobs);
      setDraftArticles(res.draftArticles || {});
      const nextDrafts: Record<string, { system_prompt: string; user_prompt_template: string }> = {};
      for (const tpl of res.templates) {
        nextDrafts[tpl.id] = {
          system_prompt: tpl.system_prompt,
          user_prompt_template: tpl.user_prompt_template,
        };
      }
      setDraftTemplates(nextDrafts);
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không tải được AI Content Studio.');
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!topicTitle.trim()) {
      setError('Vui lòng nhập tiêu đề chủ đề cần AI viết bài.');
      return;
    }
    try {
      await apiClient.createAiJob(token, {
        pillar_id: selectedPillar,
        topic_title: topicTitle.trim(),
      });
      setTopicTitle('');
      setNotice('Đã thêm chủ đề mới vào hàng đợi AI Content Factory.');
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không tạo được job AI.');
    }
  };

  const handleRunJob = async (jobId: string) => {
    setRunningJobId(jobId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.runAiJob(token, jobId);
      setExpandedPreviewJobId(jobId);
      setNotice(
        `Đã hoàn tất pipeline 6 bước cho "${res.article.title}" — Trạng thái YMYL: ${
          res.job.ymyl_check_passed ? 'Đạt chuẩn' : 'Cần rà soát'
        }.`
      );
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Lỗi khi chạy Gemini API.');
      await load();
    } finally {
      setRunningJobId(null);
    }
  };

  const handleApproveJob = async (jobId: string, reason?: string) => {
    setApprovingJobId(jobId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.approveAiJob(token, jobId, reason);
      setOverrideJobId(null);
      setOverrideReason('');
      setNotice(
        `Đã xuất bản bài viết "${res.article.title}" lên trang chủ, cập nhật /api/search và làm mới /llms.txt.`
      );
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else if (err instanceof ApiConflictError && err.requiresOverrideReason) {
        setOverrideJobId(jobId);
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Không phê duyệt được bài viết.');
      }
    } finally {
      setApprovingJobId(null);
    }
  };

  const handleSaveTemplate = async (tpl: AiPromptTemplate) => {
    setSavingTplId(tpl.id);
    setError(null);
    setNotice(null);
    try {
      const draft = draftTemplates[tpl.id];
      await apiClient.updateAiTemplate(token, tpl.id, {
        system_prompt: draft?.system_prompt ?? tpl.system_prompt,
        user_prompt_template: draft?.user_prompt_template ?? tpl.user_prompt_template,
      });
      setNotice(`Đã lưu mẫu Prompt cho bước "${tpl.step_name}".`);
      await load();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Lưu mẫu Prompt thất bại.');
    } finally {
      setSavingTplId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
            AI Content Studio (Grounded Pipeline 6 bước)
          </h2>
          <p className="text-sm text-[#57534A]">
            Bám sát 100% kho tri thức nội bộ D1, tự động kiểm duyệt YMYL, đứng tên{' '}
            <strong>Ban Biên Tập chualanh.net</strong> và chạy Cron định kỳ 01:00 UTC.
          </p>
        </div>

        {/* Sub-view switcher */}
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('queue')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              viewMode === 'queue' ? 'bg-white text-[#1A4731]' : 'text-[#57534A]'
            }`}
          >
            Hàng đợi &amp; Duyệt 1 chạm ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('prompts')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              viewMode === 'prompts' ? 'bg-white text-[#1A4731]' : 'text-[#57534A]'
            }`}
          >
            Trình sửa Prompt ({templates.length})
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

      {viewMode === 'prompts' ? (
        <section className="space-y-4">
          {templates.map((tpl) => {
            const draft = draftTemplates[tpl.id] || {
              system_prompt: tpl.system_prompt,
              user_prompt_template: tpl.user_prompt_template,
            };
            return (
              <div key={tpl.id} className="bg-white border border-[#E2DDD2] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
                    {STEP_LABELS[tpl.step_name] || tpl.step_name}
                  </h3>
                  <span className="font-mono text-xs text-[#57534A]">{tpl.id}</span>
                </div>
                <div className="space-y-1">
                  <label htmlFor={`sys-${tpl.id}`} className="block text-xs font-semibold text-[#57534A]">
                    System Prompt (Quy tắc vai trò &amp; YMYL)
                  </label>
                  <textarea
                    id={`sys-${tpl.id}`}
                    rows={3}
                    value={draft.system_prompt}
                    onChange={(e) =>
                      setDraftTemplates((prev) => ({
                        ...prev,
                        [tpl.id]: { ...draft, system_prompt: e.target.value },
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor={`usr-${tpl.id}`} className="block text-xs font-semibold text-[#57534A]">
                    User Prompt Template (Biến hỗ trợ: <code>{'{{topic_title}}'}</code>,{' '}
                    <code>{'{{knowledge_context}}'}</code>)
                  </label>
                  <textarea
                    id={`usr-${tpl.id}`}
                    rows={2}
                    value={draft.user_prompt_template}
                    onChange={(e) =>
                      setDraftTemplates((prev) => ({
                        ...prev,
                        [tpl.id]: { ...draft, user_prompt_template: e.target.value },
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] font-mono text-xs"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingTplId === tpl.id}
                  onClick={() => handleSaveTemplate(tpl)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-xs font-semibold hover:bg-[#133524] disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savingTplId === tpl.id ? 'Đang lưu...' : 'Lưu mẫu Prompt'}</span>
                </button>
              </div>
            );
          })}
        </section>
      ) : (
        <>
          {/* Enqueue new AI topic */}
          <form
            onSubmit={handleCreateJob}
            className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4"
          >
            <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
              Tạo công việc viết bài AI mới
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4 space-y-1.5">
                <label htmlFor="ai-pillar-select" className="block text-xs font-semibold text-[#57534A]">
                  Trụ cột giáo dục
                </label>
                <select
                  id="ai-pillar-select"
                  value={selectedPillar}
                  onChange={(e) => setSelectedPillar(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm text-[#1C1B18]"
                >
                  {pillars.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-6 space-y-1.5">
                <label htmlFor="ai-topic-input" className="block text-xs font-semibold text-[#57534A]">
                  Chủ đề / Từ khóa mục tiêu
                </label>
                <input
                  id="ai-topic-input"
                  type="text"
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                  placeholder="Ví dụ: Lộ trình giảm đường trắng trong 7 ngày bằng rau củ Câu 5..."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8D1C2] bg-[#F8F6F1] text-sm text-[#1C1B18]"
                />
              </div>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Thêm job</span>
                </button>
              </div>
            </div>
          </form>

          {/* Jobs Queue & 1-Tap Mobile Review */}
          <section className="space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
              Hàng đợi AI &amp; Màn hình Duyệt 1 chạm ({jobs.length})
            </h3>
            <div className="space-y-4">
              {jobs.map((job) => {
                const pillar = pillars.find((p) => p.id === job.pillar_id);
                const isRunning = runningJobId === job.id;
                const isApproving = approvingJobId === job.id;
                const linkedDraft = job.generated_article_id
                  ? draftArticles[job.generated_article_id]
                  : undefined;
                const showPreview =
                  expandedPreviewJobId === job.id || job.status === 'pending_human_review';

                return (
                  <article
                    key={job.id}
                    className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534A]">
                          <span className="font-semibold text-[#1A4731]">
                            {STATUS_LABELS[job.status]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{pillar?.name || job.pillar_id}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{job.id}</span>
                        </div>
                        <h4 className="font-serif text-xl font-semibold text-[#1C1B18]">
                          {job.topic_title}
                        </h4>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {(job.status === 'queued' || job.status === 'failed') && (
                          <button
                            type="button"
                            disabled={isRunning}
                            onClick={() => handleRunJob(job.id)}
                            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] disabled:opacity-60"
                          >
                            <Play className="w-4 h-4" aria-hidden="true" />
                            <span>{isRunning ? 'Đang chạy Gemini...' : 'Chạy AI viết ngay'}</span>
                          </button>
                        )}

                        {linkedDraft && job.status !== 'pending_human_review' && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPreviewJobId(expandedPreviewJobId === job.id ? null : job.id)
                            }
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D1C2] text-xs font-semibold text-[#1C1B18]"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                            <span>{showPreview ? 'Ẩn bản thảo' : 'Xem bản thảo'}</span>
                          </button>
                        )}

                        {job.status === 'pending_human_review' && (
                          <button
                            type="button"
                            disabled={isApproving}
                            onClick={() => handleApproveJob(job.id)}
                            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] disabled:opacity-60"
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>{isApproving ? 'Đang xuất bản...' : 'Duyệt & Xuất bản ngay'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* YMYL Gate Status — explicit semantic icon + text label */}
                    <div
                      className={`flex items-start gap-2.5 text-xs rounded-lg px-4 py-3 border ${
                        job.status === 'queued'
                          ? 'bg-[#F8F6F1] border-[#E2DDD2] text-[#57534A]'
                          : job.ymyl_check_passed
                          ? 'bg-[#EDF5F0] border-[#C6DFD0] text-[#1A4731]'
                          : 'bg-[#FDF4F4] border-[#E5B8B8] text-[#9F2B2B]'
                      }`}
                    >
                      {job.status !== 'queued' && !job.ymyl_check_passed ? (
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <strong className="font-semibold">
                          {job.status === 'queued'
                            ? 'Kiểm duyệt YMYL (Chờ chạy): '
                            : job.ymyl_check_passed
                            ? 'Đạt chuẩn YMYL (Xanh): '
                            : 'Cảnh báo YMYL (Đỏ — Đã chặn CTA): '}
                        </strong>
                        {job.ymyl_report?.notes || 'Chưa kiểm tra.'}
                      </div>
                    </div>

                    {job.error_message && (
                      <p className="text-xs text-[#9F2B2B] bg-[#FDF4F4] border border-[#E5B8B8] rounded-lg px-3.5 py-2.5">
                        {job.error_message}
                      </p>
                    )}

                    {overrideJobId === job.id && job.status === 'pending_human_review' && (
                      <div className="bg-[#FDF4F4] border border-[#E5B8B8] rounded-lg p-4 space-y-3">
                        <p className="text-xs font-semibold text-[#9F2B2B]">
                          Xác nhận biên tập viên cho bản nháp có cảnh báo YMYL (ghi nhận vào Audit Log)
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={overrideReason}
                            onChange={(e) => setOverrideReason(e.target.value)}
                            placeholder="Nhập lý do đã đối chiếu biên tập (tối thiểu 8 ký tự)..."
                            className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-[#E5B8B8] bg-white text-xs text-[#1C1B18]"
                          />
                          <button
                            type="button"
                            disabled={isApproving || overrideReason.trim().length < 8}
                            onClick={() => handleApproveJob(job.id, overrideReason.trim())}
                            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#9F2B2B] text-white text-xs font-semibold hover:bg-[#7F1D1D] disabled:opacity-50 whitespace-nowrap"
                          >
                            Xác nhận xuất bản kèm lý do
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 1-Tap Smartphone Draft Review Preview */}
                    {linkedDraft && showPreview && (
                      <div className="border-t border-[#E2DDD2] pt-4 space-y-4">
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-[#1A4731]">
                            Xem trước bản thảo duyệt nhanh · Tác giả: {linkedDraft.author_name}
                          </p>
                          <p className="text-sm text-[#1C1B18] leading-relaxed bg-[#F8F6F1] border border-[#E2DDD2] rounded-lg p-3.5">
                            <strong>Tóm tắt Answer-First (GEO): </strong>
                            {linkedDraft.geo_direct_answer}
                          </p>
                        </div>

                        {linkedDraft.micro_habit_swap?.before && (
                          <MicroHabitSwapCard swap={linkedDraft.micro_habit_swap} />
                        )}

                        <details className="text-sm text-[#57534A]">
                          <summary className="cursor-pointer font-semibold text-[#1C1B18] py-1">
                            Đọc nội dung Markdown đầy đủ ({linkedDraft.content_markdown.length} ký tự)
                          </summary>
                          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed bg-[#F8F6F1] border border-[#E2DDD2] rounded-lg p-4 max-h-72 overflow-y-auto">
                            {linkedDraft.content_markdown}
                          </pre>
                        </details>
                      </div>
                    )}

                    {/* 6-step Pipeline Execution Logs */}
                    {job.step_logs.length > 0 && (
                      <ol className="space-y-1.5 border-t border-[#E2DDD2] pt-3 text-xs">
                        {job.step_logs.map((log) => (
                          <li
                            key={log.id}
                            className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-[#57534A]"
                          >
                            <div>
                              <span
                                className={`font-mono font-semibold mr-1.5 ${
                                  log.status === 'error'
                                    ? 'text-[#9F2B2B]'
                                    : log.status === 'warn'
                                    ? 'text-[#78350F]'
                                    : 'text-[#1A4731]'
                                }`}
                              >
                                0{log.step_order}. {log.step_name}
                              </span>
                              <span>— {log.output_summary}</span>
                            </div>
                            {typeof log.estimated_tokens === 'number' && (
                              <span className="font-mono tabular-nums text-[11px] text-[#57534A] shrink-0">
                                ~{log.estimated_tokens} tok
                              </span>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
