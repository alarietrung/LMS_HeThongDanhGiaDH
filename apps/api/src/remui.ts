import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
  Inject,
  Module,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { BlobServiceClient } from "@azure/storage-blob";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import dns from "node:dns/promises";
import net from "node:net";
import { Db, Row } from "./db/db";
import {
  access,
  audit,
  can,
  date,
  hash,
  id,
  ok,
  owned,
  paging,
  parse,
  text,
  title,
  url,
  user,
  uuid,
} from "./common";

const maxFileSize = 10 * 1024 * 1024;
const maxUserQuota = 100 * 1024 * 1024;
const allowedExtensions = new Set([
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".txt",
  ".md",
  ".csv",
  ".zip",
  ".docx",
  ".pptx",
  ".xlsx",
  ".mp3",
  ".mp4",
  ".wav",
]);

const blobContainer = () =>
  process.env.AZURE_STORAGE_CONNECTION_STRING
    ? BlobServiceClient.fromConnectionString(
        process.env.AZURE_STORAGE_CONNECTION_STRING,
      ).getContainerClient(process.env.AZURE_STORAGE_CONTAINER || "lms-files")
    : null;

async function validatePrivateFile(name: string, data: Buffer) {
  const ext = path.extname(name).toLowerCase();
  if (!allowedExtensions.has(ext) || !data.length || data.length > maxFileSize)
    throw new BadRequestException("Tệp không được hỗ trợ hoặc vượt quá 10 MB.");
  const { fileTypeFromBuffer } = await import("file-type");
  const detected = await fileTypeFromBuffer(data);
  if ([".txt", ".md", ".csv"].includes(ext)) {
    if (
      data.includes(0) ||
      Buffer.from(data.toString("utf8"), "utf8").compare(data) !== 0
    )
      throw new BadRequestException("Tệp văn bản không hợp lệ.");
    return "text/plain";
  }
  const allowed: Record<string, string[]> = {
    ".pdf": ["application/pdf"],
    ".png": ["image/png"],
    ".jpg": ["image/jpeg"],
    ".jpeg": ["image/jpeg"],
    ".gif": ["image/gif"],
    ".webp": ["image/webp"],
    ".zip": ["application/zip"],
    ".docx": [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    ".xlsx": [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    ".pptx": [
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
    ".mp3": ["audio/mpeg"],
    ".mp4": ["video/mp4"],
    ".wav": ["audio/wav", "audio/x-wav"],
  };
  if (!detected || !allowed[ext]?.includes(detected.mime))
    throw new BadRequestException("Nội dung tệp không khớp định dạng.");
  return detected.mime;
}

const libraryCatalogByKeyword: Array<{
  match: RegExp;
  items: Array<{
    key: string;
    title: string;
    author: string;
    year: string;
    type: string;
    summary: string;
    url: string;
  }>;
}> = [
  {
    match: /mạng|network|windows|server|hệ thống/i,
    items: [
      {
        key: "oer-net-01",
        title: "Giáo trình Quản trị hệ thống mạng Windows Server",
        author: "Khoa Công nghệ – Kỹ thuật · Học liệu nội bộ",
        year: "2026",
        type: "Giáo trình OER",
        summary: "Active Directory, DNS, DHCP, Group Policy và bảo mật miền doanh nghiệp.",
        url: "https://dspace.mit.vn/",
      },
      {
        key: "oer-net-02",
        title: "Tài liệu thực hành cấu hình dịch vụ mạng LAN & VLAN",
        author: "Bộ môn Mạng máy tính",
        year: "2025",
        type: "Tài liệu thực hành",
        summary: "Bài lab từng bước triển khai Domain Controller và phân quyền chia sẻ tài nguyên.",
        url: "https://dspace.mit.vn/",
      },
      {
        key: "oer-net-03",
        title: "Cẩm nang giám sát và khắc phục sự cố hệ thống máy chủ",
        author: "Thư viện số MITUNI",
        year: "2026",
        type: "Sách tham khảo",
        summary: "Phân tích Event Viewer, Performance Monitor và sao lưu phục hồi hệ thống.",
        url: "https://dspace.mit.vn/",
      },
    ],
  },
  {
    match: /khởi nghiệp|đổi mới|sáng tạo|kinh doanh/i,
    items: [
      {
        key: "oer-inn-01",
        title: "Tư duy thiết kế và mô hình kinh doanh tinh gọn (Lean Canvas)",
        author: "Trung tâm Đổi mới sáng tạo MIT",
        year: "2026",
        type: "Giáo trình OER",
        summary: "Phương pháp khám phá nhu cầu khách hàng, xây dựng MVP và kiểm chứng thị trường.",
        url: "https://dspace.mit.vn/",
      },
      {
        key: "oer-inn-02",
        title: "Cẩm nang gọi vốn và lập kế hoạch dự án khởi nghiệp sinh viên",
        author: "Khoa Kinh tế – Quản trị",
        year: "2025",
        type: "Tài liệu tham khảo",
        summary: "Hướng dẫn lập pitch deck, phân tích tài chính cơ bản và quản trị rủi ro.",
        url: "https://dspace.mit.vn/",
      },
      {
        key: "oer-inn-03",
        title: "Sở hữu trí tuệ và thương mại hóa sản phẩm công nghệ",
        author: "Thư viện số MITUNI",
        year: "2026",
        type: "Chuyên đề PDF",
        summary: "Bảo hộ sáng chế, nhãn hiệu và bản quyền phần mềm cho nhóm dự án trẻ.",
        url: "https://dspace.mit.vn/",
      },
    ],
  },
];

const defaultLibraryItems = [
  {
    key: "oer-gen-01",
    title: "Kỹ năng nghiên cứu khoa học và trích dẫn học thuật chuẩn APA/IEEE",
    author: "Thư viện Đại học Công nghệ Miền Đông",
    year: "2026",
    type: "Cẩm nang OER",
    summary: "Hướng dẫn tìm kiếm học liệu mở, tổ chức tài liệu tham khảo và viết báo cáo.",
    url: "https://dspace.mit.vn/",
  },
  {
    key: "oer-gen-02",
    title: "Phương pháp tự học hiệu quả trong không gian học tập số",
    author: "Trung tâm Học liệu MIT",
    year: "2026",
    type: "Tài liệu số",
    summary: "Kỹ thuật quản lý thời gian, ghi chú hệ thống và luyện tập chủ động.",
    url: "https://dspace.mit.vn/",
  },
];

function recommendationsForCourse(course: Row) {
  const matched = libraryCatalogByKeyword.find((entry) =>
    entry.match.test(`${course.name} ${course.description || ""}`),
  );
  const base = matched ? matched.items : defaultLibraryItems;
  return base.map((item) => ({
    ...item,
    key: `${course.code}-${item.key}`,
    course_code: course.code,
  }));
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  const lower = ip.toLowerCase();
  return (
    lower === "::1" ||
    lower === "::" ||
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe80:") ||
    lower.startsWith("::ffff:127.") ||
    lower.startsWith("::ffff:10.") ||
    lower.startsWith("::ffff:169.254.") ||
    lower.startsWith("::ffff:192.168.")
  );
}

async function assertSafeExternalUrl(rawUrl: string) {
  const parsed = new URL(rawUrl);
  if (!["http:", "https:"].includes(parsed.protocol))
    throw new BadRequestException("Chỉ chấp nhận liên kết HTTP/HTTPS.");
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    (net.isIP(host) && isPrivateIp(host))
  ) {
    throw new BadRequestException("Không cho phép đồng bộ từ địa chỉ mạng nội bộ.");
  }
  const resolved = await dns.lookup(host, { all: true }).catch(() => []);
  if (!resolved.length || resolved.some((a) => isPrivateIp(a.address))) {
    throw new BadRequestException("Máy chủ đích không hợp lệ hoặc thuộc mạng nội bộ.");
  }
  return parsed;
}

function parseIcsDate(raw: string): Date | null {
  const clean = raw.trim().replace(/Z$/, "");
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?$/);
  if (!m) return null;
  const [, y, mo, d, hh = "08", mm = "00", ss = "00"] = m;
  const suffix = raw.trim().endsWith("Z") ? "Z" : "+07:00";
  const dt = new Date(`${y}-${mo}-${d}T${hh}:${mm}:${ss}${suffix}`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function parseIcsEvents(icsText: string) {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, "");
  const blocks = unfolded.split("BEGIN:VEVENT").slice(1);
  const events: Array<{
    title: string;
    starts_at: string;
    ends_at: string;
    location: string;
    description: string;
  }> = [];
  for (const blk of blocks.slice(0, 100)) {
    const body = blk.split("END:VEVENT")[0] || "";
    const getProp = (name: string) => {
      const m = body.match(new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, "mi"));
      return m ? m[1].trim().replace(/\\n/g, "\n").replace(/\\,/g, ",") : "";
    };
    const summary = getProp("SUMMARY");
    const dtStart = parseIcsDate(getProp("DTSTART"));
    if (!summary || !dtStart) continue;
    let dtEnd = parseIcsDate(getProp("DTEND"));
    if (!dtEnd || dtEnd <= dtStart) {
      dtEnd = new Date(dtStart.getTime() + 3600000);
    }
    events.push({
      title: summary.slice(0, 240),
      starts_at: dtStart.toISOString(),
      ends_at: dtEnd.toISOString(),
      location: getProp("LOCATION").slice(0, 240),
      description: getProp("DESCRIPTION").slice(0, 2000),
    });
  }
  return events;
}

@Controller("api/v1")
export class RemuiController {
  constructor(@Inject(Db) private db: Db) {}

  @Patch("courses/:sid/prefs")
  async updateCoursePrefs(@Req() req: any, @Param("sid") sid: string) {
    await access(this.db, req, sid);
    const u = user(req);
    const b = parse(
      z.object({
        starred: z.boolean().optional(),
        hidden: z.boolean().optional(),
        touch: z.boolean().optional(),
      }),
      req.body,
    );
    const existing = await this.db.one(
      "SELECT * FROM user_course_prefs WHERE user_id=$1 AND section_id=$2",
      [u.id, sid],
    );
    const starred = b.starred ?? existing?.starred ?? false;
    const hidden = b.hidden ?? existing?.hidden ?? false;
    const row = await this.db.one(
      `INSERT INTO user_course_prefs(user_id, section_id, starred, hidden, last_accessed_at)
       VALUES($1, $2, $3, $4, CASE WHEN $5 THEN now() ELSE $6 END)
       ON CONFLICT(user_id, section_id) DO UPDATE
       SET starred = EXCLUDED.starred,
           hidden = EXCLUDED.hidden,
           last_accessed_at = CASE WHEN $5 THEN now() ELSE user_course_prefs.last_accessed_at END
       RETURNING *`,
      [u.id, sid, starred, hidden, !!b.touch, existing?.last_accessed_at || null],
    );
    return ok(row);
  }

  @Get("recent-items")
  async recentItems(@Req() req: any) {
    const u = user(req);
    const rows = await this.db.q(
      `SELECT rv.section_id, rv.resource_type, rv.resource_id, rv.title, rv.href, rv.viewed_at,
              c.name AS course_name, c.code AS course_code
       FROM recent_activity_views rv
       JOIN sections s ON s.id = rv.section_id
       JOIN course_offerings o ON o.id = s.offering_id
       JOIN courses c ON c.id = o.course_id
       WHERE rv.user_id = $1
         AND ($2 OR EXISTS(SELECT 1 FROM enrollments e WHERE e.section_id = s.id AND e.user_id = $1 AND e.active))
       ORDER BY rv.viewed_at DESC
       LIMIT 20`,
      [u.id, can(req, "system.manage")],
    );
    if (rows.length) return ok(rows);
    const fallback = await this.db.q(
      `SELECT m.section_id, mi.type AS resource_type, mi.id::text AS resource_id, mi.title,
              '/courses/' || m.section_id || '?tab=overview&item=' || mi.id AS href,
              coalesce(ip.completed_at, mi.created_at) AS viewed_at,
              c.name AS course_name, c.code AS course_code
       FROM module_items mi
       JOIN modules m ON m.id = mi.module_id
       JOIN sections s ON s.id = m.section_id
       JOIN course_offerings o ON o.id = s.offering_id
       JOIN courses c ON c.id = o.course_id
       LEFT JOIN item_progress ip ON ip.item_id = mi.id AND ip.user_id = $1
       WHERE mi.deleted_at IS NULL AND m.deleted_at IS NULL
         AND mi.status = 'PUBLISHED' AND m.status = 'PUBLISHED'
         AND c.institution_id = $2
         AND ($3 OR EXISTS(SELECT 1 FROM enrollments e WHERE e.section_id = s.id AND e.user_id = $1 AND e.active))
       ORDER BY ip.completed_at DESC NULLS LAST, m.position, mi.position
       LIMIT 12`,
      [u.id, u.institution_id, can(req, "system.manage")],
    );
    return ok(fallback);
  }

  @Post("recent-items")
  async recordRecentItem(@Req() req: any) {
    const u = user(req);
    const b = parse(
      z.object({
        section_id: uuid,
        resource_type: z
          .enum(["PAGE", "URL", "VIDEO", "PDF", "AUDIO", "FILE", "FORUM", "ASSIGNMENT", "QUIZ", "COURSE"])
          .default("PAGE"),
        resource_id: z.string().trim().min(1).max(120),
        title,
        href: z
          .string()
          .trim()
          .min(1)
          .max(500)
          .refine((v) => v.startsWith("/") && !v.startsWith("//"), "Đường dẫn nội bộ không hợp lệ."),
      }),
      req.body,
    );
    await access(this.db, req, b.section_id);
    await this.db.q(
      `INSERT INTO recent_activity_views(user_id, section_id, resource_type, resource_id, title, href, viewed_at)
       VALUES($1, $2, $3, $4, $5, $6, now())
       ON CONFLICT(user_id, resource_type, resource_id) DO UPDATE
       SET title = EXCLUDED.title, href = EXCLUDED.href, viewed_at = now()`,
      [u.id, b.section_id, b.resource_type, b.resource_id, b.title, b.href],
    );
    await this.db.q(
      `INSERT INTO user_course_prefs(user_id, section_id, last_accessed_at)
       VALUES($1, $2, now())
       ON CONFLICT(user_id, section_id) DO UPDATE SET last_accessed_at = now()`,
      [u.id, b.section_id],
    );
    return ok({ recorded: true });
  }

  @Get("catalog")
  async catalog(@Req() req: any) {
    const u = user(req);
    const p = paging(req);
    const q = String(req.query.q || "").trim();
    const facultyId = String(req.query.faculty_id || "").trim();
    const level = String(req.query.level || "").trim();
    const language = String(req.query.language || "").trim();
    const sort = String(req.query.sort || "name");
    if (facultyId) parse(uuid, facultyId);
    const orderClause =
      sort === "enrolled"
        ? "enrolled_count DESC, c.name ASC"
        : sort === "lessons"
          ? "lessons_count DESC, c.name ASC"
          : "c.name ASC";

    const rows = await this.db.q(
      `SELECT s.id, s.name AS section, s.status, c.code, c.name, c.description, c.image, c.credits,
              c.skill_level, c.language,
              f.id AS faculty_id, coalesce(f.name, 'Khoa chung') AS faculty_name,
              t.name AS term, t.academic_year, t.starts_at, t.ends_at,
              (SELECT string_agg(u2.name, ', ') FROM enrollments e JOIN users u2 ON u2.id = e.user_id WHERE e.section_id = s.id AND e.kind = 'LECTURER' AND e.active) AS lecturer,
              (SELECT count(*) FROM enrollments e WHERE e.section_id = s.id AND e.kind = 'STUDENT' AND e.active) AS enrolled_count,
              (SELECT count(*) FROM module_items mi JOIN modules m ON m.id = mi.module_id WHERE m.section_id = s.id AND mi.status = 'PUBLISHED' AND m.status = 'PUBLISHED' AND mi.deleted_at IS NULL AND m.deleted_at IS NULL) AS lessons_count,
              EXISTS(SELECT 1 FROM enrollments e WHERE e.section_id = s.id AND e.user_id = $1 AND e.active) AS enrolled
       FROM sections s
       JOIN course_offerings o ON o.id = s.offering_id
       JOIN courses c ON c.id = o.course_id
       JOIN terms t ON t.id = o.term_id
       LEFT JOIN faculties f ON f.id = c.faculty_id
       WHERE c.institution_id = $2
         AND ($3 = '' OR c.name ILIKE $4 OR c.code ILIKE $4 OR c.description ILIKE $4)
         AND ($5::uuid IS NULL OR c.faculty_id = $5::uuid)
         AND ($6 = '' OR c.skill_level = $6)
         AND ($7 = '' OR c.language = $7)
       ORDER BY ${orderClause}
       LIMIT $8 OFFSET $9`,
      [
        u.id,
        u.institution_id,
        q,
        `%${q}%`,
        facultyId || null,
        level,
        language,
        p.limit,
        p.offset,
      ],
    );

    const total = Number(
      (
        await this.db.one(
          `SELECT count(*) AS n
           FROM sections s
           JOIN course_offerings o ON o.id = s.offering_id
           JOIN courses c ON c.id = o.course_id
           WHERE c.institution_id = $1
             AND ($2 = '' OR c.name ILIKE $3 OR c.code ILIKE $3 OR c.description ILIKE $3)
             AND ($4::uuid IS NULL OR c.faculty_id = $4::uuid)
             AND ($5 = '' OR c.skill_level = $5)
             AND ($6 = '' OR c.language = $6)`,
          [u.institution_id, q, `%${q}%`, facultyId || null, level, language],
        )
      )?.n || 0,
    );

    const faculties = await this.db.q(
      "SELECT id, name FROM faculties WHERE institution_id=$1 ORDER BY name",
      [u.institution_id],
    );

    return ok(
      {
        items: rows.map((r) => ({
          ...r,
          enrolled_count: Number(r.enrolled_count || 0),
          lessons_count: Number(r.lessons_count || 0),
          skill_level: r.skill_level || "Beginner",
          language: r.language || "vi",
        })),
        total,
        faculties,
      },
      p,
    );
  }

  @Get("courses/:sid/reviews")
  async courseReviews(@Req() req: any, @Param("sid") sid: string) {
    await access(this.db, req, sid);
    const reviews = await this.db.q(
      `SELECT r.id, r.section_id, r.user_id, r.rating, r.comment, r.created_at, r.updated_at, u.name AS author
       FROM course_reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.section_id = $1
       ORDER BY r.updated_at DESC
       LIMIT 100`,
      [sid],
    );
    const count = reviews.length;
    const average = count
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating), 0) / count).toFixed(1))
      : 0;
    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) distribution[Number(r.rating)] = (distribution[Number(r.rating)] || 0) + 1;
    return ok({
      average,
      count,
      distribution,
      mine: reviews.find((r) => r.user_id === user(req).id) || null,
      reviews,
    });
  }

  @Post("courses/:sid/reviews")
  async saveCourseReview(@Req() req: any, @Param("sid") sid: string) {
    await access(this.db, req, sid, "course.view", true);
    const b = parse(
      z.object({
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().max(4000).default(""),
      }),
      req.body,
    );
    const row = await this.db.one(
      `INSERT INTO course_reviews(section_id, user_id, rating, comment)
       VALUES($1, $2, $3, $4)
       ON CONFLICT(section_id, user_id) DO UPDATE
       SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = now()
       RETURNING *`,
      [sid, user(req).id, b.rating, b.comment],
    );
    await audit(this.db, req, "COURSE_REVIEW_SAVED", "course_review", row!.id, null, {
      section_id: sid,
      rating: b.rating,
    });
    return ok(row);
  }

  @Delete("courses/:sid/reviews/:rid")
  async deleteCourseReview(
    @Req() req: any,
    @Param("sid") sid: string,
    @Param("rid") rid: string,
  ) {
    const s = await access(this.db, req, sid, "course.view", true);
    const rev = await owned(this.db, "course_reviews", rid);
    if (rev.section_id !== sid) throw new BadRequestException();
    if (rev.user_id !== user(req).id && !s.manage)
      throw new ForbiddenException("Bạn không có quyền xóa đánh giá này.");
    await this.db.q("DELETE FROM course_reviews WHERE id=$1", [rid]);
    await audit(this.db, req, "COURSE_REVIEW_DELETED", "course_review", rid);
    return ok({ deleted: true });
  }

  @Get("courses/:sid/activities")
  async courseActivities(@Req() req: any, @Param("sid") sid: string) {
    const s = await access(this.db, req, sid);
    const uid = user(req).id;
    const [resources, assignments, quizzes, discussions, announcements] = await Promise.all([
      this.db.q(
        `SELECT mi.id, mi.title, mi.type, mi.status, m.title AS module_title, ip.completed_at
         FROM module_items mi
         JOIN modules m ON m.id = mi.module_id
         LEFT JOIN item_progress ip ON ip.item_id = mi.id AND ip.user_id = $2
         WHERE m.section_id = $1 AND mi.deleted_at IS NULL AND m.deleted_at IS NULL
           AND ($3 OR (mi.status = 'PUBLISHED' AND m.status = 'PUBLISHED'))
         ORDER BY m.position, mi.position`,
        [sid, uid, s.manage],
      ),
      this.db.q(
        `SELECT a.id, a.title, a.due_at, a.points, a.status,
                (SELECT max(created_at) FROM submissions sub WHERE sub.assignment_id = a.id AND sub.user_id = $2) AS submitted_at
         FROM assignments a
         WHERE a.section_id = $1 AND a.deleted_at IS NULL AND ($3 OR a.status = 'PUBLISHED')
         ORDER BY a.due_at`,
        [sid, uid, s.manage],
      ),
      this.db.q(
        `SELECT q.id, q.title, q.closes_at, q.duration_minutes, q.status,
                (SELECT count(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = $2) AS attempts
         FROM quizzes q
         WHERE q.section_id = $1 AND q.deleted_at IS NULL AND ($3 OR q.status = 'PUBLISHED')
         ORDER BY q.closes_at`,
        [sid, uid, s.manage],
      ),
      this.db.q(
        `SELECT d.id, d.title, d.locked, d.created_at,
                (SELECT count(*) FROM discussion_posts dp WHERE dp.discussion_id = d.id) AS replies
         FROM discussions d
         WHERE d.section_id = $1
         ORDER BY d.pinned DESC, d.created_at DESC`,
        [sid],
      ),
      this.db.q(
        `SELECT a.id, a.title, a.pinned, a.publish_at
         FROM announcements a
         WHERE a.section_id = $1 AND ($2 OR (a.publish_at <= now() AND (a.expires_at IS NULL OR a.expires_at > now())))
         ORDER BY a.pinned DESC, a.publish_at DESC`,
        [sid, s.manage],
      ),
    ]);
    return ok({ resources, assignments, quizzes, discussions, announcements });
  }

  @Get("grades/overview")
  async gradesOverview(@Req() req: any) {
    const u = user(req);
    const isAdmin = can(req, "system.manage");
    const rows = await this.db.q(
      `SELECT s.id AS section_id, c.code, c.name, s.name AS section, t.name AS term, t.academic_year,
              (SELECT count(*) FROM grades g WHERE g.section_id = s.id AND g.user_id = $1 AND g.status = 'RELEASED') AS graded_items,
              (SELECT round(avg(g.score / g.max_score * 100), 1) FROM grades g WHERE g.section_id = s.id AND g.user_id = $1 AND g.status = 'RELEASED') AS avg_percent,
              (SELECT round(sum(g.score), 2) FROM grades g WHERE g.section_id = s.id AND g.user_id = $1 AND g.status = 'RELEASED') AS total_score,
              (SELECT round(sum(g.max_score), 2) FROM grades g WHERE g.section_id = s.id AND g.user_id = $1 AND g.status = 'RELEASED') AS total_max
       FROM sections s
       JOIN course_offerings o ON o.id = s.offering_id
       JOIN courses c ON c.id = o.course_id
       JOIN terms t ON t.id = o.term_id
       WHERE c.institution_id = $2
         AND ($3 OR EXISTS(SELECT 1 FROM enrollments e WHERE e.section_id = s.id AND e.user_id = $1 AND e.active))
       ORDER BY c.name`,
      [u.id, u.institution_id, isAdmin],
    );
    return ok(rows);
  }

  @Get("preferences")
  async getPreferences(@Req() req: any) {
    const u = user(req);
    const row = await this.db.one("SELECT * FROM user_preferences WHERE user_id=$1", [u.id]);
    return ok(
      row || {
        user_id: u.id,
        language: "vi",
        editor_mode: "rich",
        forum_digest: "none",
        calendar_start_day: "monday",
        accessibility_disabled: false,
        accessibility_settings: {},
        dashboard_layout: {},
      },
    );
  }

  @Patch("preferences")
  async updatePreferences(@Req() req: any) {
    const u = user(req);
    const b = parse(
      z.object({
        language: z.enum(["vi", "en"]).optional(),
        editor_mode: z.enum(["rich", "plain"]).optional(),
        forum_digest: z.enum(["none", "daily", "subjects"]).optional(),
        calendar_start_day: z.enum(["monday", "sunday"]).optional(),
        accessibility_disabled: z.boolean().optional(),
        accessibility_settings: z
          .object({
            fontScale: z.number().min(85).max(140).optional(),
            highContrast: z.boolean().optional(),
            highlightLinks: z.boolean().optional(),
            readableFont: z.boolean().optional(),
            grayscale: z.boolean().optional(),
          })
          .optional(),
        dashboard_layout: z
          .object({
            hideLibrary: z.boolean().optional(),
            hideTimeline: z.boolean().optional(),
            hideCalendar: z.boolean().optional(),
          })
          .optional(),
      }),
      req.body,
    );
    const prev =
      (await this.db.one("SELECT * FROM user_preferences WHERE user_id=$1", [u.id])) || {};
    const merged = {
      language: b.language ?? prev.language ?? "vi",
      editor_mode: b.editor_mode ?? prev.editor_mode ?? "rich",
      forum_digest: b.forum_digest ?? prev.forum_digest ?? "none",
      calendar_start_day: b.calendar_start_day ?? prev.calendar_start_day ?? "monday",
      accessibility_disabled: b.accessibility_disabled ?? prev.accessibility_disabled ?? false,
      accessibility_settings: {
        ...(prev.accessibility_settings || {}),
        ...(b.accessibility_settings || {}),
      },
      dashboard_layout: {
        ...(prev.dashboard_layout || {}),
        ...(b.dashboard_layout || {}),
      },
    };
    const row = await this.db.one(
      `INSERT INTO user_preferences(user_id, language, editor_mode, forum_digest, calendar_start_day, accessibility_disabled, accessibility_settings, dashboard_layout, updated_at)
       VALUES($1, $2, $3, $4, $5, $6, $7, $8, now())
       ON CONFLICT(user_id) DO UPDATE
       SET language = EXCLUDED.language,
           editor_mode = EXCLUDED.editor_mode,
           forum_digest = EXCLUDED.forum_digest,
           calendar_start_day = EXCLUDED.calendar_start_day,
           accessibility_disabled = EXCLUDED.accessibility_disabled,
           accessibility_settings = EXCLUDED.accessibility_settings,
           dashboard_layout = EXCLUDED.dashboard_layout,
           updated_at = now()
       RETURNING *`,
      [
        u.id,
        merged.language,
        merged.editor_mode,
        merged.forum_digest,
        merged.calendar_start_day,
        merged.accessibility_disabled,
        JSON.stringify(merged.accessibility_settings),
        JSON.stringify(merged.dashboard_layout),
      ],
    );
    return ok(row);
  }

  @Get("private-files")
  async listPrivateFiles(@Req() req: any) {
    const u = user(req);
    const folder = String(req.query.folder || "").trim();
    const files = await this.db.q(
      `SELECT id, folder, name, mime, size, created_at
       FROM user_private_files
       WHERE owner_id = $1 AND ($2 = '' OR folder = $2)
       ORDER BY folder, created_at DESC
       LIMIT 200`,
      [u.id, folder],
    );
    const usedBytes = Number(
      (
        await this.db.one(
          "SELECT coalesce(sum(size), 0) AS used FROM user_private_files WHERE owner_id = $1",
          [u.id],
        )
      )?.used || 0,
    );
    const folders = await this.db.q(
      "SELECT path FROM user_private_folders WHERE owner_id=$1 ORDER BY path",
      [u.id],
    );
    return ok({
      files,
      folders: Array.from(
        new Set(["/", ...folders.map((f) => f.path), ...files.map((f) => f.folder || "/")]),
      ).sort(),
      used_bytes: usedBytes,
      quota_bytes: maxUserQuota,
      max_file_bytes: maxFileSize,
    });
  }

  @Post("private-files/folders")
  async createPrivateFolder(@Req() req: any) {
    const u = user(req);
    const b = parse(
      z.object({
        path: z
          .string()
          .trim()
          .min(1)
          .max(80)
          .transform((v) => (v.startsWith("/") ? v : `/${v}`))
          .refine(
            (v) => /^\/[a-zA-Z0-9_\-\s/]+$/.test(v) && !v.includes(".."),
            "Tên thư mục không hợp lệ.",
          ),
      }),
      req.body,
    );
    await this.db.q(
      "INSERT INTO user_private_folders(owner_id, path) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [u.id, b.path],
    );
    return ok({ path: b.path });
  }

  @Delete("private-files/folders")
  async deletePrivateFolder(@Req() req: any) {
    const u = user(req);
    const folder = String(req.query.path || "").trim();
    if (!folder || folder === "/")
      throw new BadRequestException("Không thể xóa thư mục gốc.");
    await this.db.tx(async (tx) => {
      await tx.q(
        "UPDATE user_private_files SET folder='/' WHERE owner_id=$1 AND folder=$2",
        [u.id, folder],
      );
      await tx.q(
        "DELETE FROM user_private_folders WHERE owner_id=$1 AND path=$2",
        [u.id, folder],
      );
    });
    return ok({ deleted: true });
  }

  @Post("private-files")
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: maxFileSize, files: 1 } }),
  )
  async uploadPrivateFile(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    const u = user(req);
    if (!file) throw new BadRequestException("Chưa chọn tệp.");
    const folderRaw = String(req.body?.folder || "/").trim();
    const folder = /^\/[a-zA-Z0-9_\-\s/]*$/.test(folderRaw) && folderRaw.length <= 80 ? folderRaw : "/";
    const mime = await validatePrivateFile(file.originalname, file.buffer);
    const used = Number(
      (
        await this.db.one(
          "SELECT coalesce(sum(size), 0) AS used FROM user_private_files WHERE owner_id = $1",
          [u.id],
        )
      )?.used || 0,
    );
    if (used + file.size > maxUserQuota)
      throw new BadRequestException("Đã vượt quá giới hạn dung lượng 100 MB.");
    const key = `priv-${id()}`;
    const container = blobContainer();
    if (container) {
      await container.getBlockBlobClient(key).uploadData(file.buffer, {
        blobHTTPHeaders: { blobContentType: mime },
      });
    } else {
      const dir = path.resolve(".data/files");
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, key), file.buffer, { flag: "wx" });
    }
    const row = await this.db.one(
      `INSERT INTO user_private_files(owner_id, folder, name, mime, size, storage_key, checksum)
       VALUES($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, folder, name, mime, size, created_at`,
      [
        u.id,
        folder,
        path.basename(file.originalname),
        mime,
        file.size,
        key,
        hash(file.buffer),
      ],
    );
    return ok(row);
  }

  @Get("private-files/:id")
  async downloadPrivateFile(@Req() req: any, @Res() res: any, @Param("id") fid: string) {
    const f = await owned(this.db, "user_private_files", fid);
    if (f.owner_id !== user(req).id) throw new ForbiddenException();
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", f.mime);
    res.setHeader(
      "Content-Disposition",
      `${req.query.inline === "1" && /^(image\/|audio\/|video\/|application\/pdf$)/.test(f.mime) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    );
    const container = blobContainer();
    if (container) {
      const data = await container.getBlockBlobClient(f.storage_key).downloadToBuffer();
      return res.send(data);
    }
    return res.send(await fs.readFile(path.resolve(".data/files", f.storage_key)));
  }

  @Delete("private-files/:id")
  async deletePrivateFile(@Req() req: any, @Param("id") fid: string) {
    const f = await owned(this.db, "user_private_files", fid);
    if (f.owner_id !== user(req).id) throw new ForbiddenException();
    await this.db.q("DELETE FROM user_private_files WHERE id=$1 AND owner_id=$2", [
      fid,
      user(req).id,
    ]);
    const container = blobContainer();
    if (container) {
      await container.getBlockBlobClient(f.storage_key).deleteIfExists().catch(() => {});
    } else {
      await fs.unlink(path.resolve(".data/files", f.storage_key)).catch(() => {});
    }
    await audit(this.db, req, "PRIVATE_FILE_DELETED", "private_file", fid, {
      name: f.name,
    });
    return ok({ deleted: true });
  }

  @Post("reports/heartbeat")
  async recordHeartbeat(@Req() req: any) {
    const u = user(req);
    const b = parse(
      z.object({
        section_id: uuid.nullable().optional(),
        seconds: z.number().int().min(10).max(300).default(60),
      }),
      req.body || {},
    );
    if (b.section_id) await access(this.db, req, b.section_id);
    await this.db.q(
      "INSERT INTO study_heartbeats(user_id, section_id, seconds) VALUES($1,$2,$3)",
      [u.id, b.section_id || null, b.seconds],
    );
    return ok({ recorded: true });
  }

  @Get("reports/me")
  async personalReports(@Req() req: any) {
    const u = user(req);
    const range = String(req.query.range || "7d");
    const days = range === "last_year" ? 365 : range === "last_month" ? 30 : range === "last_week" ? 14 : 7;
    const isAdmin = can(req, "system.manage");

    const courses = await this.db.q(
      `SELECT s.id, c.code, c.name, s.name AS section, t.name AS term, t.academic_year,
              (SELECT count(*) FROM module_items mi JOIN modules m ON m.id = mi.module_id WHERE m.section_id = s.id AND mi.status = 'PUBLISHED' AND m.status = 'PUBLISHED' AND mi.deleted_at IS NULL AND m.deleted_at IS NULL) AS total_items,
              (SELECT count(*) FROM item_progress ip JOIN module_items mi ON mi.id = ip.item_id JOIN modules m ON m.id = mi.module_id WHERE m.section_id = s.id AND ip.user_id = $1 AND mi.deleted_at IS NULL AND m.deleted_at IS NULL AND mi.status = 'PUBLISHED' AND m.status = 'PUBLISHED') AS completed_items,
              (SELECT count(*) FROM assignments a WHERE a.section_id = s.id AND a.status = 'PUBLISHED' AND a.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM submissions sub WHERE sub.assignment_id = a.id AND sub.user_id = $1)) AS pending_assignments
       FROM sections s
       JOIN course_offerings o ON o.id = s.offering_id
       JOIN courses c ON c.id = o.course_id
       JOIN terms t ON t.id = o.term_id
       WHERE c.institution_id = $2
         AND ($3 OR EXISTS(SELECT 1 FROM enrollments e WHERE e.section_id = s.id AND e.user_id = $1 AND e.active))
       ORDER BY c.name`,
      [u.id, u.institution_id, isAdmin],
    );

    const enrolled = courses.length;
    const completedCourses = courses.filter(
      (c) => Number(c.total_items) > 0 && Number(c.completed_items) >= Number(c.total_items),
    ).length;
    const completedActivities = courses.reduce((s, c) => s + Number(c.completed_items || 0), 0);
    const pendingActivities = courses.reduce((s, c) => s + Number(c.pending_assignments || 0), 0);

    const activityRows = await this.db.q(
      `SELECT to_char(ts AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS day, count(*) AS actions
       FROM (
         SELECT completed_at AS ts FROM item_progress WHERE user_id = $1 AND completed_at >= now() - ($2 || ' days')::interval
         UNION ALL
         SELECT created_at AS ts FROM submissions WHERE user_id = $1 AND created_at >= now() - ($2 || ' days')::interval
         UNION ALL
         SELECT started_at AS ts FROM quiz_attempts WHERE user_id = $1 AND started_at >= now() - ($2 || ' days')::interval
         UNION ALL
         SELECT created_at AS ts FROM discussion_posts WHERE author_id = $1 AND created_at >= now() - ($2 || ' days')::interval
         UNION ALL
         SELECT viewed_at AS ts FROM recent_activity_views WHERE user_id = $1 AND viewed_at >= now() - ($2 || ' days')::interval
       ) events
       GROUP BY day
       ORDER BY day`,
      [u.id, String(days)],
    );

    const hbRows = await this.db.q(
      `SELECT to_char(recorded_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS day,
              sum(seconds) AS secs
       FROM study_heartbeats
       WHERE user_id = $1 AND recorded_at >= now() - ($2 || ' days')::interval
       GROUP BY day`,
      [u.id, String(days)],
    );
    const hbMap = new Map(hbRows.map((r) => [r.day, Math.round(Number(r.secs || 0) / 60)]));
    const hasRealTelemetry = hbRows.length > 0;

    const actionMap = new Map(activityRows.map((r) => [r.day, Number(r.actions)]));
    const seriesDays = Math.min(days, 14);
    const series: Array<{ day: string; label: string; actions: number; minutes: number }> = [];
    for (let i = seriesDays - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const vn = new Date(d.getTime() + 7 * 3600000);
      const key = vn.toISOString().slice(0, 10);
      const actions = actionMap.get(key) || 0;
      const realMins = hbMap.get(key) || 0;
      series.push({
        day: key,
        label: `${String(vn.getUTCDate()).padStart(2, "0")}/${String(vn.getUTCMonth() + 1).padStart(2, "0")}`,
        actions,
        minutes: hasRealTelemetry ? realMins : actions * 12,
      });
    }
    const totalMinutes = series.reduce((s, x) => s + x.minutes, 0);

    return ok({
      range,
      telemetry_mode: hasRealTelemetry ? "REAL_HEARTBEAT" : "ACTIVITY_ESTIMATE",
      summary: {
        enrolled,
        completed_courses: completedCourses,
        completed_activities: completedActivities,
        pending_activities: pendingActivities,
        estimated_minutes: totalMinutes,
      },
      series,
      courses: courses.map((c) => {
        const total = Number(c.total_items || 0);
        const done = Number(c.completed_items || 0);
        return {
          ...c,
          total_items: total,
          completed_items: done,
          percent: total ? Math.round((done / total) * 100) : 0,
        };
      }),
    });
  }

  @Get("reports/custom")
  async customReports(@Req() req: any) {
    const u = user(req);
    const [courseCount, blogCount, gradeCount, attCount] = await Promise.all([
      this.db.one(
        "SELECT count(*) AS n FROM enrollments WHERE user_id=$1 AND active=true",
        [u.id],
      ),
      this.db.one(
        "SELECT count(*) AS n FROM blog_posts WHERE user_id=$1 OR visibility='SITE'",
        [u.id],
      ),
      this.db.one(
        "SELECT count(*) AS n FROM grades WHERE user_id=$1 AND status='RELEASED'",
        [u.id],
      ),
      this.db.one(
        "SELECT count(*) AS n FROM attendance_records WHERE user_id=$1",
        [u.id],
      ),
    ]);
    const now = new Date().toISOString();
    return ok([
      {
        id: "course-progress",
        name: "Báo cáo tiến độ học phần",
        source: "Khóa học & Học liệu",
        tags: ["Tiến độ", "Học phần"],
        created_at: now,
        updated_at: now,
        editor: u.name,
        records: Number(courseCount?.n || 0),
        href: "/reports",
      },
      {
        id: "grades-overview",
        name: "Tổng hợp kết quả đánh giá đã công bố",
        source: "Sổ điểm",
        tags: ["Điểm số", "Đánh giá"],
        created_at: now,
        updated_at: now,
        editor: u.name,
        records: Number(gradeCount?.n || 0),
        href: "/grades",
      },
      {
        id: "attendance-summary",
        name: "Báo cáo chuyên cần cá nhân",
        source: "Điểm danh",
        tags: ["Chuyên cần"],
        created_at: now,
        updated_at: now,
        editor: u.name,
        records: Number(attCount?.n || 0),
        href: "/courses",
      },
      {
        id: "blogs-report",
        name: "Báo cáo bài viết Blog học tập",
        source: "Các blog",
        tags: ["Blog", "Cộng đồng"],
        created_at: now,
        updated_at: now,
        editor: u.name,
        records: Number(blogCount?.n || 0),
        href: "/blogs",
      },
    ]);
  }

  @Get("library-hub")
  async libraryHub(@Req() req: any) {
    const u = user(req);
    const isAdmin = can(req, "system.manage");
    const courses = await this.db.q(
      `SELECT s.id, c.code, c.name, c.description, t.name AS term, t.academic_year, t.ends_at,
              coalesce(f.name, 'Khoa Công nghệ – Kỹ thuật') AS faculty_name
       FROM sections s
       JOIN course_offerings o ON o.id = s.offering_id
       JOIN courses c ON c.id = o.course_id
       JOIN terms t ON t.id = o.term_id
       LEFT JOIN faculties f ON f.id = c.faculty_id
       WHERE c.institution_id = $2
         AND ($3 OR EXISTS(SELECT 1 FROM enrollments e WHERE e.section_id = s.id AND e.user_id = $1 AND e.active))
       ORDER BY t.ends_at ASC, c.name ASC`,
      [u.id, u.institution_id, isAdmin],
    );
    const saved = await this.db.q(
      "SELECT * FROM library_saved_items WHERE user_id=$1 ORDER BY saved_at DESC LIMIT 100",
      [u.id],
    );
    const customResources = await this.db.q(
      "SELECT * FROM library_resources WHERE institution_id=$1 ORDER BY created_at DESC LIMIT 200",
      [u.institution_id],
    );
    const savedKeys = new Set(saved.map((x) => x.item_key));
    return ok({
      links: [
        { key: "congthongtin", label: "Cổng thông tin", href: process.env.MIT_PORTAL_URL || "https://mit.vn/" },
        { key: "thuvien", label: "Trang chủ Thư viện", href: process.env.MIT_LIBRARY_URL || "https://thuvien.mit.vn/" },
        { key: "koha", label: "Tài liệu truyền thống", href: process.env.MIT_KOHA_URL || "https://koha.mit.vn/" },
        { key: "dspace", label: "Tài liệu số", href: process.env.MIT_DSPACE_URL || "https://dspace.mit.vn/" },
        { key: "room_booking", label: "Đặt phòng đọc", href: process.env.MIT_ROOM_BOOKING_URL || "https://thuvien.mit.vn/" },
      ],
      borrowed: [],
      borrow_history: [],
      room_bookings: [],
      saved,
      recent_digital: saved.slice(0, 5),
      courses: courses.map((c) => {
        const daysLeft = Math.max(
          0,
          Math.ceil((new Date(c.ends_at).getTime() - Date.now()) / 86400000),
        );
        const adminMatches = customResources
          .filter(
            (r) =>
              (r.course_code && r.course_code === c.code) ||
              (r.keyword &&
                `${c.name} ${c.description || ""}`
                  .toLowerCase()
                  .includes(String(r.keyword).toLowerCase())),
          )
          .map((r) => ({
            key: `lib-${r.id}`,
            title: r.title,
            author: r.author,
            year: r.year,
            type: r.type,
            summary: r.summary,
            url: r.url,
            course_code: c.code,
          }));
        const recs = [...adminMatches, ...recommendationsForCourse(c)];
        return {
          ...c,
          days_left: daysLeft,
          recommendations: recs.map((item) => ({
            ...item,
            saved: savedKeys.has(item.key),
          })),
        };
      }),
    });
  }

  @Post("admin/library-resources")
  async addLibraryResource(@Req() req: any) {
    const u = user(req);
    if (!can(req, "system.manage")) throw new ForbiddenException();
    const b = parse(
      z.object({
        course_code: z.string().trim().max(60).default(""),
        keyword: z.string().trim().max(80).default(""),
        title,
        author: z.string().trim().max(160).default("Thư viện MITUNI"),
        year: z.string().trim().max(10).default("2026"),
        type: z.string().trim().max(60).default("Tài liệu OER"),
        summary: z.string().trim().max(1000).default(""),
        url: url.default("https://dspace.mit.vn/"),
      }),
      req.body,
    );
    const row = await this.db.one(
      "INSERT INTO library_resources(institution_id,course_code,keyword,title,author,year,type,summary,url,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *",
      [
        u.institution_id,
        b.course_code,
        b.keyword,
        b.title,
        b.author,
        b.year,
        b.type,
        b.summary,
        b.url,
        u.id,
      ],
    );
    await audit(this.db, req, "LIBRARY_RESOURCE_CREATED", "library_resource", row!.id);
    return ok(row);
  }

  @Post("library-hub/save")
  async saveLibraryItem(@Req() req: any) {
    const u = user(req);
    const b = parse(
      z.object({
        item_key: z.string().trim().min(1).max(120),
        title,
        category: z.string().trim().max(80).default("OER"),
        course_code: z.string().trim().max(60).default(""),
        url: url.optional().or(z.literal("")),
      }),
      req.body,
    );
    const row = await this.db.one(
      `INSERT INTO library_saved_items(user_id, item_key, title, category, course_code, url)
       VALUES($1, $2, $3, $4, $5, $6)
       ON CONFLICT(user_id, item_key) DO UPDATE SET saved_at = now()
       RETURNING *`,
      [u.id, b.item_key, b.title, b.category, b.course_code, b.url || ""],
    );
    return ok(row);
  }

  @Delete("library-hub/save/:key")
  async unsaveLibraryItem(@Req() req: any, @Param("key") key: string) {
    await this.db.q(
      "DELETE FROM library_saved_items WHERE user_id=$1 AND item_key=$2",
      [user(req).id, key],
    );
    return ok({ removed: true });
  }

  @Get("blogs")
  async listBlogs(@Req() req: any) {
    const u = user(req);
    const scope = String(req.query.scope || "all");
    return ok(
      await this.db.q(
        `SELECT b.*, u.name AS author
         FROM blog_posts b
         JOIN users u ON u.id = b.user_id
         WHERE u.institution_id = $2
           AND (($3 = 'mine' AND b.user_id = $1) OR ($3 <> 'mine' AND (b.user_id = $1 OR b.visibility = 'SITE')))
         ORDER BY b.created_at DESC
         LIMIT 100`,
        [u.id, u.institution_id, scope],
      ),
    );
  }

  @Post("blogs")
  async createBlog(@Req() req: any) {
    const u = user(req);
    const b = parse(
      z.object({
        title,
        content: text,
        tags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
        visibility: z.enum(["PRIVATE", "SITE"]).default("SITE"),
      }),
      req.body,
    );
    const row = await this.db.one(
      `INSERT INTO blog_posts(user_id, title, content, tags, visibility)
       VALUES($1, $2, $3, $4, $5)
       RETURNING *`,
      [u.id, b.title, b.content, JSON.stringify(b.tags), b.visibility],
    );
    await audit(this.db, req, "BLOG_CREATED", "blog_post", row!.id);
    return ok(row);
  }

  @Patch("blogs/:id")
  async updateBlog(@Req() req: any, @Param("id") bid: string) {
    const old = await owned(this.db, "blog_posts", bid);
    if (old.user_id !== user(req).id && !can(req, "system.manage"))
      throw new ForbiddenException();
    const b = parse(
      z.object({
        title: title.optional(),
        content: text.optional(),
        tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
        visibility: z.enum(["PRIVATE", "SITE"]).optional(),
      }),
      req.body,
    );
    const row = await this.db.one(
      `UPDATE blog_posts
       SET title=coalesce($2,title),
           content=coalesce($3,content),
           tags=coalesce($4,tags),
           visibility=coalesce($5,visibility),
           updated_at=now()
       WHERE id=$1 RETURNING *`,
      [bid, b.title, b.content, b.tags ? JSON.stringify(b.tags) : null, b.visibility],
    );
    await audit(this.db, req, "BLOG_UPDATED", "blog_post", bid);
    return ok(row);
  }

  @Delete("blogs/:id")
  async deleteBlog(@Req() req: any, @Param("id") bid: string) {
    const b = await owned(this.db, "blog_posts", bid);
    if (b.user_id !== user(req).id && !can(req, "system.manage"))
      throw new ForbiddenException();
    await this.db.q("DELETE FROM blog_posts WHERE id=$1", [bid]);
    return ok({ deleted: true });
  }

  @Get("badges")
  async badges(@Req() req: any) {
    const u = user(req);
    const [manual, progressCount, submissionCount, discussionCount] = await Promise.all([
      this.db.q("SELECT * FROM user_badges WHERE user_id=$1 ORDER BY awarded_at DESC", [u.id]),
      this.db.one("SELECT count(*) AS n FROM item_progress WHERE user_id=$1", [u.id]),
      this.db.one("SELECT count(*) AS n FROM submissions WHERE user_id=$1", [u.id]),
      this.db.one("SELECT count(*) AS n FROM discussion_posts WHERE author_id=$1", [u.id]),
    ]);
    const auto: Row[] = [];
    if (Number(progressCount?.n || 0) >= 1)
      auto.push({
        id: "auto-first-lesson",
        title: "Khởi động học tập số",
        description: "Đã hoàn thành bài học đầu tiên trên MITUNI LMS.",
        issuer: "MIT University",
        criteria: "Hoàn thành ít nhất 1 mục học liệu",
        awarded_at: new Date().toISOString(),
        automatic: true,
      });
    if (Number(submissionCount?.n || 0) >= 1)
      auto.push({
        id: "auto-first-submit",
        title: "Hoàn thành nhiệm vụ",
        description: "Đã nộp bài tập đầu tiên đúng quy trình.",
        issuer: "MIT University",
        criteria: "Có ít nhất 1 bài nộp",
        awarded_at: new Date().toISOString(),
        automatic: true,
      });
    if (Number(discussionCount?.n || 0) >= 1)
      auto.push({
        id: "auto-contributor",
        title: "Người kết nối tri thức",
        description: "Đã tham gia thảo luận trong diễn đàn học phần.",
        issuer: "MIT University",
        criteria: "Có ít nhất 1 bài đăng thảo luận",
        awarded_at: new Date().toISOString(),
        automatic: true,
      });
    return ok([...manual, ...auto]);
  }

  @Get("learning-plans")
  async listLearningPlans(@Req() req: any) {
    const u = user(req);
    const plans = await this.db.q(
      "SELECT * FROM learning_plans WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50",
      [u.id],
    );
    const competencies = await this.db.q(
      `SELECT lo.id, lo.code, lo.description, lo.plo, lo.threshold, c.name AS course_name, s.id AS section_id,
              (SELECT sum(g.score / g.max_score * 100 * om.weight / 100)
               FROM outcome_mappings om
               JOIN grades g ON g.source_id = om.assignment_id AND g.source_type = 'ASSIGNMENT' AND g.user_id = $1 AND g.status = 'RELEASED'
               WHERE om.outcome_id = lo.id) AS attainment
       FROM learning_outcomes lo
       JOIN sections s ON s.id = lo.section_id
       JOIN course_offerings o ON o.id = s.offering_id
       JOIN courses c ON c.id = o.course_id
       JOIN enrollments e ON e.section_id = s.id AND e.user_id = $1 AND e.active
       ORDER BY c.name, lo.code`,
      [u.id],
    );
    return ok({ plans, competencies });
  }

  @Post("learning-plans")
  async createLearningPlan(@Req() req: any) {
    const u = user(req);
    const b = parse(
      z.object({
        name: title,
        description: z.string().trim().max(4000).default(""),
        status: z.enum(["DRAFT", "ACTIVE", "COMPLETED"]).default("ACTIVE"),
        due_at: date.nullable().optional(),
      }),
      req.body,
    );
    const row = await this.db.one(
      `INSERT INTO learning_plans(user_id, name, description, status, due_at)
       VALUES($1, $2, $3, $4, $5)
       RETURNING *`,
      [u.id, b.name, b.description, b.status, b.due_at || null],
    );
    return ok(row);
  }

  @Patch("learning-plans/:id")
  async updateLearningPlan(@Req() req: any, @Param("id") pid: string) {
    const plan = await owned(this.db, "learning_plans", pid);
    if (plan.user_id !== user(req).id) throw new ForbiddenException();
    const b = parse(
      z.object({
        name: title.optional(),
        description: z.string().trim().max(4000).optional(),
        status: z.enum(["DRAFT", "ACTIVE", "COMPLETED"]).optional(),
      }),
      req.body,
    );
    const row = await this.db.one(
      `UPDATE learning_plans
       SET name = coalesce($2, name),
           description = coalesce($3, description),
           status = coalesce($4, status)
       WHERE id = $1
       RETURNING *`,
      [pid, b.name, b.description, b.status],
    );
    return ok(row);
  }

  @Delete("learning-plans/:id")
  async deleteLearningPlan(@Req() req: any, @Param("id") pid: string) {
    const plan = await owned(this.db, "learning_plans", pid);
    if (plan.user_id !== user(req).id) throw new ForbiddenException();
    await this.db.q("DELETE FROM learning_plans WHERE id=$1", [pid]);
    return ok({ deleted: true });
  }

  @Get("calendar/subscriptions")
  async calendarSubscriptions(@Req() req: any) {
    return ok(
      await this.db.q(
        "SELECT * FROM calendar_subscriptions WHERE user_id=$1 ORDER BY created_at DESC",
        [user(req).id],
      ),
    );
  }

  @Post("calendar/subscriptions")
  async addCalendarSubscription(@Req() req: any) {
    const b = parse(
      z.object({
        name: title,
        url,
        event_type: z.enum(["USER", "COURSE", "CATEGORY", "SITE"]).default("USER"),
      }),
      req.body,
    );
    const row = await this.db.one(
      `INSERT INTO calendar_subscriptions(user_id, name, url, event_type)
       VALUES($1, $2, $3, $4)
       RETURNING *`,
      [user(req).id, b.name, b.url, b.event_type],
    );
    return ok(row);
  }

  @Delete("calendar/subscriptions/:id")
  async deleteCalendarSubscription(@Req() req: any, @Param("id") cid: string) {
    const sub = await owned(this.db, "calendar_subscriptions", cid);
    if (sub.user_id !== user(req).id) throw new ForbiddenException();
    await this.db.q("DELETE FROM calendar_subscriptions WHERE id=$1", [cid]);
    return ok({ deleted: true });
  }

  @Post("calendar/subscriptions/:id/sync")
  async syncCalendarSubscription(@Req() req: any, @Param("id") cid: string) {
    const sub = await owned(this.db, "calendar_subscriptions", cid);
    if (sub.user_id !== user(req).id) throw new ForbiddenException();
    await assertSafeExternalUrl(sub.url);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    let rawText = "";
    try {
      const res = await fetch(sub.url, {
        signal: ctrl.signal,
        redirect: "error",
        headers: { Accept: "text/calendar, text/plain" },
      });
      if (!res.ok)
        throw new BadRequestException(`Không thể tải lịch ngoài (HTTP ${res.status}).`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 512 * 1024)
        throw new BadRequestException("Tệp lịch .ics vượt giới hạn 512 KB.");
      rawText = buf.toString("utf8");
    } catch (e: any) {
      if (e instanceof BadRequestException) throw e;
      throw new BadRequestException("Không thể kết nối máy chủ lịch ngoài.");
    } finally {
      clearTimeout(timer);
    }
    const events = parseIcsEvents(rawText);
    let imported = 0;
    await this.db.tx(async (tx) => {
      for (const ev of events) {
        const exists = await tx.one(
          "SELECT 1 FROM calendar_events WHERE owner_id=$1 AND title=$2 AND starts_at=$3 LIMIT 1",
          [user(req).id, ev.title, ev.starts_at],
        );
        if (exists) continue;
        await tx.q(
          "INSERT INTO calendar_events(owner_id,title,kind,starts_at,ends_at,location,description,scope) VALUES($1,$2,'REMINDER',$3,$4,$5,$6,$7)",
          [
            user(req).id,
            ev.title,
            ev.starts_at,
            ev.ends_at,
            ev.location,
            ev.description,
            sub.event_type || "USER",
          ],
        );
        imported += 1;
      }
    });
    return ok({ parsed: events.length, imported });
  }

  @Get("profile/summary")
  async profileSummary(@Req() req: any) {
    const u = user(req);
    const [contacts, discussions, blogs, manualBadges, progressCount, submissionCount, faculty] =
      await Promise.all([
        this.db.one(
          `SELECT count(DISTINCT u2.id) AS n
           FROM users u2
           JOIN enrollments e ON e.user_id = u2.id
           JOIN enrollments me ON me.section_id = e.section_id
           WHERE me.user_id = $1 AND e.active AND me.active AND u2.id <> $1`,
          [u.id],
        ),
        this.db.one("SELECT count(*) AS n FROM discussion_posts WHERE author_id=$1", [u.id]),
        this.db.one("SELECT count(*) AS n FROM blog_posts WHERE user_id=$1", [u.id]),
        this.db.one("SELECT count(*) AS n FROM user_badges WHERE user_id=$1", [u.id]),
        this.db.one("SELECT count(*) AS n FROM item_progress WHERE user_id=$1", [u.id]),
        this.db.one("SELECT count(*) AS n FROM submissions WHERE user_id=$1", [u.id]),
        u.faculty_id
          ? this.db.one("SELECT name FROM faculties WHERE id=$1", [u.faculty_id])
          : Promise.resolve(undefined),
      ]);
    const autoBadgeCount =
      (Number(progressCount?.n || 0) >= 1 ? 1 : 0) +
      (Number(submissionCount?.n || 0) >= 1 ? 1 : 0) +
      (Number(discussions?.n || 0) >= 1 ? 1 : 0);
    return ok({
      contacts: Number(contacts?.n || 0),
      discussions: Number(discussions?.n || 0),
      blogs: Number(blogs?.n || 0),
      badges: Number(manualBadges?.n || 0) + autoBadgeCount,
      faculty_name: faculty?.name || "Khoa Công nghệ – Kỹ thuật",
    });
  }
}

@Module({ controllers: [RemuiController] })
export class RemuiModule {}
