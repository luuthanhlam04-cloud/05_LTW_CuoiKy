# Hệ thống Quản lý Nhà trọ (Boarding House Management System)

Đồ án cuối kỳ học phần **Lập trình Web** — **Nhóm 05** (Mã repository: `05_LTW_CuoiKy`).

Ứng dụng web full-stack hỗ trợ chủ nhà quản lý tập trung toàn bộ vòng đời cho thuê nhà trọ (cơ sở, phòng trọ, người thuê, hợp đồng, chỉ số điện nước, hóa đơn, thanh toán, yêu cầu bảo trì, thống kê doanh thu), đồng thời cung cấp cổng tra cứu cho người thuê và trang tìm kiếm phòng trống công khai cho khách vãng lai.

## 1. Công nghệ sử dụng

- **Frontend (`client/`):** React 19, Vite 8, TypeScript, React Router v7, Tailwind CSS v4, Axios, Context API + Redux Toolkit, React Hook Form + Zod, Recharts
- **Backend (`server/`):** Node.js, Express 5, TypeScript, Mongoose 9, Zod, JWT (HS256), bcrypt, Multer + `file-type`, Helmet, CORS, `express-rate-limit`
- **Cơ sở dữ liệu:** MongoDB Atlas (Replica Set hỗ trợ ACID Transaction)
- **Lưu trữ ảnh:** Cloudinary (kiểm tra magic bytes JPEG/PNG/WebP ≤ 5 MB, tự dọn ảnh mồ côi khi ghi DB lỗi)
- **Kiểm thử tự động:** Vitest + Supertest (25 tệp kiểm thử, 147 kịch bản kiểm thử)

## 2. Cấu trúc thư mục

```text
05_LTW_CuoiKy/
├── .github/
│   ├── CODEOWNERS
│   └── PULL_REQUEST_TEMPLATE.md
├── client/                      # React 19 + Vite 8 + TypeScript (vercel.json)
│   └── src/
│       ├── components/          # 21 component tái sử dụng (ui, forms, common, layout, payments)
│       ├── constants/           # API URL, routes, mã lỗi
│       ├── contexts/            # AuthContext, ThemeContext
│       ├── hooks/               # useAuth, useDebounce, useModal, usePagination
│       ├── layouts/             # PublicLayout, OwnerLayout, TenantLayout (<Outlet />)
│       ├── pages/               # 39 trang (auth, public, owner, tenant)
│       ├── routes/              # AppRouter (React.lazy + Suspense), ProtectedRoute
│       ├── services/            # apiClient.ts và 10 service REST API (tổng 11 tệp)
│       ├── store/               # Redux Toolkit store và 4 slice nghiệp vụ
│       ├── types/               # Kiểu dữ liệu TypeScript
│       └── utils/               # Định dạng VNĐ, ngày giờ Asia/Ho_Chi_Minh, hóa đơn
├── server/                      # Express 5 + TypeScript (Modular Monolith)
│   ├── scripts/
│   │   └── seed.ts              # Script tạo dữ liệu mẫu idempotent
│   └── src/
│       ├── app.ts, server.ts
│       ├── config/              # env.ts (Zod fail-fast), database.ts
│       ├── middlewares/         # auth.ts, validate.ts, errorHandler.ts, notFound.ts
│       ├── modules/             # 11 module nghiệp vụ + 25 tệp test Vitest/Supertest
│       │   ├── auth/            # Đăng nhập JWT, hồ sơ, đổi mật khẩu
│       │   ├── users/           # Quản lý tài khoản người thuê theo ownerId
│       │   ├── properties/      # CRUD cơ sở nhà trọ, tải ảnh Cloudinary
│       │   ├── rooms/           # CRUD phòng trọ, danh sách công khai, tải ảnh
│       │   ├── contact-requests/# Khách gửi liên hệ, chủ nhà xử lý
│       │   ├── contracts/       # Tạo/kết thúc hợp đồng (Transaction), snapshot giá
│       │   ├── meter-readings/  # Ghi chỉ số điện nước hàng loạt, API /previous
│       │   ├── invoices/        # Tính tiền (BigInt half-up), xuất hóa đơn đơn/lô
│       │   ├── payments/        # Ghi nhận thanh toán nguyên tử (Transaction)
│       │   ├── maintenance/     # Yêu cầu bảo trì kèm ảnh Cloudinary
│       │   └── dashboard/       # Thống kê tổng quan (3 Aggregation Pipelines)
│       ├── types/
│       └── utils/               # AppError, errorCodes, apiResponse, cloudinaryUpload, date
├── docs/
│   └── PROJECT_HANDBOOK_V1.1.1.md
└── README.md
```

## 3. Hướng dẫn cài đặt và chạy local

### Yêu cầu môi trường
- Node.js >= 20
- MongoDB Atlas (hoặc MongoDB local chạy chế độ Replica Set để hỗ trợ Transaction)
- Tài khoản Cloudinary (tùy chọn khi chạy thử tính năng upload ảnh mới)

### Bước 1: Clone repository
```bash
git clone https://github.com/luuthanhlam04-cloud/05_LTW_CuoiKy.git
cd 05_LTW_CuoiKy
```

### Bước 2: Cài đặt và chạy Backend (`server/`)
```bash
cd server
cp .env.example .env
# Điền MONGODB_URI, JWT_SECRET (>= 32 ký tự), CLIENT_URL, và thông tin Cloudinary (nếu cần)
npm install
npm run seed      # Nạp dữ liệu mẫu idempotent (tài khoản, nhà trọ, phòng kèm ảnh minh họa, hợp đồng)
npm run dev       # Chạy tại http://localhost:5000/api/v1
```

Các lệnh kiểm tra Backend:
```bash
npm run build     # Kiểm tra TypeScript & biên dịch ra dist/
npm test          # Chạy toàn bộ 25 tệp kiểm thử Vitest + Supertest
```

### Bước 3: Cài đặt và chạy Frontend (`client/`)
Mở terminal mới tại thư mục gốc `05_LTW_CuoiKy`:
```bash
cd client
cp .env.example .env
# Đặt VITE_API_BASE_URL=http://localhost:5000/api/v1
npm install
npm run dev       # Chạy tại http://localhost:5173
```

Lệnh kiểm tra Frontend:
```bash
npm run build     # Kiểm tra TypeScript (tsc -b) & đóng gói production
```

## 4. Link triển khai (Live Demo)

- **Frontend (Vercel):** https://bai-tap-lon-ltw.vercel.app
- **Backend API (Render):** https://bai-tap-lon-ltw-api.onrender.com/api/v1
- **Health check:** https://bai-tap-lon-ltw-api.onrender.com/api/v1/health

> Lưu ý: Backend chạy trên gói miễn phí của Render nên có thể tự tạm nghỉ sau ~15 phút không có truy cập. Nếu lần tải đầu chậm (~30–50 giây), có thể mở đường dẫn Health check trước để máy chủ khởi động lại.

## 5. Tài khoản Demo (sau khi chạy `npm run seed`)

| Vai trò | Email | Mật khẩu | Ghi chú |
| --- | --- | --- | --- |
| Guest | *(Không cần đăng nhập)* | — | Xem phòng trống công khai (`/rooms`), gửi liên hệ thuê |
| Owner 1 | `owner@example.com` | `Owner@123456` | Quản lý Nhà trọ Bình An - Cơ sở 1 (`P101`, `P102`, `P201`) |
| Owner 2 | `owner2@example.com` | `Owner@123456` | Quản lý Nhà trọ Hoàng Mai (`HM101`), dùng kiểm thử cô lập dữ liệu (403) |
| Tenant 1 | `tenant@example.com` | `Tenant@123456` | Người thuê phòng `P101` (hợp đồng đang hiệu lực) |
| Tenant 2 | `tenant2@example.com` | `Tenant@123456` | Người thuê có hợp đồng đã kết thúc (`P102`), xem lịch sử & kiểm thử phân quyền |

## 6. Quy trình làm việc với Git

- Không đẩy mã nguồn trực tiếp vào nhánh `main`; mọi thay đổi thực hiện trên nhánh tính năng riêng và gửi Pull Request theo `.github/PULL_REQUEST_TEMPLATE.md`.
- `.github/CODEOWNERS` chỉ định Tech Lead (`@luuthanhlam04-cloud`) kiểm duyệt tích hợp trước khi gộp vào `main`.
- Tài liệu tổng quan đặc tả dự án: `docs/PROJECT_HANDBOOK_V1.1.1.md`.
