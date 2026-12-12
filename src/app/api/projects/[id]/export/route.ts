import ExcelJS from 'exceljs';
import { getCurrentUser } from '@/lib/auth';
import { getMemberRole, getProject } from '@/data/projects';
import { listTasks } from '@/data/tasks';
import { projectSummary, statusCounts, workload } from '@/data/stats';
import { taskHours } from '@/data/time';
import { audit } from '@/lib/audit';
import { fail } from '@/lib/api';
import { isOverdue } from '@/lib/utils';
import { STATUSES } from '@/lib/types';

export const dynamic = 'force-dynamic';

/** Xuất báo cáo dự án ra Excel (.xlsx): sheet "Công việc" + sheet "Tổng quan". */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return fail('Chưa đăng nhập', 401);
  const pid = Number(params.id);
  if (!(await getMemberRole(pid, user.id))) return fail('Bạn không thuộc dự án này', 403);
  const project = await getProject(pid);
  if (!project) return fail('Không tìm thấy dự án', 404);

  const [tasks, summary, counts, load, hours] = await Promise.all([
    listTasks(pid), projectSummary(pid), statusCounts(pid), workload(pid), taskHours(pid),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'TaskFlow';
  wb.created = new Date();

  const head = (ws: ExcelJS.Worksheet) => {
    const r = ws.getRow(1);
    r.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    r.alignment = { vertical: 'middle' };
    r.height = 22;
  };

  const ws = wb.addWorksheet('Công việc', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Mã', key: 'id', width: 7 }, { header: 'Tiêu đề', key: 'title', width: 44 },
    { header: 'Trạng thái', key: 'status', width: 14 }, { header: 'Ưu tiên', key: 'priority', width: 10 },
    { header: 'Người thực hiện', key: 'assignees', width: 28 }, { header: 'Nhãn', key: 'labels', width: 22 },
    { header: 'Bắt đầu', key: 'start', width: 12 }, { header: 'Hạn chót', key: 'due', width: 12 },
    { header: 'Trễ hạn', key: 'late', width: 9 }, { header: 'Việc con', key: 'sub', width: 10 },
    { header: 'Giờ đã ghi', key: 'hours', width: 11 },
  ];
  head(ws);
  for (const t of tasks) {
    const late = isOverdue(t.status, t.dueDate);
    const row = ws.addRow({
      id: t.id, title: t.title, status: t.status, priority: t.priority, assignees: t.assigneeNames ?? '',
      labels: t.labels.map((l) => l.name).join(', '), start: t.startDate ?? '', due: t.dueDate ?? '',
      late: late ? 'Có' : '', sub: t.subtaskTotal ? `${t.subtaskDone}/${t.subtaskTotal}` : '', hours: hours.get(t.id) ?? 0,
    });
    if (late) row.font = { color: { argb: 'FFDC2626' } };
  }
  ws.autoFilter = { from: 'A1', to: { row: 1, column: ws.columns.length } };

  const sm = wb.addWorksheet('Tổng quan');
  sm.columns = [{ header: 'Chỉ số', key: 'k', width: 34 }, { header: 'Giá trị', key: 'v', width: 22 }];
  head(sm);
  sm.addRow({ k: 'Dự án', v: project.name });
  sm.addRow({ k: 'Workspace', v: project.workspaceName });
  sm.addRow({ k: 'Ngày xuất', v: new Date().toLocaleString('vi-VN') });
  sm.addRow({ k: 'Người xuất', v: user.fullName });
  sm.addRow({ k: 'Tổng công việc', v: summary.total });
  sm.addRow({ k: 'Đã hoàn thành', v: summary.done });
  sm.addRow({ k: 'Trễ hạn', v: summary.overdue });
  sm.addRow({ k: 'Hoàn thành đúng hạn (%)', v: summary.onTimeRate ?? '—' });
  sm.addRow({ k: 'Số ngày hoàn thành trung bình', v: summary.avgDays ?? '—' });
  sm.addRow({});
  for (const s of STATUSES) sm.addRow({ k: `Số task: ${s}`, v: counts.find((c) => c.status === s)?.count ?? 0 });
  sm.addRow({});
  sm.addRow({ k: 'Thành viên (đang làm / hoàn thành / trễ hạn)', v: '' }).font = { bold: true };
  for (const m of load) sm.addRow({ k: m.name, v: `${m.open} / ${m.done} / ${m.overdue}` });

  const buf = await wb.xlsx.writeBuffer();
  const slug = project.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'project';
  const fileName = `TaskFlow_${slug}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  await audit(user.id, 'export', `Xuất Excel dự án "${project.name}" (#${pid})`);
  return new Response(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    },
  });
}
