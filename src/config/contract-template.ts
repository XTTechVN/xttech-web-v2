// Nội dung cố định của mẫu "Hợp đồng kinh tế" (theo file MẪU HỢP ĐỒNG KINH TẾ MỚI NHẤT.doc).
// Các trường dạng $ten_truong được thay bằng dữ liệu thật khi xem trước và in.
// Thông tin Bên B lấy từ `sellerInfo` của hợp đồng (utils/company-letterhead.ts), không ghi cứng ở đây.

export const CONTRACT_TEMPLATE = {
  nationalTitle: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
  nationalMotto: 'Độc lập - Tự do - Hạnh phúc',
  nationalDivider: '--------o0o----------',
  title: 'HỢP ĐỒNG KINH TẾ',
  numberLine: 'Số: $so_hop_dong',
  legalBases: [
    'Căn cứ luật thương mại số 36/2005/QH 11 ngày 14/06/2005 được Quốc hội nước CHXHCN Việt Nam khóa XI kỳ 7 thông qua ngày 14/06/2005',
    'Căn cứ Luật Thương mại số 36/2005/QH11 ngày 14/6/2005;',
    'Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24/11/2015;',
    'Căn cứ Luật Thuế giá trị gia tăng số 48/2024/QH15 có hiệu lực từ ngày 01/7/2025;',
    'Căn cứ Nghị định số 70/2025/NĐ-CP ngày 20/5/2025 của Chính phủ về hóa đơn, chứng từ;',
    'Căn cứ nhu cầu của bên A và khả năng cung ứng của bên B',
  ],
  meetingLine:
    'Hôm nay, ngày $ngay tháng $thang năm $nam, tại văn phòng $ten_ben_B, chúng tôi gồm:',
  partyA: {
    heading: 'BÊN A :',
    lines: [
      'CCCD: $cccd_A          Ngày sinh: $ngay_sinh_A',
      'Cấp ngày: $ngay_cap_cccd_A',
      'Địa chỉ công trình: $dia_chi_cong_trinh_A',
      'Địa chỉ: $dia_chi_A',
      'Số điện thoại: $sdt_A',
    ],
  },
  partyB: {
    heading: 'BÊN B:',
  },
  agreementLine: 'Hai bên cùng nhau thống nhất ký hợp đồng theo những điều khoản và điều kiện sau đây:',
  article1: {
    heading: 'ĐIỀU 1 : NGUYÊN TẮC KÝ KẾT HỢP ĐỒNG',
    content:
      'Hợp đồng này được ký kết dựa trên nguyên tắc tự nguyện, không Bên nào có các hành vi ép buộc Bên nào trong quá trình đàm phán, ký kết và thực hiện Hợp đồng. Kể từ ngày Hợp đồng có hiệu lực không Bên nào được có các hành vi lừa dối, hoặc các hành vi khác nhằm thoái thác việc thực hiện các quyền và nghĩa vụ được quy định tại Hợp đồng này.',
  },
  paymentMethod: {
    heading: 'PHƯƠNG THỨC THANH TOÁN',
    intro: 'Hợp đồng được thanh toán làm $so_lan_thanh_toan lần cụ thể như sau:',
    installmentLine:
      'Lần $lan: Bên A thanh toán $ten_dot ($phan_tram% giá trị hợp đồng), số tiền tương ứng: $so_tien (Bằng chữ: $so_tien_bang_chu).',
    dueDateLabel: 'Hạn thanh toán:',
    terms: [
      'Nếu quá hạn Bên A sẽ phải chịu trả lãi theo lãi suất ngân hàng trả với mức 0,3%/tháng tính theo số tiền chậm thanh toán.',
      'Bên B thực hiện hóa đơn giá trị gia tăng cho Bên A theo khối lượng nghiệm thu và quy định pháp luật thuế hiện hành.',
      'Bên A có thể thanh toán thành nhiều lần cho từng đợt thanh toán bằng hình thức chuyển khoản/tiền mặt với điều kiện thanh toán của Bên A, miễn đảm bảo tổng giá trị thanh toán đúng theo tiến độ và tỷ lệ nêu trên.',
      'Các khoản thanh toán lẻ, thanh toán nhiều lần được xem là một phần nghĩa vụ thanh toán của từng đợt theo hợp đồng và có giá trị pháp lý tương đương. Biên bản bàn giao/nghiệm thu khối lượng chỉ là cơ sở đối chiếu công nợ kế toán; quyền sở hữu sản phẩm chỉ chính thức chuyển giao cho Bên A sau khi Bên B nhận đủ 100% giá trị hợp đồng. Trường hợp Bên A vi phạm nghĩa vụ thanh toán quá thời hạn quy định, Bên B được quyền đơn phương tạm ngừng quyền sử dụng hoặc thu hồi lại tài sản bảo lưu, Bên A có trách nhiệm phối hợp thực hiện và chịu mọi chi phí tháo dỡ, vận chuyển phát sinh.',
    ],
  },
  paymentNotice: {
    heading: 'CHÚ Ý: Khách hàng ứng tiền hoặc thanh toán tiền chuyển khoản vào đúng tài khoản của công ty:',
    lines: [
      'STK: $stk_B tại $ngan_hang_B - Chi nhánh $chi_nhanh_B.',
      'Tên tài khoản: $chu_tk_B',
      'Nội dung chuyển khoản: Tạm ứng tiền hàng theo hợp đồng số $so_hop_dong',
      '- Nếu khách hàng thanh toán bằng tiền mặt thì phải nhận được hóa đơn thanh toán có dấu của công ty.',
      '- Các khoản thanh toán chỉ được xem là hợp lệ khi được chuyển đúng tài khoản công ty hoặc có phiếu thu xác nhận hợp lệ do công ty phát hành.',
    ],
  },
  signing: {
    placeLine: '$noi_ky, $ngay_thang_nam',
    partyALabel: 'Đại diện bên A',
    partyBLabel: 'Đại diện bên B',
    signHint: '(ký tên và đóng dấu)',
  },
} as const;

// Các phần soạn thảo (Cơ chế, Điều khoản, Chính sách) được ghép nối tiếp từ Điều 2 trở đi
export const CONTRACT_BODY_START_ARTICLE = 2;
