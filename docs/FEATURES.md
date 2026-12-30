# Phạm vi đã xây dựng và phần còn lại

Đối chiếu theo nhóm chức năng của tài liệu UNIVERSITY LMS. Không coi bảng này là chứng nhận hoàn thành 130/130 mục.

| Nhóm | Có thể sử dụng trong bản local | Giới hạn / chưa triển khai |
|---|---|---|
| Giao diện | Landing page riêng, giao diện ứng dụng phong cách Edwiser RemUI (top navbar 80px, drawer tin nhắn/tài liệu/mục lục khóa học, FAB trợ năng & trợ giúp, footer 4 cột, split-screen login), font Roboto Slab + Be Vietnam Pro, sáng/tối, dashboard tùy biến (KPI 2×2, Thư viện Học tập MIT, Mốc thời gian, Lịch), PWA | Chưa thử thiết bị Android/iOS thật; tiếng Anh mới một phần điều hướng; chưa đạt kiểm toán WCAG độc lập; liên kết Koha/DSpace/Đặt phòng đọc là link cổng cấu hình (không có SSO thực của trường) |
| Xác thực | Session cookie HttpOnly, CSRF/Origin, xem/thu hồi phiên; mã Entra OIDC+PKCE và kiểm tra tenant; demo chỉ dev | Entra tenant thật chưa kiểm thử; conditional access theo cấu hình tenant |
| RBAC | Quyền lưu DB, vai trò người dùng, chỉnh permission với audit, kiểm tra enrollment ở backend | Chưa có scope khoa/bộ môn đầy đủ; một số vai trò khai báo nhưng mặc định không cấp quyền; không dùng như hệ thống đa trường hoàn chỉnh |
| Học phần | Danh sách, tổng quan, thành viên (phân trang API + lọc A–Z), module (thêm/sửa/lưu trữ + kéo thả atomic 1 transaction), nháp/công bố/hẹn giờ, prerequisite, hoàn thành; rich editor tự lưu, lịch sử/khôi phục/nhân bản bài; gói JSON preview/import/export; đánh giá sao khóa học | Gói chỉ gồm module, nội dung và ngân hàng câu hỏi; không sao chép tệp nhị phân, bài tập/quiz, lịch, prerequisite, enrollment hay điểm; import luôn là nháp |
| Học liệu | Rich text được làm sạch HTML, bảng/liên kết/hình ảnh; thư viện tệp học phần (thêm/chia sẻ/xóa) & tập tin riêng tư 100 MB (thư mục lưu DB); local/Azure kiểm tra magic-byte, tự dọn upload `PENDING` quá 24h | Chưa SCORM/xAPI/H5P, antivirus, giới hạn 10 MB/tệp; chưa pipeline xử lý video hoặc chú thích PDF trực tiếp |
| Bài tập | Tạo/sửa/lưu trữ bài, chọn nhóm điểm, deadline/nộp trễ/số lần, text/link/file, phiên bản bài nộp, idempotency, rubric bắt buộc khi gắn, chấm ẩn danh, tải toàn bộ bài nộp `.zip`, chấm/feedback | Chưa bài tập nộp chung theo nhóm (mới có cờ metadata), plagiarism, peer review, comment theo vị trí tài liệu |
| Kiểm tra | Ngân hàng 10 loại (thêm/sửa/xóa + nhập CSV hàng loạt), rút đề ngẫu nhiên theo tag, mật khẩu vào thi, snapshot, đảo câu, timer máy chủ, autosave, hết giờ tự nộp, tự chấm, tệp thật, chấm tự luận/tệp, phân tích độ khó câu hỏi (item analysis), sửa/lưu trữ bài kiểm tra | Chưa import QTI, proctoring giám sát camera/màn hình; sổ điểm lấy điểm cao nhất giữa các lần nộp |
| Điểm | Nháp/công bố, cập nhật ngay kèm thông báo khi chấm lại bài đã công bố, quy chế điểm MITUNI (Khóa cũ 10/30/60 & K25, K26+ 20/30/50) hoặc tùy chỉnh 100%, đồng bộ điểm Chuyên cần, khóa/mở khóa sổ điểm, phân trang, CSV tối đa 10.000 dòng, audit; hàng đợi bài cần chấm | Chưa moderation/approval nhiều cấp, SIS grade export tự động |
| Điểm danh | Tạo/sửa/đóng/xóa buổi, ghi nhận thủ công, mã 6 số & mã QR động tự đổi mỗi 30 giây, đồng bộ sang điểm Chuyên cần | Chưa import log Teams, báo cáo chuyên sâu toàn khoa |
| Thảo luận | Chủ đề, phản hồi, khóa/mở, danh sách theo lớp | Chưa rich editor, mentions, reactions, gắn tệp trong bài thảo luận |
| Nhóm | Tạo nhóm, thành viên/trưởng nhóm, workspace trao đổi và tệp riêng cho thành viên/giảng viên, kiểm tra quyền phía API | Chưa realtime chat, bài tập/chấm điểm chung nhóm |
| Thông báo | Thông báo lớp, ghim, hẹn giờ, in-app notification/đánh dấu đã đọc | Lưu tùy chọn email nhưng chưa gửi email/push; chưa digest |
| Tin nhắn | Tin nhắn nội bộ giữa người cùng học phần, lưu DB | Chưa realtime WebSocket, upload, tìm kiếm lịch sử/phân trang UI |
| Lịch/công việc | Lịch tháng/tuần/ngày/sắp đến, bài tập đến hạn, thêm/sửa/xóa sự kiện & chuỗi lặp hàng tuần, đồng bộ lịch `.ics` ngoài (chống SSRF) & xuất `.ics`, sự kiện Teams | Chưa reminder delivery email/push, kéo-thả đổi lịch |
| Tiến độ/CLO | Tiến độ hoàn thành, CLO/PLO; giao diện tạo CLO và mapping trọng số, báo cáo attainment theo sinh viên từ điểm công bố, CSV; kế hoạch học tập & huy hiệu | Chưa báo cáo kiểm định toàn chương trình |
| Analytics | Các số liệu học phần, bài nộp/hoàn thành, cảnh báo theo quy tắc; biểu đồ hoạt động & thời gian học thực tế (heartbeat 60s) | Chưa warehouse/BI, theo dõi clickstream chi tiết, mô hình dự đoán rủi ro |
| SIS | JSON preview có kiểm tra xung đột `email`/`code` & tham chiếu khóa ngoại, execute transaction, upsert external_id, lịch sử nhập | Chưa API adapter thật/delta-sync/scheduler SIS; chưa đồng bộ đầy đủ bộ môn/chương trình/thời khóa biểu |
| Microsoft Teams | Mã Graph v1 Outlook Event + Teams, transactionId, trạng thái lỗi rõ ràng | Chưa chạy tenant thật, webhook/update/cancel/attendance, retry Graph tự động |
| Quản trị/hỗ trợ | Người dùng/quyền, cấu trúc SIS chỉ đọc, audit, danh sách lớp và đổi trạng thái, ticket cá nhân có phản hồi; hàng đợi quản trị, trạng thái cấu hình | Chưa phân công ticket, SLA/escalation, quản trị cấu trúc SIS thủ công đầy đủ |
| Hạ tầng | Build/typecheck, 30 kiểm thử tự động local, DB constraints, rate limit, headers, private files, health; migration version/checksum/transaction và khóa đồng thời PostgreSQL; cấu hình Docker/Postgres/Redis/Azure | Chưa kiểm thử Docker/Redis/Azure/PostgreSQL dịch vụ thật, CI/CD remote, rollback phiên bản tự động, HA, load test, backup restore drill, antivirus, monitoring/alerting production |

## Dữ liệu và an toàn

- Các bản ghi dùng thử được đánh dấu là demo; nội dung học liệu mẫu không thay thế giáo trình thật và không phải bản sao đầy đủ dữ liệu máy chủ trường.
- Không có mật khẩu local/đăng ký tài khoản cho production. Các persona dùng thử bị vô hiệu hóa khi NODE_ENV=production.
- Chưa có APK/IPA; đường triển khai di động hiện tại là PWA trên HTTPS. Có trang ngoại tuyến nhưng không cho làm/nộp bài offline để tránh tạo cảm giác bài đã gửi khi chưa có xác nhận máy chủ.
- Không cache API riêng tư bằng service worker. Điểm nháp không xuất hiện ở sổ điểm sinh viên. Chế độ xem đáp án quiz là một chính sách riêng do giảng viên chọn.
- Tất cả kiểm thử hiện tại chạy local với dữ liệu giả. Trước production cần đánh giá quyền, dữ liệu và hạ tầng thật theo `DEPLOYMENT.md`.
