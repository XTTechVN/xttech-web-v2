// Tổng quan, Doanh nghiệp, Người dùng. Dựng theo app đang chạy.
import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { AI_GROUPS, ORGS, ROLES, USERS } from '../_constants/data';
import { Back, Block, Btn, CardText, Confirm, Drawer, Field, Frame, Gauge, Heading, Info, Loading, Panel, Row, Section, State, Stats, Table, Tabs, Tag, Toolbar, Usage, cx, usePhone } from './kit';
import type { Screen } from './types';
import { LIMIT_ROWS, PLAN_OPTIONS } from '../_constants/data';

const ORG_NAV = 'Doanh nghiệp';
const ORG_TABS = ['Tổng quan', 'Người dùng', 'Vai trò', 'Nhật ký', 'Cấu hình'];

const overviewHead = <Heading eyebrow="Tổng quan" title="Quản trị nền tảng" sub="Tình hình doanh nghiệp, người dùng và gói dịch vụ." />;

function Overview({ alerts }: { alerts?: boolean }) {
  const phone = usePhone();
  return (
    <Frame nav="Tổng quan">
      {overviewHead}
      <Stats items={[['Doanh nghiệp', '2', 'đang quản lý', '+2 tháng này'], ['Người dùng', '12', 'tài khoản', '+12 tháng này'], ['Đang trả phí', '1', 'doanh nghiệp', '+1 tháng này'], ['Đang dùng thử', '0', 'doanh nghiệp', 'Không đổi']]} />
      <div className={cx('wfp-card flex flex-none gap-2 rounded-block p-2', phone && 'flex-col')}>
        <h2 className="flex flex-none items-center px-2 text-xs font-semibold">Cần chú ý</h2>
        {alerts ? (
          [['3 doanh nghiệp hết hạn dùng thử trong 7 ngày', 'Xem'], ['2 doanh nghiệp có gói đã quá hạn', 'Xem doanh nghiệp'], ['1 doanh nghiệp đang ngưng hoạt động', 'Mở']].map(([text, link]) => (
            <div key={text} className="flex min-h-11 flex-1 flex-col justify-between gap-1 rounded-control border border-primary/10 bg-white p-2 text-xs">
              <span>{text}</span>
              <span className="font-medium text-primary">{link} →</span>
            </div>
          ))
        ) : (
          <p className="px-2 py-3 text-xs text-slate-500">Không có việc cần xử lý.</p>
        )}
      </div>
      <div className={cx('grid flex-none gap-3', !phone && 'grid-cols-3')}>
        <Panel title="Doanh nghiệp mới theo tháng" hint="6 tháng gần nhất" className={phone ? '' : 'col-span-2'}>
          <svg viewBox="0 0 400 140" preserveAspectRatio="none" className="h-40 w-full text-primary" aria-hidden="true">
            <path d="M33 130H300L367 20V140H33Z" fill="currentColor" opacity=".1" />
            <path d="M33 130H300L367 20" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
          <div className="grid grid-cols-6 text-center text-xs text-slate-500">
            {['T7 · 0', 'T8 · 0', 'T9 · 0', 'T10 · 0', 'T11 · 0', 'T12 · 2'].map((m) => <span key={m}>{m}</span>)}
          </div>
        </Panel>
        <Panel title="Chuyển đổi trả phí" hint="Trên tổng doanh nghiệp">
          <Gauge legend={[['Trả phí', 1], ['Dùng thử', 0], ['Miễn phí', 1], ['Chưa có gói', 0]]} />
        </Panel>
      </div>
    </Frame>
  );
}

const active = <Tag tone="green">Hoạt động</Tag>;
const planTag = (p: string) => (p ? <Tag tone="blue">{p}</Tag> : <span className="text-slate-400">—</span>);

const OrgList = ({ empty }: { empty?: boolean }) => (
  <Frame nav={ORG_NAV}>
    <Heading eyebrow="Khách hàng nền tảng" title="Doanh nghiệp" sub="Chọn một doanh nghiệp để xem tổng quan, người dùng, vai trò, nhật ký và bật/tắt Trợ lý AI. Mỗi lần xem và thay đổi đều được ghi lại." />
    <Toolbar search="Tên hoặc mã doanh nghiệp" value={empty ? 'xyz' : undefined} />
    <Tabs items={['Tất cả', 'Trả phí', 'Dùng thử', 'Ngưng']} />
    {empty ? (
      <State text="Không có doanh nghiệp khớp bộ lọc." />
    ) : (
      <Table
        sort
        open
        head={['Doanh nghiệp', 'Mã', 'Loại', 'Gói dịch vụ', 'Người dùng', 'Ngày tạo', 'Trạng thái']}
        rows={ORGS.map((o) => [o.name, o.code, o.kind, planTag(o.plan), o.users, '25/12/2026', active])}
        cards={ORGS.map((o) => (
          <CardText key={o.code} title={o.name} lines={[`${o.code} · ${o.users} người dùng · 25/12/2026`, ...(o.plan ? [planTag(o.plan)] : [])]} right={active} />
        ))}
      />
    )}
    <Panel title="Cơ cấu gói">
      <Gauge legend={[['Ag (Starter)', 1], ['Cu (Miễn phí)', 1], ['Chưa có gói', 0]]} />
    </Panel>
  </Frame>
);

/** Đầu trang chung của một doanh nghiệp. `platform`: doanh nghiệp quản trị nền tảng, không có tab Cấu hình. */
function Org({ tab, platform, children, overlay }: { tab: number; platform?: boolean; children: ReactNode; overlay?: ReactNode }) {
  return (
    <Frame nav={ORG_NAV} overlay={overlay}>
      <Back>Tất cả doanh nghiệp</Back>
      <div className="flex-none">
        <div className="flex items-center gap-2">
          <p className="truncate font-heading text-2xl font-semibold">{platform ? 'XTTech (nền tảng)' : 'Công ty Demo'}</p>
          {active}
        </div>
        <p className="mt-0.5 text-sm text-slate-500">{platform ? 'system' : 'demo'} · tạo 25/12/2026</p>
      </div>
      <Tabs items={platform ? ORG_TABS.slice(0, 4) : ORG_TABS} active={tab} />
      {children}
    </Frame>
  );
}

const recent = (
  <Block title="Hoạt động gần đây" action={<span className="text-sm font-medium text-primary">Xem tất cả ›</span>}>
    <Row title={<>Cập nhật dữ liệu <Tag tone="red">Lỗi</Tag></>} sub="Nhân sự Demo · 17:19 25-12" />
  </Block>
);

function OrgOverview() {
  const phone = usePhone();
  return (
    <Org tab={0}>
      <Block>
        <Row title={<b className="font-heading">Cu (Miễn phí)</b>} sub="Không hết hạn" right={<Btn ghost>Đổi gói</Btn>} />
      </Block>
      <div className={cx('grid items-start gap-4', !phone && 'grid-cols-[3fr_2fr]')}>
        <Block title="Mức sử dụng" action={<Tag tone="red">1 mục vượt hạn mức</Tag>}>
          <Usage label="Nhân sự" text="11 / 3" percent={100} over />
          <Usage label="Khách hàng" text="3 / 20" percent={15} />
          <Usage label="Dự án" text="0 / 5" percent={0} />
          <Usage label="Công việc" text="0 / 30" percent={0} />
          <Usage label="Tài liệu" text="0 / 2 GB" percent={0} />
          <Usage label="Kế toán" text="0 / 50" percent={0} />
        </Block>
        {recent}
      </div>
    </Org>
  );
}

const userTable = (withOrg?: boolean) => (
  <Table
    sort
    head={['Họ tên', 'Tên đăng nhập', 'Email', 'Số điện thoại', ...(withOrg ? ['Doanh nghiệp'] : []), 'Vai trò']}
    rows={USERS.map(([n, e, o, r]) => [n, e, e, '–', ...(withOrg ? [o] : []), r])}
    cards={USERS.map(([n, e, o]) => <CardText key={e} title={n} lines={withOrg ? [e, o] : [e]} />)}
  />
);

const userDrawer = (
  <Drawer title="Kế toán Demo">
    <Section title="Thông tin">
      <Info label="Doanh nghiệp"><span className="font-medium text-primary">Công ty Demo</span><span className="block text-xs text-slate-500">demo</span></Info>
      <Info label="Tên đăng nhập">accountant@demo.vn</Info>
      <Info label="Email">accountant@demo.vn</Info>
      <Info label="Số điện thoại">–</Info>
      <Info label="Trạng thái"><Tag tone="green">Đang hoạt động</Tag></Info>
      <Info label="Ngày tạo">15:48:23 25/12/2026</Info>
    </Section>
    <Section title="Vai trò (2)">
      <div className="flex gap-1.5"><Tag tone="teal">accountant</Tag><Tag tone="teal">employee</Tag></div>
    </Section>
  </Drawer>
);

const roleKind = (k: string) => <Tag tone={k === 'Mẫu' ? 'slate' : 'amber'}>{k}</Tag>;


// Ba khối xếp dọc: gói và hạn mức (một chỗ duy nhất) → Trợ lý AI → xóa. Danh sách 18 nhóm chức năng nằm trong ngăn riêng.
function Config({ overlay }: { overlay?: ReactNode }) {
  const phone = usePhone();
  return (
    <Org tab={4} overlay={overlay}>
      <Block>
        <Row className="py-3" title={<b className="font-heading text-base">Cu (Miễn phí)</b>} sub="Gói dịch vụ · không hết hạn" right={<Btn>Đổi gói</Btn>} />
        <div className={cx('grid', phone ? 'grid-cols-2' : 'grid-cols-3')}>
          {LIMIT_ROWS.map(([label, text, percent, over]) => <Usage key={label} label={label} text={text} percent={percent} over={over} />)}
        </div>
      </Block>
      <Block title={<span className="flex items-center gap-2">Trợ lý AI <Tag>Đang tắt</Tag></span>} action={<Btn ghost off>Bật trợ lý</Btn>}>
        <Row title="☐ Đồng ý xử lý dữ liệu qua dịch vụ AI (Google)" sub="Cần đồng ý thì mới bật được trợ lý" />
        <Row title="Chi phí tháng này" right={<><span className="tabular-nums">0 / 50 USD</span><span className="ml-3 font-medium text-primary">Chi tiết</span></>} />
        <Row title="Nhóm chức năng được dùng" right={<><span>18 / 18</span><span className="ml-3 font-medium text-primary">Chỉnh</span></>} />
      </Block>
      <Block className="!border-red-200">
        <Row className="py-3" title="Xóa doanh nghiệp" sub="Xóa vĩnh viễn dữ liệu và tệp" right={<Btn ghost danger icon={<Trash2 size={16} />}>{phone ? 'Xóa' : 'Xóa doanh nghiệp'}</Btn>} />
      </Block>
    </Org>
  );
}

const aiGroups = (
  <Drawer title="Nhóm chức năng trợ lý" footer={<><Btn ghost>Hủy</Btn><Btn>Lưu</Btn></>}>
    <p className="text-sm text-slate-500">Đang bật 18 / 18. Trợ lý chỉ đọc dữ liệu của nhóm được chọn.</p>
    <div className="grid grid-cols-1 gap-y-1 text-sm">
      {AI_GROUPS.map((g) => <span key={g} className="flex min-h-7 items-center gap-2"><span className="text-primary">☑</span>{g}</span>)}
    </div>
  </Drawer>
);

const USERS_NOW = 11;

const Chips = ({ label, items, active }: { label: string; items: string[]; active: number }) => (
  <div>
    <p className="mb-1.5 text-xs font-medium text-slate-700">{label}</p>
    <div className="flex gap-2">
      {items.map((t, i) => (
        <span key={t} className={cx('flex h-9 flex-1 items-center justify-center whitespace-nowrap rounded-control border text-sm', i === active ? 'border-primary bg-primary/5 font-medium text-primary' : 'border-slate-200 text-slate-600')}>{t}</span>
      ))}
    </div>
  </div>
);

// Chọn gói là việc chính nên nằm trên cùng; gói nào thiếu chỗ cho số người hiện có thì ghi ngay ở dòng đó.
const changePlan = (picked: number) => {
  const paid = picked > 0;
  return (
    <Drawer
      title="Đổi gói · Công ty Demo"
      footer={
        <>
          <span className="mr-auto self-center leading-tight">
            <span className="block font-heading text-sm font-semibold tabular-nums">{paid ? '11.900.000 đ' : 'Miễn phí'}</span>
            <span className="block text-xs text-slate-500">{paid ? 'cho 1 năm' : 'không hết hạn'}</span>
          </span>
          <Btn ghost>Hủy</Btn>
          <Btn>Lưu</Btn>
        </>
      }
    >
      <p className="text-sm text-slate-500">Đang dùng {USERS_NOW} người, 0 dự án.</p>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Gói dịch vụ">
        {PLAN_OPTIONS.map(([name, limit, price, cap], i) => {
          const on = i === picked;
          const short = cap !== null && cap < USERS_NOW;
          return (
            <div key={name} className={cx('flex items-center gap-3 rounded-control border px-3 py-2.5', on ? 'border-primary bg-primary/5' : 'border-slate-200')}>
              <span className={cx('size-4 flex-none rounded-full border-2', on ? 'border-[5px] border-primary' : 'border-slate-300')} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-medium">{name}{i === 0 && <Tag>Đang dùng</Tag>}</span>
                <span className="block truncate text-xs text-slate-500">{limit}</span>
                {short && <span className="block text-xs text-red-700">Thiếu chỗ cho {USERS_NOW - cap} người</span>}
              </span>
              <span className="flex-none text-right text-sm tabular-nums">
                {price}
                {i > 0 && <span className="block text-xs text-slate-500">mỗi tháng</span>}
              </span>
            </div>
          );
        })}
      </div>
      {paid && (
        <>
          <Chips label="Chu kỳ mua" items={['Tháng', '1 năm', '2 năm', '3 năm']} active={1} />
          <Chips label="Cách mua" items={['Trọn bộ', 'Mua lẻ phân hệ']} active={0} />
          <Field label="Hết hạn ngày" value="30/12/2027" />
        </>
      )}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
        <span>Mua thêm<span className="block text-xs text-slate-500">Chưa mua thêm gì</span></span>
        <Btn ghost>+ Thêm</Btn>
      </div>
    </Drawer>
  );
};

const userList = (body: ReactNode, value?: string, overlay?: ReactNode) => (
  <Frame nav="Người dùng" overlay={overlay}>
    <Heading eyebrow="Toàn nền tảng" title="Người dùng" sub="Người dùng của mọi doanh nghiệp. Chỉ đọc; mỗi lần xem đều được ghi lại." />
    <Toolbar search="Tên đăng nhập, họ tên, email hoặc số điện thoại" value={value} />
    {body}
  </Frame>
);

export const orgScreens = {
  'tong-quan': { title: 'Tổng quan', note: 'Số liệu, việc cần chú ý, biểu đồ', node: <Overview /> },
  'tong-quan-can-chu-y': { title: 'Có việc cần chú ý', note: 'Hết hạn dùng thử, quá hạn, ngưng hoạt động', node: <Overview alerts /> },
  'tong-quan-tai': { title: 'Đang tải', note: 'Khung xương khi chờ danh sách doanh nghiệp', node: <Frame nav="Tổng quan">{overviewHead}<Loading /></Frame> },
  'tong-quan-loi': { title: 'Lỗi tải', note: 'Một câu lỗi và nút Thử lại', node: <Frame nav="Tổng quan">{overviewHead}<State text="Không tải được dữ liệu." action="Thử lại" /></Frame> },
  'dn-danh-sach': { title: 'Danh sách doanh nghiệp', note: 'Tìm, tab lọc, sắp xếp cột, cơ cấu gói bên dưới', node: <OrgList /> },
  'dn-trong': { title: 'Tìm không thấy', note: 'Rỗng do bộ lọc', node: <OrgList empty /> },
  'dn-tong-quan': { title: 'Doanh nghiệp: tổng quan', note: 'Gói, mức sử dụng, hoạt động gần đây', node: <OrgOverview /> },
  'dn-nen-tang': { title: 'Doanh nghiệp nền tảng', note: 'Không có gói, không có tab Cấu hình', node: <Org tab={0} platform>{recent}</Org> },
  'dn-nguoi-dung': { title: 'Tab Người dùng', note: 'Chỉ đọc', node: <Org tab={1}>{userTable()}</Org> },
  'dn-nguoi-dung-chi-tiet': { title: 'Ngăn chi tiết người dùng', note: 'Chỉ đọc, không có nút sửa/xóa', node: <Org tab={1} overlay={userDrawer}>{userTable()}</Org> },
  'dn-vai-tro': {
    title: 'Tab Vai trò', note: 'Vai trò mẫu và tuỳ biến',
    node: (
      <Org tab={2}>
        <Table
          open
          head={['Vai trò', 'Mã', 'Loại', 'Thành viên', 'Quyền']}
          rows={ROLES.map(([n, c, k, m, q]) => [n, c, roleKind(k), m, q])}
          cards={ROLES.map(([n, c, k, m, q]) => <CardText key={c} title={n} lines={[`${c} · ${m} người · ${q} quyền`]} right={roleKind(k)} />)}
        />
      </Org>
    ),
  },
  'dn-vai-tro-chi-tiet': {
    title: 'Chi tiết vai trò', note: 'Quyền nhóm theo phân hệ, kèm phạm vi',
    node: (
      <Org tab={2}>
        <Back>Vai trò & quyền</Back>
        <div className="flex-none">
          <p className="flex items-center gap-2 font-heading text-lg font-semibold">Chỉ xem <Tag>Mẫu</Tag></p>
          <p className="text-xs text-slate-500">viewer · 1 người · 43 quyền</p>
          <p className="mt-1 text-sm text-slate-600">Chỉ xem (mẫu: nhân bản để tuỳ biến)</p>
        </div>
        <Block>
          {([['Bàn giao · 1', [['Xem nghiệm thu', 'acceptance:read']]], ['Trợ lý AI · 1', [['Dùng trợ lý AI', 'assistant:use']]], ['Chấm công · 5', [['Xem chấm công', 'attendance:read'], ['Xem báo cáo chấm công', 'attendance_report:read'], ['Xem khiếu nại công', 'attendance_request:read'], ['Xem đơn nghỉ phép', 'leave_request:read'], ['Xem ca làm việc', 'work_shift:read']]]] as const).map(([m, items]) => (
            <div key={m} className="divide-y divide-slate-100">
              <h3 className="bg-slate-50 px-4 py-2 text-xs font-medium text-slate-500">{m}</h3>
              {items.map(([n, c]) => <Row key={c} title={n} sub={c} right={<Tag>Toàn doanh nghiệp</Tag>} />)}
            </div>
          ))}
        </Block>
      </Org>
    ),
  },
  'dn-nhat-ky': {
    title: 'Tab Nhật ký', note: 'Tải thêm từng 20 dòng',
    node: (
      <Org tab={3}>
        <Block><Row title={<>Cập nhật dữ liệu <Tag tone="red">Lỗi</Tag></>} sub="Nhân sự Demo" right={<span className="text-xs">17:19:23 25/12/2026</span>} /></Block>
        <p className="text-center text-xs text-slate-500">Đang hiện 1/1</p>
      </Org>
    ),
  },
  'dn-cau-hinh': { title: 'Tab Cấu hình', note: 'Gói và hạn mức, Trợ lý AI, xóa', node: <Config /> },
  'dn-nhom-ai': { title: 'Ngăn nhóm chức năng AI', note: 'Mở từ dòng Nhóm chức năng', node: <Config overlay={aiGroups} /> },
  'dn-doi-goi': { title: 'Ngăn đổi gói', note: 'Chọn gói ngay trên đầu, gói thiếu chỗ báo tại dòng', node: <Config overlay={changePlan(0)} /> },
  'dn-doi-goi-tra-phi': { title: 'Ngăn đổi gói: chọn gói trả phí', note: 'Hiện thêm chu kỳ, cách mua, ngày hết hạn', node: <Config overlay={changePlan(2)} /> },
  'dn-xoa': {
    title: 'Xác nhận xóa doanh nghiệp', note: 'Phải gõ đúng tên thì nút mới bật',
    node: (
      <Config
        overlay={
          <Confirm title="Xóa doanh nghiệp" action="Xóa vĩnh viễn" off>
            <p>Toàn bộ dữ liệu của <b>Công ty Demo</b> trong cơ sở dữ liệu sẽ bị xóa: 11 người dùng, gói dịch vụ, dự án, báo giá, kho, tài chính, chấm công, tài liệu, tin nhắn và tệp đã tải lên.</p>
            <p className="font-medium text-red-600">Không thể khôi phục.</p>
            <Field label="Nhập Công ty Demo để xác nhận" />
          </Confirm>
        }
      />
    ),
  },
  'nd-danh-sach': { title: 'Người dùng toàn nền tảng', note: 'Tìm qua mọi doanh nghiệp, chỉ đọc', node: userList(userTable(true)) },
  'nd-chi-tiet': { title: 'Ngăn chi tiết', note: 'Có liên kết sang doanh nghiệp', node: userList(userTable(true), undefined, userDrawer) },
  'nd-khong-thay': { title: 'Tìm không thấy', note: 'Nhắc lại từ khoá', node: userList(<State text='Không có người dùng khớp "abcxyz".' />, 'abcxyz') },
} satisfies Record<string, Screen>;
