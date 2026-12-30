"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  Folder,
  FolderPlus,
  LayoutGrid,
  List,
  MessageSquare,
  Monitor,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
  Pencil,
  RefreshCw,
  Upload,
  X,
  ArrowLeft,
  Database,
  Bell,
  CheckCircle2,
  FileBarChart2,
  Sparkles,
  Target,
} from "lucide-react";
import {
  api,
  useApi,
  useSession,
  Row,
  State,
  Empty,
  Badge,
  Progress,
  Dialog,
  Form,
  Field,
  date,
  time,
  localDate,
  iso,
  val,
  initials,
  downloadCsv,
} from "../lib";

/* =========================================================
   1. GRADES OVERVIEW (/grades — /grade/report/overview/index.php)
   ========================================================= */
export function GradesOverviewPage() {
  const { me } = useSession();
  const { data, loading, error } = useApi("/grades/overview");
  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Điểm — {me.name}
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Tổng quan điểm đã công bố của tất cả các khóa học đang tham gia.
          </p>
        </div>
      </div>

      <section className="panel">
        <State loading={loading} error={error} empty={!(data || []).length}>
          <div className="table-scroll">
            <table className="remui-amber-table">
              <thead>
                <tr>
                  <th>Tên khóa học</th>
                  <th>Học kỳ</th>
                  <th>Số mục đã chấm</th>
                  <th>Điểm</th>
                </tr>
              </thead>
              <tbody>
                {(data || []).map((r: Row) => (
                  <tr key={r.section_id}>
                    <td>
                      <Link
                        href={`/courses/${r.section_id}?tab=grades`}
                        className="text-link"
                      >
                        {r.name} [{r.code}]
                      </Link>
                    </td>
                    <td>
                      {r.term} ({r.academic_year})
                    </td>
                    <td>{r.graded_items}</td>
                    <td>
                      <strong>
                        {Number(r.graded_items) > 0
                          ? `${r.total_score} / ${r.total_max} (${r.avg_percent}%)`
                          : "—"}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </State>
      </section>
    </>
  );
}

/* =========================================================
   2. REPORTS & ANALYTICS (/reports — Edwiser Reports style)
   ========================================================= */
export function ReportsAnalyticsPage() {
  const [range, setRange] = useState("7d");
  const { data, loading, error } = useApi(`/reports/me?range=${range}`);
  const summary = data?.summary || {};
  const series: Row[] = data?.series || [];
  const maxActions = Math.max(1, ...series.map((s) => Number(s.actions || 0)));

  const mins = Number(summary.estimated_minutes || 0);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;

  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Reports & Analytics Dashboard
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Thống kê hoạt động học tập thực tế từ cơ sở dữ liệu MITUNI LMS.
          </p>
        </div>
        <select
          aria-label="Chọn khoảng thời gian báo cáo"
          value={range}
          onChange={(e) => setRange(e.target.value)}
          style={{ width: "auto", minWidth: 170 }}
        >
          <option value="7d">7 ngày qua</option>
          <option value="last_week">14 ngày qua</option>
          <option value="last_month">30 ngày qua</option>
          <option value="last_year">Năm qua</option>
        </select>
      </div>

      <State loading={loading} error={error}>
        <section className="remui-kpi-card">
          <div className="remui-kpi-item">
            <span className="remui-kpi-icon">
              <BookOpen size={24} />
            </span>
            <div>
              <strong>{summary.enrolled || 0}</strong>
              <span>Tổng Khóa học ghi danh</span>
            </div>
          </div>
          <div className="remui-kpi-item">
            <span className="remui-kpi-icon">
              <CheckCircle2 size={24} />
            </span>
            <div>
              <strong>{summary.completed_courses || 0}</strong>
              <span>Khóa học hoàn thành</span>
            </div>
          </div>
          <div className="remui-kpi-item">
            <span className="remui-kpi-icon">
              <Target size={24} />
            </span>
            <div>
              <strong>{summary.completed_activities || 0}</strong>
              <span>Các hoạt động đã hoàn thành</span>
            </div>
          </div>
          <div className="remui-kpi-item">
            <span className="remui-kpi-icon">
              <Clock size={24} />
            </span>
            <div>
              <strong>
                {hours} h {remMins} min
              </strong>
              <span>
                {data?.telemetry_mode === "REAL_HEARTBEAT"
                  ? "Thời gian học thực tế"
                  : "Thời gian học ước tính"}
              </span>
            </div>
          </div>
        </section>

        <div className="course-grid">
          <section className="panel">
            <div className="section-head">
              <h3>Hoạt động học tập theo ngày</h3>
              <Badge tone="gold">{series.length} ngày</Badge>
            </div>
            <div className="remui-chart-bars" role="img" aria-label="Biểu đồ hoạt động theo ngày">
              {series.map((pt) => (
                <div className="remui-chart-col" key={pt.day} title={`${pt.label}: ${pt.actions} hoạt động (${pt.minutes} phút)`}>
                  <small style={{ fontSize: 10 }}>{pt.actions || ""}</small>
                  <div
                    className="remui-chart-bar"
                    style={{
                      height: `${Math.max(4, Math.round((pt.actions / maxActions) * 130))}px`,
                    }}
                  />
                  <small style={{ fontSize: 10 }}>{pt.label}</small>
                </div>
              ))}
            </div>
            <p className="muted" style={{ fontSize: 12, marginTop: 10, marginBottom: 0 }}>
              Tính từ lượt hoàn thành bài học, nộp bài, làm kiểm tra, thảo luận và xem học liệu.
            </p>
          </section>

          <section className="panel">
            <div className="section-head">
              <h3>Tiến độ từng khóa học</h3>
              <Badge tone="green">Trực tiếp</Badge>
            </div>
            {(data?.courses || []).length ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {(data?.courses || []).map((c: Row) => (
                  <div key={c.id}>
                    <div className="progress-label">
                      <Link href={`/courses/${c.id}`} style={{ fontWeight: 600 }}>
                        {c.name} [{c.code}]
                      </Link>
                      <strong>
                        {c.completed_items}/{c.total_items} ({c.percent}%)
                      </strong>
                    </div>
                    <Progress value={c.percent} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty text="Chưa có dữ liệu tiến độ" />
            )}
          </section>
        </div>
      </State>
    </>
  );
}

/* =========================================================
   3. REPORT BUILDER (/reports-custom — /reportbuilder/index.php)
   ========================================================= */
export function CustomReportsPage() {
  const { data, loading, error } = useApi("/reports/custom");
  const [q, setQ] = useState("");
  const rows = (data || []).filter((r: Row) =>
    `${r.name} ${r.source} ${(r.tags || []).join(" ")}`
      .toLowerCase()
      .includes(q.toLowerCase()),
  );

  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Báo cáo tùy chỉnh
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Danh sách báo cáo tổng hợp và xuất CSV dữ liệu học tập của bạn.
          </p>
        </div>
        <button
          type="button"
          className="button"
          onClick={() =>
            downloadCsv("mituni-custom-reports.csv", [
              ["Tên báo cáo", "Nguồn tin", "Số bản ghi", "Cập nhật"],
              ...rows.map((r: Row) => [r.name, r.source, r.records, r.updated_at]),
            ])
          }
        >
          <Download size={16} /> Xuất CSV
        </button>
      </div>

      <section className="panel">
        <div style={{ marginBottom: 14 }}>
          <input
            aria-label="Lọc báo cáo"
            placeholder="Các loại lọc: tìm theo tên báo cáo hoặc nguồn tin…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ maxWidth: 380 }}
          />
        </div>
        <State loading={loading} error={error} empty={!rows.length}>
          <div className="table-scroll">
            <table className="remui-amber-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Nguồn tin</th>
                  <th>Thẻ từ khoá</th>
                  <th>Thời điểm được chỉnh sửa</th>
                  <th>Được chỉnh sửa bởi</th>
                  <th>Bản ghi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r: Row) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={r.href} className="text-link">
                        {r.name}
                      </Link>
                    </td>
                    <td>{r.source}</td>
                    <td>
                      {(r.tags || []).map((tag: string) => (
                        <Badge key={tag} tone="gold">
                          {tag}
                        </Badge>
                      ))}
                    </td>
                    <td>{date(r.updated_at, true)}</td>
                    <td>{r.editor}</td>
                    <td>{r.records}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </State>
      </section>
    </>
  );
}

/* =========================================================
   4. PRIVATE FILES (/files — /user/files.php, 100 MB quota)
   ========================================================= */
export function PrivateFilesPage() {
  const { data, loading, error } = useApi("/private-files");
  const { refresh, toast } = useSession();
  const [view, setView] = useState<"icons" | "details" | "tree">("icons");
  const [folder, setFolder] = useState("/");
  const [folders, setFolders] = useState<string[]>(["/"]);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const allFiles: Row[] = data?.files || [];
  const allFolders = Array.from(
    new Set([
      "/",
      ...(data?.folders || []),
      ...folders,
      ...allFiles.map((f) => f.folder || "/"),
    ]),
  ).sort();
  const visible = allFiles.filter(
    (f) => folder === "ALL" || (f.folder || "/") === folder,
  );
  const usedMb = ((data?.used_bytes || 0) / 1048576).toFixed(2);
  const quotaMb = Math.round((data?.quota_bytes || 104857600) / 1048576);
  const usedPct = data?.quota_bytes
    ? Math.min(100, Math.round((data.used_bytes / data.quota_bytes) * 100))
    : 0;

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("folder", folder === "ALL" ? "/" : folder);
      await api("/private-files", "POST", fd);
      refresh();
      toast("Đã tải tệp lên Tập tin riêng tư.");
    } catch (err: any) {
      toast(err.message);
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Tập tin riêng tư
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Kích cỡ tối đa đối với tệp mới: 10 MB · Giới hạn tổng thể:{" "}
            {quotaMb} MB (Đã dùng {usedMb} MB)
          </p>
        </div>
        <div className="actions" style={{ marginTop: 0 }}>
          <label className="button primary" style={{ cursor: "pointer" }}>
            <Upload size={16} /> {busy ? "Đang tải…" : "Thêm tệp…"}
            <input
              type="file"
              hidden
              disabled={busy}
              onChange={onUpload}
            />
          </label>
          <button
            type="button"
            className="button"
            onClick={() => setNewFolderOpen(true)}
          >
            <FolderPlus size={16} /> Tạo thư mục
          </button>
        </div>
      </div>

      <section className="panel">
        <Progress value={usedPct} />
        <div className="remui-controls-bar" style={{ marginTop: 14 }}>
          <div className="tab-pills">
            <button
              type="button"
              className={folder === "ALL" ? "active" : ""}
              onClick={() => setFolder("ALL")}
            >
              Tất cả thư mục ({allFiles.length})
            </button>
            {allFolders.map((fl) => (
              <span key={fl} style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                <button
                  type="button"
                  className={folder === fl ? "active" : ""}
                  onClick={() => setFolder(fl)}
                >
                  <Folder size={13} /> {fl === "/" ? "Thư mục gốc" : fl}
                </button>
                {fl !== "/" && (
                  <button
                    type="button"
                    title={`Xóa thư mục ${fl}`}
                    aria-label={`Xóa thư mục ${fl}`}
                    style={{ padding: "4px 6px" }}
                    onClick={async () => {
                      try {
                        await api(
                          `/private-files/folders?path=${encodeURIComponent(fl)}`,
                          "DELETE",
                        );
                        setFolders((prev) => prev.filter((x) => x !== fl));
                        if (folder === fl) setFolder("/");
                        refresh();
                        toast(`Đã xóa thư mục ${fl} (các tệp bên trong được chuyển về thư mục gốc).`);
                      } catch (e: any) {
                        toast(e.message);
                      }
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>

          <div className="actions" style={{ marginTop: 0 }}>
            <button
              type="button"
              className={`button ${view === "icons" ? "primary" : ""}`}
              title="Biểu tượng"
              onClick={() => setView("icons")}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              className={`button ${view === "details" ? "primary" : ""}`}
              title="Chi tiết"
              onClick={() => setView("details")}
            >
              <List size={15} />
            </button>
            <button
              type="button"
              className={`button ${view === "tree" ? "primary" : ""}`}
              title="Cây thư mục"
              onClick={() => setView("tree")}
            >
              <Folder size={15} />
            </button>
          </div>
        </div>

        <State loading={loading} error={error} empty={!visible.length}>
          {view === "icons" ? (
            <div className="file-grid">
              {visible.map((f) => (
                <article className="file-tile" key={f.id}>
                  <FileText size={26} />
                  <h3>{f.name}</h3>
                  <small>
                    {f.folder} · {(f.size / 1024).toFixed(1)} KB ·{" "}
                    {date(f.created_at, true)}
                  </small>
                  <div className="actions">
                    <a
                      className="button"
                      href={`/api/v1/private-files/${f.id}`}
                    >
                      <Download size={14} /> Tải
                    </a>
                    <button
                      type="button"
                      className="button"
                      onClick={async () => {
                        await api(`/private-files/${f.id}`, "DELETE");
                        refresh();
                        toast("Đã xóa tệp.");
                      }}
                    >
                      <Trash2 size={14} /> Xoá
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="table-scroll">
              <table className="remui-amber-table">
                <thead>
                  <tr>
                    <th>Tên tệp</th>
                    <th>Thư mục</th>
                    <th>Kích thước</th>
                    <th>Ngày tải lên</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.name}</strong>
                      </td>
                      <td>{f.folder}</td>
                      <td>{(f.size / 1024).toFixed(1)} KB</td>
                      <td>{date(f.created_at, true)}</td>
                      <td>
                        <div className="actions" style={{ marginTop: 0 }}>
                          <a
                            className="button"
                            href={`/api/v1/private-files/${f.id}`}
                          >
                            Tải
                          </a>
                          <button
                            type="button"
                            className="button"
                            onClick={async () => {
                              await api(`/private-files/${f.id}`, "DELETE");
                              refresh();
                              toast("Đã xóa tệp.");
                            }}
                          >
                            Xoá
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </State>
      </section>

      {newFolderOpen && (
        <Dialog title="Tạo thư mục mới" onClose={() => setNewFolderOpen(false)}>
          <Form
            label="Tạo thư mục"
            onSubmit={async (f) => {
              const raw = val(f, "name").trim().replace(/^\/+/, "");
              if (!raw) throw new Error("Nhập tên thư mục.");
              const next = `/${raw}`;
              await api("/private-files/folders", "POST", { path: next });
              setFolders((prev) => Array.from(new Set([...prev, next])));
              setFolder(next);
              setNewFolderOpen(false);
              refresh();
              toast(`Đã tạo thư mục ${next}`);
            }}
          >
            <Field name="name" label="Tên thư mục (ví dụ: TaiLieuHocKy1)" />
          </Form>
        </Dialog>
      )}
    </>
  );
}

/* =========================================================
   5. PREFERENCES HUB (/preferences — /user/preferences.php)
   ========================================================= */
export function PreferencesHubPage({
  onPrefsChanged,
}: {
  onPrefsChanged?: (prefs: Row) => void;
}) {
  const { data, loading, error } = useApi("/preferences");
  const { refresh, toast } = useSession();

  return (
    <>
      <h1 style={{ marginBottom: 20, color: "var(--heading)" }}>Tuỳ chọn</h1>

      <div className="remui-course-grid-3" style={{ marginBottom: 24 }}>
        <section className="panel" style={{ marginBottom: 0 }}>
          <h2>Tài khoản</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <Link href="/profile" className="text-link">
              Hồ sơ cá nhân & Chi tiết tài khoản
            </Link>
            <Link href="/notification-preferences" className="text-link">
              Tùy chọn thông báo (Ma trận 3 kênh)
            </Link>
            <Link href="/messages" className="text-link">
              Tùy chọn tin nhắn
            </Link>
            <Link href="/calendar" className="text-link">
              Cài đặt ưu tiên cho lịch
            </Link>
            <Link href="/profile?tab=details" className="text-link">
              Phiên duyệt web & Bảo mật
            </Link>
          </div>
        </section>

        <section className="panel" style={{ marginBottom: 0 }}>
          <h2>Các blog</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <Link href="/blogs" className="text-link">
              Trang blog học tập
            </Link>
            <Link href="/blogs?scope=mine" className="text-link">
              Bài viết blog của tôi
            </Link>
          </div>
        </section>

        <section className="panel" style={{ marginBottom: 0 }}>
          <h2>Điểm badges & Năng lực</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <Link href="/badges" className="text-link">
              Quản lí các huy hiệu
            </Link>
            <Link href="/plans" className="text-link">
              Kế hoạch học tập & Năng lực
            </Link>
            <Link href="/privacy" className="text-link">
              Tóm tắt lưu trữ dữ liệu
            </Link>
          </div>
        </section>
      </div>

      <section className="panel">
        <h2>Thiết lập cá nhân</h2>
        <State loading={loading} error={error}>
          {data && (
            <Form
              onSubmit={async (f) => {
                const updated = await api("/preferences", "PATCH", {
                  language: val(f, "language"),
                  editor_mode: val(f, "editor_mode"),
                  forum_digest: val(f, "forum_digest"),
                  calendar_start_day: val(f, "calendar_start_day"),
                  accessibility_disabled: f.get("accessibility_disabled") === "on",
                });
                onPrefsChanged?.(updated);
                refresh();
                toast("Đã lưu thiết lập cá nhân.");
              }}
            >
              <Field name="language" label="Ngôn ngữ ưa thích">
                <select name="language" defaultValue={data.language || "vi"}>
                  <option value="vi">Vietnamese (vi)</option>
                  <option value="en">English (en)</option>
                </select>
              </Field>
              <Field name="editor_mode" label="Ưu tiên của người biên soạn">
                <select name="editor_mode" defaultValue={data.editor_mode || "rich"}>
                  <option value="rich">Trình soạn thảo văn bản phong phú (Tiptap)</option>
                  <option value="plain">Văn bản thuần túy</option>
                </select>
              </Field>
              <Field name="forum_digest" label="Các lựa chọn diễn đàn (Tóm tắt email)">
                <select name="forum_digest" defaultValue={data.forum_digest || "none"}>
                  <option value="none">Không gộp (mỗi bài một thông báo)</option>
                  <option value="daily">Tóm tắt hàng ngày đầy đủ</option>
                  <option value="subjects">Chỉ tiêu đề hàng ngày</option>
                </select>
              </Field>
              <Field name="calendar_start_day" label="Ngày bắt đầu tuần trên Lịch">
                <select
                  name="calendar_start_day"
                  defaultValue={data.calendar_start_day || "monday"}
                >
                  <option value="monday">Thứ Hai (T2)</option>
                  <option value="sunday">Chủ Nhật (CN)</option>
                </select>
              </Field>
              <label className="check" style={{ marginTop: 8 }}>
                <input
                  type="checkbox"
                  name="accessibility_disabled"
                  defaultChecked={!!data.accessibility_disabled}
                />
                Tắt nút Công cụ Hỗ trợ truy cập (Accessibility tool) đối với tôi
              </label>
            </Form>
          )}
        </State>
      </section>
    </>
  );
}

/* =========================================================
   6. NOTIFICATION PREFERENCES MATRIX (11 categories × Web/Email/Mobile)
   ========================================================= */
const notifCategories: Array<{ cat: string; rows: Array<[string, string]> }> = [
  {
    cat: "Bài tập",
    rows: [
      ["assign_submit", "Thông báo nộp bài tập"],
      ["assign_grade", "Điểm và phản hồi bài tập"],
      ["assign_due", "Nhắc hạn nộp bài tập"],
      ["assign_late", "Cảnh báo nộp trễ"],
    ],
  },
  {
    cat: "Nhận xét",
    rows: [
      ["feedback_submit", "Gửi phản hồi học phần"],
      ["feedback_reminder", "Nhắc hoàn thành khảo sát"],
    ],
  },
  {
    cat: "Diễn đàn",
    rows: [
      ["forum_posts", "Bài viết diễn đàn đã đăng ký"],
      ["forum_digest", "Tóm tắt diễn đàn định kỳ"],
    ],
  },
  {
    cat: "Bài học",
    rows: [["lesson_graded", "Bài học có đánh giá được chấm"]],
  },
  {
    cat: "Trắc nghiệm",
    rows: [["quiz_attempt", "Xác nhận nộp bài kiểm tra và công bố điểm"]],
  },
  {
    cat: "Hệ thống",
    rows: [
      ["sys_announcements", "Thông báo chung từ học phần"],
      ["sys_security", "Thông báo đăng nhập từ thiết bị mới"],
      ["sys_report_schedule", "Lịch trình của trình tạo báo cáo tùy chỉnh"],
      ["sys_badge", "Thông báo đạt huy hiệu mới"],
    ],
  },
  {
    cat: "Giám sát trang",
    rows: [["site_monitor", "Cảnh báo tình trạng hệ thống"]],
  },
  {
    cat: "Đăng kí thủ công",
    rows: [["enrol_manual", "Thông báo hết hạn ghi danh thủ công"]],
  },
  {
    cat: "Tự đăng kí",
    rows: [["enrol_self", "Thông báo hết hạn tự đăng kí"]],
  },
  {
    cat: "Data privacy",
    rows: [["privacy_request", "Cập nhật yêu cầu dữ liệu cá nhân"]],
  },
  {
    cat: "Inbound message configuration",
    rows: [
      ["inbound_error", "Lỗi xử lý tin nhắn đến"],
      ["inbound_confirm", "Xác nhận tin nhắn gửi thành công"],
    ],
  },
];

export function NotificationMatrixPage() {
  const { data, loading, error } = useApi("/notification-preferences");
  const { refresh, toast } = useSession();
  const [disabled, setDisabled] = useState<boolean | null>(null);
  const [matrix, setMatrix] = useState<
    Record<string, { web: boolean; email: boolean; mobile: boolean }>
  >({});
  const [saving, setSaving] = useState(false);

  const isDisabled = disabled ?? !!data?.disabled;
  const getVal = (key: string, ch: "web" | "email" | "mobile") => {
    if (matrix[key]) return matrix[key][ch];
    if (data?.matrix?.[key]) return !!data.matrix[key][ch];
    return ch === "web" || ch === "email";
  };

  function toggle(key: string, ch: "web" | "email" | "mobile") {
    const cur = {
      web: getVal(key, "web"),
      email: getVal(key, "email"),
      mobile: getVal(key, "mobile"),
    };
    setMatrix((prev) => ({
      ...prev,
      [key]: { ...cur, [ch]: !cur[ch] },
    }));
  }

  async function saveAll() {
    setSaving(true);
    try {
      const fullMatrix: Record<string, { web: boolean; email: boolean; mobile: boolean }> = {};
      for (const group of notifCategories) {
        for (const [key] of group.rows) {
          fullMatrix[key] = {
            web: getVal(key, "web"),
            email: getVal(key, "email"),
            mobile: getVal(key, "mobile"),
          };
        }
      }
      await api("/notification-preferences", "POST", {
        disabled: isDisabled,
        assignment_email: fullMatrix.assign_due.email,
        announcement_email: fullMatrix.sys_announcements.email,
        grade_email: fullMatrix.assign_grade.email,
        matrix: fullMatrix,
      });
      refresh();
      toast("Đã lưu ma trận tùy chọn thông báo.");
    } catch (e: any) {
      toast(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Tùy chọn thông báo
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Tùy chỉnh kênh nhận thông báo Web, Email và Mobile theo 11 nhóm sự
            kiện.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          disabled={saving}
          onClick={saveAll}
        >
          {saving ? "Đang lưu…" : "Lưu tùy chọn thông báo"}
        </button>
      </div>

      <section className="panel">
        <label className="check" style={{ marginBottom: 18 }}>
          <input
            type="checkbox"
            checked={isDisabled}
            onChange={(e) => setDisabled(e.target.checked)}
          />
          <strong>Vô hiệu hóa tất cả thông báo</strong>
        </label>

        <State loading={loading} error={error}>
          <div className="table-scroll">
            <table className="remui-matrix-table">
              <thead>
                <tr>
                  <th>Loại thông báo</th>
                  <th style={{ width: 90, textAlign: "center" }}>Web</th>
                  <th style={{ width: 90, textAlign: "center" }}>Email</th>
                  <th style={{ width: 90, textAlign: "center" }}>Mobile</th>
                </tr>
              </thead>
              <tbody>
                {notifCategories.map((group) => (
                  <React.Fragment key={group.cat}>
                    <tr className="remui-matrix-cat">
                      <td colSpan={4}>{group.cat}</td>
                    </tr>
                    {group.rows.map(([key, label]) => (
                      <tr key={key}>
                        <td>{label}</td>
                        {(["web", "email", "mobile"] as const).map((ch) => (
                          <td key={ch} style={{ textAlign: "center" }}>
                            <input
                              type="checkbox"
                              disabled={isDisabled}
                              aria-label={`${label} - ${ch}`}
                              checked={getVal(key, ch)}
                              onChange={() => toggle(key, ch)}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </State>
      </section>
    </>
  );
}

/* =========================================================
   7. REMUI 3-TAB PROFILE (/profile — /user/profile.php)
   ========================================================= */
export function RemuiProfilePage() {
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "about");
  const { me, toast } = useSession();
  const summary = useApi("/profile/summary");
  const courses = useApi("/courses");
  const sessions = useApi("/sessions");

  return (
    <>
      <section className="remui-profile-hero">
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <span className="avatar large">{initials(me.name)}</span>
          <div>
            <h1 style={{ margin: "0 0 6px", color: "var(--heading)" }}>
              {me.name}
            </h1>
            <p className="muted" style={{ margin: "0 0 10px" }}>
              {me.roles?.map((r: Row) => r.name).join(" · ")} ·{" "}
              {summary.data?.faculty_name || "MIT University"}
            </p>
            <div className="actions" style={{ marginTop: 0 }}>
              <Link href="/messages" className="button primary">
                <MessageSquare size={15} /> Tin nhắn
              </Link>
              <Link href="/preferences" className="button">
                <Settings size={15} /> Tuỳ chọn
              </Link>
            </div>
          </div>
        </div>

        <div className="remui-profile-stats">
          <Link href="/messages" className="remui-profile-stat">
            <strong>{summary.data?.contacts ?? 0}</strong>
            <small>Liên lạc</small>
          </Link>
          <Link href="/courses" className="remui-profile-stat">
            <strong>{summary.data?.discussions ?? 0}</strong>
            <small>Thảo luận</small>
          </Link>
          <Link href="/blogs" className="remui-profile-stat">
            <strong>{summary.data?.blogs ?? 0}</strong>
            <small>Các mục blog</small>
          </Link>
          <Link href="/badges" className="remui-profile-stat">
            <strong>{summary.data?.badges ?? 0}</strong>
            <small>Huy hiệu</small>
          </Link>
        </div>
      </section>

      <nav className="remui-secondary-tabs" aria-label="Tab hồ sơ">
        {[
          ["about", "Về tôi"],
          ["courses", "Các khóa học"],
          ["details", "Thông tin chi tiết"],
        ].map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "about" && (
        <section className="panel">
          <h2>Thông tin tài khoản học vụ</h2>
          <dl className="profile-details">
            <dt>Họ và tên</dt>
            <dd>{me.name}</dd>
            <dt>Địa chỉ thư điện tử</dt>
            <dd>{me.email}</dd>
            <dt>Mã định danh học vụ</dt>
            <dd>{me.student_code || "—"}</dd>
            <dt>Khoa / Phòng / Ban</dt>
            <dd>{summary.data?.faculty_name || "Khoa Công nghệ – Kỹ thuật"}</dd>
            <dt>Quốc gia</dt>
            <dd>Việt Nam</dd>
            <dt>Nguồn thông tin</dt>
            <dd>{me.demo ? "Dữ liệu dùng thử cục bộ" : "Hệ thống SIS nhà trường"}</dd>
          </dl>
          <div className="info">
            <ShieldCheck size={19} /> Thông tin học vụ được đồng bộ từ nhà trường.
          </div>
        </section>
      )}

      {tab === "courses" && (
        <section className="panel">
          <h2>Các khóa học đã ghi danh ({(courses.data || []).length})</h2>
          <State
            loading={courses.loading}
            error={courses.error}
            empty={!(courses.data || []).length}
          >
            {(courses.data || []).map((c: Row) => (
              <div className="list-card" key={c.id}>
                <BookOpen className="wine-text" />
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: 0 }}>
                    <Link href={`/courses/${c.id}`}>
                      {c.name} [{c.code}]
                    </Link>
                  </h3>
                  <small>
                    {c.term} ({c.academic_year}) · {c.lecturer || "Chưa phân công"}
                  </small>
                </div>
                <Link href={`/courses/${c.id}?tab=grades`} className="button">
                  Xem điểm
                </Link>
              </div>
            ))}
          </State>
        </section>
      )}

      {tab === "details" && (
        <div className="remui-course-grid-3">
          <section className="panel">
            <h3>Chi tiết người dùng</h3>
            <p className="muted" style={{ fontSize: 13 }}>
              Email: {me.email}
            </p>
            <p className="muted" style={{ fontSize: 13 }}>
              Mã số: {me.student_code || "—"}
            </p>
            <Link href="/preferences" className="text-link">
              Mở trang Tuỳ chọn →
            </Link>
          </section>

          <section className="panel">
            <h3>Quyền riêng tư và các chính sách</h3>
            <p className="muted" style={{ fontSize: 13 }}>
              Xem bảng thời gian lưu trữ dữ liệu cá nhân và học vụ trên hệ thống.
            </p>
            <Link href="/privacy" className="text-link">
              Tóm tắt lưu trữ dữ liệu →
            </Link>
          </section>

          <section className="panel">
            <h3>Nội dung khác</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Link href="/blogs" className="text-link">
                Các mục blog →
              </Link>
              <Link href="/badges" className="text-link">
                Huy hiệu của tôi →
              </Link>
              <Link href="/plans" className="text-link">
                Kế hoạch học tập →
              </Link>
            </div>
          </section>

          <section className="panel">
            <h3>Báo cáo</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Link href="/grades" className="text-link">
                Tổng quan điểm →
              </Link>
              <Link href="/reports" className="text-link">
                Reports & Analytics →
              </Link>
              <Link href="/reports-custom" className="text-link">
                Báo cáo tùy chỉnh →
              </Link>
            </div>
          </section>

          <section className="panel" style={{ gridColumn: "span 2" }}>
            <h3>Các phiên duyệt web đang hoạt động của tôi</h3>
            <State loading={sessions.loading} error={sessions.error}>
              {(sessions.data || []).map((s: Row) => (
                <div className="session-row" key={s.id}>
                  <Monitor size={19} />
                  <div>
                    <strong>
                      {s.device.includes("Mobile")
                        ? "Thiết bị di động"
                        : "Trình duyệt máy tính"}
                    </strong>
                    <small>
                      Đăng nhập: {date(s.created_at, true)} · Hết hạn:{" "}
                      {date(s.expires_at, true)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="button"
                    onClick={async () => {
                      try {
                        await api(`/sessions/${s.id}`, "DELETE");
                        toast("Đã thu hồi phiên đăng nhập.");
                        location.reload();
                      } catch (e: any) {
                        toast(e.message);
                      }
                    }}
                  >
                    Thu hồi
                  </button>
                </div>
              ))}
            </State>
          </section>
        </div>
      )}
    </>
  );
}

/* =========================================================
   8. REMUI CALENDAR (/calendar — Amber headers + Right Drawer + Full Modal + Subscriptions)
   ========================================================= */
const eventScopes = [
  ["SITE", "Ẩn trang các hoạt động"],
  ["CATEGORY", "Ẩn danh mục các hoạt động"],
  ["COURSE", "Ẩn khóa học các hoạt động"],
  ["GROUP", "Ẩn nhóm các hoạt động"],
  ["USER", "Ẩn người dùng các hoạt động"],
  ["OTHER", "Ẩn khác các hoạt động"],
] as const;

export function RemuiCalendarPage() {
  const params = useSearchParams();
  const [pageTab, setPageTab] = useState(
    params.get("tab") === "subscriptions" ? "subscriptions" : "calendar",
  );
  const [view, setView] = useState<"month" | "week" | "day" | "upcoming">("month");
  const [cursor, setCursor] = useState(new Date());
  const [courseFilter, setCourseFilter] = useState("all");
  const [hiddenScopes, setHiddenScopes] = useState<Record<string, boolean>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [editEvent, setEditEvent] = useState<Row | null>(null);
  const [syncingId, setSyncingId] = useState("");
  const [durationMode, setDurationMode] = useState<"none" | "until" | "minutes">("until");
  const [repeat, setRepeat] = useState(false);

  const { me, refresh, toast } = useSession();
  const courses = useApi("/courses");
  const subs = useApi("/calendar/subscriptions");

  const from = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const to = new Date(cursor.getFullYear(), cursor.getMonth() + 2, 1, 23, 59);
  const { data, loading, error } = useApi(
    `/calendar?from=${encodeURIComponent(new Date(from.getTime() - 10 * 86400000).toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
  );

  const dayKey = (v: any) => localDate(new Date(v)).slice(0, 10);
  const days = Array.from(
    { length: 42 },
    (_, i) =>
      new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        1 - ((from.getDay() + 6) % 7) + i,
      ),
  );

  const visibleEvents = useMemo(() => {
    return (data || []).filter((e: Row) => {
      if (courseFilter !== "all" && e.section_id !== courseFilter) return false;
      const scope =
        e.scope || (e.section_id ? "COURSE" : e.kind === "REMINDER" ? "USER" : "OTHER");
      if (hiddenScopes[scope]) return false;
      return true;
    });
  }, [data, courseFilter, hiddenScopes]);

  const listEvents = useMemo(() => {
    const selectedKey = dayKey(cursor);
    if (view === "day")
      return visibleEvents.filter((e: Row) => dayKey(e.starts_at) === selectedKey);
    if (view === "week") {
      const start = new Date(cursor);
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
      start.setHours(0, 0, 0, 0);
      const end = new Date(start.getTime() + 7 * 86400000);
      return visibleEvents.filter(
        (e: Row) =>
          new Date(e.starts_at) >= start && new Date(e.starts_at) < end,
      );
    }
    if (view === "upcoming") {
      const now = Date.now();
      return visibleEvents.filter((e: Row) => new Date(e.ends_at).getTime() >= now);
    }
    return visibleEvents;
  }, [visibleEvents, view, cursor]);

  function exportIcs() {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MITUNI LMS//VI",
      ...visibleEvents.flatMap((e: Row) => [
        "BEGIN:VEVENT",
        `UID:${e.id}@mituni.local`,
        `SUMMARY:${String(e.title || "").replace(/\r?\n/g, " ")}`,
        `DTSTART:${new Date(e.starts_at).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
        `DTEND:${new Date(e.ends_at).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
        e.location ? `LOCATION:${e.location}` : "",
        "END:VEVENT",
      ]),
      "END:VCALENDAR",
    ].filter(Boolean);
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mituni-calendar.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <>
      <div className="section-head" style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, color: "var(--heading)" }}>Lịch</h1>
        <div className="actions" style={{ marginTop: 0 }}>
          <button
            type="button"
            className="button"
            onClick={() =>
              setPageTab(pageTab === "calendar" ? "subscriptions" : "calendar")
            }
          >
            {pageTab === "calendar" ? "Quản lí theo dõi" : "← Quay lại Lịch"}
          </button>
          <button
            type="button"
            className="button primary"
            onClick={() => setOpenModal(true)}
          >
            <Plus size={16} /> Sự kiện mới
          </button>
        </div>
      </div>

      {pageTab === "subscriptions" ? (
        <section className="panel">
          <div className="section-head">
            <div>
              <h2>Quản lí theo dõi lịch (Imported calendars)</h2>
              <p className="muted">
                Đăng ký lịch ngoài dạng iCal (HTTP/HTTPS) hoặc xuất lịch biểu `.ics`.
              </p>
            </div>
            <button type="button" className="button" onClick={exportIcs}>
              <Download size={16} /> Xuất lịch biểu (.ics)
            </button>
          </div>

          <Form
            label="Nhập lịch ngoài"
            resetOnSuccess
            onSubmit={async (f) => {
              await api("/calendar/subscriptions", "POST", {
                name: val(f, "name"),
                url: val(f, "url"),
                event_type: val(f, "event_type"),
              });
              refresh();
              toast("Đã thêm đăng ký lịch.");
            }}
          >
            <Field name="name" label="Tên lịch theo dõi" />
            <Field name="url" label="Đường dẫn lịch (URL iCal)" type="url" />
            <Field name="event_type" label="Loại sự kiện">
              <select name="event_type" defaultValue="USER">
                <option value="USER">Sự kiện cá nhân</option>
                <option value="COURSE">Sự kiện khóa học</option>
              </select>
            </Field>
          </Form>

          <div style={{ marginTop: 22 }}>
            <h3>Danh sách lịch đã theo dõi</h3>
            <State
              loading={subs.loading}
              error={subs.error}
              empty={!(subs.data || []).length}
            >
              {(subs.data || []).map((s: Row) => (
                <div className="list-card" key={s.id}>
                  <CalendarDays className="wine-text" />
                  <div style={{ flex: 1 }}>
                    <strong>{s.name}</strong>
                    <small style={{ display: "block" }}>{s.url}</small>
                  </div>
                  <div className="actions" style={{ marginTop: 0 }}>
                    <button
                      type="button"
                      className="button"
                      disabled={syncingId === s.id}
                      onClick={async () => {
                        setSyncingId(s.id);
                        try {
                          const r = await api(
                            `/calendar/subscriptions/${s.id}/sync`,
                            "POST",
                            {},
                          );
                          refresh();
                          toast(
                            `Đã đồng bộ ${r.imported} sự kiện mới (đọc ${r.parsed} mục từ .ics).`,
                          );
                        } catch (e: any) {
                          toast(e.message);
                        } finally {
                          setSyncingId("");
                        }
                      }}
                    >
                      <RefreshCw size={14} />{" "}
                      {syncingId === s.id ? "Đang đồng bộ…" : "Đồng bộ .ics"}
                    </button>
                    <button
                      type="button"
                      className="button"
                      onClick={async () => {
                        await api(`/calendar/subscriptions/${s.id}`, "DELETE");
                        refresh();
                        toast("Đã xóa lịch theo dõi.");
                      }}
                    >
                      <Trash2 size={14} /> Xoá
                    </button>
                  </div>
                </div>
              ))}
            </State>
          </div>
        </section>
      ) : (
        <section className="panel">
          <div className="remui-controls-bar">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <select
                aria-label="Chế độ xem lịch"
                value={view}
                onChange={(e) => setView(e.target.value as any)}
                style={{ width: "auto", minWidth: 155 }}
              >
                <option value="month">Tháng</option>
                <option value="week">Tuần</option>
                <option value="day">Ngày</option>
                <option value="upcoming">Sự kiện sắp đến</option>
              </select>

              <select
                aria-label="Lọc theo khóa học"
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                style={{ width: "auto", minWidth: 210 }}
              >
                <option value="all">Tất cả các khoá học</option>
                {(courses.data || []).map((c: Row) => (
                  <option key={c.id} value={c.id}>
                    [{c.code}] {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                className="button"
                aria-label="Tháng trước"
                onClick={() =>
                  setCursor(
                    new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1),
                  )
                }
              >
                <ChevronLeft size={16} />
              </button>
              <strong className="remui-serif" style={{ color: "var(--heading)" }}>
                Tháng {cursor.getMonth() + 1} {cursor.getFullYear()}
              </strong>
              <button
                type="button"
                className="button"
                aria-label="Tháng sau"
                onClick={() =>
                  setCursor(
                    new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1),
                  )
                }
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className="button"
                onClick={() => setCursor(new Date())}
              >
                Hôm nay
              </button>
            </div>
          </div>

          <State loading={loading} error={error}>
            {view === "month" ? (
              <>
                <div className="remui-calendar-weekdays">
                  {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
                    <strong key={d}>{d}</strong>
                  ))}
                </div>
                <div className="remui-cal-grid">
                  {days.map((d) => (
                    <div
                      key={d.toISOString()}
                      className={`remui-cal-cell ${d.getMonth() !== cursor.getMonth() ? "other" : ""} ${dayKey(d) === dayKey(new Date()) ? "today" : ""}`}
                    >
                      <button
                        type="button"
                        className="remui-cal-day"
                        onClick={() => {
                          setCursor(d);
                          setView("day");
                        }}
                      >
                        {d.getDate()}
                      </button>
                      {visibleEvents
                        .filter((e: Row) => dayKey(e.starts_at) === dayKey(d))
                        .map((e: Row) => (
                          <Link
                            key={e.id}
                            href={
                              e.section_id
                                ? `/courses/${e.section_id}?tab=${e.kind === "TEAMS" ? "teams" : e.kind === "ASSIGNMENT" ? "assignments" : "overview"}`
                                : "/calendar"
                            }
                            className={`calendar-event ${e.kind === "ASSIGNMENT" ? "gold" : ""}`}
                            title={e.title}
                          >
                            {time(e.starts_at)} {e.title}
                          </Link>
                        ))}
                    </div>
                  ))}
                </div>
              </>
            ) : listEvents.length ? (
              <div className="agenda">
                {listEvents.map((e: Row) => (
                  <div className="agenda-row" key={e.id}>
                    <span className="date-block">
                      <strong>{new Date(e.starts_at).getDate()}</strong>
                      <small>{time(e.starts_at)}</small>
                    </span>
                    <div style={{ flex: 1 }}>
                      <Badge tone="gold">{e.kind}</Badge>
                      <h3>{e.title}</h3>
                      <p>
                        {date(e.starts_at, true)} ·{" "}
                        {e.location || e.section || "Cá nhân"}
                      </p>
                      {e.description && (
                        <p className="muted" style={{ fontSize: 12 }}>
                          {e.description}
                        </p>
                      )}
                    </div>
                    {e.kind !== "ASSIGNMENT" &&
                      (e.owner_id === me.id ||
                        me.permissions?.includes("system.manage")) && (
                        <div className="actions" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            className="button"
                            onClick={() => setEditEvent(e)}
                          >
                            <Pencil size={14} /> Sửa
                          </button>
                          <button
                            type="button"
                            className="button"
                            onClick={async () => {
                              try {
                                await api(`/calendar/${e.id}`, "DELETE");
                                refresh();
                                toast("Đã xóa sự kiện.");
                              } catch (err: any) {
                                toast(err.message);
                              }
                            }}
                          >
                            <Trash2 size={14} /> Xoá
                          </button>
                          {e.repeat_group_id && (
                            <button
                              type="button"
                              className="button"
                              onClick={async () => {
                                try {
                                  await api(
                                    `/calendar/${e.id}?series=1`,
                                    "DELETE",
                                  );
                                  refresh();
                                  toast("Đã xóa toàn bộ chuỗi sự kiện lặp.");
                                } catch (err: any) {
                                  toast(err.message);
                                }
                              }}
                            >
                              Xóa chuỗi lặp
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                text="Không có sự kiện nào sắp diễn ra"
                detail="Bấm 'Sự kiện mới' để thêm lịch cá nhân."
              />
            )}
          </State>
        </section>
      )}

      {/* Right Drawer Tab: Khóa sự kiện (exact final_step_105.png) */}
      <button
        type="button"
        className="remui-drawer-tab right"
        aria-label="Mở Khóa sự kiện"
        title="Khóa sự kiện"
        onClick={() => setDrawerOpen(true)}
      >
        <ArrowLeft size={18} />
      </button>

      {drawerOpen && (
        <>
          <button
            type="button"
            className="remui-backdrop"
            aria-label="Đóng Khóa sự kiện"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="remui-drawer right" aria-label="Khóa sự kiện">
            <div className="remui-drawer-head">
              <h3>Khóa sự kiện</h3>
              <button
                type="button"
                className="remui-icon-btn"
                aria-label="Đóng"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="remui-drawer-body">
              {eventScopes.map(([scope, label]) => {
                const isHidden = !!hiddenScopes[scope];
                return (
                  <button
                    type="button"
                    key={scope}
                    className="remui-menu-item"
                    onClick={() =>
                      setHiddenScopes((prev) => ({
                        ...prev,
                        [scope]: !prev[scope],
                      }))
                    }
                  >
                    {isHidden ? (
                      <EyeOff size={16} className="muted" />
                    ) : (
                      <Eye size={16} className="wine-text" />
                    )}
                    <span
                      style={{
                        textDecoration: isHidden ? "line-through" : "none",
                        color: isHidden ? "var(--muted)" : "var(--heading)",
                      }}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        </>
      )}

      {openModal && (
        <Dialog title="Sự kiện mới" onClose={() => setOpenModal(false)} wide>
          <Form
            label="Lưu"
            onSubmit={async (f) => {
              const startIso = iso(f.get("starts_at"));
              const startMs = new Date(startIso).getTime();
              let endIso = new Date(startMs + 3600000).toISOString();
              if (durationMode === "until" && val(f, "ends_at")) {
                endIso = iso(f.get("ends_at"));
              } else if (durationMode === "minutes") {
                const mins = Math.max(5, Number(val(f, "duration_minutes") || 60));
                endIso = new Date(startMs + mins * 60000).toISOString();
              }
              const repeatWeeks = repeat
                ? Math.max(1, Math.min(26, Number(val(f, "repeat_weeks") || 1)))
                : 1;
              await api("/calendar", "POST", {
                title: val(f, "title"),
                starts_at: startIso,
                ends_at: endIso,
                description: val(f, "description"),
                location: val(f, "location"),
                scope: "USER",
                repeat_weeks: repeatWeeks,
              });
              setOpenModal(false);
              refresh();
              toast("Đã lưu sự kiện vào lịch.");
            }}
          >
            <Field name="title" label="Tiêu đề sự kiện" />
            <Field
              name="starts_at"
              label="Ngày & giờ bắt đầu"
              type="datetime-local"
              value={localDate()}
            />
            <Field
              name="description"
              label="Mô tả"
              type="textarea"
              rows={3}
              required={false}
            />
            <Field name="location" label="Địa chỉ" required={false} />

            <div style={{ margin: "12px 0" }}>
              <strong style={{ display: "block", marginBottom: 8, fontSize: 13 }}>
                Thời lượng
              </strong>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                {(
                  [
                    ["none", "Không xác định thời lượng (mặc định 60 phút)"],
                    ["until", "Tới thời điểm"],
                    ["minutes", "Thời lượng tính bằng phút"],
                  ] as const
                ).map(([m, label]) => (
                  <label className="check" key={m}>
                    <input
                      type="radio"
                      name="dur_mode"
                      checked={durationMode === m}
                      onChange={() => setDurationMode(m)}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {durationMode === "until" && (
              <Field
                name="ends_at"
                label="Tới (giờ Việt Nam)"
                type="datetime-local"
                value={localDate(new Date(Date.now() + 3600000))}
              />
            )}
            {durationMode === "minutes" && (
              <Field
                name="duration_minutes"
                label="Số phút"
                type="number"
                value={60}
                min={5}
                max={720}
              />
            )}

            <label className="check" style={{ marginTop: 10 }}>
              <input
                type="checkbox"
                checked={repeat}
                onChange={(e) => setRepeat(e.target.checked)}
              />
              Lặp lại sự kiện này hàng tuần
            </label>
            {repeat && (
              <Field
                name="repeat_weeks"
                label="Lặp lại hàng tuần, tạo ra tất cả (số tuần, tối đa 26)"
                type="number"
                value={4}
                min={2}
                max={26}
              />
            )}
          </Form>
        </Dialog>
      )}
      {editEvent && (
        <Dialog title="Chỉnh sửa sự kiện" onClose={() => setEditEvent(null)}>
          <Form
            label="Cập nhật sự kiện"
            onSubmit={async (f) => {
              await api(`/calendar/${editEvent.id}`, "PATCH", {
                title: val(f, "title"),
                starts_at: iso(f.get("starts_at")),
                ends_at: iso(f.get("ends_at")),
                location: val(f, "location"),
                description: val(f, "description"),
              });
              setEditEvent(null);
              refresh();
              toast("Đã cập nhật sự kiện.");
            }}
          >
            <Field name="title" label="Tiêu đề" value={editEvent.title} />
            <Field
              name="starts_at"
              label="Bắt đầu"
              type="datetime-local"
              value={localDate(new Date(editEvent.starts_at))}
            />
            <Field
              name="ends_at"
              label="Kết thúc"
              type="datetime-local"
              value={localDate(new Date(editEvent.ends_at))}
            />
            <Field
              name="location"
              label="Địa điểm"
              value={editEvent.location}
              required={false}
            />
            <Field
              name="description"
              label="Mô tả"
              type="textarea"
              value={editEvent.description}
              required={false}
            />
          </Form>
        </Dialog>
      )}
    </>
  );
}

/* =========================================================
   9. BLOGS, BADGES, LEARNING PLANS, DATA PRIVACY
   ========================================================= */
export function BlogsPage() {
  const params = useSearchParams();
  const [scope, setScope] = useState(params.get("scope") || "all");
  const { data, loading, error } = useApi(`/blogs?scope=${scope}`);
  const { me, refresh, toast } = useSession();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);

  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Trang blog
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Ghi chú học tập và chia sẻ kiến thức trong cộng đồng MIT University.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => setOpen(true)}
        >
          <Plus size={16} /> Đưa thêm một mục mới
        </button>
      </div>

      <div className="tab-pills" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={scope === "all" ? "active" : ""}
          onClick={() => setScope("all")}
        >
          Tất cả bài blog
        </button>
        <button
          type="button"
          className={scope === "mine" ? "active" : ""}
          onClick={() => setScope("mine")}
        >
          Bài viết của tôi
        </button>
      </div>

      <State loading={loading} error={error} empty={!(data || []).length}>
        {(data || []).map((b: Row) => (
          <article className="panel" key={b.id}>
            <div className="section-head">
              <div>
                <h2 style={{ margin: 0 }}>{b.title}</h2>
                <small>
                  {b.author} · {date(b.created_at, true)}
                </small>
              </div>
              <div className="actions" style={{ marginTop: 0 }}>
                <Badge tone={b.visibility === "SITE" ? "green" : "neutral"}>
                  {b.visibility === "SITE" ? "Công khai toàn trường" : "Riêng tư"}
                </Badge>
                {b.user_id === me.id && (
                  <>
                    <button
                      type="button"
                      className="button"
                      onClick={() => setEditing(b)}
                    >
                      <Pencil size={14} /> Sửa
                    </button>
                    <button
                      type="button"
                      className="button"
                      onClick={async () => {
                        await api(`/blogs/${b.id}`, "DELETE");
                        refresh();
                        toast("Đã xóa bài viết blog.");
                      }}
                    >
                      <Trash2 size={14} /> Xoá
                    </button>
                  </>
                )}
              </div>
            </div>
            <p className="readable">{b.content}</p>
          </article>
        ))}
      </State>

      {open && (
        <Dialog title="Đưa thêm một mục blog mới" onClose={() => setOpen(false)}>
          <Form
            label="Đăng bài viết"
            onSubmit={async (f) => {
              const rawTags = val(f, "tags")
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean);
              await api("/blogs", "POST", {
                title: val(f, "title"),
                content: val(f, "content"),
                tags: rawTags,
                visibility: val(f, "visibility"),
              });
              setOpen(false);
              refresh();
              toast("Đã đăng mục blog mới.");
            }}
          >
            <Field name="title" label="Tiêu đề mục" />
            <Field name="content" label="Nội dung bài viết" type="textarea" />
            <Field
              name="tags"
              label="Thẻ từ khóa (ngăn cách bằng dấu phẩy)"
              required={false}
            />
            <Field name="visibility" label="Phạm vi hiển thị">
              <select name="visibility" defaultValue="SITE">
                <option value="SITE">Bất kỳ ai trên hệ thống MITUNI</option>
                <option value="PRIVATE">Chỉ mình tôi</option>
              </select>
            </Field>
          </Form>
        </Dialog>
      )}
      {editing && (
        <Dialog title="Chỉnh sửa bài blog" onClose={() => setEditing(null)}>
          <Form
            label="Lưu chỉnh sửa"
            onSubmit={async (f) => {
              const rawTags = val(f, "tags")
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean);
              await api(`/blogs/${editing.id}`, "PATCH", {
                title: val(f, "title"),
                content: val(f, "content"),
                tags: rawTags,
                visibility: val(f, "visibility"),
              });
              setEditing(null);
              refresh();
              toast("Đã cập nhật bài blog.");
            }}
          >
            <Field name="title" label="Tiêu đề mục" value={editing.title} />
            <Field
              name="content"
              label="Nội dung bài viết"
              type="textarea"
              value={editing.content}
            />
            <Field
              name="tags"
              label="Thẻ từ khóa (ngăn cách bằng dấu phẩy)"
              value={(editing.tags || []).join(", ")}
              required={false}
            />
            <Field name="visibility" label="Phạm vi hiển thị">
              <select name="visibility" defaultValue={editing.visibility || "SITE"}>
                <option value="SITE">Bất kỳ ai trên hệ thống MITUNI</option>
                <option value="PRIVATE">Chỉ mình tôi</option>
              </select>
            </Field>
          </Form>
        </Dialog>
      )}
    </>
  );
}

export function BadgesPage() {
  const { data, loading, error } = useApi("/badges");
  return (
    <>
      <h1 style={{ marginBottom: 20, color: "var(--heading)" }}>
        Quản lí các huy hiệu
      </h1>
      <section className="panel">
        <h2>Huy hiệu đạt được tại MIT University</h2>
        <State loading={loading} error={error} empty={!(data || []).length}>
          <div className="remui-course-grid-3">
            {(data || []).map((b: Row) => (
              <article className="panel" key={b.id} style={{ marginBottom: 0 }}>
                <Sparkles size={28} style={{ color: "var(--gold)", marginBottom: 8 }} />
                <h3>{b.title}</h3>
                <p className="muted" style={{ fontSize: 13 }}>
                  {b.description}
                </p>
                <small style={{ display: "block", marginBottom: 8 }}>
                  Tiêu chí: {b.criteria}
                </small>
                <Badge tone="gold">{b.issuer}</Badge>
              </article>
            ))}
          </div>
        </State>
      </section>
    </>
  );
}

export function LearningPlansPage() {
  const { data, loading, error } = useApi("/learning-plans");
  const { refresh, toast } = useSession();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Kế hoạch học tập & Năng lực
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Theo dõi mục tiêu học tập cá nhân và chuẩn đầu ra (CLO) các học phần.
          </p>
        </div>
        <button
          type="button"
          className="button primary"
          onClick={() => setOpen(true)}
        >
          <Plus size={16} /> Tạo kế hoạch mới
        </button>
      </div>

      <section className="panel">
        <h2>Kế hoạch học tập của tôi</h2>
        <State
          loading={loading}
          error={error}
          empty={!(data?.plans || []).length}
        >
          <div className="table-scroll">
            <table className="remui-amber-table">
              <thead>
                <tr>
                  <th>Tên kế hoạch</th>
                  <th>Mô tả</th>
                  <th>Trạng thái</th>
                  <th>Các thao tác</th>
                </tr>
              </thead>
              <tbody>
                {(data?.plans || []).map((p: Row) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td>{p.description || "—"}</td>
                    <td>
                      <Badge
                        tone={
                          p.status === "COMPLETED"
                            ? "green"
                            : p.status === "ACTIVE"
                              ? "gold"
                              : "neutral"
                        }
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="actions" style={{ marginTop: 0 }}>
                        {p.status !== "COMPLETED" && (
                          <button
                            type="button"
                            className="button"
                            onClick={async () => {
                              await api(`/learning-plans/${p.id}`, "PATCH", {
                                status: "COMPLETED",
                              });
                              refresh();
                              toast("Đã đánh dấu hoàn thành kế hoạch.");
                            }}
                          >
                            Hoàn thành
                          </button>
                        )}
                        <button
                          type="button"
                          className="button"
                          onClick={async () => {
                            await api(`/learning-plans/${p.id}`, "DELETE");
                            refresh();
                            toast("Đã xóa kế hoạch.");
                          }}
                        >
                          Xoá
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </State>
      </section>

      <section className="panel">
        <h2>Năng lực / Chuẩn đầu ra (CLO) liên kết từ các học phần</h2>
        {(data?.competencies || []).length ? (
          (data.competencies || []).map((o: Row) => (
            <div className="outcome" key={o.id}>
              <Badge tone="wine">{o.code}</Badge>
              <div>
                <h3>
                  {o.course_name}: {o.description}
                </h3>
                <p>
                  PLO: {o.plo} · Ngưỡng đạt: {o.threshold}%
                </p>
                <Progress value={Number(o.attainment) || 0} />
              </div>
              <strong>
                {o.attainment === null
                  ? "Chưa đánh giá"
                  : `${Math.round(Number(o.attainment))}%`}
              </strong>
            </div>
          ))
        ) : (
          <Empty text="Chưa có chuẩn đầu ra nào liên kết" />
        )}
      </section>

      {open && (
        <Dialog title="Tạo kế hoạch học tập" onClose={() => setOpen(false)}>
          <Form
            label="Lưu kế hoạch"
            onSubmit={async (f) => {
              await api("/learning-plans", "POST", {
                name: val(f, "name"),
                description: val(f, "description"),
                status: val(f, "status"),
              });
              setOpen(false);
              refresh();
              toast("Đã tạo kế hoạch học tập.");
            }}
          >
            <Field name="name" label="Tên kế hoạch" />
            <Field
              name="description"
              label="Mô tả mục tiêu"
              type="textarea"
              required={false}
            />
            <Field name="status" label="Trạng thái">
              <select name="status" defaultValue="ACTIVE">
                <option value="ACTIVE">Đang thực hiện (ACTIVE)</option>
                <option value="DRAFT">Nháp (DRAFT)</option>
                <option value="COMPLETED">Hoàn thành (COMPLETED)</option>
              </select>
            </Field>
          </Form>
        </Dialog>
      )}
    </>
  );
}

export function DataPrivacyPage() {
  const sections = [
    ["Site", "Cấu hình hệ thống và nhật ký kiểm toán bảo mật."],
    ["Users", "Tài khoản, vai trò, phiên đăng nhập và tùy chọn cá nhân."],
    ["Các loại khóa học", "Cấu trúc Khoa, Bộ môn, Chương trình đào tạo, Học kỳ."],
    ["Các khóa học", "Học phần, học liệu, nhóm học tập và đánh giá khóa học."],
    ["Activity modules", "Bài tập, bài nộp, bài kiểm tra, thảo luận, điểm danh và sổ điểm."],
    ["Blocks", "Thư viện Học tập MIT, mốc thời gian, lịch cá nhân và mục truy cập gần đây."],
  ];
  return (
    <>
      <h1 style={{ marginBottom: 16, color: "var(--heading)" }}>
        Tóm tắt về thời gian lưu trữ dữ liệu
      </h1>
      <section className="panel">
        <div className="info" style={{ marginBottom: 18 }}>
          <Database size={19} />
          Dữ liệu học tập trên MITUNI LMS được lưu giữ phục vụ mục đích đào tạo
          và kiểm định học vụ theo quy định của nhà trường.
        </div>
        <div className="table-scroll">
          <table className="remui-amber-table">
            <thead>
              <tr>
                <th>Nhóm dữ liệu</th>
                <th>Phạm vi</th>
                <th>Thời hạn lưu giữ</th>
              </tr>
            </thead>
            <tbody>
              {sections.map(([title, desc]) => (
                <tr key={title}>
                  <td>
                    <strong>{title}</strong>
                  </td>
                  <td>{desc}</td>
                  <td>Không có thời hạn lưu giữ tự động xóa được xác định</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
