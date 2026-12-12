// Mẫu dự án dựng sẵn: nhãn + danh sách công việc khởi tạo (ngày tính tương đối so với hôm nay)
export interface TemplateDef {
  key: string; name: string; description: string;
  labels: [name: string, color: string][];
  tasks: { title: string; priority: 'Low' | 'Medium' | 'High'; start: number; due: number; labels: string[] }[];
}

export const TEMPLATES: TemplateDef[] = [
  {
    key: 'software', name: 'Dự án phần mềm', description: 'Phân tích, thiết kế, lập trình, kiểm thử, triển khai',
    labels: [['Frontend', '#0ea5e9'], ['Backend', '#8b5cf6'], ['Database', '#14b8a6'], ['Bug', '#ef4444'], ['Tài liệu', '#eab308']],
    tasks: [
      { title: 'Thu thập và phân tích yêu cầu', priority: 'High', start: 0, due: 4, labels: ['Tài liệu'] },
      { title: 'Thiết kế cơ sở dữ liệu', priority: 'High', start: 3, due: 8, labels: ['Database'] },
      { title: 'Thiết kế giao diện (wireframe)', priority: 'Medium', start: 3, due: 9, labels: ['Frontend'] },
      { title: 'Xây dựng API và xác thực', priority: 'High', start: 8, due: 18, labels: ['Backend'] },
      { title: 'Xây dựng giao diện người dùng', priority: 'Medium', start: 10, due: 22, labels: ['Frontend'] },
      { title: 'Kiểm thử và sửa lỗi', priority: 'High', start: 22, due: 28, labels: ['Bug'] },
      { title: 'Viết tài liệu hướng dẫn', priority: 'Low', start: 26, due: 31, labels: ['Tài liệu'] },
      { title: 'Triển khai và bàn giao', priority: 'Medium', start: 30, due: 33, labels: [] },
    ],
  },
  {
    key: 'event', name: 'Tổ chức sự kiện', description: 'Lên kế hoạch, truyền thông, hậu cần, tổng kết',
    labels: [['Truyền thông', '#ec4899'], ['Hậu cần', '#f97316'], ['Tài chính', '#22c55e'], ['Nhân sự', '#0ea5e9']],
    tasks: [
      { title: 'Xác định mục tiêu và ngân sách', priority: 'High', start: 0, due: 3, labels: ['Tài chính'] },
      { title: 'Chọn địa điểm và thời gian', priority: 'High', start: 2, due: 7, labels: ['Hậu cần'] },
      { title: 'Lập danh sách khách mời / diễn giả', priority: 'Medium', start: 4, due: 10, labels: ['Nhân sự'] },
      { title: 'Thiết kế ấn phẩm truyền thông', priority: 'Medium', start: 7, due: 14, labels: ['Truyền thông'] },
      { title: 'Phân công nhân sự ngày sự kiện', priority: 'Medium', start: 12, due: 18, labels: ['Nhân sự'] },
      { title: 'Chuẩn bị âm thanh, ánh sáng, vật tư', priority: 'Low', start: 14, due: 20, labels: ['Hậu cần'] },
      { title: 'Tổng kết chi phí và đánh giá', priority: 'Low', start: 22, due: 26, labels: ['Tài chính'] },
    ],
  },
  {
    key: 'course', name: 'Đồ án môn học', description: 'Chọn đề tài, báo cáo, lập trình, bảo vệ',
    labels: [['Báo cáo', '#eab308'], ['Lập trình', '#8b5cf6'], ['Thuyết trình', '#ec4899']],
    tasks: [
      { title: 'Chọn đề tài và gặp giảng viên', priority: 'High', start: 0, due: 3, labels: [] },
      { title: 'Khảo sát và phân tích hệ thống', priority: 'High', start: 3, due: 10, labels: ['Báo cáo'] },
      { title: 'Thiết kế CSDL và giao diện', priority: 'High', start: 10, due: 17, labels: ['Báo cáo', 'Lập trình'] },
      { title: 'Lập trình các chức năng chính', priority: 'High', start: 17, due: 35, labels: ['Lập trình'] },
      { title: 'Kiểm thử', priority: 'Medium', start: 35, due: 40, labels: ['Lập trình'] },
      { title: 'Hoàn thiện quyển báo cáo', priority: 'High', start: 38, due: 45, labels: ['Báo cáo'] },
      { title: 'Chuẩn bị slide và bảo vệ', priority: 'Medium', start: 44, due: 48, labels: ['Thuyết trình'] },
    ],
  },
];

export const templateByKey = (key: unknown) => TEMPLATES.find((t) => t.key === key);
