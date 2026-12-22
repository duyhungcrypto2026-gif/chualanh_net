import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, Plus, ShieldCheck } from 'lucide-react';
import type { AiContentPillar, AiEditorialJob } from '../../../shared/types';
import { apiClient, ApiUnauthorizedError } from '../../services/api';

const STATUS_LABELS: Record<AiEditorialJob['status'], string> = {
  queued: 'Trong hàng đợi',
  running: 'Đang chạy 6 bước',
  pending_human_review: 'Chờ duyệt 1 chạm',
  published: 'Đã xuất bản',
  failed: 'Lỗi xử lý',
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
  const [pillars, setPillars] = useState<AiContentPillar[]>([]);
  const [jobs, setJobs] = useState<AiEditorialJob[]>([]);
  const [selectedPillar, setSelectedPillar] = useState('pillar-thuc-duong');
  const [topicTitle, setTopicTitle] = useState('');
  const [runningJobId, setRunningJobId] = useState<string | null>(null);
  const [approvingJobId, setApprovingJobId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiClient.getAiStudio(token);
      setPillars(res.pillars);
      setJobs(res.jobs);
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

  const handleApproveJob = async (jobId: string) => {
    setApprovingJobId(jobId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.approveAiJob(token, jobId);
      setNotice(`Đã xuất bản 1 chạm bài viết "${res.article.title}" lên trang chủ và cập nhật FTS.`);
      await load();
      onDataMutated();
    } catch (err) {
      if (err instanceof ApiUnauthorizedError) onUnauthorized();
      else setError(err instanceof Error ? err.message : 'Không phê duyệt được bài viết.');
    } finally {
      setApprovingJobId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl font-semibold text-[#1C1B18]">
          AI Content Factory (Grounded Pipeline 6 bước)
        </h2>
        <p className="text-sm text-[#57534A]">
          Chỉ trích xuất tri thức từ kho nội bộ D1, tự động kiểm duyệt từ cấm YMYL và luôn đứng tên{' '}
          <strong>Ban Biên Tập chualanh.net</strong>. Đồng bộ lịch chạy Cron 01:00 UTC hằng ngày.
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

      {/* Enqueue new AI topic */}
      <form
        onSubmit={handleCreateJob}
        className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          Thêm chủ đề mới vào hàng đợi
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="ai-pillar-select" className="block text-xs font-semibold text-[#57534A]">
              Trụ cột nội dung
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
              Chủ đề bài viết định hướng thói quen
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

      {/* Jobs Queue */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#1C1B18]">
          Hàng đợi &amp; Nhật ký Pipeline ({jobs.length})
        </h3>
        <div className="space-y-4">
          {jobs.map((job) => {
            const pillar = pillars.find((p) => p.id === job.pillar_id);
            const isRunning = runningJobId === job.id;
            const isApproving = approvingJobId === job.id;

            return (
              <article
                key={job.id}
                className="bg-white border border-[#E2DDD2] rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5">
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

                    {job.status === 'pending_human_review' && (
                      <button
                        type="button"
                        disabled={isApproving}
                        onClick={() => handleApproveJob(job.id)}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A4731] text-white text-sm font-semibold hover:bg-[#133524] disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{isApproving ? 'Đang xuất bản...' : 'Duyệt & Xuất bản 1 chạm'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* YMYL Verification Summary */}
                <div className="flex items-start gap-2.5 text-xs text-[#57534A] bg-[#F8F6F1] border border-[#E2DDD2] rounded-lg px-4 py-3">
                  <ShieldCheck
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      job.ymyl_check_passed ? 'text-[#1A4731]' : 'text-[#57534A]'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <strong className="text-[#1C1B18]">Cổng kiểm duyệt YMYL: </strong>
                    {job.ymyl_report?.notes || 'Chưa kiểm tra.'}
                  </div>
                </div>

                {job.error_message && (
                  <p className="text-xs text-[#9F2B2B] bg-[#FDF4F4] border border-[#E5B8B8] rounded-lg px-3.5 py-2.5">
                    {job.error_message}
                  </p>
                )}

                {job.step_logs.length > 0 && (
                  <ol className="space-y-1.5 border-t border-[#E2DDD2] pt-3 text-xs">
                    {job.step_logs.map((log) => (
                      <li key={log.id} className="flex items-start gap-2 text-[#57534A]">
                        <span className="font-mono text-[#1A4731] shrink-0">
                          0{log.step_order}. {log.step_name}
                        </span>
                        <span>— {log.output_summary}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
