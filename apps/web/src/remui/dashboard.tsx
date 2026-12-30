"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckSquare,
  ListChecks,
  ClipboardCheck,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Search,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Plus,
  MoreVertical,
  Star,
  EyeOff,
  Eye,
  LayoutGrid,
  List,
  AlignLeft,
  Clock,
  FileText,
  X,
  ArrowLeft,
  Users,
  BookMarked,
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
} from "../lib";
import { TeacherQueue } from "../courses/workspace";

function firstName(full = "") {
  const parts = full.trim().split(/\s+/);
  return parts[parts.length - 1] || full;
}

export function RemuiDashboard({
  editMode,
  layout,
  onSaveLayout,
}: {
  editMode: boolean;
  layout: Row;
  onSaveLayout: (next: Row) => void;
}) {
  const { me, refresh, toast } = useSession();
  const courses = useApi("/courses");
  const tasks = useApi("/tasks");
  const calendar = useApi("/calendar");
  const library = useApi("/library-hub");
  const recentItems = useApi("/recent-items");

  const [rightDrawer, setRightDrawer] = useState(false);
  const [showAllRecent, setShowAllRecent] = useState(false);

  // Library Hub states
  const [tradTab, setTradTab] = useState<"borrowing" | "history">("borrowing");
  const [digTab, setDigTab] = useState<"recent" | "saved">("saved");
  const [activeCourseIdx, setActiveCourseIdx] = useState(0);

  // Timeline states
  const [tlRange, setTlRange] = useState("7d");
  const [tlSort, setTlSort] = useState<"date" | "course">("date");
  const [tlQuery, setTlQuery] = useState("");

  // Calendar block states
  const [calCursor, setCalCursor] = useState(new Date());
  const [calCourse, setCalCourse] = useState("all");
  const [newEventOpen, setNewEventOpen] = useState(false);

  const list = courses.data || [];
  const visibleList = list.filter((c: Row) => !c.hidden);
  const pendingTasks = (tasks.data || []).filter((t: Row) => !t.submitted_at);
  const completedCourses = list.filter(
    (c: Row) => Number(c.items) > 0 && Number(c.completed) >= Number(c.items),
  ).length;
  const completedActivities = list.reduce(
    (sum: number, c: Row) => sum + Number(c.completed || 0),
    0,
  );
  const teaching = me.permissions?.includes("assignment.grade");

  // Filtered timeline items
  const timelineItems = useMemo(() => {
    const now = Date.now();
    const limitDays: Record<string, number> = {
      "7d": 7,
      "30d": 30,
      "90d": 90,
      "180d": 180,
    };
    return pendingTasks
      .filter((t: Row) => {
        const due = new Date(t.due_at).getTime();
        if (tlRange === "overdue") return due < now;
        if (tlRange !== "all" && limitDays[tlRange]) {
          return due >= now - 86400000 && due <= now + limitDays[tlRange] * 86400000;
        }
        return true;
      })
      .filter((t: Row) =>
        `${t.title} ${t.course}`.toLowerCase().includes(tlQuery.toLowerCase()),
      )
      .sort((a: Row, b: Row) =>
        tlSort === "course"
          ? String(a.course).localeCompare(String(b.course))
          : new Date(a.due_at).getTime() - new Date(b.due_at).getTime(),
      );
  }, [pendingTasks, tlRange, tlSort, tlQuery]);

  // Calendar grid computation
  const calFirst = new Date(calCursor.getFullYear(), calCursor.getMonth(), 1);
  const calDays = Array.from(
    { length: 42 },
    (_, i) =>
      new Date(
        calCursor.getFullYear(),
        calCursor.getMonth(),
        1 - ((calFirst.getDay() + 6) % 7) + i,
      ),
  );
  const dayKey = (v: any) => localDate(new Date(v)).slice(0, 10);
  const calEvents = (calendar.data || []).filter(
    (e: Row) => calCourse === "all" || e.section_id === calCourse,
  );

  const libCourses = library.data?.courses || [];
  const activeLibCourse = libCourses[activeCourseIdx] || libCourses[0];

  return (
    <>
      <h1 className="remui-welcome-heading">
        Chào mừng quay trở lại, {firstName(me.name)}! 👋
      </h1>

      {editMode && (
        <div className="panel" style={{ borderColor: "var(--gold)", background: "var(--cream)" }}>
          <div className="section-head" style={{ marginBottom: 10 }}>
            <strong>Tùy biến khối trên Bảng Điều khiển (Edit Mode)</strong>
            <Badge tone="gold">Đang bật chỉnh sửa</Badge>
          </div>
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            {[
              ["hideLibrary", "Hiện Thư viện Học tập MIT"],
              ["hideTimeline", "Hiện Mốc thời gian"],
              ["hideCalendar", "Hiện Lịch tháng"],
            ].map(([key, label]) => (
              <label className="check" key={key}>
                <input
                  type="checkbox"
                  checked={!layout?.[key]}
                  onChange={(e) =>
                    onSaveLayout({ ...layout, [key]: !e.target.checked })
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 2×2 KPI Card — matching final_step_38.png */}
      <section className="remui-kpi-card" aria-label="Thống kê học tập">
        <div className="remui-kpi-item">
          <span className="remui-kpi-icon">
            <ClipboardCheck size={26} />
          </span>
          <div>
            <strong>{list.length}</strong>
            <span>{teaching ? "Khóa học phụ trách" : "Khóa học đã ghi danh"}</span>
          </div>
        </div>
        <div className="remui-kpi-item">
          <span className="remui-kpi-icon">
            <CheckSquare size={26} />
          </span>
          <div>
            <strong>{completedCourses}</strong>
            <span>Khóa học đã hoàn thành</span>
          </div>
        </div>
        <div className="remui-kpi-item">
          <span className="remui-kpi-icon">
            <BookMarked size={26} />
          </span>
          <div>
            <strong>{completedActivities}</strong>
            <span>Các hoạt động đã hoàn thành</span>
          </div>
        </div>
        <div className="remui-kpi-item">
          <span className="remui-kpi-icon">
            <ListChecks size={26} />
          </span>
          <div>
            <strong>{pendingTasks.length}</strong>
            <span>Các hoạt động cần thực hiện</span>
          </div>
        </div>
      </section>

      {teaching && <TeacherQueue compact />}

      {/* Quick Enrolled Courses Strip (ensures direct links on Dashboard + E2E compatibility) */}
      <section style={{ marginBottom: 30 }}>
        <div className="section-head">
          <h2 className="remui-block-title" style={{ margin: 0 }}>
            {teaching ? "Lớp học phần đang giảng dạy" : "Các khoá học đang học"}
          </h2>
          <Link href="/courses">
            Xem tất cả <ChevronRight size={16} />
          </Link>
        </div>
        <State loading={courses.loading} error={courses.error} empty={!visibleList.length}>
          <div className="remui-course-grid-3">
            {visibleList.slice(0, 6).map((c: Row, idx: number) => (
              <RemuiCourseCard key={c.id} course={c} idx={idx} compact />
            ))}
          </div>
        </State>
      </section>

      {/* Custom Block: Thư viện Học tập MIT (block_mit_library_hub) */}
      {!layout?.hideLibrary && (
        <section style={{ marginBottom: 32 }}>
          <h2 className="remui-block-title">Thư viện Học tập MIT</h2>
          <div className="mit-library-hub">
            <div className="mit-lib-header">
              <h3>Thư viện Học tập MIT</h3>
              <p>
                Tài liệu truyền thống, Tài liệu số và Học liệu gợi ý theo lớp
                học phần của bạn
              </p>
            </div>

            <div className="mit-lib-quicklinks">
              {(library.data?.links || []).map((lnk: Row) => (
                <a
                  key={lnk.key}
                  href={lnk.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mit-lib-pill"
                >
                  {lnk.label} <ExternalLink size={13} />
                </a>
              ))}
            </div>

            {/* 3 Personal Mini-Cards */}
            <div className="mit-lib-cards">
              <div className="mit-lib-mini">
                <div className="mit-lib-mini-head">
                  <strong>Tài liệu truyền thống của tôi</strong>
                  <Badge tone="gold">0</Badge>
                </div>
                <div className="mit-lib-tabs">
                  <button
                    type="button"
                    className={tradTab === "borrowing" ? "active" : ""}
                    onClick={() => setTradTab("borrowing")}
                  >
                    Đang mượn (0)
                  </button>
                  <button
                    type="button"
                    className={tradTab === "history" ? "active" : ""}
                    onClick={() => setTradTab("history")}
                  >
                    Lịch sử đã mượn (0)
                  </button>
                </div>
                <p className="muted" style={{ fontSize: 12, margin: 0 }}>
                  Chưa kết nối tài khoản thư viện truyền thống (Koha) trong môi
                  trường cục bộ.
                </p>
                <a
                  href="https://koha.mit.vn/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                  style={{ marginTop: "auto" }}
                >
                  Tra cứu Tài liệu truyền thống →
                </a>
              </div>

              <div className="mit-lib-mini">
                <div className="mit-lib-mini-head">
                  <strong>Tài liệu số của tôi</strong>
                  <Badge tone="gold">{(library.data?.saved || []).length}</Badge>
                </div>
                <div className="mit-lib-tabs">
                  <button
                    type="button"
                    className={digTab === "saved" ? "active" : ""}
                    onClick={() => setDigTab("saved")}
                  >
                    Kệ sách đã lưu ({(library.data?.saved || []).length})
                  </button>
                  <button
                    type="button"
                    className={digTab === "recent" ? "active" : ""}
                    onClick={() => setDigTab("recent")}
                  >
                    Đã đọc gần đây ({(library.data?.recent_digital || []).length})
                  </button>
                </div>
                {(digTab === "saved"
                  ? library.data?.saved || []
                  : library.data?.recent_digital || []
                ).length ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {(digTab === "saved"
                      ? library.data?.saved || []
                      : library.data?.recent_digital || []
                    )
                      .slice(0, 3)
                      .map((item: Row) => (
                        <div
                          key={item.item_key}
                          style={{
                            fontSize: 12,
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 6,
                            alignItems: "center",
                          }}
                        >
                          <span style={{ fontWeight: 600 }}>{item.title}</span>
                          <button
                            type="button"
                            className="remui-icon-btn"
                            style={{ width: 24, height: 24 }}
                            title="Bỏ lưu"
                            onClick={async () => {
                              await api(
                                `/library-hub/save/${encodeURIComponent(item.item_key)}`,
                                "DELETE",
                              );
                              refresh();
                            }}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="muted" style={{ fontSize: 12, margin: 0 }}>
                    Bấm biểu tượng lưu ở mục gợi ý bên dưới để thêm vào kệ sách
                    của bạn.
                  </p>
                )}
              </div>

              <div className="mit-lib-mini">
                <div className="mit-lib-mini-head">
                  <strong>Lịch đặt phòng đọc</strong>
                  <Badge tone="gold">0</Badge>
                </div>
                <p className="muted" style={{ fontSize: 12, margin: 0 }}>
                  Chưa có lịch đặt phòng đọc sắp tới.
                </p>
                <a
                  href="https://thuvien.mit.vn/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                  style={{ marginTop: "auto" }}
                >
                  Đặt phòng đọc →
                </a>
              </div>
            </div>

            {/* Recommendations by enrolled course */}
            {libCourses.length > 0 && (
              <div>
                <div className="section-head" style={{ marginBottom: 10 }}>
                  <strong style={{ fontSize: 15, color: "var(--heading)" }}>
                    Gợi ý học liệu theo lớp học phần đang học ({libCourses.length})
                  </strong>
                  <div className="actions" style={{ marginTop: 0 }}>
                    <button
                      type="button"
                      className="remui-icon-btn"
                      aria-label="Môn trước"
                      disabled={activeCourseIdx <= 0}
                      onClick={() => setActiveCourseIdx((i) => Math.max(0, i - 1))}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="remui-icon-btn"
                      aria-label="Môn tiếp"
                      disabled={activeCourseIdx >= libCourses.length - 1}
                      onClick={() =>
                        setActiveCourseIdx((i) => Math.min(libCourses.length - 1, i + 1))
                      }
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <div className="mit-lib-course-tabs">
                  {libCourses.map((c: Row, idx: number) => (
                    <button
                      type="button"
                      key={c.id}
                      className={`mit-lib-course-tab ${idx === activeCourseIdx ? "active" : ""}`}
                      onClick={() => setActiveCourseIdx(idx)}
                    >
                      <strong>{c.name}</strong>
                      <small>
                        {c.faculty_name} · {c.term} ({c.academic_year})
                      </small>
                      <small style={{ color: "var(--brand)" }}>
                        Còn {c.days_left} ngày · [{c.code}]
                      </small>
                    </button>
                  ))}
                </div>

                {activeLibCourse && (
                  <>
                    <div className="mit-lib-oer-grid">
                      {(activeLibCourse.recommendations || []).map((rec: Row) => (
                        <article className="mit-lib-oer-card" key={rec.key}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                            <Badge tone="gold">{rec.type}</Badge>
                            <button
                              type="button"
                              className="remui-icon-btn"
                              style={{ width: 28, height: 28 }}
                              title={rec.saved ? "Đã lưu vào kệ sách" : "Lưu vào kệ sách"}
                              onClick={async () => {
                                try {
                                  if (rec.saved) {
                                    await api(
                                      `/library-hub/save/${encodeURIComponent(rec.key)}`,
                                      "DELETE",
                                    );
                                    toast("Đã bỏ khỏi kệ sách.");
                                  } else {
                                    await api("/library-hub/save", "POST", {
                                      item_key: rec.key,
                                      title: rec.title,
                                      category: rec.type,
                                      course_code: activeLibCourse.code,
                                      url: rec.url,
                                    });
                                    toast("Đã lưu tài liệu vào kệ sách số.");
                                  }
                                  refresh();
                                } catch (e: any) {
                                  toast(e.message);
                                }
                              }}
                            >
                              {rec.saved ? (
                                <BookmarkCheck size={16} className="wine-text" />
                              ) : (
                                <Bookmark size={16} />
                              )}
                            </button>
                          </div>
                          <h4>{rec.title}</h4>
                          <small>
                            {rec.author} · {rec.year}
                          </small>
                          <p>{rec.summary}</p>
                          <div className="actions" style={{ marginTop: "auto" }}>
                            <Link
                              href={`/courses/${activeLibCourse.id}`}
                              className="text-link"
                            >
                              Vào lớp học phần →
                            </Link>
                          </div>
                        </article>
                      ))}
                    </div>
                    <div style={{ marginTop: 12, textAlign: "right" }}>
                      <a
                        href={`https://dspace.mit.vn/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link"
                      >
                        Xem thêm tài liệu môn này trên DSpace →
                      </a>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Block: Mốc thời gian (block_timeline) */}
      {!layout?.hideTimeline && (
        <section className="panel" style={{ marginBottom: 30 }}>
          <h2 className="remui-block-title">Mốc thời gian</h2>
          <div className="remui-controls-bar">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <select
                aria-label="Lọc theo thời gian"
                value={tlRange}
                onChange={(e) => setTlRange(e.target.value)}
                style={{ width: "auto", minWidth: 165 }}
              >
                <option value="all">Tất cả</option>
                <option value="overdue">Quá hạn</option>
                <option value="7d">7 ngày tiếp theo</option>
                <option value="30d">30 ngày tiếp theo</option>
                <option value="90d">3 tháng tiếp theo</option>
                <option value="180d">6 tháng tiếp theo</option>
              </select>
              <select
                aria-label="Sắp xếp mốc thời gian"
                value={tlSort}
                onChange={(e) => setTlSort(e.target.value as any)}
                style={{ width: "auto", minWidth: 185 }}
              >
                <option value="date">Sắp xếp theo ngày</option>
                <option value="course">Sắp xếp theo khóa học</option>
              </select>
            </div>
            <label className="search-field">
              <Search size={16} />
              <input
                aria-label="Tìm kiếm theo loại hoạt động hoặc tên"
                placeholder="Tìm kiếm theo loại hoạt động hoặc tên"
                value={tlQuery}
                onChange={(e) => setTlQuery(e.target.value)}
              />
            </label>
          </div>

          {timelineItems.length ? (
            <div>
              {timelineItems.map((a: Row) => (
                <Link
                  key={a.id}
                  href={`/courses/${a.section_id}?tab=assignments`}
                  className="deadline-row"
                >
                  <span className="date-block">
                    <strong>{new Date(a.due_at).getDate()}</strong>
                    <small>TH {new Date(a.due_at).getMonth() + 1}</small>
                  </span>
                  <span>
                    <strong>{a.title}</strong>
                    <small>{a.course}</small>
                  </span>
                  <Badge
                    tone={new Date(a.due_at) < new Date() ? "wine" : "gold"}
                  >
                    {new Date(a.due_at) < new Date() ? "Quá hạn" : date(a.due_at, true)}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              text="Không có hoạt động nào trong khoảng thời gian này"
              detail="Thử chuyển bộ lọc sang 'Tất cả' để xem đầy đủ công việc."
            />
          )}
        </section>
      )}

      {/* Block: Lịch (block_calendar_month) */}
      {!layout?.hideCalendar && (
        <section className="panel">
          <div className="remui-controls-bar">
            <h2 className="remui-block-title" style={{ margin: 0 }}>
              Lịch
            </h2>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <select
                aria-label="Lọc lịch theo khóa học"
                value={calCourse}
                onChange={(e) => setCalCourse(e.target.value)}
                style={{ width: "auto", minWidth: 210 }}
              >
                <option value="all">Tất cả các khoá học</option>
                {list.map((c: Row) => (
                  <option key={c.id} value={c.id}>
                    [{c.code}] {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="button primary"
                onClick={() => setNewEventOpen(true)}
              >
                <Plus size={16} /> Sự kiện mới
              </button>
            </div>
          </div>

          <div className="section-head" style={{ justifyContent: "center", gap: 18 }}>
            <button
              type="button"
              className="button"
              onClick={() =>
                setCalCursor(
                  new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1),
                )
              }
            >
              <ChevronLeft size={16} /> Tháng trước
            </button>
            <strong className="remui-serif" style={{ fontSize: 16, color: "var(--heading)" }}>
              Tháng {calCursor.getMonth() + 1} {calCursor.getFullYear()}
            </strong>
            <button
              type="button"
              className="button"
              onClick={() =>
                setCalCursor(
                  new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1),
                )
              }
            >
              Tháng tới <ChevronRight size={16} />
            </button>
          </div>

          <div className="remui-calendar-weekdays">
            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => (
              <strong key={d}>{d}</strong>
            ))}
          </div>
          <div className="remui-cal-grid">
            {calDays.map((d) => {
              const items = calEvents.filter(
                (e: Row) => dayKey(e.starts_at) === dayKey(d),
              );
              return (
                <div
                  key={d.toISOString()}
                  className={`remui-cal-cell ${d.getMonth() !== calCursor.getMonth() ? "other" : ""} ${dayKey(d) === dayKey(new Date()) ? "today" : ""}`}
                >
                  <span className="remui-cal-day">{d.getDate()}</span>
                  {items.slice(0, 2).map((e: Row) => (
                    <Link
                      key={e.id}
                      href={
                        e.section_id
                          ? `/courses/${e.section_id}?tab=${e.kind === "ASSIGNMENT" ? "assignments" : "overview"}`
                          : "/calendar"
                      }
                      className={`calendar-event ${e.kind === "ASSIGNMENT" ? "gold" : ""}`}
                      title={e.title}
                    >
                      {time(e.starts_at)} {e.title}
                    </Link>
                  ))}
                  {items.length > 2 && <small>+{items.length - 2} nữa</small>}
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              marginTop: 14,
              flexWrap: "wrap",
            }}
          >
            <Link href="/calendar" className="text-link">
              Xem tất cả lịch →
            </Link>
            <Link href="/calendar?tab=subscriptions" className="text-link">
              Quản lí theo dõi
            </Link>
          </div>
        </section>
      )}

      {/* Right Edge Maroon Drawer Tab -> Recently Accessed Items */}
      <button
        type="button"
        className="remui-drawer-tab right"
        aria-label="Mở ngăn kéo tài liệu truy cập gần đây"
        title="Mở ngăn kéo tài liệu"
        onClick={() => setRightDrawer(true)}
      >
        <ArrowLeft size={18} />
      </button>

      {rightDrawer && (
        <>
          <button
            type="button"
            className="remui-backdrop"
            aria-label="Đóng ngăn kéo tài liệu"
            onClick={() => setRightDrawer(false)}
          />
          <aside className="remui-drawer right" aria-label="Tài liệu truy cập gần đây">
            <div className="remui-drawer-head">
              <h3>Recently accessed items</h3>
              <button
                type="button"
                className="remui-icon-btn"
                aria-label="Đóng khối"
                onClick={() => setRightDrawer(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="remui-drawer-body">
              <State
                loading={recentItems.loading}
                error={recentItems.error}
                empty={!(recentItems.data || []).length}
              >
                {(recentItems.data || [])
                  .slice(0, showAllRecent ? 20 : 6)
                  .map((it: Row) => (
                    <Link
                      key={`${it.resource_type}-${it.resource_id}`}
                      href={it.href || `/courses/${it.section_id}`}
                      className="remui-popover-row"
                      onClick={() => setRightDrawer(false)}
                    >
                      <FileText size={18} className="wine-text" />
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: 13 }}>
                          {it.title}
                        </strong>
                        <small>
                          {it.course_name} [{it.course_code}]
                        </small>
                      </div>
                    </Link>
                  ))}
                {(recentItems.data || []).length > 6 && (
                  <button
                    type="button"
                    className="button"
                    style={{ width: "100%", marginTop: 12 }}
                    onClick={() => setShowAllRecent((v) => !v)}
                  >
                    {showAllRecent ? "Thu gọn" : "Hiển thị thêm mục"}
                  </button>
                )}
              </State>
            </div>
          </aside>
        </>
      )}

      {newEventOpen && (
        <Dialog title="Sự kiện mới" onClose={() => setNewEventOpen(false)}>
          <Form
            label="Lưu sự kiện"
            onSubmit={async (f) => {
              await api("/calendar", "POST", {
                title: val(f, "title"),
                starts_at: iso(f.get("starts_at")),
                ends_at: iso(f.get("ends_at")),
                location: val(f, "location"),
                description: val(f, "description"),
                scope: "USER",
              });
              setNewEventOpen(false);
              refresh();
              toast("Đã thêm sự kiện mới vào lịch.");
            }}
          >
            <Field name="title" label="Tiêu đề sự kiện" />
            <Field
              name="starts_at"
              label="Bắt đầu (giờ Việt Nam)"
              type="datetime-local"
            />
            <Field
              name="ends_at"
              label="Kết thúc (giờ Việt Nam)"
              type="datetime-local"
            />
            <Field name="location" label="Địa chỉ" required={false} />
            <Field
              name="description"
              label="Mô tả"
              type="textarea"
              rows={3}
              required={false}
            />
          </Form>
        </Dialog>
      )}
    </>
  );
}

/* =========================================================
   REUSABLE REMUI COURSE CARD (with Star / Hide '...' menu)
   ========================================================= */
export function RemuiCourseCard({
  course: c,
  idx = 0,
  view = "card",
  compact = false,
}: {
  course: Row;
  idx?: number;
  view?: "card" | "list" | "summary";
  compact?: boolean;
}) {
  const { me, refresh, toast } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const teaching = me.permissions?.includes("assignment.grade");
  const pct = Number(c.items)
    ? Math.round((Number(c.completed) / Number(c.items)) * 100)
    : 0;

  async function togglePref(patch: { starred?: boolean; hidden?: boolean }) {
    try {
      await api(`/courses/${c.id}/prefs`, "PATCH", patch);
      setMenuOpen(false);
      refresh();
      toast("Đã cập nhật tùy chọn khóa học.");
    } catch (e: any) {
      toast(e.message);
    }
  }

  return (
    <article
      className={`remui-course-card ${view === "list" ? "list-row" : ""}`}
    >
      <div
        className={`remui-card-thumb ${c.image ? "" : `geo-${idx % 3}`}`}
        style={c.image ? { backgroundImage: `url(${c.image})` } : undefined}
      >
        <span className="remui-card-term-pill">
          {c.term} ({c.academic_year})
        </span>
        {c.starred && (
          <span
            className="remui-card-level-pill"
            style={{ color: "#b8800e" }}
            title="Đã gắn sao"
          >
            ★ Gắn sao
          </span>
        )}
        <button
          type="button"
          className="remui-card-menu-btn"
          aria-label={`Tùy chọn cho ${c.name}`}
          onClick={(e) => {
            e.preventDefault();
            setMenuOpen((v) => !v);
          }}
        >
          <MoreVertical size={16} />
        </button>

        {menuOpen && (
          <div
            className="remui-dropdown"
            style={{ top: 44, right: 10, minWidth: 210 }}
          >
            <button
              type="button"
              className="remui-menu-item"
              onClick={() => togglePref({ starred: !c.starred })}
            >
              <Star size={15} />
              {c.starred ? "Bỏ đánh dấu sao" : "Đánh dấu sao khóa học này"}
            </button>
            <button
              type="button"
              className="remui-menu-item"
              onClick={() => togglePref({ hidden: !c.hidden })}
            >
              {c.hidden ? <Eye size={15} /> : <EyeOff size={15} />}
              {c.hidden ? "Khôi phục chế độ xem" : "Xóa khỏi chế độ xem"}
            </button>
          </div>
        )}
      </div>

      <div className="remui-card-body">
        <small>
          {c.code} · {c.section}
        </small>
        <h3>
          <Link href={`/courses/${c.id}`}>
            {c.name} [{c.code}]
          </Link>
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
          <span className="mini-avatar">{initials(c.lecturer)}</span>
          <span className="muted">{c.lecturer || "Chưa phân công"}</span>
        </div>

        {view === "summary" && c.description && (
          <p className="muted" style={{ fontSize: 12, margin: "4px 0" }}>
            {c.description}
          </p>
        )}

        {!compact && !teaching && (
          <div style={{ marginTop: 4 }}>
            <div className="progress-label">
              <span>Tiến độ hoàn thành</span>
              <strong>{pct}%</strong>
            </div>
            <Progress value={pct} />
          </div>
        )}

        <div className="remui-card-footer">
          <span className="muted">
            {teaching
              ? `${c.items} hoạt động · ${c.pending} bài mở`
              : `${pct}% hoàn thành`}
          </span>
          <Link href={`/courses/${c.id}`} className="text-link">
            Xem khóa học <ChevronRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}

/* =========================================================
   MY COURSES (/courses — block_myoverview parity)
   ========================================================= */
export function RemuiCoursesPage() {
  const { data, loading, error } = useApi("/courses");
  const [filter, setFilter] = useState<
    "all" | "inprogress" | "future" | "past" | "starred" | "hidden"
  >("all");
  const [sort, setSort] = useState<"name" | "recent">("name");
  const [view, setView] = useState<"card" | "list" | "summary">("card");
  const [q, setQ] = useState("");

  const courses = useMemo(() => {
    const now = Date.now();
    return (data || [])
      .filter((c: Row) => {
        if (filter === "hidden") return !!c.hidden;
        if (c.hidden) return false;
        if (filter === "starred") return !!c.starred;
        const start = c.starts_at ? new Date(c.starts_at).getTime() : 0;
        const end = c.ends_at ? new Date(c.ends_at).getTime() : Infinity;
        if (filter === "inprogress") return start <= now && end >= now;
        if (filter === "future") return start > now;
        if (filter === "past") return end < now;
        return true;
      })
      .filter((c: Row) =>
        `${c.name} ${c.code} ${c.section}`
          .toLowerCase()
          .includes(q.toLowerCase()),
      )
      .sort((a: Row, b: Row) =>
        sort === "recent"
          ? String(b.last_accessed_at || "").localeCompare(
              String(a.last_accessed_at || ""),
            )
          : String(a.name).localeCompare(String(b.name), "vi"),
      );
  }, [data, filter, sort, q]);

  return (
    <>
      <div className="section-head" style={{ marginBottom: 22 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Các khoá học của tôi
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Tổng quan về khóa học đang ghi danh và lịch sử học tập.
          </p>
        </div>
        <Link href="/catalog" className="button">
          Tất cả các khoá học →
        </Link>
      </div>

      <section className="panel">
        <div className="remui-controls-bar">
          <div className="tab-pills">
            {(
              [
                ["all", "Tất cả"],
                ["inprogress", "Đang diễn tiến"],
                ["future", "Sắp diễn ra"],
                ["past", "Đã diễn ra"],
                ["starred", "Đã gắn sao"],
                ["hidden", "Đã bị xóa khỏi chế độ xem"],
              ] as const
            ).map(([key, label]) => (
              <button
                type="button"
                key={key}
                className={filter === key ? "active" : ""}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="remui-controls-bar">
          <label className="search-field">
            <Search size={16} />
            <input
              aria-label="Tìm kiếm khóa học"
              placeholder="Tìm kiếm tên hoặc mã học phần…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <select
              aria-label="Sắp xếp khóa học"
              value={sort}
              onChange={(e) => setSort(e.target.value as any)}
              style={{ width: "auto", minWidth: 215 }}
            >
              <option value="name">Sắp xếp theo tên khóa học</option>
              <option value="recent">Sắp xếp theo lần truy cập cuối cùng</option>
            </select>

            <div className="actions" style={{ marginTop: 0 }}>
              <button
                type="button"
                className={`button ${view === "card" ? "primary" : ""}`}
                title="Chế độ xem thẻ"
                aria-label="Chế độ xem thẻ"
                onClick={() => setView("card")}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`button ${view === "list" ? "primary" : ""}`}
                title="Chế độ xem danh sách"
                aria-label="Chế độ xem danh sách"
                onClick={() => setView("list")}
              >
                <List size={16} />
              </button>
              <button
                type="button"
                className={`button ${view === "summary" ? "primary" : ""}`}
                title="Chế độ xem tóm tắt"
                aria-label="Chế độ xem tóm tắt"
                onClick={() => setView("summary")}
              >
                <AlignLeft size={16} />
              </button>
            </div>
          </div>
        </div>

        <State loading={loading} error={error} empty={!courses.length}>
          <div
            className={
              view === "card" ? "remui-course-grid-3" : "remui-course-list"
            }
          >
            {courses.map((c: Row, idx: number) => (
              <RemuiCourseCard key={c.id} course={c} idx={idx} view={view} />
            ))}
          </div>
        </State>
      </section>
    </>
  );
}

/* =========================================================
   SITE HOME (/home — mirrors https://hoctapso.mit.vn/?redirect=0)
   ========================================================= */
export function SiteHomePage() {
  const { data, loading, error } = useApi("/courses");
  const [q, setQ] = useState("");

  const list = (data || []).filter((c: Row) =>
    `${c.name} ${c.code} ${c.description || ""}`
      .toLowerCase()
      .includes(q.toLowerCase()),
  );

  return (
    <>
      <section
        className="remui-course-hero"
        style={{
          backgroundImage: `url(/assets/campus-banner.jpg)`,
          minHeight: 220,
          alignItems: "center",
          textAlign: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ position: "relative", zIndex: 1, maxWidth: 640, width: "100%" }}>
          <h1>Đại học Công nghệ Miền Đông</h1>
          <p style={{ color: "#f2e8e8", marginBottom: 16 }}>
            Cổng học tập số MIT University — Tìm kiếm nhanh học phần của bạn
          </p>
          <div
            className="search-field"
            style={{ background: "#fff", color: "#2b3240", maxWidth: 520, margin: "0 auto" }}
          >
            <Search size={18} />
            <input
              aria-label="Tìm kiếm khoá học"
              placeholder="Tìm kiếm khoá học…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section style={{ marginTop: 28 }}>
        <div className="section-head">
          <h2 className="remui-block-title" style={{ margin: 0 }}>
            Các khoá học của tôi
          </h2>
          <Link href="/catalog" className="button">
            Tất cả các khoá học →
          </Link>
        </div>

        <State loading={loading} error={error} empty={!list.length}>
          <div className="remui-course-list">
            {list.map((c: Row, idx: number) => (
              <article key={c.id} className="remui-course-card list-row">
                <div
                  className={`remui-card-thumb ${c.image ? "" : `geo-${idx % 3}`}`}
                  style={
                    c.image ? { backgroundImage: `url(${c.image})` } : undefined
                  }
                >
                  <span className="remui-card-term-pill">
                    {c.term} ({c.academic_year})
                  </span>
                </div>
                <div className="remui-card-body">
                  <h3>
                    <Link href={`/courses/${c.id}`}>
                      {c.name} [{c.code}]
                    </Link>
                  </h3>
                  {c.description && (
                    <p className="muted" style={{ fontSize: 13, margin: "2px 0" }}>
                      {c.description}
                    </p>
                  )}
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12 }}>
                    <span>
                      <strong>Giáo viên:</strong> {c.lecturer || "Chưa phân công"}
                    </span>
                    <Badge tone="green">Skill Level: Beginner</Badge>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </State>
      </section>
    </>
  );
}

/* =========================================================
   ALL COURSES CATALOG (/catalog — mirrors /course/index.php)
   ========================================================= */
export function CourseCatalogPage() {
  const [q, setQ] = useState("");
  const [faculty, setFaculty] = useState("");
  const [level, setLevel] = useState("");
  const [lang, setLang] = useState("");
  const [sort, setSort] = useState("name");
  const [view, setView] = useState<"card" | "list" | "summary">("card");
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<Row | null>(null);

  const query = `/catalog?page=${page}&limit=12&q=${encodeURIComponent(q)}&faculty_id=${encodeURIComponent(faculty)}&level=${encodeURIComponent(level)}&language=${encodeURIComponent(lang)}&sort=${sort}`;
  const { data, loading, error } = useApi(query);

  const items = data?.items || [];
  const total = data?.total || 0;
  const faculties = data?.faculties || [];
  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <>
      <div className="section-head" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: "0 0 4px", color: "var(--heading)" }}>
            Danh mục khoá học
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Hiển thị {total} lớp học phần trong hệ thống MIT University.
          </p>
        </div>
        <Link href="/courses" className="button">
          Về khoá học của tôi
        </Link>
      </div>

      <section className="panel">
        <div className="remui-controls-bar">
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", flex: 1 }}>
            <select
              aria-label="Lọc theo khoa / danh mục"
              value={faculty}
              onChange={(e) => {
                setFaculty(e.target.value);
                setPage(1);
              }}
              style={{ width: "auto", minWidth: 210 }}
            >
              <option value="">Tất cả các mục (Khoa)</option>
              {faculties.map((f: Row) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>

            <label className="search-field" style={{ flex: 1, minWidth: 220 }}>
              <Search size={16} />
              <input
                placeholder="Tìm kiếm khoá học…"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <select
              aria-label="Lọc theo trình độ"
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(1);
              }}
              style={{ width: "auto" }}
            >
              <option value="">Tất cả trình độ</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <select
              aria-label="Lọc theo ngôn ngữ"
              value={lang}
              onChange={(e) => {
                setLang(e.target.value);
                setPage(1);
              }}
              style={{ width: "auto" }}
            >
              <option value="">Tất cả ngôn ngữ</option>
              <option value="vi">Tiếng Việt (vi)</option>
              <option value="en">English (en)</option>
            </select>
            <select
              aria-label="Sắp xếp danh mục"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              style={{ width: "auto" }}
            >
              <option value="name">Mặc định (Tên A–Z)</option>
              <option value="enrolled">Nhiều sinh viên nhất</option>
              <option value="lessons">Nhiều bài học nhất</option>
            </select>
            <button
              type="button"
              className={`button ${view === "card" ? "primary" : ""}`}
              aria-label="Dạng lưới"
              onClick={() => setView("card")}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              className={`button ${view === "list" ? "primary" : ""}`}
              aria-label="Dạng danh sách"
              onClick={() => setView("list")}
            >
              <List size={15} />
            </button>
            <button
              type="button"
              className={`button ${view === "summary" ? "primary" : ""}`}
              aria-label="Dạng tóm tắt"
              onClick={() => setView("summary")}
            >
              <AlignLeft size={15} />
            </button>
          </div>
        </div>

        <State loading={loading} error={error} empty={!items.length}>
          <div
            className={
              view === "card" ? "remui-course-grid-3" : "remui-course-list"
            }
          >
            {items.map((c: Row, idx: number) => (
              <article
                key={c.id}
                className={`remui-course-card ${view === "list" ? "list-row" : ""}`}
              >
                <div
                  className={`remui-card-thumb ${c.image ? "" : `geo-${idx % 3}`}`}
                  style={
                    c.image ? { backgroundImage: `url(${c.image})` } : undefined
                  }
                >
                  <span className="remui-card-level-pill">{c.skill_level}</span>
                  <span className="remui-card-term-pill">
                    {c.term} ({c.academic_year})
                  </span>
                </div>
                <div className="remui-card-body">
                  <small>
                    {c.faculty_name} · {c.code}
                  </small>
                  <h3>{c.name}</h3>
                  <small>{c.lecturer || "Chưa phân công"}</small>
                  {view !== "list" && c.description && (
                    <p className="muted" style={{ fontSize: 12, margin: "2px 0" }}>
                      {c.description.slice(0, 120)}
                      {c.description.length > 120 ? "…" : ""}
                    </p>
                  )}
                  <div
                    style={{
                      display: "flex",
                      gap: 12,
                      flexWrap: "wrap",
                      fontSize: 12,
                      color: "var(--muted)",
                    }}
                  >
                    <span>
                      <BookOpen size={13} /> {c.lessons_count} bài học
                    </span>
                    <span>
                      <Users size={13} /> {c.enrolled_count} sinh viên
                    </span>
                    <span>
                      <Clock size={13} /> {c.credits} TC
                    </span>
                  </div>
                  <div className="remui-card-footer">
                    <Badge tone={c.enrolled ? "green" : "neutral"}>
                      {c.enrolled ? "Đã ghi danh" : "Chưa ghi danh"}
                    </Badge>
                    {c.enrolled ? (
                      <Link href={`/courses/${c.id}`} className="button primary">
                        Xem khóa học
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="button"
                        onClick={() => setPreview(c)}
                      >
                        Thông tin
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </State>

        {totalPages > 1 && (
          <div className="pager" style={{ marginTop: 20 }}>
            <button
              type="button"
              className="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Trang trước
            </button>
            <span>
              Trang {page} / {totalPages}
            </span>
            <button
              type="button"
              className="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Trang tiếp
            </button>
          </div>
        )}
      </section>

      {preview && (
        <Dialog title={preview.name} onClose={() => setPreview(null)}>
          <Badge tone="gold">
            {preview.code} · {preview.section}
          </Badge>
          <p style={{ marginTop: 12 }}>{preview.description || "Chưa có mô tả."}</p>
          <dl className="profile-details">
            <dt>Khoa</dt>
            <dd>{preview.faculty_name}</dd>
            <dt>Giảng viên</dt>
            <dd>{preview.lecturer || "Chưa phân công"}</dd>
            <dt>Học kỳ</dt>
            <dd>
              {preview.term} ({preview.academic_year})
            </dd>
            <dt>Tín chỉ</dt>
            <dd>{preview.credits}</dd>
          </dl>
          <p className="muted" style={{ fontSize: 12 }}>
            Việc ghi danh học phần được quản lý bởi Phòng Đào tạo (SIS).
          </p>
        </Dialog>
      )}
    </>
  );
}
