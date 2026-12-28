# TÀI LIỆU THIẾT KẾ HỆ THỐNG WEB QUẢN LÝ & VIẾT HÓA ĐƠN BÁN LẺ
**Đơn vị áp dụng:** Cửa Hàng Mộng Thắm (Bán Lúa, Gạo, Tấm Cám, Bọc, Lưới, Cao Su, Pơ Nhựa, Chiếu, Bọc Nilon các loại)  
**Mô hình vận hành:** Chạy cục bộ (Offline/Localhost) trên 01 máy tính tại quầy thu ngân  
**Kiến trúc:** Tách biệt 2 thư mục `BE` (Backend) và `FE` (Frontend)  

---

## 1. MỤC TIÊU & PHẠM VI HỆ THỐNG

Hệ thống giúp số hóa quy trình viết hóa đơn bán lẻ giấy truyền thống tại **Cửa Hàng Mộng Thắm**, đáp ứng các nhu cầu cốt lõi:
1. **Lập và in hóa đơn nhanh** đúng theo bố cục mẫu hóa đơn giấy thực tế của cửa hàng.
2. **Tự động lưu ngày giờ tạo hóa đơn**, tính thành tiền, tổng cộng và tự động đọc số tiền thành chữ tiếng Việt.
3. **Quản lý trạng thái thanh toán** (`Đã thanh toán` / `Chưa thanh toán`) để theo dõi công nợ khách hàng.
4. **Chọn nhanh tên hàng hóa** từ danh mục có sẵn và cho phép **thêm mới mặt hàng ngay lập tức** nếu chưa có trong danh sách.
5. **Tra cứu & lọc hóa đơn** theo tên người mua hàng, trạng thái thanh toán, hoặc khoảng thời gian.
6. **Tổng hợp doanh thu & công nợ** theo **Tuần**, **Tháng**, **Năm**.
7. **Hoạt động ổn định không cần Internet**, dữ liệu lưu gọn trên máy tính và hỗ trợ sao lưu (Backup) 1 chạm.

---

## 2. ĐẶC TẢ MẪU HÓA ĐƠN GỐC

Bản xem trước và bản in (`@media print`) trên web phải giữ nguyên thông tin và bố cục đặc trưng của mẫu hóa đơn giấy:

* **Góc trên bên trái (Thông tin cửa hàng):**
  * CỬA HÀNG **MỘNG THẮM**
  * DĐ: **0919 745 506**
  * ĐƯỜNG HÙNG VƯƠNG – XÃ CHÂU THÀNH – TP. CẦN THƠ
* **Góc trên bên phải (Tiêu đề & mặt hàng):**
  * **HÓA ĐƠN BÁN LẺ** Số: `....` (tự động sinh mã hóa đơn)
  * BÁN LÚA, GẠO, TẤM CÁM, BỌC, LƯỚI, CAO SU, PƠ NHỰA, CHIẾU, BÁN BỌC NILON CÁC LOẠI
* **Thông tin khách hàng:**
  * Họ và tên người mua hàng: `..................................................`
* **Bảng chi tiết hàng hóa (5 cột):**
  * `SỐ TT` | `Tên Hàng` | `SỐ Lượng` | `GIÁ đơn vị` | `Thành Tiền`
  * Dòng cuối bảng: `TỔNG CỘNG`
* **Phần chân trang:**
  * `Cộng thành tiền (Viết bằng chữ): ...........................................`
  * Góc dưới bên phải: `Ngày ..... tháng ..... năm 202...` và `NGƯỜI VIẾT HÓA ĐƠN`.

---

## 3. CÔNG NGHỆ ĐỀ XUẤT (TECH STACK)

| Thành phần | Công nghệ | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Backend (`BE`)** | Node.js + Express.js | Cung cấp REST API xử lý nghiệp vụ hóa đơn, hàng hóa, thống kê và sao lưu. |
| **Database** | SQLite + Prisma ORM | Lưu toàn bộ dữ liệu trong 1 file duy nhất (`rice_shop.db`), chạy offline không cần cài đặt Server DB. |
| **Frontend (`FE`)** | React + Vite + Tailwind CSS | Xây dựng giao diện phản hồi nhanh, hỗ trợ in ấn chuẩn khổ A5/A4. |
| **Thư viện bổ trợ (`FE`)** | `react-select` (Creatable), `dayjs`, `recharts`, `axios` | Ô chọn nhanh/thêm mới tên hàng, xử lý ngày/tuần/tháng/năm, vẽ biểu đồ doanh thu. |

---

## 4. CẤU TRÚC THƯ MỤC DỰ ÁN (`BE` & `FE`)

```text
rice-shop-invoice/
├── start-shop.bat                      # Script khởi chạy nhanh cả BE, FE và mở trình duyệt
├── BE/                                 # Thư mục Backend (Port: 3001)
│   ├── prisma/
│   │   ├── schema.prisma               # Khai báo cấu trúc bảng SQLite
│   │   ├── rice_shop.db                # File cơ sở dữ liệu thực tế của cửa hàng
│   │   └── seed.js                     # Dữ liệu mẫu ban đầu (Gạo, tấm, cám, bọc nilon...)
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── invoice.controller.js   # Tạo, xem, lọc, xóa, đổi trạng thái thanh toán
│   │   │   ├── product.controller.js   # Tìm kiếm, thêm nhanh, cập nhật danh mục hàng
│   │   │   ├── report.controller.js    # Tổng hợp doanh thu tuần / tháng / năm
│   │   │   └── backup.controller.js    # Tải xuống file rice_shop.db để sao lưu
│   │   ├── routes/
│   │   │   ├── invoice.routes.js
│   │   │   ├── product.routes.js
│   │   │   ├── report.routes.js
│   │   │   └── backup.routes.js
│   │   ├── services/
│   │   │   └── report.service.js       # Logic gom nhóm dữ liệu theo tuần/tháng/năm
│   │   ├── middlewares/
│   │   │   └── errorHandler.js
│   │   └── app.js                      # Khởi tạo Express Server & CORS
│   ├── .env
│   └── package.json
│
└── FE/                                 # Thư mục Frontend (Port: 5173)
    ├── src/
    │   ├── api/
    │   │   └── axiosClient.js          # Cấu hình kết nối tới http://localhost:3001/api
    │   ├── components/
    │   │   ├── Navbar.jsx              # Thanh điều hướng giữa 3 màn hình chính
    │   │   ├── ProductQuickSelect.jsx  # Ô chọn nhanh tên hàng & thêm mới khi chưa có
    │   │   ├── InvoicePrintView.jsx    # Mẫu hóa đơn Cửa Hàng Mộng Thắm chuẩn in ấn
    │   │   ├── PaymentToggle.jsx       # Nút bấm bật/tắt Đã thanh toán / Chưa thanh toán
    │   │   └── RevenueChart.jsx        # Biểu đồ cột thống kê doanh thu
    │   ├── pages/
    │   │   ├── CreateInvoicePage.jsx   # Màn hình lập & in hóa đơn
    │   │   ├── InvoiceListPage.jsx     # Màn hình quản lý, tìm kiếm & lọc hóa đơn
    │   │   └── DashboardPage.jsx       # Màn hình báo cáo tuần/tháng/năm & Sao lưu DB
    │   ├── utils/
    │   │   ├── numberToVietnamese.js   # Chuyển đổi số tiền sang chữ tiếng Việt
    │   │   └── formatters.js           # Định dạng tiền tệ VNĐ và ngày giờ
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    └── package.json
```

---

## 5. THIẾT KẾ CƠ SỞ DỮ LIỆU (DATABASE DESIGN)

Cơ sở dữ liệu sử dụng **SQLite** với 3 bảng chính. Thiết kế lưu cứng `product_name` và `unit_price` trong bảng chi tiết hóa đơn để đảm bảo hóa đơn cũ không bị sai lệch khi giá gạo thay đổi trong tương lai.

### 5.1. Sơ đồ quan hệ (ERD)
* `products` (1) ——— (N) `invoice_items` *(quan hệ tùy chọn / nullable)*
* `invoices` (1) ——— (N) `invoice_items` *(Xóa hóa đơn sẽ tự động xóa các dòng chi tiết - `ON DELETE CASCADE`)*

### 5.2. Chi tiết các bảng

#### 1. Bảng `products` (Danh mục hàng hóa)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto Increment | Mã định danh mặt hàng |
| `name` | `TEXT` | Unique, Not Null | Tên hàng (VD: *Gạo ST25*, *Tấm*, *Cám*, *Bọc nilon 5kg*) |
| `default_price` | `REAL` | Default `0` | Đơn giá mặc định (tự điền khi chọn nhanh) |
| `unit` | `TEXT` | Default `'kg'` | Đơn vị tính (`kg`, `bao`, `bó`, `cái`...) |
| `created_at` | `DATETIME` | Default `CURRENT_TIMESTAMP` | Thời điểm thêm mặt hàng |

#### 2. Bảng `invoices` (Hóa đơn bán lẻ)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto Increment | Mã định danh nội bộ |
| `invoice_code` | `TEXT` | Unique, Not Null | Số hóa đơn hiển thị (VD: `HD20261229-001`) |
| `customer_name` | `TEXT` | Not Null, Indexed | Họ và tên người mua hàng (đánh index để lọc nhanh) |
| `total_amount` | `REAL` | Not Null | Tổng cộng thành tiền của hóa đơn |
| `is_paid` | `BOOLEAN` | Default `false` | Trạng thái thanh toán (`true`: Đã TT, `false`: Chưa TT) |
| `paid_at` | `DATETIME` | Nullable | Ngày giờ khách thanh toán thực tế |
| `note` | `TEXT` | Nullable | Ghi chú thêm (nếu có) |
| `created_at` | `DATETIME` | Default `CURRENT_TIMESTAMP`, Indexed | Ngày giờ tạo hóa đơn (dùng để tổng hợp tuần/tháng/năm) |

#### 3. Bảng `invoice_items` (Chi tiết dòng hàng trên hóa đơn)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto Increment | Mã dòng chi tiết |
| `invoice_id` | `INTEGER` | Foreign Key → `invoices.id` | Liên kết tới hóa đơn |
| `product_id` | `INTEGER` | Foreign Key → `products.id`, Nullable | Liên kết tới danh mục hàng |
| `product_name` | `TEXT` | Not Null | Tên hàng tại thời điểm lập hóa đơn |
| `quantity` | `REAL` | Not Null | Số lượng (hỗ trợ số thập phân, VD: `2.5`) |
| `unit_price` | `REAL` | Not Null | Đơn giá tại thời điểm bán |
| `line_total` | `REAL` | Not Null | Thành tiền (`quantity * unit_price`) |

---

## 6. THIẾT KẾ API (BACKEND)

### 6.1. Nhóm API Hàng hóa (`/api/products`)
* `GET /api/products?search={keyword}`: Lấy toàn bộ hoặc tìm kiếm nhanh danh sách tên hàng để hiển thị gợi ý.
* `POST /api/products`: Thêm mới mặt hàng vào danh mục (Body: `{ name, default_price, unit }`).
* `PUT /api/products/:id`: Cập nhật lại đơn giá mặc định hoặc tên hàng.

### 6.2. Nhóm API Hóa đơn (`/api/invoices`)
* `POST /api/invoices`: Tạo hóa đơn mới. Backend tự tính toán lại `line_total`, `total_amount`, sinh mã `invoice_code` và gắn `created_at` theo giờ hệ thống.
* `GET /api/invoices`: Lấy danh sách hóa đơn hỗ trợ các bộ lọc:
  * `?customerName=...` (Lọc gần đúng theo tên người mua)
  * `?isPaid=true|false` (Lọc theo trạng thái thanh toán)
  * `?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD` (Lọc theo khoảng ngày)
* `GET /api/invoices/:id`: Lấy thông tin chi tiết 1 hóa đơn để xem lại hoặc in lại.
* `PATCH /api/invoices/:id/payment`: Chuyển đổi trạng thái `is_paid`. Nếu chuyển sang `true`, tự động ghi nhận `paid_at = NOW()`.
* `DELETE /api/invoices/:id`: Xóa hóa đơn lập sai.

### 6.3. Nhóm API Thống kê & Sao lưu (`/api/reports` & `/api/backup`)
* `GET /api/reports/summary?period={week|month|year}&date={YYYY-MM-DD}`:
  * Trả về: Tổng số hóa đơn, Tổng doanh thu, Tổng tiền đã thu, Tổng tiền chưa thu (công nợ), và mảng dữ liệu chi tiết theo từng mốc thời gian để vẽ biểu đồ.
* `GET /api/backup/download`: Trả về file `rice_shop.db` để người dùng tải xuống lưu vào USB hoặc Google Drive.

---

## 7. THIẾT KẾ GIAO DIỆN & CÁCH HOẠT ĐỘNG (WORKFLOW)

### 7.1. Màn hình 1: Lập Hóa Đơn (`CreateInvoicePage`)
* **Bố cục 2 cột trên màn hình máy tính:**
  * **Cột trái (Form nhập liệu):** Nhập tên người mua, chọn trạng thái thanh toán (`Đã thanh toán` / `Chưa thanh toán`), thêm các dòng hàng hóa.
  * **Cột phải (Bản xem trước trực tiếp):** Hiển thị hóa đơn đúng mẫu **Cửa Hàng Mộng Thắm**, cập nhật theo thời gian thực khi gõ.
* **Cơ chế chọn nhanh & thêm hàng mới (`ProductQuickSelect`):**
  1. Người bán gõ vài ký tự vào ô `Tên Hàng` (VD: `"ST25"`).
  2. Nếu có trong danh mục: Chọn bằng chuột hoặc phím `Enter` → Hệ thống tự điền `GIÁ đơn vị` mặc định → Con trỏ nhảy sang ô `SỐ Lượng`.
  3. Nếu **chưa có sẵn** (VD: `"Lưới cước 2m"`): Hệ thống hiện dòng gợi ý **`+ Thêm mới "Lưới cước 2m"`**. Khi người bán chọn và nhập đơn giá, hệ thống tự động gọi `POST /api/products` để lưu vào danh mục cho các lần bán sau.
* **Lưu & In:** Bấm nút **"Lưu hóa đơn"** hoặc **"Lưu & In"** → Dữ liệu lưu vào SQLite → Trình duyệt mở hộp thoại in chỉ hiển thị phần hóa đơn (ẩn toàn bộ thanh menu và form nhập).

### 7.2. Màn hình 2: Quản lý & Tra cứu Hóa đơn (`InvoiceListPage`)
* **Thanh bộ lọc:**
  * Ô tìm kiếm theo **Tên người mua hàng** (tự động lọc sau khi ngừng gõ 300ms).
  * Bộ lọc trạng thái: `Tất cả` | `Đã thanh toán` | `Chưa thanh toán`.
  * Bộ lọc ngày tạo (Từ ngày – Đến ngày).
* **Bảng danh sách:** Hiển thị `Số HĐ`, `Ngày giờ tạo (DD/MM/YYYY HH:mm)`, `Tên người mua`, `Tổng tiền`, `Trạng thái` (nút gạt bấm 1 lần để đổi trạng thái thanh toán ngay trên bảng), và các nút thao tác (`Xem/In lại`, `Xóa`).

### 7.3. Màn hình 3: Tổng hợp Doanh thu & Sao lưu (`DashboardPage`)
* **Bộ chọn kỳ báo cáo:** 3 tab chuyển đổi nhanh **Theo Tuần** | **Theo Tháng** | **Theo Năm** kèm bộ chọn mốc thời gian.
* **Thẻ thống kê tổng quan (KPI Cards):**
  1. Tổng số hóa đơn.
  2. Tổng doanh thu (VNĐ).
  3. Tổng tiền đã thu (VNĐ).
  4. Tổng công nợ chưa thanh toán (VNĐ).
* **Biểu đồ doanh thu:** Biểu đồ cột hiển thị doanh thu theo từng ngày (khi xem Tuần), từng ngày/tuần (khi xem Tháng), hoặc từng tháng từ T1–T12 (khi xem Năm).
* **Khu vực Sao lưu dữ liệu:** Nút **"Tải bản sao lưu dữ liệu (.db)"** đặt ở góc trên bên phải để chủ tiệm chủ động lưu trữ định kỳ.

---

## 8. QUY TRÌNH VẬN HÀNH HÀNG NGÀY TẠI QUẦY

1. **Khởi động buổi sáng:** Nhấn đúp vào file `start-shop.bat` trên màn hình máy tính. File này sẽ tự động chạy `BE` (cổng `3001`), chạy `FE` (cổng `5173`) và mở sẵn trình duyệt vào màn hình lập hóa đơn.
2. **Trong ngày:** Lập hóa đơn, in giấy cho khách, đánh dấu khách quen mua nợ (`Chưa thanh toán`). Khi khách quay lại trả tiền, vào mục **Danh sách hóa đơn**, gõ tên khách để lọc và bấm 1 chạm chuyển sang `Đã thanh toán`.
3. **Cuối tuần / Cuối tháng:** Mở mục **Thống kê** để xem báo cáo doanh thu tuần/tháng/năm và bấm tải file sao lưu cất vào USB hoặc Google Drive.