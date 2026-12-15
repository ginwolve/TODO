# USER_GUIDE — Hướng dẫn sử dụng Daily Tasks

Tài liệu này hướng dẫn cách dùng project như một hệ thống note todo đơn giản, nhẹ, chỉ đọc (read-only), lưu dữ liệu hoàn toàn bằng Markdown trên GitHub.

---

## 1. Tổng quan

Dashboard không có database và không có API ghi. Mọi dữ liệu đến từ 3 nơi:

| Nguồn | Vai trò |
|---|---|
| `daily/YYYY/MM/YYYY-MM-DD.md` | Task theo ngày. Ngày được suy từ **tên file**, không cần viết tay trong dashboard. |
| `INBOX.md` | Ý tưởng/task chưa biết lên lịch ngày nào. Không có ngày. |
| `daily/manifest.json` | Danh sách file daily. Tự động tạo bởi `scripts/build_manifest.py` lúc deploy. |

Luồng chuẩn:

1. Sửa Markdown bằng editor bất kỳ.
2. Commit + push lên `main`.
3. GitHub Actions chạy `build_manifest.py`, tạo lại manifest, deploy GitHub Pages.
4. Mở dashboard và dùng filter để nhìn đúng tập task cần xem.

---

## 2. Bắt đầu nhanh

### 2.1 Dùng trên GitHub Pages

1. Đảm bảo repo đã bật **Settings → Pages → Source: GitHub Actions**.
2. Push code/file Markdown lên `main`.
3. Vào **Actions** đợi workflow `Build and deploy GitHub Pages` xanh.
4. Mở `https://USERNAME.github.io/REPOSITORY/`.

### 2.2 Chạy local để preview

```bash
# Tạo lại manifest sau khi thêm/xóa file daily
python3 scripts/build_manifest.py

# Serve tĩnh
python3 -m http.server 8000
```

Sau đó mở `http://localhost:8000`.

> Lưu ý: nếu mở `index.html` trực tiếp bằng `file://`, `fetch()` thường bị chặn. Luôn dùng static server.

---

## 3. Cấu trúc project

```text
.
├── index.html                  # Giao diện dashboard
├── assets/js/app.js            # Toàn bộ logic load/parse/filter/render
├── scripts/build_manifest.py   # Quét daily/*.md → manifest.json
├── .github/workflows/pages.yml # Build + deploy Pages
├── INBOX.md                    # Task chưa lên lịch
├── README.md                   # Giới thiệu ngắn
├── USER_GUIDE.md               # Tài liệu này
└── daily/
    ├── INDEX.md                # File ghi chú, bị script bỏ qua
    ├── manifest.json           # Tự động tạo, không sửa tay
    └── 2026/12/2026-12-15.md   # File mẫu đúng chuẩn
```

---

## 4. Cú pháp task

Mỗi task là **1 dòng checkbox**. Parser hỗ trợ `-` và `*`, không hỗ trợ `+`.

```md
- [ ] Task chưa làm
- [>] Task đang làm
- [x] Task đã xong
* [X] Viết hoa vẫn được
```

| Ký hiệu | Trạng thái | Ý nghĩa |
|---|---|---|
| `[ ]` | `remaining` | Chưa bắt đầu |
| `[>]` | `active` | Đang làm |
| `[x]` / `[X]` | `done` | Hoàn tất |

### Priority

```md
- [ ] [P1] Việc quan trọng nhất
- [ ] [P2] Việc quan trọng thứ hai
- [ ] Việc thường --> mặc định P3
```

- Chấp nhận `p1`, `p2`, `p3` (không phân biệt hoa/thường).
- `[P4]` **không** được nhận diện: task vẫn hiện nhưng tag là `P3` và chữ `[P4]` nằm lại trong nội dung.

### Category

Category nằm trong comment HTML cuối dòng:

```md
- [ ] [P1] Review model toán <!-- category: Work -->
- [>] Học Go <!-- category: Learning -->
- [x] Dọn downloads <!-- category: Personal -->
```

Có thể thêm metadata khác, nhưng hiện dashboard chỉ dùng `category`:

```md
- [ ] Viết báo cáo <!-- category: Work | owner: An --> 
```

`owner` được parse nhưng **chưa hiển thị ở UI**.

### Ví dụ file daily hoàn chỉnh

```md
# Tuesday, 2026-12-15

## Priorities

- [>] [P1] Build the daily task dashboard <!-- category: Work -->
- [ ] [P2] Review the Math implementation notes <!-- category: Work -->

## Other tasks

- [x] [P3] Create the GitHub repository <!-- category: Work -->
- [ ] [P3] Read for 20 minutes <!-- category: Learning -->
```

### Ví dụ INBOX

```md
# Inbox

- [ ] [P2] Decide which tasks should be scheduled <!-- category: Personal -->
- [ ] [P3] Book a dentist appointment <!-- category: Health -->
```

---

## 5. Các case thông dụng

### 5.1 Lên kế hoạch cho ngày mới

Tạo file `daily/2026/12/2026-12-17.md`:

```md
# Thursday, 2026-12-17

## Priorities

- [ ] [P1] Chốt proposal
- [ ] [P2] Review feedback BE

## Other tasks

- [ ] [P3] Đọc 20 phút <!-- category: Learning -->
```

Commit + push. Dashboard tự nhận diện ngày `2026-12-17` qua tên file.

### 5.2 Đánh dấu đang làm

Đổi `[ ]` thành `[>]`:

```md
- [>] [P1] Chốt proposal <!-- category: Work -->
```

Task chuyển sang chấm cam `›` và được ưu tiên hiển thị trước task chưa bắt đầu.

### 5.3 Hoàn tất task

Đổi thành `[x]`:

```md
- [x] [P1] Chốt proposal <!-- category: Work -->
```

Mặc định task này bị ẩn khỏi danh sách task. Nhấn nút **Show done** để hiện lại (xem thêm mục 6).

### 5.4 Ghi ý tưởng chưa lên lịch

Cho vào `INBOX.md`. Khi quyết định ngày, chuyển dòng đó sang file daily tương ứng rồi xóa khỏi Inbox.

### 5.5 Review cuối tuần / cuối tháng

Dùng kết hợp:

- **This week**: task mở trong tuần hiện tại (Mon–Sun).
- **Task overview**: Active / Completed / Remaining / Total + % done.
- **Last N days**: đổi số 30 thành 7 để nhìn lại 1 tuần, 30 cho 1 tháng.
- **Daily history**: mở từng ngày để audit chi tiết.

### 5.6 Tìm nhanh

- Gõ vào ô search: tìm theo nội dung, category, priority, ngày, và chữ `inbox`.
- Nhấn `/` để focus ô search.
- Nhấn `Esc` khi đang focus search để xóa.

Không cần regex; search là substring, không phân biệt hoa/thường.

### 5.7 Xem lại quá khứ

Mục **Daily history** liệt kê tất cả file daily, mới nhất trước. Mỗi dòng là một `<details>` có thể mở ra để xem task trong ngày đó.

### 5.8 Kiểm tra sản phẩm trước khi push

```bash
python3 scripts/build_manifest.py
python3 -m http.server 8000
```

Nếu script báo warning về tên file/ngày/thư mục, sửa lại trước khi commit.

---

## 6. Dashboard và bộ lọc

### 6.1 Các section

| Section | Dữ liệu | Hành vi chính |
|---|---|---|
| Filtered tasks | Daily + Inbox | Kết hợp search + category + scope + show done |
| Today | Daily hôm nay | Sắp: active → remaining → done, rồi P1 → P2 → P3 |
| Task overview | Chỉ daily | Đếm theo All/Today/Week/Month/Year/Last N; có cột Done % |
| All not done | Daily + Inbox | Mọi task chưa xong, mọi ngày, kể cả tương lai |
| This week | Daily | Task mở từ Mon đến Sun, có hiển thị khoảng ngày |
| This month / This year | Daily | Task mở trong tháng/năm hiện tại |
| Last N days | Daily | Task mở từ `hôm nay - (N-1)` đến hôm nay |
| Inbox | `INBOX.md` | Task chưa có ngày; hiện nhãn `Inbox` thay cho ngày |
| Daily history | Daily | Duyệt note theo ngày; luôn giữ cả task done |

### 6.2 Filter bar

| Điều khiển | Option | Tác dụng |
|---|---|---|
| Category | `All categories (N)`, `No category`, và mọi category tìm được | Lọc theo metadata `<!-- category: ... -->` |
| Scope | `All`, `Today`, `This week`, `This month`, `This year`, `Inbox` | Chỉ áp dụng cho section **Filtered tasks** |
| Show done | `Hide done` / `Show done` | Ẩn/hiện task done ở **mọi task list** |
| Dòng Active filters | Tự động | Tóm tắt category + scope + show done + search text |
| Last N | 1–365 | Đổi khoảng cho section Last N days và dòng overview tương ứng |
| Refresh | Nút | Tải lại manifest + Markdown; giữ filter đang dùng trong bộ nhớ |

### 6.3 Ma trận ảnh hưởng của filter

| Filter | Ảnh hưởng | Không ảnh hưởng |
|---|---|---|
| Search | Mọi task list, overview, history | — |
| Category | Mọi task list, overview, history | — |
| Scope | Chỉ Filtered tasks | Các section cố định khác |
| Show done | Mọi task list | Overview vẫn đếm Completed; history vẫn giữ task done |
| Last N | Last N days + overview row | Các section khác |
| Reload trang | — | Filter reset về mặc định (không lưu localStorage/URL) |

> Ví dụ: chọn category `Work` → overview chỉ đếm task Work và history chỉ hiện note có task Work. Nhưng chọn scope `This week` → chỉ section **Filtered tasks** đổi; **This week** và các section khác vẫn giữ nguyên định nghĩa riêng.

---

## 7. Phím tắt

| Phím | Tác dụng |
|---|---|
| `/` | Focus ô search (trừ khi đang gõ trong input/textarea/select) |
| `Esc` | Xóa search khi ô search đang được focus |

Không có phím tắt cho category/scope/show done; dùng chuột hoặc Tab.

---

## 8. Quy trình đề xuất

1. Sáng: tạo file daily, đưa task quan trọng vào `## Priorities` với `[P1]`.
2. Trong ngày: đổi `[ ]` → `[>]` khi bắt đầu, `[>]` → `[x]` khi xong.
3. Ý tưởng phát sinh: cho vào `INBOX.md`, đừng sửa lịch ngày ngay.
4. Cuối ngày: dùng **Today** + **Task overview** để xem tiến độ.
5. Cuối tuần: dùng **This week**, **Last 7 days**, **Daily history**.
6. Trước push: chạy `python3 scripts/build_manifest.py`.

---

## 9. Lưu ý quan trọng

- **Read-only**: dashboard không viết ngược lại Markdown/GitHub. Muốn đổi trạng thái phải sửa file.
- **Ngày theo filename**: `2026-12-17.md` thì ngày là `2026-12-17`, bất kể nội dung tiêu đề `Thursday` có đúng hay không.
- **Timezone của người xem**: “Today/Week/Month/Year” tính theo máy đang mở dashboard, không theo UTC server.
- **Manifest lúc deploy**: file daily mới chỉ xuất hiện sau khi GitHub Actions chạy xong. Local phải tự regenerate.
- **Không render Markdown**: nội dung task là text thường. Link `[text](url)`, bold, inline code… sẽ hiện dạng ký tự thô, đã escape HTML.
- **Font ngoài**: dùng Google Fonts; nếu offline sẽ fallback `system-ui`.
- **Không lưu filter**: reload là mất lựa chọn category/scope/show done/search/days.
- **Category phân biệt hoa/thường**: `Work` và `work` là 2 category khác nhau.
- **Mọi task list dùng chung rule show done**: nếu đang ẩn done, task `[x]` cũng bị ẩn trong Today/Inbox/Filtered. History thì vẫn giữ.
- **Overview không tính Inbox**: bảng thống kê chỉ lấy task từ file daily.
- **Actions warning**: GitHub có thể báo Node 20 deprecated cho vài action; workflow vẫn deploy thành công. Có thể cập nhật major action khi tiện.

---

## 10. Edge cases cần biết

| Tình huống | Hành vi hiện tại | Cách xử lý |
|---|---|---|
| File tên đúng nhưng đặt sai thư mục (`daily/2026/01/2026-12-15.md`) | Script báo warning, thoát lỗi; local vẫn ghi manifest | Đặt đúng `daily/YYYY/MM/` |
| File tên `2026-02-30.md` | Script báo ngày không hợp lệ | Đổi đúng ngày |
| Thiếu `INBOX.md` | Inbox để trống, không báo lỗi | Tạo lại file nếu cần |
| Một file daily trong manifest bị thiếu | File đó bị bỏ qua, có dòng warning ở cuối Daily history | Kiểm tra lại path/file |
| `manifest.json` thiếu/sai JSON | Toàn dashboard hiện thông báo lỗi | Chạy lại `build_manifest.py` hoặc đợi deploy |
| 2 file cùng ngày ở 2 thư mục | Cả hai được load; task gộp vào cùng ngày | Giữ 1 file/ngày để tránh nhầm |
| Task viết trong code fence của daily note | Vẫn bị parse thành task vì parser là line-based, không hiểu fence | Không viết ví dụ checkbox trong file daily/INBOX |
| Dòng task có `[P4]` | Tag vẫn là `P3`, chữ `[P4]` nằm trong nội dung | Chỉ dùng P1–P3 |
| Task chỉ có `[P1]` rồi không có chữ | Bị bỏ qua | Luôn có nội dung sau priority |
| Task xuống dòng tiếp tục | Dòng tiếp theo bị bỏ qua | Viết mỗi task trên 1 dòng |
| Task có ngày tương lai | Vào `All not done`, vào Filtered/All, có thể vào Week/Month/Year nếu trùng khoảng; không vào Last N | Chờ đến ngày hoặc đổi file |
| Task cũ | Không vào Today/Week/Month, vẫn có trong All not done, Overview (All/Year), History | Dùng History/Last N để audit |
| Mở/details history rồi đổi filter | `<details>` bị render lại nên đóng hết | Mở lại sau khi đổi filter |
| Nhập `days = 0`, `abc`, `1.7` | Tự clamp/làm tròn về 1–365; giá trị lỗi về 30 | Không cần sửa tay |
| Deploy lúc đang có thay đổi khác | `concurrency` hủy run cũ, run mới thắng | Đợi run cuối cùng xanh |

---

## 11. Khả năng mở rộng

Project hiện cố tình giản đơn. Nếu cần mở rộng, nên làm từng bước nhỏ:

### Dễ làm, ít xáo trộn

- Lưu filter vào `localStorage` hoặc query string (`?category=Work&scope=week`) để reload vẫn giữ ngữ cảnh.
- Nhớ trạng thái mở/đóng của từng `<details>` trong history.
- Thêm filter status: Active / Remaining / Done riêng (hiện chỉ có toggle done).
- Thêm sort cho Filtered tasks: theo ngày, priority, status, category.
- Group task theo category hoặc theo heading `## Priorities` / `## Other tasks`.
- Hiện thêm metadata khác như `owner`, `due`, `tags` từ comment `<!-- ... -->`.
- Validate cú pháp task trong CI, không chỉ validate tên file.
- Thêm unit test cho `parseTasks`, `weekStart`, `inRange`, filter bằng `node:test`.

### Trung hạn

- Thêm due date: `<!-- due: 2026-12-20 -->` + section “Due soon/Overdue”.
- Recurring task: metadata `repeat: weekly` và sinh file daily tự động bằng script.
- Đổi action workflow sang bản hỗ trợ Node 24 chính thức để hết warning deprecation.
- Dùng hash file thay vì `?v=3` thủ công cho `app.js` khi cache.
- Thêm i18n UI (hiện text tiếng Anh, nhưng ngày đã theo locale trình duyệt).
- Dark mode / compact mode bằng CSS variable.

### Cần đổi kiến trúc

- Cho phép check/uncheck trực tiếp trên web: cần API/write-back vào GitHub, auth, conflict handling. Hiện triết lý read-only sẽ không còn giữ nguyên.
- Markdown renderer thật (link, bold) kèm sanitizer để tránh XSS.
- Pagination/virtualization nếu có hàng nghìn file daily; hiện dashboard fetch tất cả file trong manifest khi load.

---

## 12. Khắc phục sự cố nhanh

| Triệu chứng | Nguyên nhân thường gặp | Fix |
|---|---|---|
| “Could not load task data” | Chưa có manifest / lỗi fetch local / deploy chưa xong | Chạy `python3 scripts/build_manifest.py`; dùng http server; đợi Actions xanh |
| Dropdown category chỉ có All | Data chưa load xong hoặc đang dùng JS cũ | Refresh trang; kiểm tra `app.js?v=3`; hard refresh |
| Nhấn Show done không đổi | Đang dùng JS cache cũ | Hard refresh (Cmd/Ctrl+Shift+R) |
| Task mới không xuất hiện | Chưa push/deploy, hoặc quên regenerate manifest local | Push lại hoặc chạy script build manifest |
| File daily không hiện trong History | Tên file sai format hoặc nằm ngoài `daily/` | Đổi thành `daily/YYYY/MM/YYYY-MM-DD.md` |
| Số ngày “Today” lệch 1 ngày | Khác timezone giữa máy và kỳ vọng | Nhớ dashboard dùng local timezone người xem |

---

## 13. Checklist trước khi commit

- [ ] Tên file đúng `YYYY-MM-DD.md`, đặt đúng `daily/YYYY/MM/`.
- [ ] Mỗi task là 1 dòng `- [ ]`, `- [>]` hoặc `- [x]`.
- [ ] Priority chỉ P1–P3.
- [ ] Category nằm trong `<!-- category: ... -->`.
- [ ] Không có ví dụ checkbox trong code fence của file daily/INBOX.
- [ ] Đã chạy `python3 scripts/build_manifest.py`.
- [ ] Đã preview local nếu đổi logic UI.
- [ ] Commit + push, rồi đợi GitHub Actions xanh.

---

Tóm lại: hãy coi Markdown là nguồn chân lý, dashboard là cửa sổ nhìn. Sửa task ở file, push, rồi dùng filter để làm việc — không cần sửa code cho việc note hằng ngày.
