**Môn học:** Lập trình Web  
**Quy mô nhóm:** 6 thành viên  

Tài liệu này tóm tắt phạm vi chức năng, kiến trúc, mô hình dữ liệu, danh sách API chính và phân công công việc để cả nhóm thống nhất khi triển khai.

---

## 1. Mục tiêu và vai trò người dùng

Hệ thống hỗ trợ chủ nhà quản lý cơ sở nhà trọ, phòng cho thuê, người thuê, hợp đồng, chỉ số điện nước, hóa đơn, thanh toán và yêu cầu bảo trì trên một nền tảng web duy nhất.

Hệ thống có 3 vai trò:

| Vai trò | Mô tả quyền chính |
| --- | --- |
| **Guest** (Khách chưa đăng nhập) | Xem danh sách và chi tiết phòng đang trống công khai, gửi yêu cầu liên hệ thuê phòng. |
| **Owner** (Chủ nhà) | Quản lý toàn bộ nhà trọ, phòng trọ, tài khoản người thuê, hợp đồng, chỉ số điện nước, hóa đơn, thanh toán, yêu cầu bảo trì, liên hệ khách và bảng tổng quan doanh thu trong phạm vi sở hữu. |
| **Tenant** (Người thuê) | Đăng nhập bằng tài khoản do chủ nhà cấp (bắt buộc đổi mật khẩu ở lần đăng nhập đầu), xem hợp đồng đang thuê và lịch sử hợp đồng, tra cứu hóa đơn và lịch sử thanh toán, gửi và theo dõi yêu cầu bảo trì khi có hợp đồng hiệu lực. |

---

## 2. Kiến trúc và công nghệ

- **Mô hình kiến trúc:** Client–Server, Backend tổ chức theo dạng Modular Monolith (chia theo module nghiệp vụ).
- **Frontend (`client/`):** React, Vite, TypeScript, React Router, Tailwind CSS, Axios, Context API (Auth, Theme), Redux Toolkit, React Hook Form + Zod, Lucide React, Recharts.
- **Backend (`server/`):** Node.js, Express, TypeScript, Mongoose, Zod, JWT, bcrypt, Multer + `file-type`, Helmet, CORS, `express-rate-limit`.
- **Cơ sở dữ liệu & lưu trữ:** MongoDB Atlas (hỗ trợ Transaction qua Replica Set), Cloudinary (lưu ảnh phòng trọ và ảnh bảo trì).
- **Kiểm thử:** Vitest + Supertest (unit test, service test, API integration test).

---

## 3. Cấu trúc thư mục chính

```text
BAI_TAP_LON_LTW/
├── client/src/
│   ├── components/      # ui, forms, common, layout dùng chung
│   ├── constants/       # API URL, routes, mã lỗi
│   ├── contexts/        # AuthContext, ThemeContext
│   ├── hooks/           # useAuth, useDebounce, useModal, usePagination
│   ├── layouts/         # PublicLayout, OwnerLayout, TenantLayout
│   ├── pages/           # auth, public, owner, tenant
│   ├── routes/          # AppRouter, ProtectedRoute
│   ├── services/        # apiClient và các service gọi API theo module
│   ├── store/           # Redux Toolkit store và các slice
│   ├── types/           # Kiểu dữ liệu TypeScript
│   └── utils/           # Định dạng tiền VND, ngày giờ, hóa đơn
├── server/src/
│   ├── config/          # env (Zod), kết nối MongoDB
│   ├── middlewares/     # auth, validate, errorHandler, notFound
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── properties/
│   │   ├── rooms/
│   │   ├── contact-requests/
│   │   ├── contracts/
│   │   ├── meter-readings/
│   │   ├── invoices/
│   │   ├── payments/
│   │   ├── maintenance/
│   │   └── dashboard/
│   └── utils/           # AppError, errorCodes, apiResponse, date, upload
└── docs/
    └── PROJECT_HANDBOOK_V1.1.1.md
```

---

## 4. Mô hình dữ liệu (MongoDB Collections)

| Collection | Mục đích & quan hệ chính | Ràng buộc / Index quan trọng |
| --- | --- | --- |
| `users` | Tài khoản `OWNER` và `TENANT`, lưu `passwordHash`, `isActive`, `mustChangePassword`, `createdBy`. | `email` unique. |
| `properties` | Cơ sở nhà trọ thuộc một chủ nhà (`ownerId`). | Index theo `ownerId`. |
| `rooms` | Phòng thuộc một cơ sở (`propertyId`, `ownerId`), giá thuê, diện tích, ảnh, trạng thái `AVAILABLE` / `OCCUPIED`. | Index theo `propertyId`, `ownerId`, `status`. |
| `contracts` | Hợp đồng thuê gắn với `ownerId`, `roomId`, `tenantId`; lưu snapshot giá và chỉ số bàn giao, trạng thái `ACTIVE` / `ENDED`. | Unique partial index: mỗi phòng tối đa 1 hợp đồng `ACTIVE`. |
| `meterreadings` | Chỉ số điện/nước theo từng phòng và kỳ (`YYYY-MM`), gắn với hợp đồng đang thuê. | Unique `(roomId, period)`. |
| `invoices` | Hóa đơn hàng tháng (`period`, `dueDate`, `status`: `UNPAID` / `PAID`), snapshot đơn giá, `totalAmount`. | Unique `(roomId, period)`. |
| `payments` | Giao dịch thanh toán gắn với `invoiceId` và `ownerId`, lưu phương thức và thời điểm thu. | Hỗ trợ ghi nhận nguyên tử qua Transaction. |
| `maintenancerequests` | Yêu cầu sửa chữa từ người thuê kèm ảnh, trạng thái `NEW` / `PROCESSING` / `DONE`. | Index theo `ownerId`, `tenantId`, `status`. |
| `contactrequests` | Yêu cầu liên hệ thuê phòng do khách vãng lai gửi từ trang công khai. | Index theo `ownerId`, `roomId`, `status`. |

---

## 5. Quy tắc nghiệp vụ và bảo mật cốt lõi

### Chuẩn phản hồi API (`/api/v1`)
- Thành công: `{ success: true, message?, data, meta? }` (phân trang mặc định `page=1`, `limit=10`, tối đa `100`).
- Lỗi: `{ success: false, error: { code, message, details? } }`.

### Xác thực và phân quyền
- Mọi request đi vào `params`, `query`, `body` đều được kiểm tra bằng Zod trước khi xử lý; không truyền trực tiếp `req.body` hoặc `req.query` vào Mongoose.
- `ownerId` và `tenantId` luôn lấy từ JWT (`req.user.sub`), không tin giá trị từ client gửi lên.
- Mọi endpoint bảo vệ đều kiểm tra đủ: đăng nhập (`authenticate`) → vai trò (`authorize`) → quyền sở hữu tài nguyên.
- Không trả `passwordHash`, stack trace hoặc chi tiết lỗi nội bộ DB về phía client.

### Toàn vẹn dữ liệu nghiệp vụ
- **Hợp đồng và trạng thái phòng:** `Contract ACTIVE` là nguồn sự thật cho trạng thái phòng. Thao tác tạo hợp đồng, kết thúc hợp đồng và ghi nhận thanh toán đều chạy trong **MongoDB Transaction**.
- **Snapshot giá:** Đơn giá thuê phòng, điện, nước và phí dịch vụ trong `Contract` và `Invoice` được sao chép cố định tại thời điểm tạo để không bị sai lệch nếu sau này chủ nhà cập nhật giá phòng.
- **Tính tiền ở Backend:** `totalAmount` của hóa đơn luôn do Backend tự tính từ chỉ số điện nước và snapshot đơn giá.
- **Múi giờ:** Thời gian lưu dưới dạng UTC; kỳ hóa đơn, kiểm tra quá hạn động và thống kê doanh thu tính theo múi giờ `Asia/Ho_Chi_Minh`.
- **Upload ảnh:** Kiểm tra định dạng thực tế (magic bytes) bằng `file-type` (chấp nhận JPEG, PNG, WebP, tối đa 5 MB/ảnh và 5 ảnh/request), lưu trên Cloudinary và tự dọn ảnh nếu bước ghi DB thất bại.

---

## 6. Danh sách nhóm API chính

Tất cả endpoint được gắn dưới tiền tố `/api/v1`:

| Nhóm route | Chức năng chính |
| --- | --- |
| `/health` | Kiểm tra trạng thái hoạt động của server. |
| `/auth` | Đăng nhập, lấy thông tin tài khoản hiện tại, cập nhật hồ sơ, đổi mật khẩu. |
| `/users/tenants` | Chủ nhà tạo tài khoản người thuê (sinh mật khẩu tạm một lần), xem danh sách, chi tiết và khóa/mở tài khoản. |
| `/properties` | CRUD cơ sở nhà trọ của chủ nhà. |
| `/rooms` | CRUD phòng trọ, tải ảnh phòng, lọc theo cơ sở và trạng thái. |
| `/public/rooms` | Danh sách và chi tiết phòng trống công khai (hỗ trợ lọc giá, diện tích). |
| `/contact-requests` | Khách gửi yêu cầu liên hệ; chủ nhà xem và cập nhật trạng thái xử lý. |
| `/contracts` | Chủ nhà tạo, xem danh sách/chi tiết và kết thúc hợp đồng. |
| `/tenant/contracts` | Người thuê xem hợp đồng hiện tại và lịch sử thuê. |
| `/meter-readings` | Chủ nhà ghi và tra cứu chỉ số điện nước theo phòng và kỳ. |
| `/invoices` | Chủ nhà phát hành, lọc, xem chi tiết hóa đơn. |
| `/tenant/invoices` | Người thuê xem danh sách/chi tiết hóa đơn và tổng hợp công nợ chưa thanh toán. |
| `/payments`, `/invoices/:id/payments` | Chủ nhà ghi nhận thanh toán cho hóa đơn và tra cứu lịch sử thanh toán. |
| `/maintenance-requests`, `/tenant/maintenance-requests` | Người thuê tạo/xem yêu cầu bảo trì kèm ảnh; chủ nhà cập nhật trạng thái xử lý. |
| `/dashboard` | Tổng hợp số liệu nhà trọ, phòng, doanh thu 12 tháng và danh sách hóa đơn quá hạn. |

---

## 7. Phân công thành viên

| Thành viên | Phụ trách chính |
| --- | --- |
| **Thành viên 1** | Dựng khung dự án (Foundation Frontend/Backend), tài liệu chung, quản lý Hợp đồng (`contracts`). |
| **Thành viên 2** | Xác thực (`auth`), hồ sơ cá nhân, đổi mật khẩu và quản lý tài khoản Người thuê (`users`). |
| **Thành viên 3** | Quản lý Nhà trọ (`properties`), Phòng trọ (`rooms`), trang tìm phòng công khai và Yêu cầu liên hệ (`contact-requests`). |
| **Thành viên 4** | Ghi chỉ số điện nước (`meter-readings`) và phát hành/quản lý Hóa đơn (`invoices`). |
| **Thành viên 5** | Cổng Người thuê (`tenant/invoices`, `tenant/contracts`) và ghi nhận Thanh toán (`payments`). |
| **Thành viên 6** | Yêu cầu Bảo trì (`maintenance`) và Bảng tổng quan Chủ nhà (`dashboard`). |

---

## 8. Quy trình làm việc Git

- Mỗi thành viên làm việc trên nhánh riêng tương ứng với phần việc được giao, **không push trực tiếp vào `main`**.
- Hoàn thành mỗi phần việc cần chạy build và test trước khi tạo Pull Request vào `main`.
- Nhánh `main` bật bảo vệ, mọi Pull Request đều được thành viên phụ trách khung dự án (Thành viên 1) kiểm tra tích hợp trước khi gộp.
- Không commit các file cấu hình môi trường (`.env`), thông tin bí mật hoặc thư mục `node_modules`.
