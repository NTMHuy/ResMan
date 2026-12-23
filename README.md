# ResMan – Ứng dụng quản lý nhà hàng đa nền tảng

Ứng dụng viết bằng React Native (Expo) cho Android, iOS và Web; backend NestJS + PostgreSQL; dịch vụ gợi ý món bằng Python (FastAPI).

Mã nguồn: https://github.com/NTMHuy/ResMan

## Chức năng

| Vai trò | Chức năng |
|---|---|
| Khách (tablet tại bàn) | Xem thực đơn, gọi món, ghi chú, theo dõi và hủy món, nhận gợi ý món, yêu cầu thanh toán |
| Nhân viên order | Mở bàn, gọi thêm món, theo dõi đơn, xác nhận thanh toán |
| Nhân viên bếp | Hàng đợi bếp, tiếp nhận, nấu, hoàn thành, hủy món kèm lý do |
| Nhân viên kho | Nguyên liệu, nhập kho, kiểm kê, cảnh báo tồn thấp |
| Quản lý | Tổng quan, thực đơn, bàn, nhân sự và tablet, báo cáo |

## Công nghệ

- **Ứng dụng:** TypeScript, React Native 0.88, Expo SDK 58, Expo Router, Axios, Zod, expo-secure-store, AsyncStorage, expo-image-picker
- **Backend:** NestJS 11, Prisma 7, PostgreSQL, JWT, bcrypt, Cloudinary
- **Gợi ý món:** Python, FastAPI

## Yêu cầu

Node.js 24+, npm 11+, PostgreSQL 15+, Python 3, tài khoản Cloudinary, Expo Go trên điện thoại (phiên bản hỗ trợ SDK của dự án).

## Cài đặt và chạy

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # điền các biến bên dưới
npm run prisma:generate
npm run prisma:migrate:deploy
npm run db:seed           # vai trò, quyền, tài khoản quản lý, thực đơn
npm start                 # http://localhost:3000/api/v1
```

| Biến | Ý nghĩa |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL |
| `PORT` | Cổng backend (3000) |
| `FRONTEND_ORIGIN` | Origin được phép gọi API từ Web |
| `JWT_SECRET` | Chuỗi bí mật, tối thiểu 32 ký tự |
| `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_PASSWORD`, `INITIAL_ADMIN_FULL_NAME`, `INITIAL_ADMIN_EMPLOYEE_CODE` | Tài khoản quản lý đầu tiên (mật khẩu ≥ 12 ký tự; đặt trong dấu nháy nếu có `#`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Lưu ảnh món (bắt buộc để backend khởi động) |

### 2. Dịch vụ gợi ý món

```bash
cd ai/recomendation
pip install -r requirements.txt
python -m uvicorn src.api.main:app --port 8000
```

Nếu báo `MatrixLockError` (thường gặp trên Linux/macOS): chuyển tệp ma trận trong `data/processed` sang kết thúc dòng CRLF.

### 3. Ứng dụng

```bash
cd frontend
npm install
cp .env.example .env
npx expo start
```

Trong `.env`, khi chạy trên điện thoại thật hãy dùng địa chỉ IPv4 của máy tính (xem bằng `ipconfig`), không dùng `localhost`:

```
EXPO_PUBLIC_API_URL=http://<IPv4>:3000/api/v1
EXPO_PUBLIC_USE_MOCK_DATA=false
```

## Chạy thử trên thiết bị

1. Điện thoại và máy tính cùng một mạng Wi-Fi.
2. Chạy `npx expo start`, terminal sẽ hiện mã QR.
3. Android: mở Expo Go và quét mã. iOS: quét bằng ứng dụng Camera rồi mở bằng Expo Go.
4. Chạy bản Web: nhấn `w` trong terminal.

## Hướng dẫn sử dụng

1. Đăng nhập tài khoản quản lý đã khai báo trong `.env`.
2. Vào **Bàn** để tạo bàn.
3. Vào **Nhân sự** để tạo tài khoản nhân viên; thẻ **Tài khoản khách / Tablet** để gắn tablet với bàn.
4. Đăng nhập tài khoản tablet, chọn món, nhấn **Gửi đơn xuống bếp**.
5. Đăng nhập tài khoản bếp: **Tiếp nhận → Bắt đầu nấu → Hoàn thành**.
6. Khách nhấn **Yêu cầu thanh toán**; nhân viên order mở bàn và **Xác nhận đã nhận tiền**.
7. Đăng nhập tài khoản kho: Nhập kho, kiểm hàng.

## API chính (tiền tố `/api/v1`)

| Nhóm | Đường dẫn |
|---|---|
| Xác thực | `POST /auth/login`, `GET /auth/profile` |
| Thực đơn | `/menu-categories`, `/menu-items`, `GET /menu-items/customer/menu` |
| Bàn, phiên | `/tables`, `/sessions` |
| Đơn hàng, bếp | `/customer/session`, `/orders`, `/kitchen/queue` |
| Thanh toán | `/payments` |
| Kho, báo cáo | `/inventory`, `/reports` |
| Gợi ý món | `/recommendations/customer` |
