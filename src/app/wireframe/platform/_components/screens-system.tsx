// Gói dịch vụ, Danh mục quyền, Phiên bản ứng dụng, Tin tức. Dựng theo app đang chạy.
import { ImagePlus, Pencil, Settings, Trash2, UploadCloud } from 'lucide-react';
import type { ReactNode } from 'react';
import { ADDONS, LIMITS, MODULES, PLANS, RETAIL } from '../_constants/data';
import { Back, Block, Btn, CardText, Confirm, Drawer, Field, Frame, Heading, Info, Row, Section, SelectBox, State, Stats, Table, Tabs, Tag, Toolbar, cx, usePhone } from './kit';
import type { Screen } from './types';
import { VERSIONS, NEWS } from '../_constants/data';

const selling = (on = true) => <Tag tone={on ? 'green' : 'slate'}>{on ? 'Đang bán' : 'Ngừng bán'}</Tag>;

const Plans = ({ tab = 0, children, overlay }: { tab?: number; children: ReactNode; overlay?: ReactNode }) => (
  <Frame nav="Gói dịch vụ" overlay={overlay}>
    <Heading eyebrow="Doanh thu" title="Gói dịch vụ" sub="Cài giá gói combo, mua lẻ và mua thêm. Muốn đổi gói cho doanh nghiệp, vào mục Doanh nghiệp." />
    <Stats items={[['Gói combo đang bán', '4', 'gói'], ['Đang trả phí', '1', 'doanh nghiệp'], ['Đang dùng thử', '0', 'doanh nghiệp'], ['Sắp hết hạn', '0', 'trong 30 ngày']]} />
    <Tabs items={['Gói combo', 'Mua lẻ', 'Mua thêm', 'Bảng giá chuẩn']} active={tab} />
    {children}
  </Frame>
);

const combo = (
  <>
    <Toolbar search="Tên hoặc mã gói" extra="Cấu hình dùng thử" extraIcon={<Settings size={16} />} add="Thêm gói" />
    <Table
      open
      head={['Gói', 'Theo tháng', '1 năm', '2 năm', '3 năm', 'Số người', 'Đang dùng', 'Trạng thái']}
      rows={PLANS.map(([n, d, m, y1, y2, y3, hr, , , used]) => [
        <span key="n" className="block"><span className="block">{n}</span><span className="block truncate text-xs font-normal text-slate-500">{d}</span></span>,
        m, y1, y2, y3, hr, used, selling(),
      ])}
      cards={PLANS.map(([n, , m, , , , hr, pj, gb, used]) => (
        <div key={n} className="flex flex-col gap-2">
          <p className="flex items-center justify-between gap-2"><span className="truncate font-medium">{n}</span>{selling()}</p>
          <p className="text-slate-700">{m}{m !== 'Miễn phí' && ' / tháng'}</p>
          <p className="truncate text-xs text-slate-500">{hr} người · {pj} dự án · {gb}</p>
          <p className="text-xs text-slate-500">{used} doanh nghiệp đang dùng</p>
        </div>
      ))}
    />
  </>
);

const tableHead = (cols: string[]) => <tr>{cols.map((c) => <th key={c} scope="col" className="py-2 pr-2 text-left text-xs font-medium text-slate-500">{c}</th>)}</tr>;
const planRows = (rows: string[][]) => rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className="py-2.5 pr-2">{c}</td>)}</tr>);

const planView = (
  <Drawer title="Ag (Starter)" actions={<Pencil size={16} aria-label="Sửa gói" />}>
    <p className="flex items-center gap-2 text-sm">{selling()} Cho xưởng nhỏ mới bắt đầu.</p>
    <div>
      <p className="text-sm font-semibold">Giá gói</p>
      <table className="w-full text-sm">
        <thead>{tableHead(['Chu kỳ', 'Giá', 'Tiết kiệm', 'Thêm nếu có kế toán thuế'])}</thead>
        <tbody className="divide-y divide-slate-100">
          {planRows([['Theo tháng', '490.000 đ', '—', '+99.000 đ'], ['1 năm', '4.900.000 đ', '980.000 đ (16,7 %)', '+990.000 đ'], ['2 năm', '8.900.000 đ', '2.860.000 đ (24 %)', '+1.810.000 đ'], ['3 năm', '12.300.000 đ', '5.340.000 đ (30 %)', '+2.500.000 đ']])}
        </tbody>
      </table>
      <p className="text-xs text-slate-500">Tháng đầu: 441.000 đ (giảm 10 %)</p>
    </div>
    <div>
      <p className="text-sm font-semibold">Hạn mức</p>
      <table className="w-full text-sm">
        <thead>{tableHead(['Phân hệ', 'Hạn mức'])}</thead>
        <tbody className="divide-y divide-slate-100">
          {planRows([['Nhân sự', 'Tối đa 6 người'], ['Dự án', 'Tối đa 5 dự án / tháng'], ['Công việc', 'Tối đa 100 việc / tháng'], ['Khách hàng', 'Tối đa 300 KH/đối tác'], ['Tài liệu', 'Tối đa 50 GB'], ['Chấm công', 'Theo số nhân sự'], ['Nhắn tin', 'Không giới hạn'], ['Kế toán', 'Tối đa 100 chứng từ / tháng']])}
        </tbody>
      </table>
    </div>
  </Drawer>
);

const two = 'grid grid-cols-2 gap-3';
const planEdit = (
  <Drawer title="Ag (Starter)" footer={<><Btn ghost>Hủy</Btn><Btn>Lưu gói</Btn></>}>
    <Field label="Tên gói *" value="Ag (Starter)" />
    <Field label="Mô tả ngắn" value="Cho xưởng nhỏ mới bắt đầu." tall />
    <Section title="Giá gói (đ)">
      <div className={two}><Field label="Theo tháng" value="490000" /><Field label="1 năm" value="4900000" /><Field label="2 năm" value="8900000" /><Field label="3 năm" value="12300000" /></div>
      <Field label="Giảm giá tháng đầu (%)" value="10" />
    </Section>
    <Section title="Hạn mức (để trống = không giới hạn)">
      <div className={two}><Field label="Nhân sự (người)" value="6" /><Field label="Dự án (dự án)" value="5" /><Field label="Công việc (việc)" value="100" /><Field label="Khách hàng (KH/đối tác)" value="300" /><Field label="Tài liệu (GB)" value="50" /><Field label="Nhắn tin (nhóm)" /></div>
    </Section>
  </Drawer>
);

const trial = (
  <Drawer title="Gói dùng thử" footer={<><Btn ghost>Hủy</Btn><Btn>Lưu</Btn></>}>
    <p className="text-sm text-slate-600">Doanh nghiệp đăng ký thành công sẽ được cấp gói này trong số ngày dưới đây. Chỉ áp dụng cho doanh nghiệp đăng ký sau khi lưu.</p>
    <Field label="Gói được dùng thử" value="Au (Pro)" select />
    <Field label="Số ngày dùng thử" value="14" />
  </Drawer>
);

const releaseEmpty = 'Chưa có bản phát hành. Phát hành bản đầu tiên để nhân viên cập nhật.';
const Versions = ({ children, overlay, filtered, sub = 'Các bản app di động đã phát hành cho nhân viên.' }: { children: ReactNode; overlay?: ReactNode; filtered?: boolean; sub?: string }) => (
  <Frame nav="Phiên bản ứng dụng" overlay={overlay}>
    <Heading eyebrow="Ứng dụng" title="Phiên bản ứng dụng" sub={sub} />
    <Toolbar search="Số phiên bản" filter filterCount={filtered ? 1 : 0} add="Phát hành bản mới" />
    {children}
  </Frame>
);
const verTag = (s: string) => <Tag tone={s === 'Mới nhất' ? 'green' : s === 'Bắt buộc' ? 'red' : 'slate'}>{s}</Tag>;
const versions = (
  <Versions sub="Android mới nhất v2.4.5 · 3 bản đã phát hành">
    <Table
      open
      head={['Phiên bản', 'Build', 'Nền tảng', 'Phát hành', 'Trạng thái']}
      rows={VERSIONS.map(([v, b, p, d, s]) => [v, b, p, d, verTag(s)])}
      cards={VERSIONS.map(([v, b, p, d, s]) => <CardText key={b} title={`${v} · Build ${b}`} lines={[`${p} · ${d}`]} right={verTag(s)} />)}
    />
  </Versions>
);

const release = (
  <Drawer title="Phát hành phiên bản mới" footer={<><Btn ghost>Hủy</Btn><Btn off>Phát hành</Btn></>}>
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700">File cài đặt Android (.apk)</p>
      <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-control border border-dashed border-slate-300 text-sm text-slate-600">
        <UploadCloud size={24} aria-hidden="true" />Bấm để chọn file hoặc kéo thả vào đây<span className="text-xs text-slate-500">Chỉ .apk, tối đa 100MB</span>
      </div>
    </div>
    <Field label="Nội dung cập nhật (mỗi dòng một ý, để trống thì dùng ghi chú mặc định)" placeholder={'Nâng cấp định vị GPS\nSửa lỗi kết nối camera'} tall />
    <div className="flex gap-3 rounded-control border border-slate-200 p-3 text-sm">☐<span><b className="block">Bắt buộc cập nhật</b><span className="text-xs text-slate-500">Nhân viên phải cập nhật bản này mới dùng tiếp được app.</span></span></div>
  </Drawer>
);

const filter = (fields: ReactNode) => <Drawer title="Bộ lọc" footer={<><Btn ghost>Xóa bộ lọc</Btn><Btn wide>Xong</Btn></>}>{fields}</Drawer>;

const News = ({ children, overlay, filtered }: { children: ReactNode; overlay?: ReactNode; filtered?: boolean }) => (
  <Frame nav="Tin tức" overlay={overlay}>
    <Heading eyebrow="Nội dung" title="Tin tức" sub="Đăng và quản lý bài viết tin tức." />
    <Toolbar search="Tiêu đề, tóm tắt, đường dẫn" filter filterCount={filtered ? 1 : 0} add="Viết bài mới" />
    {children}
  </Frame>
);
const newsTag = (p: boolean) => <Tag tone={p ? 'green' : 'amber'}>{p ? 'Đã xuất bản' : 'Bản nháp'}</Tag>;
const newsTable = (
  <Table
    open
    head={['Bài viết', 'Chuyên mục', 'Trạng thái', 'Lượt xem', 'Cập nhật']}
    rows={NEWS.map(([t, p, v, d]) => [t, 'Tin tức công ty', newsTag(p), v, d])}
    cards={NEWS.map(([t, p, v]) => (
      <div key={t}>
        <p className="line-clamp-2 font-medium">{t}</p>
        <p className="mt-1 flex flex-wrap items-center gap-1.5">{newsTag(p)}<span className="text-xs text-slate-500">Tin tức công ty · {v} lượt xem</span></p>
      </div>
    ))}
  />
);

function NewsForm({ edit }: { edit?: boolean }) {
  const phone = usePhone();
  return (
    <Frame nav="Tin tức" footer={<><Btn ghost>Hủy</Btn><Btn>{edit ? 'Lưu bài viết' : 'Đăng bài'}</Btn></>}>
      <Back>Tin tức</Back>
      <p className="font-heading text-2xl font-semibold">{edit ? 'Sửa bài viết' : 'Viết bài mới'}</p>
      <div className={cx('grid items-start gap-4', !phone && 'grid-cols-[2fr_1fr]')}>
        <Block>
          <div className="p-4">
            <p className="mb-2 text-sm font-semibold">Nội dung bài viết *</p>
            <div className="rounded-control border border-slate-200">
              <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 p-2 text-xs">
                {['↶', '↷', 'Văn bản thường ▾', 'B', 'I', 'U', 'S', 'Màu chữ / Nền', 'Xóa nền / Format', 'Danh sách', 'Trích dẫn', 'Liên kết', 'Chèn Ảnh / Video', 'Nhúng YouTube'].map((t) => <span key={t} className="rounded-control border border-slate-200 bg-white px-2 py-1">{t}</span>)}
              </div>
              <div className="h-56 p-3 text-sm">{edit && 'Hệ thống bảo trì từ 22:00 đến 23:00.'}</div>
              <p className="border-t border-slate-200 bg-slate-50 p-2 text-xs text-slate-500">Tự động lọc sạch nền đen khi dán (Ctrl+V)</p>
            </div>
          </div>
        </Block>
        <div className="flex flex-col gap-4">
          <Block title="Thông tin chung">
            <div className="flex flex-col gap-3 p-4">
              <Field label="Tiêu đề *" value={edit ? 'Lịch bảo trì tháng 1' : undefined} placeholder="Nhập tiêu đề bài viết" />
              <Field label="Đường dẫn (slug)" value={edit ? 'lich-bao-tri-thang-1' : undefined} placeholder="tu-dong-sinh-tu-tieu-de" />
              <Field label="Tóm tắt ngắn" placeholder="Một đến hai câu hiển thị ở danh sách" tall />
            </div>
          </Block>
          <Block title="Phân loại và xuất bản">
            <div className="flex flex-col gap-3 p-4">
              <Field label="Chuyên mục" value="Tin tức công ty" select />
              <Field label="Trạng thái" value={edit ? 'Bản nháp' : 'Đã xuất bản'} select />
              <p className="flex justify-between text-sm">Ghim làm bài tiêu điểm<span className="h-5 w-9 rounded-full bg-slate-200" /></p>
            </div>
          </Block>
          <Block title="Ảnh bìa">
            <div className="m-4 flex h-28 flex-col items-center justify-center gap-1 rounded-control border border-dashed border-slate-300 text-sm text-slate-600">
              <ImagePlus size={20} aria-hidden="true" />Tải lên ảnh bìa<span className="text-xs text-slate-500">JPG, PNG, WEBP, tỷ lệ 16:10</span>
            </div>
          </Block>
        </div>
      </div>
    </Frame>
  );
}

const permissions = (children: ReactNode) => (
  <Frame nav="Danh mục quyền">
    <Heading eyebrow="Hệ thống" title="Danh mục quyền" sub="233 quyền trên toàn nền tảng, nhóm theo phân hệ." />
    <Block>{children}</Block>
  </Frame>
);
const moduleRow = ([name, n]: [string, number], open?: boolean) => (
  <Row key={name} title={<b>{open ? '⌄' : '›'}&nbsp;&nbsp;{name}</b>} right={<span className="text-xs">{n} quyền</span>} />
);

export const systemScreens = {
  'goi-combo': { title: 'Gói combo', note: 'Bấm dòng để xem gói', node: <Plans>{combo}</Plans> },
  'goi-xem': { title: 'Ngăn xem gói', note: 'Giá theo chu kỳ và hạn mức; bút chì để sửa', node: <Plans overlay={planView}>{combo}</Plans> },
  'goi-sua': { title: 'Ngăn sửa gói', note: 'Cùng ngăn, chuyển sang form', node: <Plans overlay={planEdit}>{combo}</Plans> },
  'goi-dung-thu': { title: 'Cấu hình dùng thử', note: 'Gói và số ngày dùng thử', node: <Plans overlay={trial}>{combo}</Plans> },
  'goi-mua-le': {
    title: 'Tab Mua lẻ', note: 'Giá mua lẻ theo phân hệ và hạng gói',
    node: (
      <Plans tab={1}>
        <SelectBox value="1 năm" className="w-40 flex-none" />
        <Table
          open
          head={['Phân hệ', 'Ag (Starter)', 'Au (Pro)', 'Pt (Cao nhất)']}
          rows={RETAIL.map(([n, gift, a, b, c]) => [<span key="n" className="block">{n}{gift && <span className="block text-xs font-normal text-slate-500">{gift}</span>}</span>, a, b, c])}
          cards={RETAIL.map(([n, , a, b, c]) => <CardText key={n} title={n} lines={[`Ag ${a} · Au ${b} · Pt ${c}`]} />)}
        />
      </Plans>
    ),
  },
  'goi-mua-them': {
    title: 'Tab Mua thêm', note: 'Mua thêm hạn mức theo tháng',
    node: (
      <Plans tab={2}>
        <Toolbar search="Phân hệ hoặc tên gói" add="Thêm mục" />
        <Table
          open
          head={['Phân hệ', 'Giá mỗi tháng', 'Khi nào nên mua', 'Trạng thái']}
          rows={ADDONS.map(([n, q, p, w, on]) => [<span key="n" className="block">{n}<span className="block text-xs font-normal text-slate-500">{q}</span></span>, p, w, selling(on)])}
          cards={ADDONS.map(([n, q, p, , on]) => <CardText key={n} title={n} lines={[`${q} · ${p}`]} right={selling(on)} />)}
        />
      </Plans>
    ),
  },
  'goi-bang-gia': {
    title: 'Tab Bảng giá chuẩn', note: 'Chỉ xem, so giữa các gói',
    node: (
      <Plans tab={3}>
        <div className="flex-none">
          <p className="text-sm font-semibold">Hạn mức từng gói</p>
          <p className="mb-2 text-xs text-slate-500">Số có &quot;/ tháng&quot; được tính lại mỗi tháng, kể từ ngày đăng ký.</p>
          <Table head={['', 'Cu (Miễn phí)', 'Ag (Starter)', 'Au (Pro)', 'Pt (Cao nhất)']} rows={LIMITS} cards={LIMITS.map(([n, a, b, c, d]) => <CardText key={n} title={n} lines={[`Cu ${a} · Ag ${b}`, `Au ${c} · Pt ${d}`]} />)} />
        </div>
      </Plans>
    ),
  },
  quyen: { title: 'Danh mục quyền', note: 'Nhóm theo phân hệ, đang gập', node: permissions(MODULES.map((m) => moduleRow(m))) },
  'quyen-mo': {
    title: 'Mở một phân hệ', note: 'Tên quyền, mã, phạm vi',
    node: permissions(
      <>
        {moduleRow(MODULES[0], true)}
        {[['Xem tổng quan', 'dashboard:read'], ['Xem bản đồ trực tiếp', 'live_map:read'], ['Xem lộ trình di chuyển của nhân viên', 'live_map:route']].map(([n, c]) => <Row key={c} className="pl-10" title={n} sub={`${c} · Toàn doanh nghiệp`} />)}
        {MODULES.slice(1).map((m) => moduleRow(m))}
      </>,
    ),
  },
  'pb-trong': { title: 'Chưa có bản nào', note: 'Gợi ý phát hành bản đầu tiên', node: <Versions><State text={releaseEmpty} /></Versions> },
  'pb-danh-sach': { title: 'Danh sách phiên bản', note: 'Nhãn Mới nhất, Bắt buộc, Tùy chọn', node: versions },
  'pb-phat-hanh': { title: 'Phát hành bản mới', note: 'Chưa có file thì nút mờ', node: <Versions overlay={release}><State text={releaseEmpty} /></Versions> },
  'pb-loc': { title: 'Bộ lọc nền tảng', note: 'Tất cả, Android, iOS', node: <Versions overlay={filter(<Field label="Nền tảng" value="Tất cả" select />)}><State text={releaseEmpty} /></Versions> },
  'pb-chi-tiet': {
    title: 'Ngăn chi tiết phiên bản', note: 'Thông tin và nội dung cập nhật',
    node: (
      <Versions
        overlay={
          <Drawer title="v2.4.5">
            <Section title="Thông tin"><Info label="Build">245</Info><Info label="Nền tảng">Android</Info><Info label="Phát hành">28/12/2026</Info></Section>
            <Section title="Nội dung cập nhật"><p className="text-sm">Nâng cấp định vị GPS. Sửa lỗi kết nối camera.</p></Section>
          </Drawer>
        }
      >
        <State text={releaseEmpty} />
      </Versions>
    ),
  },
  'tin-trong': { title: 'Chưa có bài', note: 'Trạng thái rỗng', node: <News><State text="Chưa có bài viết nào." /></News> },
  'tin-danh-sach': { title: 'Danh sách bài viết', note: 'Tìm, lọc, viết bài', node: <News>{newsTable}</News> },
  'tin-loc': {
    title: 'Bộ lọc bài viết', note: 'Mỗi nhóm một ô chọn',
    node: <News overlay={filter(<><Field label="Trạng thái" value="Tất cả" select /><Field label="Chuyên mục" value="Tất cả" select /><Field label="Tiêu điểm" value="Tất cả" select /><Field label="Sắp xếp" value="Tất cả" select /></>)}>{newsTable}</News>,
  },
  'tin-xem': {
    title: 'Ngăn xem nhanh', note: 'Sửa, xóa ở đầu ngăn; ghim và xuất bản ở đáy',
    node: (
      <News
        overlay={
          <Drawer title="Bài viết" actions={<><Pencil size={16} aria-label="Sửa" /><Trash2 size={16} className="text-red-600" aria-label="Xóa" /></>} footer={<><Btn ghost wide>Ghim tiêu điểm</Btn><Btn wide>Gỡ xuống nháp</Btn></>}>
            <p className="font-heading text-lg font-semibold">Hướng dẫn chấm công bằng GPS</p>
            <Section title="Thông tin">
              <Info label="Trạng thái">{newsTag(true)}</Info><Info label="Chuyên mục">Tin tức công ty</Info><Info label="Tiêu điểm">Không</Info><Info label="Tác giả">Quản trị nền tảng Demo</Info><Info label="Lượt xem">860</Info><Info label="Lượt thích">12</Info><Info label="Bình luận">4</Info>
            </Section>
          </Drawer>
        }
      >
        {newsTable}
      </News>
    ),
  },
  'tin-xoa': {
    title: 'Xác nhận xóa bài', note: 'Nói rõ mất cả bình luận và media',
    node: <News overlay={<Confirm title="Xác nhận xóa bài viết" action="Xóa"><p>Xóa vĩnh viễn <b>Hướng dẫn chấm công bằng GPS</b>? Bài viết, bình luận và toàn bộ ảnh, video trong bài sẽ bị xóa.</p></Confirm>}>{newsTable}</News>,
  },
  'tin-viet': { title: 'Viết bài mới', note: 'Trang riêng, soạn thảo bên trái, thông tin bên phải', node: <NewsForm /> },
  'tin-sua': { title: 'Sửa bài viết', note: 'Trang riêng, điền sẵn', node: <NewsForm edit /> },
} satisfies Record<string, Screen>;
