import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../app';
import { env } from '../../config/env';
import { parseBusinessDate } from '../../utils/date';
import { ERROR_CODES } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { UserModel } from '../users/user.model';
import { MeterReadingModel } from './meterReading.model';

const chuNha = { _id: String(new Types.ObjectId()), role: 'OWNER', isActive: true };
const nguoiThue = { _id: String(new Types.ObjectId()), role: 'TENANT', isActive: true };
const maNhaTro = new Types.ObjectId();
const ngayHienTai = parseBusinessDate('2026-02-15');
const duongDan = '/api/v1/meter-readings/previous';

function taoHopDong(ngayBatDau: string) {
  return { _id: new Types.ObjectId(), roomId: new Types.ObjectId(), startDate: parseBusinessDate(ngayBatDau) };
}

// Các hợp đồng mẫu bao phủ tháng đầu, tháng kế tiếp và trường hợp thiếu mốc.
const hopDongMoi = taoHopDong('2026-01-15');
const hopDongCu = taoHopDong('2025-12-01');
const hopDongThieuGoc = taoHopDong('2026-01-01');
const hopDongThieuThangTruoc = taoHopDong('2025-11-01');
const hopDongBatDauSauKy = taoHopDong('2026-02-01');
const cacHopDong = [hopDongMoi, hopDongCu, hopDongThieuGoc, hopDongThieuThangTruoc, hopDongBatDauSauKy];
const cacMaPhong = cacHopDong.map(({ roomId }) => roomId);

function truyVan<T>(duLieu: T) {
  return { select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(duLieu) };
}

function bearer(nguoiDung: typeof chuNha) {
  return `Bearer ${jwt.sign({ sub: nguoiDung._id, role: nguoiDung.role }, env.JWT_SECRET, { expiresIn: '1h' })}`;
}

function docMoc(period: string) {
  return request(app).get(duongDan).set('Authorization', bearer(chuNha)).query({ period });
}

describe('API đọc mốc chỉ số theo kỳ', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ngayHienTai);
    vi.spyOn(UserModel, 'findById').mockImplementation((id) => (
      truyVan([chuNha, nguoiThue].find(({ _id }) => _id === id)) as never
    ));
    vi.spyOn(PropertyModel, 'distinct').mockResolvedValue([maNhaTro]);
    vi.spyOn(RoomModel, 'distinct').mockResolvedValue(cacMaPhong);
    vi.spyOn(ContractModel, 'find').mockReturnValue(truyVan(cacHopDong) as never);
    vi.spyOn(MeterReadingModel, 'find').mockReturnValue(truyVan([
      { contractId: hopDongMoi._id, period: 'BASELINE', readingType: 'BASELINE', electricityCurrent: 0, waterCurrent: 12.5 },
      { contractId: hopDongCu._id, period: '2025-12', readingType: 'MONTHLY', electricityCurrent: 123.4567, waterCurrent: 20 },
      { contractId: hopDongThieuThangTruoc._id, period: 'BASELINE', readingType: 'BASELINE', electricityCurrent: 50, waterCurrent: 10 },
    ]) as never);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('trả BASELINE, kỳ tháng 12 liền trước và lý do thiếu mốc theo từng hợp đồng', async () => {
    const phanHoi = await docMoc('2026-01');
    expect(phanHoi.status).toBe(200);
    expect(phanHoi.body).toEqual({
      success: true,
      data: [
        {
          roomId: String(hopDongMoi.roomId), contractId: String(hopDongMoi._id), source: 'BASELINE',
          electricityPrevious: 0, waterPrevious: 12.5,
        },
        {
          roomId: String(hopDongCu.roomId), contractId: String(hopDongCu._id), source: 'MONTHLY',
          electricityPrevious: 123.4567, waterPrevious: 20,
        },
        {
          roomId: String(hopDongThieuGoc.roomId), contractId: String(hopDongThieuGoc._id), source: 'BASELINE',
          missingReason: 'Hợp đồng chưa có chỉ số gốc',
        },
        {
          roomId: String(hopDongThieuThangTruoc.roomId), contractId: String(hopDongThieuThangTruoc._id), source: 'MONTHLY',
          missingReason: 'Cần ghi chỉ số kỳ 2025-12 trước khi ghi kỳ 2026-01',
        },
      ],
    });
    expect(PropertyModel.distinct).toHaveBeenCalledWith('_id', { ownerId: chuNha._id });
    expect(RoomModel.distinct).toHaveBeenCalledWith('_id', { propertyId: { $in: [maNhaTro] } });
    expect(ContractModel.find).toHaveBeenCalledWith({
      roomId: { $in: cacMaPhong }, ownerId: chuNha._id, status: 'ACTIVE', startDate: { $lte: ngayHienTai },
    });
    expect(MeterReadingModel.find).toHaveBeenCalledWith({
      contractId: { $in: cacHopDong.slice(0, 4).map(({ _id }) => _id) }, period: { $in: ['BASELINE', '2025-12'] },
    });
  });

  it('trả danh sách rỗng khi chủ nhà không có phòng', async () => {
    vi.mocked(RoomModel.distinct).mockResolvedValue([]);
    const phanHoi = await docMoc('2026-01');
    expect(phanHoi.status).toBe(200);
    expect(phanHoi.body.data).toEqual([]);
    expect(MeterReadingModel.find).not.toHaveBeenCalled();
  });

  it('yêu cầu đăng nhập bằng tài khoản OWNER', async () => {
    expect((await request(app).get(duongDan).query({ period: '2026-01' })).status).toBe(401);
    const phanHoi = await request(app).get(duongDan).set('Authorization', bearer(nguoiThue)).query({ period: '2026-01' });
    expect(phanHoi.status).toBe(403);
    expect(ContractModel.find).not.toHaveBeenCalled();
  });

  it.each([
    ['BASELINE', ERROR_CODES.VALIDATION_ERROR],
    ['2026-03', ERROR_CODES.METER_READING_INVALID],
  ])('từ chối kỳ %s trước khi truy vấn dữ liệu', async (period, code) => {
    const phanHoi = await docMoc(period);
    expect(phanHoi.status).toBe(400);
    expect(phanHoi.body.error.code).toBe(code);
    expect(ContractModel.find).not.toHaveBeenCalled();
  });
});
