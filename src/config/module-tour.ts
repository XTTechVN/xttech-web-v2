// Nội dung tour giới thiệu module cho người mới (mở sau lớp chào mừng gói dùng thử)
export const MODULE_TOUR_TEXT = {
  ariaLabel: 'Giới thiệu các phân hệ của hệ thống',
  eyebrow: 'Làm quen với XTTECH',
  step: (current: number, total: number) => `${current}/${total}`,
  prev: 'Trước',
  next: 'Tiếp',
  finish: 'Hoàn tất',
  skip: 'Bỏ qua giới thiệu',
  mainTitle: 'Trang chính',
  assistantTitle: 'Trợ lý APEX',
  badge: (step: number, title: string) => `Bước ${step} · ${title}`,
  owner: 'Chủ doanh nghiệp được gì',
  staff: 'Nhân viên được gì',
  features: 'Từng mục trong phân hệ',
  assistantFeatures: 'APEX làm được gì',
  firstStep: 'Nên bắt đầu từ đâu?',
} as const;

export interface ModuleTourContent {
  /** id mục menu (config/sidebar) thuộc nhóm này, dùng để ghép nội dung với nhóm đã lọc quyền */
  itemIds: string[];
  headline: string;
  summary: string;
  /** Hệ thống giúp gì, trả lời riêng cho chủ doanh nghiệp và nhân viên */
  owner: string[];
  staff: string[];
  firstStep: string;
}

export const MODULE_TOUR_GROUPS: ModuleTourContent[] = [
  {
    itemIds: ['dashboard', 'live-map', 'chat'],
    headline: 'Nắm tình hình trong ngày và trao đổi với đội ngũ',
    summary: 'Đây là nơi bạn ghé đầu tiên mỗi sáng: xem hôm nay có gì cần xử lý, anh em đang ở đâu và nhắn tin, gọi điện ngay trong hệ thống.',
    owner: [
      'Mở một màn hình là biết hôm nay ai đi làm, việc nào trễ, đơn nào đang chờ duyệt.',
      'Thấy người của mình đang ở công trình nào để điều phối kịp.',
    ],
    staff: ['Vào là thấy ngay việc cần làm trong ngày.', 'Trao đổi công việc ngay trong hệ thống, không lẫn với tin nhắn riêng.'],
    firstStep: 'Mở Tổng quan và sắp xếp lại các ô tiện ích theo thứ tự bạn hay dùng.',
  },
  {
    itemIds: ['tasks', 'tasks-reports', 'suggestions'],
    headline: 'Giao việc rõ người, rõ hạn và theo dõi đến khi xong',
    summary: 'Giao việc cho nhân viên, gắn với dự án hoặc phiếu bảo hành nếu cần, nhận lại kết quả kèm hình ảnh, video và xem ai đang làm tốt.',
    owner: ['Biết rõ việc nào giao cho ai, hạn khi nào, đã xong hay chưa.', 'Có hình ảnh, video làm bằng chứng khi nghiệm thu.'],
    staff: ['Biết chính xác mình cần làm gì và trước ngày nào.', 'Có chỗ gửi ý kiến, đề xuất và nhận được phản hồi.'],
    firstStep: 'Tạo thử một công việc, chọn người thực hiện và hạn hoàn thành.',
  },
  {
    itemIds: ['attendances', 'attendances-roster', 'leave-request', 'attendances-adjustments', 'attendances-holidays'],
    headline: 'Chấm công, lịch ca và đơn từ gọn trong một chỗ',
    summary: 'Nhân viên vào ca, ra ca bằng điện thoại có định vị; quản lý theo dõi ngày công, đi muộn, về sớm, tăng ca và duyệt đơn trực tuyến.',
    owner: ['Ngày công được tổng hợp sẵn, cuối tháng không phải cộng tay.', 'Duyệt nghỉ phép, tăng ca, khiếu nại ngay trên hệ thống.'],
    staff: ['Chấm công bằng điện thoại, tự xem được công của mình.', 'Gửi đơn nghỉ, giải trình quên chấm công và theo dõi đã duyệt chưa.'],
    firstStep: 'Kiểm tra giờ làm và vị trí chấm công của phòng ban, sau đó cho nhân viên chấm công thử.',
  },
  {
    itemIds: ['employees-root', 'organization', 'departments', 'access-roles', 'subscription'],
    headline: 'Dựng bộ khung doanh nghiệp trên hệ thống',
    summary: 'Khai thông tin công ty, phòng ban, nhân sự và quyết định mỗi người được xem, được làm những gì.',
    owner: [
      'Hồ sơ nhân sự tập trung một chỗ, người nghỉ việc thì khóa tài khoản ngay.',
      'Quyết định ai được xem, được làm gì, giữ kín số liệu nhạy cảm.',
    ],
    staff: ['Biết mình thuộc phòng ban nào, giữ chức vụ gì.', 'Chỉ thấy đúng phần việc của mình nên dễ dùng, đỡ rối.'],
    firstStep: 'Điền Thông tin doanh nghiệp, tạo phòng ban, rồi mời nhân viên và gán vai trò.',
  },
  {
    itemIds: ['projects', 'quotations', 'customers', 'providers'],
    headline: 'Theo một công trình từ lúc có khách đến khi bảo hành',
    summary: 'Lưu khách hàng, mở dự án, thiết kế cửa, lập báo giá, ký hợp đồng, sản xuất, lắp đặt, nghiệm thu và bảo hành trên cùng một hồ sơ.',
    owner: [
      'Theo dõi được mỗi công trình đang ở bước nào, còn hạn bảo hành không.',
      'Thông tin khách hàng nằm trên hệ thống, không mất khi nhân viên nghỉ.',
    ],
    staff: ['Bóc tách vật tư, lập báo giá nhanh và ít nhầm hơn.', 'Mọi hồ sơ của khách nằm một chỗ, không phải hỏi lại nhau.'],
    firstStep: 'Thêm một khách hàng, sau đó tạo dự án đầu tiên cho khách đó.',
  },
  {
    itemIds: ['warehouse', 'catalog'],
    headline: 'Biết trong kho còn gì, thiếu gì',
    summary: 'Danh mục vật tư là bảng khai báo nhôm, kính, phụ kiện và mẫu cửa; kho là nơi theo dõi số lượng thực tế nhập, xuất, tồn.',
    owner: ['Biết trong kho còn gì, thiếu gì và giá trị hàng đang tồn.', 'Tận dụng lại nhôm cắt thừa, bớt mua lãng phí.'],
    staff: ['Lập phiếu nhập, xuất rõ ràng, dễ đối chiếu.', 'Kiểm tra vật tư trước khi sản xuất, tránh làm dở mới thấy thiếu.'],
    firstStep: 'Xem và bổ sung Danh mục vật tư trước, rồi lập phiếu nhập kho cho hàng đang có.',
  },
  {
    itemIds: [
      'finance',
      'finance-cash',
      'finance-bank',
      'finance-debts',
      'finance-closing',
      'finance-tax',
      'finance-reports',
      'finance-statutory',
      'finance-settings',
    ],
    headline: 'Theo dõi tiền, công nợ, lãi lỗ và làm sổ sách',
    summary: 'Ghi thu chi, công nợ, khóa sổ cuối kỳ và lập báo cáo. Bạn biết công trình nào lãi, ai còn nợ, công ty còn bao nhiêu tiền.',
    owner: ['Biết công ty còn bao nhiêu tiền, ai còn nợ, công trình nào lãi.', 'Số liệu sẵn sàng khi đến kỳ báo cáo, nộp thuế.'],
    staff: ['Kế toán ghi thu chi, công nợ một lần, sổ sách tự cập nhật.', 'Đỡ gom hóa đơn, chứng từ thủ công vào cuối kỳ.'],
    firstStep: 'Vào Thiết lập để khai tài khoản ngân hàng, rồi ghi phiếu thu chi đầu tiên. Nên có kế toán cùng làm.',
  },
  {
    itemIds: ['documents-my', 'documents-shared', 'documents-rule', 'documents-trash'],
    headline: 'Lưu, chia sẻ và ban hành tài liệu của công ty',
    summary: 'Cất hồ sơ theo thư mục, chia sẻ đúng người, phát hành quy định nội bộ và biết ai đã đọc.',
    owner: ['Quy định mới phát hành biết được ai đã đọc.', 'Hồ sơ công ty không thất lạc, chia sẻ đúng người.'],
    staff: ['Tìm tài liệu nhanh, luôn đúng bản mới nhất.', 'Lỡ tay xóa vẫn khôi phục được từ thùng rác.'],
    firstStep: 'Tạo vài thư mục theo phòng ban hoặc công trình rồi tải tài liệu lên.',
  },
];

// Bước riêng cho trợ lý AI trên thanh đầu trang (không thuộc menu); khóa khớp data-tour-group của nút
export const MODULE_TOUR_ASSISTANT: ModuleTourContent & { key: string; features: { id: string; label: string }[] } = {
  key: 'assistant',
  itemIds: [],
  headline: 'Hỏi bằng câu nói thường, APEX tra cứu và làm giúp',
  summary:
    'APEX là trợ lý AI nằm ngay trên thanh đầu trang, mở được ở bất cứ màn hình nào. Không nhớ chức năng nằm đâu thì cứ hỏi. APEX chỉ xem và làm đúng những gì tài khoản của bạn được phép.',
  owner: ['Hỏi nhanh tình hình trong ngày, không phải tự lục từng báo cáo.', 'Nhân viên mới tự hỏi được cách dùng, bớt công kèm cặp.'],
  staff: ['Nhờ soạn phiếu rồi chỉ việc xem lại và xác nhận, đỡ gõ tay.', 'Vướng chỗ nào được chỉ từng bước ngay trên màn hình.'],
  firstStep: 'Bấm biểu tượng APEX cạnh nút Hỗ trợ và thử hỏi: "Tình hình hôm nay thế nào?"',
  features: [
    { id: 'assistant-ask', label: 'Hỏi và tra cứu' },
    { id: 'assistant-draft', label: 'Soạn phiếu giúp' },
    { id: 'assistant-guide', label: 'Chỉ cách làm' },
    { id: 'assistant-file', label: 'Gửi ảnh, tài liệu' },
  ],
};

// Mô tả từng mục, khóa là id mục menu
export const MODULE_TOUR_ITEMS: Record<string, string> = {
  'assistant-ask': 'Hỏi số liệu, công việc, dự án, kho... bằng câu nói bình thường.',
  'assistant-draft': 'Soạn sẵn phiếu, đơn theo lời bạn; bạn kiểm tra rồi mới ghi.',
  'assistant-guide': 'Hỏi "làm thế nào" và được dẫn đi từng bước trên giao diện.',
  'assistant-file': 'Đính kèm ảnh hoặc tài liệu để APEX đọc; trong dự án có thể dựng cửa từ bản vẽ.',
  dashboard: 'Bảng tổng hợp trong ngày: chấm công, dự án, việc đến hạn và đơn đang chờ duyệt. Kéo thả để sắp xếp tiện ích.',
  'live-map': 'Xem vị trí nhân viên đang trong ca trên bản đồ, tìm theo tên hoặc phòng ban và xem lại lộ trình trong ngày.',
  chat: 'Nhắn tin riêng hoặc theo nhóm, gửi ảnh, tệp, tin thoại, gọi thoại và gọi video; có thể mời khách bằng đường liên kết.',
  tasks: 'Tạo việc, chọn người làm và hạn; người làm báo kết quả kèm ảnh, video để bạn kiểm tra.',
  'tasks-reports': 'Theo tháng: mỗi người được giao bao nhiêu việc, xong đúng hạn, trễ hạn hay chưa xong.',
  suggestions: 'Gửi sáng kiến, phản ánh (có thể ẩn danh) và nhận phản hồi từ người duyệt.',
  attendances: 'Giờ vào, giờ ra, tăng ca, đi muộn, về sớm của bạn và nhân viên; kèm chính sách chấm công.',
  'attendances-roster': 'Lịch ca của từng phòng ban theo tháng.',
  'leave-request': 'Gửi đơn xin nghỉ, quản lý duyệt và phản hồi ngay trên hệ thống.',
  'attendances-adjustments': 'Giải trình khi quên chấm hoặc chấm sai để được bổ sung giờ vào, giờ ra.',
  'attendances-holidays': 'Khai ngày nghỉ lễ cho cả công ty hoặc từng phòng ban để không bị ghi vắng mặt.',
  'employees-root': 'Hồ sơ nhân sự, phòng ban, chức vụ, vai trò; mời nhân viên qua email và khóa tài khoản khi cần.',
  organization: 'Tên pháp nhân, logo, mã số thuế, tài khoản ngân hàng dùng để in báo giá, hợp đồng, phiếu sản xuất.',
  departments: 'Cơ cấu phòng ban, chức vụ, thành viên, giờ làm và khu vực được phép chấm công.',
  'access-roles': 'Tạo vai trò và chọn quyền: chỉ xem của mình, của phòng ban hay cả doanh nghiệp.',
  subscription: 'Gói đang dùng, hạn mức còn lại và các gói mua thêm.',
  projects: 'Mỗi dự án đi qua các bước: thông tin, thiết kế cửa, báo giá, hợp đồng, sản xuất, nghiệm thu, bảo hành.',
  quotations: 'Nơi người có quyền xem giá trị, chiết khấu, biên lãi rồi duyệt báo giá trước khi gửi khách.',
  customers: 'Danh bạ khách hàng, người phụ trách, địa chỉ và hình ảnh liên quan.',
  providers: 'Danh sách nhà cung cấp và đối tác, có thể gắn với khách hàng.',
  warehouse: 'Tồn kho, phiếu nhập và xuất, nhà cung cấp, nhôm thừa, đơn đặt kính và báo cáo nhập - xuất - tồn.',
  catalog: 'Khai hãng, hệ nhôm, thanh profile, phụ kiện, kính, mẫu cửa và bảng giá để dùng khi thiết kế, báo giá.',
  finance: 'Số dư quỹ, ngân hàng, phải thu, phải trả, doanh thu, chi phí và lợi nhuận trong kỳ.',
  'finance-cash': 'Phiếu thu, phiếu chi, sổ quỹ tiền mặt và biên bản kiểm kê quỹ.',
  'finance-bank': 'Ghi thu chi qua tài khoản ngân hàng và xem sổ tiền gửi.',
  'finance-debts': 'Khách còn nợ, mình còn nợ nhà cung cấp, tuổi nợ, tạm ứng nhân viên và chứng từ chờ hạch toán.',
  'finance-closing': 'Chứng từ tổng hợp, khấu hao, phân bổ chi phí chung, kết chuyển cuối kỳ và khóa sổ.',
  'finance-tax': 'Hóa đơn thuế GTGT đầu vào, đầu ra, bảng kê và các chi phí không được trừ khi tính thuế.',
  'finance-reports': 'Sổ cái, cân đối phát sinh, lãi lỗ theo công trình, dòng tiền và tài sản cố định.',
  'finance-statutory': 'Lập báo cáo tài chính, tờ khai thuế và xem trước tệp XML dùng cho HTKK.',
  'finance-settings': 'Khai báo nền cho kế toán: tài khoản ngân hàng, tài sản cố định và các quy tắc hạch toán.',
  'documents-my': 'Thư mục riêng của bạn: tải lên, sắp xếp, quản lý phiên bản và gửi phê duyệt.',
  'documents-shared': 'Tài liệu, thư mục người khác gửi cho bạn.',
  'documents-rule': 'Quy chế, quy định, quy trình đang áp dụng; soạn, duyệt, phát hành và theo dõi ai đã đọc.',
  'documents-trash': 'Khôi phục mục đã xóa nhầm; mục trong thùng rác tự mất sau một thời gian.',
};
