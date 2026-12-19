import { CheckCircle2, Printer } from 'lucide-react';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { Loading } from '../../../components/common/Loading';
import { PageHeader } from '../../../components/layout/PageHeader';
import { RecordPaymentModal } from '../../../components/payments/RecordPaymentModal';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { ROUTES } from '../../../constants/routes';
import { useAppDispatch, useAppSelector } from '../../../store';
import { taiChiTietHoaDonChuNha } from '../../../store/slices/invoiceSlice';
import type { Invoice, KhoanTieuThu } from '../../../types/billing';
import { formatDateVN, formatNumberVN, formatVnd } from '../../../utils/format';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';

const chuSo = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const hangNhom = ['', 'nghìn', 'triệu'];

function docCacNhom(soTien: number, coHangTy = false): string {
  const cacNhom: string[] = [];
  for (let conLai = soTien, hang = 0; conLai > 0; conLai = Math.floor(conLai / 1000), hang++) {
    const nhom = conLai % 1000;
    if (nhom === 0) continue;

    const tram = Math.floor(nhom / 100);
    const chuc = Math.floor(nhom / 10) % 10;
    const donVi = nhom % 10;
    const cacTu: string[] = [];
    if (tram > 0 || conLai >= 1000 || coHangTy) cacTu.push(chuSo[tram], 'trăm');
    if (chuc > 1) cacTu.push(chuSo[chuc], 'mươi');
    if (chuc === 1) cacTu.push('mười');
    if (chuc === 0 && donVi > 0 && cacTu.length > 0) cacTu.push('linh');
    if (donVi > 0) {
      cacTu.push(donVi === 1 && chuc > 1 ? 'mốt' : donVi === 5 && chuc > 0 ? 'lăm' : chuSo[donVi]);
    }
    if (hang > 0) cacTu.push(hangNhom[hang]);
    cacNhom.unshift(cacTu.join(' '));
  }

  return cacNhom.join(' ');
}

function docTienBangChu(soTien: number): string {
  if (!Number.isSafeInteger(soTien) || soTien < 0) return '—';
  if (soTien === 0) return 'Không đồng.';

  const soTy = Math.floor(soTien / 1_000_000_000);
  const phanLe = soTien % 1_000_000_000;
  const bangChu = [soTy > 0 ? `${docCacNhom(soTy)} tỷ` : '', docCacNhom(phanLe, soTy > 0)]
    .filter(Boolean)
    .join(' ');
  return `${bangChu.charAt(0).toLocaleUpperCase('vi-VN')}${bangChu.slice(1)} đồng.`;
}

function hienThiSoTrongBang(giaTri: string) {
  return giaTri.split(/(?<=\.)/).map((nhom, viTri) => (
    <Fragment key={viTri}>{viTri > 0 && <wbr />}{nhom}</Fragment>
  ));
}

type HoaDonIn = Invoice & {
  propertyName?: string | null;
  property?: { name?: string | null } | null;
};

function PhieuBaoTienPhong({ hoaDon }: { hoaDon: HoaDonIn }) {
  const tenKhuTro = hoaDon.propertyName?.trim() || hoaDon.property?.name?.trim() || 'NHÀ TRỌ / QUẢN LÝ PHÒNG TRỌ';
  const ky = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(hoaDon.period);
  const kyThanhToan = ky ? `Tháng ${ky[2]}/${ky[1]}` : hoaDon.period;
  const trangThai = hoaDon.status === 'PAID' ? 'Đã thanh toán' : hoaDon.isOverdue ? 'Quá hạn' : 'Chưa thanh toán';
  const ngayPhatHanh = formatDateVN(hoaDon.issuedAt);
  const taoDongTieuThu = (ten: string, donVi: string, khoan: KhoanTieuThu) => ({
    ten,
    chiSoCu: formatNumberVN(khoan.previous),
    chiSoMoi: formatNumberVN(khoan.current),
    soLuong: `${formatNumberVN(khoan.usage)} ${donVi}`,
    donGia: `${formatVnd(khoan.unitPrice)}/${donVi}`,
    thanhTien: khoan.amount,
  });
  const cacKhoanThu = [
    {
      ten: 'Tiền thuê phòng', chiSoCu: '—', chiSoMoi: '—', soLuong: '1 tháng',
      donGia: formatVnd(hoaDon.rentAmount), thanhTien: hoaDon.rentAmount,
    },
    taoDongTieuThu('Tiền điện', 'kWh', hoaDon.electricity),
    taoDongTieuThu('Tiền nước', 'm³', hoaDon.water),
    {
      ten: 'Phí dịch vụ', chiSoCu: '—', chiSoMoi: '—', soLuong: '1 kỳ',
      donGia: formatVnd(hoaDon.serviceFee), thanhTien: hoaDon.serviceFee,
    },
  ];

  return (
    <article className="phieu-bao-tien hidden print:block" aria-labelledby="tieu-de-phieu-bao-tien">
      <header>
        <div className="dau-phieu">
          <p className="ten-khu-tro">{tenKhuTro}</p>
          <div className="ma-hoa-don">
            <p>Mã hóa đơn <strong>#{hoaDon._id.slice(-8).toUpperCase()}</strong></p>
            <p className="nhan-trang-thai">{trangThai}</p>
          </div>
        </div>
        <div className="tieu-de-phieu">
          <h1 id="tieu-de-phieu-bao-tien">HÓA ĐƠN TIỀN PHÒNG TRỌ</h1>
          <p>Kỳ thanh toán: {kyThanhToan}</p>
        </div>
      </header>

      <section className="thong-tin-phieu" aria-label="Thông tin phòng và thanh toán">
        <dl>
          <div><dt>Phòng</dt><dd>{hoaDon.room?.name || hoaDon.roomId}</dd></div>
          <div><dt>Người thuê</dt><dd>{hoaDon.tenant?.fullName || '—'}</dd></div>
          <div><dt>Số điện thoại</dt><dd>{hoaDon.tenant?.phone || '—'}</dd></div>
        </dl>
        <dl>
          <div><dt>Ngày phát hành</dt><dd>{ngayPhatHanh}</dd></div>
          <div><dt>Hạn thanh toán</dt><dd>{formatDateVN(hoaDon.dueDate)}</dd></div>
          <div><dt>Trạng thái thanh toán</dt><dd>{trangThai}</dd></div>
        </dl>
      </section>

      <table aria-label="Chi tiết các khoản thu">
        <colgroup>
          <col style={{ width: '7%' }} />
          <col style={{ width: '19%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '13%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '17%' }} />
          <col style={{ width: '20%' }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">STT</th>
            <th scope="col">Khoản thu</th>
            <th scope="col">Chỉ số cũ</th>
            <th scope="col">Chỉ số mới</th>
            <th scope="col">Tiêu thụ</th>
            <th scope="col">Đơn giá</th>
            <th scope="col">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {cacKhoanThu.map((khoan, viTri) => (
            <tr key={khoan.ten}>
              <td>{viTri + 1}</td>
              <th scope="row">{khoan.ten}</th>
              <td>{hienThiSoTrongBang(khoan.chiSoCu)}</td>
              <td>{hienThiSoTrongBang(khoan.chiSoMoi)}</td>
              <td>{hienThiSoTrongBang(khoan.soLuong)}</td>
              <td>{hienThiSoTrongBang(khoan.donGia)}</td>
              <td>{hienThiSoTrongBang(formatVnd(khoan.thanhTien))}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={6}>TỔNG CỘNG THANH TOÁN</th>
            <td>{hienThiSoTrongBang(formatVnd(hoaDon.totalAmount))}</td>
          </tr>
        </tfoot>
      </table>

      <p className="tien-bang-chu"><strong>Bằng chữ:</strong> {docTienBangChu(hoaDon.totalAmount)}</p>
      <p className="ghi-chu-phieu"><strong>Lưu ý:</strong> Vui lòng thanh toán đúng hạn và đối chiếu chỉ số điện, nước trên phiếu.</p>

      <footer className="chu-ky-phieu">
        <p className="ngay-lap">Ngày lập: {ngayPhatHanh}</p>
        <div><strong>Người thuê phòng</strong><p><em>(Ký, ghi rõ họ tên)</em></p></div>
        <div><strong>Chủ nhà trọ / Người lập phiếu</strong><p><em>(Ký, ghi rõ họ tên)</em></p></div>
      </footer>
    </article>
  );
}

// Hiển thị từng giá trị snapshot mà Backend đã lưu cho điện hoặc nước.
function ChiTietTieuThu({ tieuDe, donVi, khoan }: { tieuDe: string; donVi: string; khoan: KhoanTieuThu }) {
  return (
    <section className="min-w-0 py-5 md:px-6 md:first:pl-0 md:last:pr-0">
      <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">{tieuDe}</h2>
      <dl className="space-y-2.5 text-sm">
        <div className="flex justify-between gap-3"><dt>Chỉ số trước</dt><dd>{formatNumberVN(khoan.previous)} {donVi}</dd></div>
        <div className="flex justify-between gap-3"><dt>Chỉ số mới</dt><dd>{formatNumberVN(khoan.current)} {donVi}</dd></div>
        <div className="flex justify-between gap-3"><dt>Mức sử dụng</dt><dd>{formatNumberVN(khoan.usage)} {donVi}</dd></div>
        <div className="flex justify-between gap-3"><dt>Đơn giá</dt><dd>{formatVnd(khoan.unitPrice)}/{donVi}</dd></div>
        <div className="flex justify-between gap-3 border-t border-stone-200 pt-3 font-semibold dark:border-zinc-800">
          <dt>Thành tiền</dt><dd>{formatVnd(khoan.amount)}</dd>
        </div>
      </dl>
    </section>
  );
}

// Tải chi tiết theo mã trên route và hủy yêu cầu cũ khi người dùng rời trang.
export function InvoiceDetailPage() {
  const { id: maHoaDon } = useParams();
  const { search: truyVan } = useLocation();
  const guiHanhDong = useAppDispatch();
  const { hoaDonDangXem: hoaDon, taiChiTiet } = useAppSelector((trangThai) => trangThai.invoices);
  const [lanTai, datLanTai] = useState(0);
  const [khoaDaGui, datKhoaDaGui] = useState('');
  const [moGhiNhanThanhToan, datMoGhiNhanThanhToan] = useState(false);
  const [thongBaoThanhToan, datThongBaoThanhToan] = useState<string | null>(null);
  const khoaYeuCau = `${maHoaDon ?? ''}:${lanTai}`;

  useEffect(() => {
    datMoGhiNhanThanhToan(false);
    datThongBaoThanhToan(null);
  }, [maHoaDon]);

  useEffect(() => {
    if (!maHoaDon) return;
    const yeuCau = guiHanhDong(taiChiTietHoaDonChuNha(maHoaDon));
    datKhoaDaGui(khoaYeuCau);
    return () => { yeuCau.abort(); };
  }, [guiHanhDong, khoaYeuCau, maHoaDon]);

  const veDanhSach = `${ROUTES.OWNER_INVOICES}${truyVan}`;
  const hienThiKhungHoaDon = (noiDung: ReactNode, hoaDonDeIn?: Invoice) => (
    <section className="hoa-don-in">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }

          body:has(.hoa-don-in) {
            min-height: 0;
            background: white;
            color-scheme: light;
          }

          #root > div:has(.hoa-don-in),
          #root > div > div:has(> main > .hoa-don-in) {
            display: block;
            min-height: 0;
            background: white;
          }

          #root > div:has(.hoa-don-in) > :not(:has(> main > .hoa-don-in)),
          header:has(+ main > .hoa-don-in) {
            display: none;
          }

          main:has(> .hoa-don-in) {
            max-width: none;
            padding: 0;
          }

          .hoa-don-in .phieu-bao-tien {
            padding: 15mm;
            background: #fff;
            color: #000;
            font: 10pt/1.35 Arial, "Segoe UI", sans-serif;
            overflow-wrap: anywhere;
            print-color-adjust: exact;
          }

          .phieu-bao-tien :is(header, .thong-tin-phieu, tr, footer) {
            break-inside: avoid;
          }

          .phieu-bao-tien .dau-phieu {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            align-items: start;
            gap: 6mm;
            padding-bottom: 4mm;
            border-bottom: 0.5mm solid #000;
          }

          .phieu-bao-tien .ten-khu-tro {
            font-size: 11pt;
            font-weight: 700;
          }

          .phieu-bao-tien .ma-hoa-don {
            text-align: right;
          }

          .phieu-bao-tien .nhan-trang-thai {
            display: inline-block;
            margin-top: 1.5mm;
            padding: 0.5mm 2mm;
            border: 0.25mm solid #555;
            border-radius: 1mm;
            font-size: 9pt;
            font-weight: 700;
          }

          .phieu-bao-tien .tieu-de-phieu {
            margin: 7mm 0 5mm;
            text-align: center;
          }

          .phieu-bao-tien h1 {
            font-size: 21pt;
            font-weight: 700;
            line-height: 1.2;
          }

          .phieu-bao-tien .tieu-de-phieu p {
            margin-top: 2mm;
          }

          .phieu-bao-tien .thong-tin-phieu {
            display: grid;
            grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
            gap: 6mm;
            margin-bottom: 6mm;
            border: 0.25mm solid #888;
            padding: 3.5mm;
            background: #f7f7f7;
          }

          .phieu-bao-tien .thong-tin-phieu dl {
            display: grid;
            align-content: start;
            gap: 1.5mm;
          }

          .phieu-bao-tien .thong-tin-phieu dl > div {
            display: grid;
            grid-template-columns: minmax(0, 35mm) minmax(0, 1fr);
            gap: 2mm;
          }

          .phieu-bao-tien .thong-tin-phieu dl:first-child > div {
            grid-template-columns: 23mm minmax(0, 1fr);
          }

          .phieu-bao-tien .thong-tin-phieu dd {
            font-weight: 700;
          }

          .phieu-bao-tien table {
            width: 100%;
            table-layout: fixed;
            border-collapse: collapse;
            font-size: 9.5pt;
            font-variant-numeric: tabular-nums;
          }

          .phieu-bao-tien :is(th, td) {
            padding: 2.2mm 1.75mm;
            border: 0.25mm solid #666;
            text-align: right;
            vertical-align: middle;
          }

          .phieu-bao-tien thead th:nth-child(2),
          .phieu-bao-tien tbody th {
            text-align: left;
          }

          .phieu-bao-tien thead {
            background: #f1f1f1;
          }

          .phieu-bao-tien tfoot {
            background: #e9e9e9;
            font-size: 11pt;
            font-weight: 700;
          }

          .phieu-bao-tien .tien-bang-chu {
            margin-top: 3mm;
          }

          .phieu-bao-tien .ghi-chu-phieu {
            margin-top: 7mm;
            padding-top: 3mm;
            border-top: 0.25mm solid #888;
          }

          .phieu-bao-tien .chu-ky-phieu {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            row-gap: 2mm;
            margin-top: 5mm;
            padding-bottom: 14mm;
            text-align: center;
          }

          .phieu-bao-tien .ngay-lap {
            grid-column: 2;
          }
        }
      `}</style>
      <div className="print:hidden">
        <PageHeader
          title="Chi tiết hóa đơn"
          backTo={veDanhSach}
          backLabel="Danh sách hóa đơn"
          action={hoaDonDeIn && (
            <div className="flex flex-wrap items-center gap-2">
              {hoaDonDeIn.status === 'UNPAID' && (
                <Button
                  size="sm"
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={() => datMoGhiNhanThanhToan(true)}
                >
                  Ghi nhận thanh toán
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="print:hidden"
                leftIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
                onClick={() => window.print()}
              >
                In / Xuất PDF
              </Button>
            </div>
          )}
        />
        {noiDung}
      </div>
      {hoaDonDeIn
        ? <PhieuBaoTienPhong hoaDon={hoaDonDeIn} />
        : <p className="phieu-bao-tien hidden print:block">Chưa có dữ liệu hóa đơn để in.</p>}
    </section>
  );

  if (!maHoaDon) {
    return hienThiKhungHoaDon(<EmptyState title="Thiếu mã hóa đơn" />);
  }
  if (khoaDaGui !== khoaYeuCau || taiChiTiet.trangThai === 'idle' || taiChiTiet.trangThai === 'loading') {
    return hienThiKhungHoaDon(<Loading label="Đang tải chi tiết hóa đơn..." />);
  }
  if (taiChiTiet.trangThai === 'failed') {
    return hienThiKhungHoaDon(
      <Alert variant="danger" title="Không tải được chi tiết hóa đơn">
        <p>{taiChiTiet.loi ?? 'Vui lòng thử lại.'}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => datLanTai((lan) => lan + 1)}>Tải lại</Button>
      </Alert>,
    );
  }
  if (!hoaDon || hoaDon._id.toLowerCase() !== maHoaDon.toLowerCase()) {
    return hienThiKhungHoaDon(<EmptyState title="Không có dữ liệu cho hóa đơn này" />);
  }

  return hienThiKhungHoaDon(
    <>
      {thongBaoThanhToan && (
        <Alert
          variant="success"
          className="mb-4"
          onClose={() => datThongBaoThanhToan(null)}
        >
          {thongBaoThanhToan}
        </Alert>
      )}
      <div className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
        <section className="space-y-4 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Kỳ {hoaDon.period}</h2>
            <InvoiceStatusBadge status={hoaDon.status} isOverdue={hoaDon.isOverdue} />
          </div>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-zinc-500 dark:text-zinc-400">Phòng</dt>
              <dd className="mt-1 break-words font-medium">{hoaDon.room?.name || hoaDon.roomId}</dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Người thuê</dt>
              <dd className="mt-1 font-medium">{hoaDon.tenant?.fullName || 'Chưa có thông tin người thuê'}</dd>
              {hoaDon.tenant?.phone && <dd className="mt-1 text-zinc-600 dark:text-zinc-400">{hoaDon.tenant.phone}</dd>}
            </div>
            <div><dt className="text-zinc-500 dark:text-zinc-400">Ngày phát hành</dt><dd className="mt-1 font-medium">{formatDateVN(hoaDon.issuedAt)}</dd></div>
            <div><dt className="text-zinc-500 dark:text-zinc-400">Hạn thanh toán</dt><dd className="mt-1 font-medium">{formatDateVN(hoaDon.dueDate)}</dd></div>
          </dl>
        </section>
        <div className="grid divide-y divide-stone-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-zinc-800">
          <ChiTietTieuThu tieuDe="Tiền điện" donVi="kWh" khoan={hoaDon.electricity} />
          <ChiTietTieuThu tieuDe="Tiền nước" donVi="m³" khoan={hoaDon.water} />
        </div>
        <section className="py-5">
          <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Các khoản thanh toán</h2>
          <dl className="space-y-2.5 text-sm tabular-nums">
            <div className="flex justify-between gap-3"><dt>Tiền thuê phòng</dt><dd>{formatVnd(hoaDon.rentAmount)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Tiền điện</dt><dd>{formatVnd(hoaDon.electricity.amount)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Tiền nước</dt><dd>{formatVnd(hoaDon.water.amount)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Phí dịch vụ</dt><dd>{formatVnd(hoaDon.serviceFee)}</dd></div>
            <div className="flex justify-between gap-3 border-t border-stone-200 pt-3 text-base font-semibold dark:border-zinc-800">
              <dt>Tổng tiền</dt><dd className="text-teal-800 dark:text-teal-300">{formatVnd(hoaDon.totalAmount)}</dd>
            </div>
          </dl>
        </section>
      </div>
      <RecordPaymentModal
        isOpen={moGhiNhanThanhToan}
        onClose={() => datMoGhiNhanThanhToan(false)}
        invoice={{
          id: hoaDon._id,
          period: hoaDon.period,
          roomName: hoaDon.room?.name,
          tenantName: hoaDon.tenant?.fullName,
          totalAmount: hoaDon.totalAmount,
        }}
        onSuccess={() => {
          datThongBaoThanhToan('Đã ghi nhận thanh toán đủ cho hóa đơn này.');
          datLanTai((lan) => lan + 1);
        }}
      />
    </>,
    hoaDon,
  );
}
