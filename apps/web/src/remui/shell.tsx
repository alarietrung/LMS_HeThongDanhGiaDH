"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  MessageSquare,
  ChevronDown,
  Moon,
  Sun,
  Menu,
  X,
  LogOut,
  UserRound,
  Award,
  CalendarDays,
  FolderLock,
  FileBarChart2,
  Settings,
  Globe,
  MoreHorizontal,
  GraduationCap,
  BookOpen,
  Shield,
  ArrowUp,
  HelpCircle,
  Accessibility,
  CheckCheck,
  Search,
  Send,
  LifeBuoy,
  Database,
  Smartphone,
  ExternalLink,
  FileText,
  Compass,
  ListTodo,
  LayoutDashboard,
} from "lucide-react";
import {
  api,
  useApi,
  useSession,
  Row,
  Dialog,
  Badge,
  date,
  initials,
} from "../lib";

export type A11yState = {
  fontScale: number;
  highContrast: boolean;
  highlightLinks: boolean;
  readableFont: boolean;
  grayscale: boolean;
};

export const defaultA11y: A11yState = {
  fontScale: 100,
  highContrast: false,
  highlightLinks: false,
  readableFont: false,
  grayscale: false,
};

export function applyA11yToDocument(a: A11yState) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--a11y-scale", String((a.fontScale || 100) / 100));
  root.classList.toggle("a11y-high-contrast", !!a.highContrast);
  root.classList.toggle("a11y-highlight-links", !!a.highlightLinks);
  root.classList.toggle("a11y-readable-font", !!a.readableFont);
  root.classList.toggle("a11y-grayscale", !!a.grayscale);
}

export function RemuiLogin({
  config,
  pathname,
  authBusy,
  onDemoLogin,
  toast,
  setToast,
}: {
  config: Row;
  pathname: string;
  authBusy: boolean;
  onDemoLogin: (persona: string) => void;
  toast: string;
  setToast: (msg: string) => void;
}) {
  const [lang, setLang] = useState("vi");
  const [cookieModal, setCookieModal] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);
  const notEnrolled =
    pathname === "/login" &&
    typeof window !== "undefined" &&
    window.location.search.includes("not-enrolled");

  return (
    <div className="remui-login">
      <aside className="remui-login-left">
        <div className="remui-login-logo">
          <img src="/assets/mituni-logo.png" alt="MIT University" />
          <Link href="/" className="text-link">
            ← Về trang giới thiệu
          </Link>
        </div>

        <div className="remui-login-center">
          <h1 className="remui-login-welcome">
            {lang === "vi"
              ? "Hi, Welcome to Đại học Công nghệ Miền Đông"
              : "Hi, Welcome to Mien Dong Innovative Technology University"}
          </h1>

          {notEnrolled && (
            <p className="inline-error">
              Tài khoản Microsoft chưa có trong danh sách LMS. Vui lòng liên hệ
              phòng đào tạo.
            </p>
          )}

          <div className="remui-login-divider">
            <span>Login with Office 365</span>
          </div>

          <a
            className="remui-o365-btn"
            href={config.microsoft ? "/auth/microsoft" : "#microsoft-setup"}
            aria-label="Đăng nhập bằng Office 365"
            onClick={(e) => {
              if (!config.microsoft) {
                e.preventDefault();
                setToast(
                  "Microsoft 365 chưa được cấu hình. Quản trị cần kết nối tenant Entra ID của trường.",
                );
              }
            }}
          >
            <img src="/assets/office365-cloud.svg" alt="Office 365" />
          </a>

          <p className="remui-login-caption">
            Sử dụng tài khoản Microsoft Office 365 do nhà trường cấp.
          </p>

          {config.demo && (
            <div className="remui-demo-box">
              <strong>Khám phá bản dùng thử cục bộ</strong>
              <p>Dữ liệu mẫu riêng trên máy chủ local, không kết nối hệ thống trường.</p>
              <div className="remui-demo-grid">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => onDemoLogin("student")}
                >
                  <GraduationCap size={18} />
                  Sinh viên
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => onDemoLogin("lecturer")}
                >
                  <BookOpen size={18} />
                  Giảng viên
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => onDemoLogin("admin")}
                >
                  <Shield size={18} />
                  Quản trị
                </button>
              </div>
              {authBusy && (
                <p role="status" style={{ marginTop: 8, marginBottom: 0 }}>
                  Đang đăng nhập…
                </p>
              )}
            </div>
          )}
        </div>

        <div className="remui-login-utility">
          <select
            aria-label="Ngôn ngữ"
            className="remui-login-lang"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          >
            <option value="vi">Vietnamese (vi)</option>
            <option value="en">English (en)</option>
          </select>
          <button
            type="button"
            className="remui-login-cookie-btn"
            onClick={() => setCookieModal(true)}
          >
            Thông báo từ các Cookies
          </button>
        </div>
      </aside>

      <div className="remui-login-right" aria-hidden="true" />

      <div className="remui-fab-cluster">
        {fabOpen && (
          <div className="remui-help-popover">
            <h4>Hỗ trợ đăng nhập MITUNI</h4>
            <p className="muted" style={{ marginBottom: 8 }}>
              Cổng học tập số Đại học Công nghệ Miền Đông. Hotline hỗ trợ sinh
              viên: <strong>02513.772.667 (bấm số 2)</strong>.
            </p>
            <Link href="/" className="link-row">
              <ExternalLink size={15} /> Trang giới thiệu MITUNI LMS
            </Link>
          </div>
        )}
        <button
          type="button"
          className="remui-fab"
          aria-label="Menu tiện ích"
          onClick={() => setFabOpen((v) => !v)}
        >
          {fabOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {cookieModal && (
        <Dialog
          title="Thông báo từ các Cookies"
          onClose={() => setCookieModal(false)}
        >
          <p>
            Cổng học tập số MITUNI sử dụng cookie phiên thiết yếu (
            <code>HttpOnly</code>, <code>SameSite=Lax</code>) để duy trì đăng
            nhập an toàn và bảo vệ chống giả mạo CSRF.
          </p>
          <p className="muted">
            Hệ thống không lưu token Microsoft trong trình duyệt và không dùng
            cookie theo dõi quảng cáo bên thứ ba.
          </p>
        </Dialog>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

export function RemuiTopbar({
  current,
  dark,
  onToggleTheme,
  editMode,
  onToggleEditMode,
  showEditMode,
  onOpenMessages,
  onOpenMobileNav,
  language,
  onChangeLanguage,
}: {
  current: string;
  dark: boolean;
  onToggleTheme: () => void;
  editMode: boolean;
  onToggleEditMode: () => void;
  showEditMode: boolean;
  onOpenMessages: () => void;
  onOpenMobileNav: () => void;
  language: string;
  onChangeLanguage: (lang: "vi" | "en") => void;
}) {
  const { me, logout, refresh, toast } = useSession();
  const [openMenu, setOpenMenu] = useState<
    null | "more" | "recent" | "notif" | "user" | "lang"
  >(null);
  const barRef = useRef<HTMLElement>(null);

  const courses = useApi("/courses");
  const notices = useApi("/notifications");
  const unread = (notices.data || []).filter((n: Row) => !n.read_at).length;
  const recentCourses = [...(courses.data || [])]
    .sort((a: Row, b: Row) =>
      String(b.last_accessed_at || "").localeCompare(
        String(a.last_accessed_at || ""),
      ),
    )
    .slice(0, 5);

  const isTeaching = me.permissions?.includes("assignment.grade");
  const isAdmin = me.permissions?.includes("system.manage");

  useEffect(() => {
    const closeOnOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node))
        setOpenMenu(null);
    };
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", closeOnOutside);
    window.addEventListener("keydown", closeOnEsc);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      window.removeEventListener("keydown", closeOnEsc);
    };
  }, []);

  const moreActive = [
    "courses",
    "catalog",
    "reports",
    "tasks",
    "teaching",
    "admin",
    "search",
  ].includes(current);

  return (
    <header className="remui-topbar" ref={barRef}>
      <div className="remui-topbar-left">
        <button
          type="button"
          className="remui-icon-btn remui-mobile-only"
          aria-label="Mở menu điều hướng"
          onClick={onOpenMobileNav}
        >
          <Menu size={22} />
        </button>

        <Link
          href="/dashboard"
          className="remui-brand"
          aria-label="MIT University - Bảng điều khiển"
        >
          <img src="/assets/mituni-logo.png" alt="MIT University" />
        </Link>

        <nav className="remui-primary-nav" aria-label="Điều hướng chính">
          <Link
            href="/home"
            className={`remui-nav-link ${current === "home" ? "active" : ""}`}
          >
            {language === "en" ? "Home" : "Trang chủ"}
          </Link>
          <Link
            href="/dashboard"
            className={`remui-nav-link ${current === "dashboard" || current === "my" ? "active" : ""}`}
          >
            {language === "en" ? "Dashboard" : "Bảng Điều khiển"}
          </Link>
          <Link
            href="/courses"
            className={`remui-nav-link ${current === "courses" ? "active" : ""}`}
          >
            {language === "en" ? "My courses" : "Các khoá học của tôi"}
          </Link>

          <div className="remui-anchor">
            <button
              type="button"
              className={`remui-nav-link ${moreActive ? "active" : ""}`}
              aria-label="Xem thêm menu"
              aria-expanded={openMenu === "more"}
              onClick={() => setOpenMenu(openMenu === "more" ? null : "more")}
            >
              <span className="remui-more-btn">
                <MoreHorizontal size={17} />
              </span>
            </button>
            {openMenu === "more" && (
              <div className="remui-dropdown left">
                <Link
                  href="/courses"
                  className="remui-menu-item"
                  onClick={() => setOpenMenu(null)}
                >
                  <BookOpen size={16} /> Các khoá học của tôi
                </Link>
                <Link
                  href="/catalog"
                  className="remui-menu-item"
                  onClick={() => setOpenMenu(null)}
                >
                  <Compass size={16} /> Danh mục khoá học
                </Link>
                <Link
                  href="/reports"
                  className="remui-menu-item"
                  onClick={() => setOpenMenu(null)}
                >
                  <FileBarChart2 size={16} /> Reports & Analytics
                </Link>
                <Link
                  href="/tasks"
                  className="remui-menu-item"
                  onClick={() => setOpenMenu(null)}
                >
                  <ListTodo size={16} /> Công việc & bài tập
                </Link>
                <Link
                  href="/search"
                  className="remui-menu-item"
                  onClick={() => setOpenMenu(null)}
                >
                  <Search size={16} /> Tìm kiếm học liệu
                </Link>
                {isTeaching && (
                  <>
                    <div className="remui-menu-sep" />
                    <Link
                      href="/teaching"
                      className="remui-menu-item"
                      onClick={() => setOpenMenu(null)}
                    >
                      <FileText size={16} /> Bài cần chấm (Giảng dạy)
                    </Link>
                  </>
                )}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="remui-menu-item"
                    onClick={() => setOpenMenu(null)}
                  >
                    <Shield size={16} /> Quản trị hệ thống
                  </Link>
                )}
              </div>
            )}
          </div>
        </nav>
      </div>

      <div className="remui-topbar-right">
        {/* Recent Courses Dropdown */}
        <div className="remui-anchor remui-recent-anchor">
          <button
            type="button"
            className="remui-nav-pill-btn"
            aria-expanded={openMenu === "recent"}
            onClick={() => setOpenMenu(openMenu === "recent" ? null : "recent")}
          >
            Recent <ChevronDown size={14} />
          </button>
          {openMenu === "recent" && (
            <div className="remui-dropdown wide">
              <div className="remui-popover-head">
                <h3>Khóa học truy cập gần đây</h3>
              </div>
              <div className="remui-popover-body">
                {recentCourses.length ? (
                  recentCourses.map((c: Row) => (
                    <Link
                      key={c.id}
                      href={`/courses/${c.id}`}
                      className="remui-popover-row"
                      onClick={() => setOpenMenu(null)}
                    >
                      <BookOpen size={17} className="wine-text" />
                      <div>
                        <strong style={{ display: "block", fontSize: 13 }}>
                          {c.name} [{c.code}]
                        </strong>
                        <small>
                          {c.term} · {c.academic_year}
                        </small>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="muted" style={{ padding: 16, margin: 0 }}>
                    Chưa có khóa học nào.
                  </p>
                )}
              </div>
              <Link
                href="/courses"
                className="remui-popover-foot"
                onClick={() => setOpenMenu(null)}
              >
                Xem tất cả khóa học của tôi
              </Link>
            </div>
          )}
        </div>

        {/* Notifications Popover */}
        <div className="remui-anchor">
          <button
            type="button"
            className="remui-icon-btn"
            aria-label="Các thông báo"
            aria-expanded={openMenu === "notif"}
            onClick={() => setOpenMenu(openMenu === "notif" ? null : "notif")}
          >
            <Bell size={20} />
            {unread > 0 && <span className="remui-badge-count">{unread}</span>}
          </button>
          {openMenu === "notif" && (
            <div className="remui-dropdown wide">
              <div className="remui-popover-head">
                <h3>Các thông báo</h3>
                <div className="actions" style={{ marginTop: 0 }}>
                  <button
                    type="button"
                    className="remui-icon-btn"
                    title="Đánh dấu tất cả đã đọc"
                    aria-label="Đánh dấu tất cả đã đọc"
                    onClick={async () => {
                      try {
                        await api("/notifications/read", "POST", {});
                        refresh();
                        toast("Đã đánh dấu tất cả thông báo là đã đọc.");
                      } catch (e: any) {
                        toast(e.message);
                      }
                    }}
                  >
                    <CheckCheck size={17} />
                  </button>
                  <Link
                    href="/notification-preferences"
                    className="remui-icon-btn"
                    title="Tùy chọn thông báo"
                    aria-label="Tùy chọn thông báo"
                    onClick={() => setOpenMenu(null)}
                  >
                    <Settings size={17} />
                  </Link>
                </div>
              </div>
              <div className="remui-popover-body">
                {(notices.data || []).length ? (
                  (notices.data || []).slice(0, 8).map((n: Row) => (
                    <Link
                      key={n.id}
                      href={n.href || "/notifications"}
                      className={`remui-popover-row ${n.read_at ? "" : "unread"}`}
                      onClick={() => {
                        setOpenMenu(null);
                        if (!n.read_at) {
                          api("/notifications/read", "POST", { id: n.id })
                            .then(refresh)
                            .catch(() => {});
                        }
                      }}
                    >
                      <Bell size={16} className="wine-text" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: 13 }}>
                          {n.title}
                        </strong>
                        <p style={{ margin: "2px 0", fontSize: 12 }}>
                          {n.content}
                        </p>
                        <small>{date(n.created_at, true)}</small>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="muted" style={{ padding: 16, margin: 0 }}>
                    Bạn không có thông báo nào.
                  </p>
                )}
              </div>
              <Link
                href="/notifications"
                className="remui-popover-foot"
                onClick={() => setOpenMenu(null)}
              >
                Xem tất cả thông báo
              </Link>
            </div>
          )}
        </div>

        {/* Messages Drawer Trigger */}
        <button
          type="button"
          className="remui-icon-btn"
          aria-label="Mở ngăn kéo tin nhắn"
          onClick={() => {
            setOpenMenu(null);
            onOpenMessages();
          }}
        >
          <MessageSquare size={20} />
        </button>

        <span className="remui-vsep" />

        {/* User Avatar Dropdown */}
        <div className="remui-anchor">
          <button
            type="button"
            className="remui-avatar-btn"
            aria-label="Menu tài khoản"
            aria-expanded={openMenu === "user" || openMenu === "lang"}
            onClick={() => setOpenMenu(openMenu === "user" ? null : "user")}
          >
            <span className="remui-avatar-circle">{initials(me.name)}</span>
            <ChevronDown size={14} />
          </button>

          {openMenu === "user" && (
            <div className="remui-dropdown">
              <div style={{ padding: "8px 12px" }}>
                <strong style={{ display: "block", fontSize: 13 }}>
                  {me.name}
                </strong>
                <small>{me.roles?.[0]?.name || "Thành viên"}</small>
              </div>
              <div className="remui-menu-sep" />
              <Link
                href="/profile"
                className="remui-menu-item"
                onClick={() => setOpenMenu(null)}
              >
                <UserRound size={16} /> Hồ sơ
              </Link>
              <Link
                href="/grades"
                className="remui-menu-item"
                onClick={() => setOpenMenu(null)}
              >
                <Award size={16} /> Điểm
              </Link>
              <Link
                href="/calendar"
                className="remui-menu-item"
                onClick={() => setOpenMenu(null)}
              >
                <CalendarDays size={16} /> Lịch
              </Link>
              <Link
                href="/files"
                className="remui-menu-item"
                onClick={() => setOpenMenu(null)}
              >
                <FolderLock size={16} /> Tập tin riêng tư
              </Link>
              <Link
                href="/reports-custom"
                className="remui-menu-item"
                onClick={() => setOpenMenu(null)}
              >
                <FileBarChart2 size={16} /> Báo cáo
              </Link>
              <Link
                href="/preferences"
                className="remui-menu-item"
                onClick={() => setOpenMenu(null)}
              >
                <Settings size={16} /> Tuỳ chọn
              </Link>
              <button
                type="button"
                className="remui-menu-item"
                onClick={() => setOpenMenu("lang")}
              >
                <Globe size={16} /> Ngôn ngữ ({language === "en" ? "EN" : "VI"})
              </button>
              <div className="remui-menu-sep" />
              <button
                type="button"
                className="remui-menu-item"
                onClick={() => {
                  setOpenMenu(null);
                  logout();
                }}
              >
                <LogOut size={16} /> Thoát
              </button>
            </div>
          )}

          {openMenu === "lang" && (
            <div className="remui-dropdown">
              <button
                type="button"
                className="remui-menu-item"
                onClick={() => setOpenMenu("user")}
              >
                ← Quay lại
              </button>
              <div className="remui-menu-sep" />
              <button
                type="button"
                className="remui-menu-item"
                onClick={() => {
                  onChangeLanguage("vi");
                  setOpenMenu(null);
                }}
              >
                Vietnamese (vi) {language === "vi" && "✓"}
              </button>
              <button
                type="button"
                className="remui-menu-item"
                onClick={() => {
                  onChangeLanguage("en");
                  setOpenMenu(null);
                }}
              >
                English (en) {language === "en" && "✓"}
              </button>
            </div>
          )}
        </div>

        <span className="remui-vsep" />

        {/* Dark mode toggle */}
        <button
          type="button"
          className="remui-icon-btn dark-sq"
          aria-label="Đổi giao diện sáng tối"
          title={dark ? "Chế độ sáng" : "Chế độ tối"}
          onClick={onToggleTheme}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Dashboard Edit Mode toggle */}
        {showEditMode && (
          <label className="remui-switch" title="Chế độ tùy biến Bảng Điều khiển">
            <input
              type="checkbox"
              aria-label="Chế độ chỉnh sửa"
              checked={editMode}
              onChange={onToggleEditMode}
            />
          </label>
        )}
      </div>
    </header>
  );
}

export function MessagesDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { me, refresh, toast } = useSession();
  const contacts = useApi(open ? "/contacts" : null);
  const messages = useApi(open ? "/messages" : null);
  const [q, setQ] = useState("");
  const [selectedContact, setSelectedContact] = useState<Row | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  if (!open) return null;

  const filteredContacts = (contacts.data || []).filter((c: Row) =>
    c.name.toLowerCase().includes(q.toLowerCase()),
  );
  const thread = selectedContact
    ? (messages.data || [])
        .filter(
          (m: Row) =>
            m.sender_id === selectedContact.id ||
            m.recipient_id === selectedContact.id,
        )
        .reverse()
    : [];

  return (
    <>
      <button
        type="button"
        className="remui-backdrop"
        aria-label="Đóng ngăn kéo tin nhắn"
        onClick={onClose}
      />
      <aside className="remui-drawer right" aria-label="Ngăn kéo tin nhắn">
        <div className="remui-drawer-head">
          <h3>{selectedContact ? selectedContact.name : "Tin nhắn"}</h3>
          <div className="actions" style={{ marginTop: 0 }}>
            {selectedContact && (
              <button
                type="button"
                className="button"
                style={{ padding: "5px 9px", minHeight: 30 }}
                onClick={() => setSelectedContact(null)}
              >
                ← Danh sách
              </button>
            )}
            <Link
              href="/preferences"
              className="remui-icon-btn"
              title="Cài đặt tin nhắn"
              onClick={onClose}
            >
              <Settings size={17} />
            </Link>
            <button
              type="button"
              className="remui-icon-btn"
              aria-label="Đóng"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="remui-drawer-body">
          {!selectedContact ? (
            <>
              <label
                className="search-field"
                style={{ width: "100%", marginBottom: 14, minWidth: 0 }}
              >
                <Search size={16} />
                <input
                  placeholder="Tìm kiếm liên hệ…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>

              <details className="remui-msg-acc" open>
                <summary>
                  <span>Đã gắn dấu sao</span>
                  <span className="remui-gold-pill">1</span>
                </summary>
                <div style={{ padding: "8px 12px", fontSize: 13 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="remui-avatar-circle" style={{ width: 32, height: 32, fontSize: 12 }}>
                      {initials(me.name)}
                    </span>
                    <div>
                      <strong>{me.name}</strong>
                      <small style={{ display: "block" }}>Không gian ghi chú cá nhân</small>
                    </div>
                  </div>
                </div>
              </details>

              <details className="remui-msg-acc">
                <summary>
                  <span>Nhóm</span>
                  <span className="remui-gold-pill">0</span>
                </summary>
                <p className="muted" style={{ padding: "10px 12px", margin: 0, fontSize: 12 }}>
                  Trao đổi nhóm nằm trong từng lớp học phần (tab Nhóm).
                </p>
              </details>

              <details className="remui-msg-acc" open>
                <summary>
                  <span>Riêng tư</span>
                  <span className="remui-gold-pill">
                    {filteredContacts.length}
                  </span>
                </summary>
                <div style={{ padding: 6 }}>
                  {filteredContacts.length ? (
                    filteredContacts.map((c: Row) => (
                      <button
                        type="button"
                        key={c.id}
                        className="remui-menu-item"
                        onClick={() => setSelectedContact(c)}
                      >
                        <span
                          className="remui-avatar-circle"
                          style={{ width: 30, height: 30, fontSize: 11 }}
                        >
                          {initials(c.name)}
                        </span>
                        <span>{c.name}</span>
                      </button>
                    ))
                  ) : (
                    <p className="muted" style={{ padding: 10, margin: 0, fontSize: 12 }}>
                      Không tìm thấy liên hệ chung lớp.
                    </p>
                  )}
                </div>
              </details>
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 10 }}>
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                {thread.length ? (
                  thread.map((m: Row) => (
                    <div
                      key={m.id}
                      className={`chat-message ${m.sender_id === me.id ? "mine" : ""}`}
                    >
                      <p style={{ margin: "0 0 4px" }}>{m.content}</p>
                      <small>{date(m.created_at, true)}</small>
                    </div>
                  ))
                ) : (
                  <p className="muted" style={{ fontSize: 13 }}>
                    Chưa có tin nhắn nào. Hãy gửi lời chào!
                  </p>
                )}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!draft.trim() || sending) return;
                  setSending(true);
                  try {
                    await api("/messages", "POST", {
                      recipient_id: selectedContact.id,
                      content: draft.trim(),
                    });
                    setDraft("");
                    refresh();
                  } catch (err: any) {
                    toast(err.message);
                  } finally {
                    setSending(false);
                  }
                }}
                style={{ display: "flex", gap: 8 }}
              >
                <input
                  placeholder="Nhập tin nhắn…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  type="submit"
                  className="button primary"
                  disabled={sending}
                  aria-label="Gửi"
                >
                  <Send size={15} />
                </button>
              </form>
            </div>
          )}
        </div>

        <Link
          href="/messages"
          className="remui-popover-foot"
          onClick={onClose}
        >
          Xem tất cả tin nhắn
        </Link>
      </aside>
    </>
  );
}

export function MobileNavDrawer({
  open,
  onClose,
  current,
}: {
  open: boolean;
  onClose: () => void;
  current: string;
}) {
  const { me, logout } = useSession();
  if (!open) return null;
  const isTeaching = me.permissions?.includes("assignment.grade");
  const isAdmin = me.permissions?.includes("system.manage");
  const items: Array<[string, string, any]> = [
    ["home", "Trang chủ", LayoutDashboard],
    ["dashboard", "Bảng Điều khiển", LayoutDashboard],
    ["courses", "Các khoá học của tôi", BookOpen],
    ["catalog", "Danh mục khoá học", Compass],
    ["calendar", "Lịch", CalendarDays],
    ["tasks", "Công việc", ListTodo],
    ["grades", "Điểm", Award],
    ["reports", "Reports & Analytics", FileBarChart2],
    ["files", "Tập tin riêng tư", FolderLock],
    ["notifications", "Thông báo", Bell],
    ["messages", "Tin nhắn", MessageSquare],
    ["profile", "Hồ sơ", UserRound],
    ["preferences", "Tuỳ chọn", Settings],
    ["help", "Hỗ trợ", LifeBuoy],
  ];
  if (isTeaching) items.push(["teaching", "Bài cần chấm", FileText]);
  if (isAdmin) items.push(["admin", "Quản trị", Shield]);

  return (
    <>
      <button
        type="button"
        className="remui-backdrop"
        aria-label="Đóng menu"
        onClick={onClose}
      />
      <aside className="remui-mobile-drawer" aria-label="Điều hướng di động">
        <div className="remui-drawer-head" style={{ padding: "0 0 12px" }}>
          <img src="/assets/mituni-logo.png" alt="MIT University" style={{ height: 34 }} />
          <button type="button" className="remui-icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>
        {items.map(([path, label, Icon]) => (
          <Link
            key={path}
            href={`/${path}`}
            className={`remui-menu-item ${current === path ? "active" : ""}`}
            style={
              current === path
                ? { background: "var(--brand-soft)", color: "var(--brand)", fontWeight: 700 }
                : undefined
            }
            onClick={onClose}
          >
            <Icon size={17} /> {label}
          </Link>
        ))}
        <div className="remui-menu-sep" />
        <button
          type="button"
          className="remui-menu-item"
          onClick={() => {
            onClose();
            logout();
          }}
        >
          <LogOut size={17} /> Đăng xuất
        </button>
      </aside>
    </>
  );
}

export function RemuiFloatingTools({
  a11y,
  onSaveA11y,
  a11yDisabled,
  installPrompt,
  onInstallPwa,
}: {
  a11y: A11yState;
  onSaveA11y: (next: A11yState) => void;
  a11yDisabled?: boolean;
  installPrompt: any;
  onInstallPwa: () => void;
}) {
  const { me, logout } = useSession();
  const [expanded, setExpanded] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showA11y, setShowA11y] = useState(false);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 260);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <div className="remui-fab-cluster">
        {showHelp && (
          <div className="remui-help-popover" role="dialog" aria-label="Trợ giúp MITUNI">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4>Trợ giúp hệ thống</h4>
              <button
                type="button"
                className="remui-icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setShowHelp(false)}
                aria-label="Đóng trợ giúp"
              >
                <X size={15} />
              </button>
            </div>
            <Link href="/help" onClick={() => setShowHelp(false)}>
              <LifeBuoy size={15} /> Liên hệ hỗ trợ trang
            </Link>
            <Link href="/privacy" onClick={() => setShowHelp(false)}>
              <Database size={15} /> Tóm tắt thời gian lưu trữ dữ liệu
            </Link>
            {installPrompt && (
              <button
                type="button"
                className="link-row"
                onClick={() => {
                  setShowHelp(false);
                  onInstallPwa();
                }}
              >
                <Smartphone size={15} /> Cài ứng dụng di động (PWA)
              </button>
            )}
            <div className="remui-menu-sep" />
            <p className="muted" style={{ fontSize: 12, margin: "6px 0" }}>
              Bạn đang đăng nhập với tên{" "}
              <Link href="/profile" style={{ display: "inline", padding: 0 }}>
                {me.name}
              </Link>
            </p>
            <button type="button" className="link-row" onClick={logout}>
              <LogOut size={15} /> Thoát phiên hiện tại
            </button>
          </div>
        )}

        {showTop && (
          <button
            type="button"
            className="remui-fab maroon"
            aria-label="Lên đầu trang"
            title="Lên đầu trang"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <ArrowUp size={20} />
          </button>
        )}

        {expanded && (
          <>
            {!a11yDisabled && (
              <button
                type="button"
                className="remui-fab light"
                aria-label="Mở Menu Truy cập"
                title="Menu Hỗ trợ truy cập"
                onClick={() => {
                  setShowA11y(true);
                  setShowHelp(false);
                }}
              >
                <Accessibility size={20} />
              </button>
            )}
            <button
              type="button"
              className="remui-fab light"
              aria-label="Trợ giúp và thông tin chân trang"
              title="Trợ giúp"
              onClick={() => setShowHelp((v) => !v)}
            >
              <HelpCircle size={20} />
            </button>
          </>
        )}

        <button
          type="button"
          id="menu-btn"
          className={`remui-fab ${expanded ? "light" : ""}`}
          aria-label={expanded ? "Đóng menu nổi" : "Mở menu nổi"}
          aria-expanded={expanded}
          onClick={() => {
            setExpanded((v) => !v);
            if (expanded) setShowHelp(false);
          }}
        >
          {expanded ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {showA11y && (
        <Dialog
          title="Menu Hỗ trợ truy cập (Accessibility)"
          onClose={() => setShowA11y(false)}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <strong style={{ display: "block", marginBottom: 8 }}>
                Cỡ chữ hiển thị: {a11y.fontScale}%
              </strong>
              <div className="actions" style={{ marginTop: 0 }}>
                {[90, 100, 110, 120, 130].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`button ${a11y.fontScale === s ? "primary" : ""}`}
                    onClick={() => onSaveA11y({ ...a11y, fontScale: s })}
                  >
                    {s}%
                  </button>
                ))}
              </div>
            </div>

            {(
              [
                ["highContrast", "Tương phản cao (High Contrast)"],
                ["highlightLinks", "Gạch chân nổi bật mọi liên kết"],
                ["readableFont", "Phông chữ không chân dễ đọc (Be Vietnam Pro)"],
                ["grayscale", "Chế độ thang độ xám (Grayscale)"],
              ] as const
            ).map(([key, label]) => (
              <label className="check" key={key}>
                <input
                  type="checkbox"
                  checked={!!a11y[key]}
                  onChange={(e) =>
                    onSaveA11y({ ...a11y, [key]: e.target.checked })
                  }
                />
                {label}
              </label>
            ))}

            <div className="actions">
              <button
                type="button"
                className="button"
                onClick={() => onSaveA11y(defaultA11y)}
              >
                Đặt lại mặc định
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function RemuiFooter() {
  const { me, logout, toast } = useSession();
  const [email, setEmail] = useState("");
  return (
    <footer className="remui-footer">
      <div className="remui-footer-inner">
        <div>
          <div className="remui-footer-logo">
            <img src="/assets/mituni-logo.png" alt="MIT University" />
          </div>
          <p>
            Không gian học tập số Đại học Công nghệ Miền Đông — Học tập · Kết
            nối · Phát triển.
          </p>
          {me.demo && (
            <div style={{ marginTop: 10 }}>
              <Badge tone="gold">Môi trường dùng thử cục bộ</Badge>
            </div>
          )}
        </div>

        <div>
          <h6>Trụ sở</h6>
          <p>QL1A, khu phố Trần Hưng Đạo, Dầu Giây, Đồng Nai</p>
          <p>Hotline: 0981.767.568 · (02513) 772 668</p>
          <p>Email: tuyensinh@mit.vn</p>
          <p>Hỗ trợ sinh viên: 02513.772.667 (bấm số 2)</p>
        </div>

        <div>
          <h6>Liên kết</h6>
          <ul>
            <li>
              <Link href="/home">Trang chủ</Link>
            </li>
            <li>
              <Link href="/courses">Các khoá học của tôi</Link>
            </li>
            <li>
              <Link href="/catalog">Danh mục khoá học</Link>
            </li>
            <li>
              <Link href="/help">Trung tâm hỗ trợ</Link>
            </li>
            <li>
              <Link href="/privacy">Tóm tắt lưu trữ dữ liệu</Link>
            </li>
          </ul>
        </div>

        <div>
          <h6>Fanpage MIT UNI</h6>
          <p>Nhận thông tin học vụ và sự kiện học tập mới nhất:</p>
          <form
            className="remui-newsletter"
            onSubmit={(e) => {
              e.preventDefault();
              if (!email.trim()) return;
              setEmail("");
              toast("Đã ghi nhận đăng ký nhận bản tin tại giao diện thử nghiệm.");
            }}
          >
            <input
              type="email"
              placeholder="Nhập địa chỉ email của bạn"
              aria-label="Email nhận bản tin"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="button primary">
              Đăng ký
            </button>
          </form>
          <p style={{ fontSize: 12 }}>
            <a
              href="https://mit.vn/"
              target="_blank"
              rel="noopener noreferrer"
            >
              mit.vn
            </a>{" "}
            ·{" "}
            <a
              href="https://www.facebook.com/mituniversity"
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook MIT University
            </a>
          </p>
        </div>
      </div>

      <div className="remui-footer-bottom">
        <span>© 2026 MIT University · Học tập số</span>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span>
            Đang đăng nhập: <strong>{me.name}</strong>
          </span>
          <button
            type="button"
            className="remui-footer-logout"
            onClick={logout}
          >
            <LogOut size={14} /> Đăng xuất
          </button>
        </div>
      </div>
    </footer>
  );
}
