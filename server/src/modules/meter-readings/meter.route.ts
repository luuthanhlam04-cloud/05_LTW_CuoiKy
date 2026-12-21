import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { chiTietChiSo, danhSachChiSo, ghiChiSoHangLoat, lichSuChiSoPhong, mocChiSoTheoKy, taoChiSoMotPhong } from './meter.controller';
import {
  luocDoDanhSachChiSo,
  luocDoLichSuChiSo,
  luocDoMaChiSo,
  luocDoMaPhongChiSo,
  luocDoMocChiSoTheoKy,
  luocDoTaoChiSoCongTo,
  luocDoTaoNhieuChiSoCongTo,
} from './meter.validation';

export const boDinhTuyenChiSo = Router();

boDinhTuyenChiSo.get(
  '/',
  authenticate,
  authorize('OWNER'),
  validate({ query: luocDoDanhSachChiSo }),
  asyncHandler(danhSachChiSo),
);

boDinhTuyenChiSo.get(
  '/room/:roomId',
  authenticate,
  authorize('OWNER'),
  validate({ params: luocDoMaPhongChiSo, query: luocDoLichSuChiSo }),
  asyncHandler(lichSuChiSoPhong),
);

// Đặt đường dẫn tra mốc trước tuyến động /:id để tránh khớp nhầm.
boDinhTuyenChiSo.get(
  '/previous',
  authenticate,
  authorize('OWNER'),
  validate({ query: luocDoMocChiSoTheoKy }),
  asyncHandler(mocChiSoTheoKy),
);

boDinhTuyenChiSo.get(
  '/:id',
  authenticate,
  authorize('OWNER'),
  validate({ params: luocDoMaChiSo }),
  asyncHandler(chiTietChiSo),
);

boDinhTuyenChiSo.post(
  '/',
  authenticate,
  authorize('OWNER'),
  validate({ body: luocDoTaoChiSoCongTo }),
  asyncHandler(taoChiSoMotPhong),
);

// Xác thực và kiểm tra quyền chủ nhà trước khi xử lý yêu cầu ghi hàng loạt.
boDinhTuyenChiSo.post(
  '/bulk',
  authenticate,
  authorize('OWNER'),
  validate({ body: luocDoTaoNhieuChiSoCongTo }),
  asyncHandler(ghiChiSoHangLoat),
);
