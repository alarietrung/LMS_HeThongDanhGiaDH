"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  ListTodo,
  Bell,
  WifiOff,
  ChevronRight,
  ArrowUpRight,
} from "lucide-react";
import {
  api,
  setCsrf,
  setUnauthorizedHandler,
  Session,
  Row,
  Badge,
  Progress,
  initials,
} from "./lib";
import { CoursePage } from "./courses/course";
import { QuizAttempt } from "./courses/quiz";
import { GlobalPage } from "./personal/pages";
import { AdminPage } from "./admin/pages";
import { TeacherQueue } from "./courses/workspace";
import { Landing } from "./landing";
import {
  A11yState,
  defaultA11y,
  applyA11yToDocument,
  RemuiLogin,
  RemuiTopbar,
  MessagesDrawer,
  MobileNavDrawer,
  RemuiFloatingTools,
  RemuiFooter,
} from "./remui/shell";
import {
  RemuiDashboard,
  RemuiCoursesPage,
  SiteHomePage,
  CourseCatalogPage,
} from "./remui/dashboard";
import {
  GradesOverviewPage,
  ReportsAnalyticsPage,
  CustomReportsPage,
  PrivateFilesPage,
  PreferencesHubPage,
  NotificationMatrixPage,
  RemuiProfilePage,
  RemuiCalendarPage,
  BlogsPage,
  BadgesPage,
  LearningPlansPage,
  DataPrivacyPage,
} from "./remui/extras";

export function LmsApp() {
  const router = useRouter(),
    pathname = usePathname();
  const [me, setMe] = useState<Row | null>(null),
    [boot, setBoot] = useState(true),
    [authBusy, setAuthBusy] = useState(false),
    [config, setConfig] = useState<Row>({}),
    [version, setVersion] = useState(0),
    [toast, setToast] = useState(""),
    [mobileNav, setMobileNav] = useState(false),
    [msgDrawer, setMsgDrawer] = useState(false),
    [dark, setDark] = useState(false),
    [editMode, setEditMode] = useState(false),
    [offline, setOffline] = useState(false),
    [install, setInstall] = useState<any>(null),
    [prefs, setPrefs] = useState<Row>({
      language: "vi",
      accessibility_disabled: false,
      accessibility_settings: defaultA11y,
      dashboard_layout: {},
    });

  useEffect(() => {
    api("/auth/config")
      .then(setConfig)
      .catch(() => {});
    api("/me")
      .then((v) => {
        setMe(v);
        setCsrf(v.csrf);
      })
      .catch(() => {})
      .finally(() => setBoot(false));
    const theme = localStorage.getItem("mituni-app-theme") === "dark";
    setDark(theme);
    document.documentElement.dataset.theme = theme ? "dark" : "light";
    const on = () => setOffline(!navigator.onLine),
      ins = (e: any) => {
        e.preventDefault();
        setInstall(e);
      };
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    window.addEventListener("beforeinstallprompt", ins);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
      window.removeEventListener("beforeinstallprompt", ins);
    };
  }, []);

  useEffect(() => {
    if (!me) {
      setUnauthorizedHandler(null);
      return;
    }
    setUnauthorizedHandler(() => {
      setMe(null);
      setCsrf("");
      setToast("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      router.replace("/login");
    });
    api("/preferences")
      .then((p) => {
        if (p) {
          setPrefs(p);
          applyA11yToDocument({
            ...defaultA11y,
            ...(p.accessibility_settings || {}),
          });
        }
      })
      .catch(() => {});
    return () => setUnauthorizedHandler(null);
  }, [me, router]);

  useEffect(() => {
    if (!me) return;
    const parts = pathname.split("/");
    const sid =
      parts[1] === "courses" &&
      parts[2] &&
      /^[0-9a-f-]{36}$/i.test(parts[2])
        ? parts[2]
        : null;
    const timer = setInterval(() => {
      if (!document.hidden) {
        api("/reports/heartbeat", "POST", {
          section_id: sid,
          seconds: 60,
        }).catch(() => {});
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [me, pathname]);

  useEffect(() => {
    setMobileNav(false);
    setMsgDrawer(false);
  }, [pathname]);

  useEffect(() => {
    if (me && pathname === "/login") router.replace("/dashboard");
  }, [me, pathname, router]);

  useEffect(() => {
    if (toast) {
      const tm = setTimeout(() => setToast(""), 5000);
      return () => clearTimeout(tm);
    }
  }, [toast]);

  async function login(persona: string) {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      await api("/auth/demo", "POST", { persona });
      const m = await api("/me");
      setCsrf(m.csrf);
      setMe(m);
    } catch (e: any) {
      setToast(e.message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout() {
    try {
      await api("/logout", "POST", {});
      setMe(null);
      setCsrf("");
      applyA11yToDocument(defaultA11y);
      router.push("/login");
    } catch (e: any) {
      setToast(e.message);
    }
  }

  function toggleTheme() {
    const value = !dark;
    setDark(value);
    localStorage.setItem("mituni-app-theme", value ? "dark" : "light");
    document.documentElement.dataset.theme = value ? "dark" : "light";
  }

  async function saveA11y(next: A11yState) {
    applyA11yToDocument(next);
    setPrefs((prev) => ({ ...prev, accessibility_settings: next }));
    try {
      await api("/preferences", "PATCH", { accessibility_settings: next });
    } catch {}
  }

  async function saveLayout(next: Row) {
    setPrefs((prev) => ({ ...prev, dashboard_layout: next }));
    try {
      await api("/preferences", "PATCH", { dashboard_layout: next });
      setToast("Đã lưu bố cục Bảng Điều khiển.");
    } catch (e: any) {
      setToast(e.message);
    }
  }

  async function changeLanguage(lang: "vi" | "en") {
    setPrefs((prev) => ({ ...prev, language: lang }));
    try {
      await api("/preferences", "PATCH", { language: lang });
      setToast(
        lang === "en" ? "Language set to English (partial navigation)." : "Đã chọn ngôn ngữ Tiếng Việt.",
      );
    } catch {}
  }

  if (pathname === "/") return <Landing signedIn={!!me} />;

  if (boot || (me && pathname === "/login"))
    return (
      <div className="boot">
        <img src="/assets/mituni-logo.png" alt="MIT University" />
        <p>Đang mở không gian học tập…</p>
      </div>
    );

  if (!me)
    return (
      <RemuiLogin
        config={config}
        pathname={pathname}
        authBusy={authBusy}
        onDemoLogin={login}
        toast={toast}
        setToast={setToast}
      />
    );

  const current = pathname.split("/")[1] || "dashboard";
  const isAdmin = me.permissions.includes("system.manage");
  const isDashboard = current === "dashboard" || current === "my";

  const body =
    current === "courses" && pathname.split("/")[2] ? (
      <CoursePage sid={pathname.split("/")[2]} />
    ) : current === "courses" ? (
      <RemuiCoursesPage />
    ) : current === "home" ? (
      <SiteHomePage />
    ) : current === "catalog" ? (
      <CourseCatalogPage />
    ) : current === "quiz" ? (
      <QuizAttempt attemptId={pathname.split("/")[2]} />
    ) : current === "admin" ? (
      <AdminPage />
    ) : current === "teaching" ? (
      <>
        <PageHead
          title="Không gian giảng dạy"
          subtitle="Theo dõi công việc đánh giá và phản hồi cho người học."
        />
        <TeacherQueue />
      </>
    ) : current === "grades" ? (
      <GradesOverviewPage />
    ) : current === "reports" || current === "progress" ? (
      <ReportsAnalyticsPage />
    ) : current === "reports-custom" ? (
      <CustomReportsPage />
    ) : current === "files" ? (
      <PrivateFilesPage />
    ) : current === "preferences" ? (
      <PreferencesHubPage onPrefsChanged={(p) => setPrefs(p)} />
    ) : current === "notification-preferences" ? (
      <NotificationMatrixPage />
    ) : current === "profile" ? (
      <RemuiProfilePage />
    ) : current === "calendar" ? (
      <RemuiCalendarPage />
    ) : current === "blogs" ? (
      <BlogsPage />
    ) : current === "badges" ? (
      <BadgesPage />
    ) : current === "plans" ? (
      <LearningPlansPage />
    ) : current === "privacy" ? (
      <DataPrivacyPage />
    ) : isDashboard || pathname === "/" ? (
      isAdmin ? (
        <AdminPage />
      ) : (
        <RemuiDashboard
          editMode={editMode}
          layout={prefs.dashboard_layout || {}}
          onSaveLayout={saveLayout}
        />
      )
    ) : (
      <GlobalPage page={current} />
    );

  return (
    <Session.Provider
      value={{
        me,
        version,
        refresh: () => setVersion((x) => x + 1),
        toast: setToast,
        logout,
      }}
    >
      <div className="remui-shell">
        <a className="skip-link" href="#main">
          Chuyển đến nội dung
        </a>

        <RemuiTopbar
          current={current}
          dark={dark}
          onToggleTheme={toggleTheme}
          editMode={editMode}
          onToggleEditMode={() => setEditMode((v) => !v)}
          showEditMode={isDashboard && !isAdmin}
          onOpenMessages={() => setMsgDrawer(true)}
          onOpenMobileNav={() => setMobileNav(true)}
          language={prefs.language || "vi"}
          onChangeLanguage={changeLanguage}
        />

        <MobileNavDrawer
          open={mobileNav}
          onClose={() => setMobileNav(false)}
          current={current}
        />

        <MessagesDrawer
          open={msgDrawer}
          onClose={() => setMsgDrawer(false)}
        />

        <main
          id="main"
          className={`remui-main ${isDashboard && !isAdmin ? "narrow" : ""}`}
        >
          {offline && (
            <div className="offline-banner" role="alert">
              <WifiOff size={18} />
              Bạn đang ngoại tuyến. Nội dung đã mở vẫn hiển thị; kết nối lại để
              lưu thay đổi.
            </div>
          )}
          {body}
        </main>

        <RemuiFooter />

        <RemuiFloatingTools
          a11y={{
            ...defaultA11y,
            ...(prefs.accessibility_settings || {}),
          }}
          onSaveA11y={saveA11y}
          a11yDisabled={!!prefs.accessibility_disabled}
          installPrompt={install}
          onInstallPwa={async () => {
            if (!install) return;
            await install.prompt();
            setInstall(null);
          }}
        />

        <nav className="bottom-nav" aria-label="Điều hướng điện thoại">
          {[
            ["dashboard", "Bảng ĐK", LayoutDashboard],
            ["courses", "Khóa học", BookOpen],
            ["calendar", "Lịch", CalendarDays],
            ["tasks", "Công việc", ListTodo],
            ["notifications", "Thông báo", Bell],
          ].map(([path, label, Icon]: any) => (
            <Link
              key={path}
              href={`/${path}`}
              className={current === path ? "active" : ""}
            >
              <Icon size={21} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </Session.Provider>
  );
}

export function PageHead({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <p className="eyebrow">MITUNI · HỌC TẬP SỐ</p>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function CourseCard({ course: c }: { course: Row }) {
  const pct = Number(c.items)
    ? (Number(c.completed) / Number(c.items)) * 100
    : 0;
  return (
    <Link href={`/courses/${c.id}`} className="course-card">
      <div
        className={`course-cover ${c.image ? "" : "abstract"}`}
        style={c.image ? { backgroundImage: `url(${c.image})` } : undefined}
      >
        <Badge tone="gold">
          {c.term} · {c.academic_year}
        </Badge>
        <span className="cover-link">
          <ArrowUpRight size={20} />
        </span>
      </div>
      <div className="course-card-body">
        <small>
          {c.code} · {c.section}
        </small>
        <h3>{c.name}</h3>
        <p className="teacher">
          <span className="mini-avatar">{initials(c.lecturer)}</span>
          {c.lecturer || "Chưa phân công"}
        </p>
        <Progress value={pct} />
        <div className="course-card-bottom">
          <span>
            <ListTodo size={15} />
            {c.pending} bài tập
          </span>
          <ChevronRight size={17} />
        </div>
      </div>
    </Link>
  );
}
