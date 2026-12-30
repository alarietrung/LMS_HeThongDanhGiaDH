import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Req,
  Res,
  Inject,
  Module,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { createHmac, randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { BlobServiceClient } from "@azure/storage-blob";
import { z } from "zod";
import { Db, Query, Row } from "../db/db";
import {
  access,
  audit,
  can,
  date,
  hash,
  notify,
  notifySection,
  ok,
  owned,
  paging,
  parse,
  permission,
  text,
  title,
  url,
  user,
  uuid,
} from "../common";
import { buildZip, ZipEntry } from "../zip";

const MITUNI_SCHEMES: Record<
  "LEGACY_10_30_60" | "K25_20_30_50",
  Array<{ name: string; weight: number }>
> = {
  LEGACY_10_30_60: [
    { name: "Chuyên cần", weight: 10 },
    { name: "Giữa kỳ", weight: 30 },
    { name: "Cuối kỳ", weight: 60 },
  ],
  K25_20_30_50: [
    { name: "Chuyên cần", weight: 20 },
    { name: "Giữa kỳ", weight: 30 },
    { name: "Cuối kỳ", weight: 50 },
  ],
};

function rotatingQrCode(secret: string, rotationSeconds: number, offset = 0) {
  const bucket = Math.floor(Date.now() / (rotationSeconds * 1000)) + offset;
  const digest = createHmac("sha256", secret)
    .update(String(bucket))
    .digest();
  const num = digest.readUInt32BE(0) % 1000000;
  return String(num).padStart(6, "0");
}

const blobContainer = () =>
  process.env.AZURE_STORAGE_CONNECTION_STRING
    ? BlobServiceClient.fromConnectionString(
        process.env.AZURE_STORAGE_CONNECTION_STRING,
      ).getContainerClient(process.env.AZURE_STORAGE_CONTAINER || "lms-files")
    : null;

const assignmentInput = z.object({
  title,
  description: text,
  due_at: date,
  available_at: date.optional(),
  closes_at: date.nullable().optional(),
  points: z.number().positive().max(1000).default(10),
  max_attempts: z.number().int().min(1).max(20).default(3),
  late_allowed: z.boolean().default(true),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  rubric_id: uuid.nullable().optional(),
  category: z.string().trim().min(1).max(80).default("Assignments"),
  anonymous_grading: z.boolean().default(false),
  group_assignment: z.boolean().default(false),
});

async function assertGradesUnlocked(db: Query, sectionId: string) {
  const sec = await db.one(
    "SELECT grades_locked FROM sections WHERE id=$1",
    [sectionId],
  );
  if (sec?.grades_locked) {
    throw new ForbiddenException(
      "Sổ điểm học phần đang bị khóa. Mở khóa trước khi chỉnh sửa điểm.",
    );
  }
}

@Controller("api/v1")
export class AssessmentController {
  constructor(@Inject(Db) private db: Db) {}

  @Get("courses/:sid/assignments") async assignments(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    const s = await access(this.db, r, sid),
      p = paging(r);
    return ok(
      await this.db.q(
        `SELECT a.*, (SELECT count(*) FROM submissions sub WHERE sub.assignment_id=a.id AND sub.user_id=$2) attempts,(SELECT max(created_at) FROM submissions sub WHERE sub.assignment_id=a.id AND sub.user_id=$2) submitted_at,ru.title rubric_title,ru.criteria rubric FROM assignments a LEFT JOIN rubrics ru ON ru.id=a.rubric_id WHERE a.section_id=$1 AND a.deleted_at IS NULL AND ($3 OR a.status='PUBLISHED') ORDER BY a.due_at LIMIT $4 OFFSET $5`,
        [sid, user(r).id, s.manage, p.limit, p.offset],
      ),
      p,
    );
  }

  @Post("courses/:sid/assignments") async createAssignment(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid, "assignment.manage", true);
    const b = parse(assignmentInput, r.body);
    if (b.closes_at && new Date(b.closes_at) < new Date(b.due_at))
      throw new BadRequestException("Ngày đóng phải sau hạn nộp.");
    if (b.rubric_id) {
      const ru = await owned(this.db, "rubrics", b.rubric_id);
      if (
        ru.section_id !== sid ||
        Math.abs(
          ru.criteria.reduce((s: number, c: Row) => s + c.max, 0) - b.points,
        ) > 0.001
      )
        throw new BadRequestException(
          "Rubric phải thuộc lớp và có tổng điểm bằng điểm bài tập.",
        );
    }
    return ok(
      await this.db.tx(async (tx) => {
        const a = await tx.one(
          "INSERT INTO assignments(section_id,title,description,due_at,available_at,closes_at,points,max_attempts,late_allowed,status,rubric_id,category,anonymous_grading,group_assignment) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *",
          [
            sid,
            b.title,
            b.description,
            b.due_at,
            b.available_at || new Date(),
            b.closes_at || null,
            b.points,
            b.max_attempts,
            b.late_allowed,
            b.status,
            b.rubric_id || null,
            b.category,
            b.anonymous_grading,
            b.group_assignment,
          ],
        );
        if (b.status === "PUBLISHED")
          await notifySection(
            tx,
            sid,
            "Bài tập mới",
            b.title,
            `/courses/${sid}?tab=assignments`,
          );
        await audit(tx, r, "ASSIGNMENT_CREATED", "assignment", a!.id, null, b);
        return a;
      }),
    );
  }

  @Patch("assignments/:id") async updateAssignment(
    @Req() r: any,
    @Param("id") aid: string,
  ) {
    const old = await owned(this.db, "assignments", aid);
    if (old.deleted_at) throw new BadRequestException("Bài tập đã bị lưu trữ.");
    await access(this.db, r, old.section_id, "assignment.manage", true);
    const b = parse(assignmentInput.partial(), r.body);
    const nextDue = b.due_at || old.due_at;
    const nextCloses = b.closes_at === undefined ? old.closes_at : b.closes_at;
    const nextPoints = b.points ?? Number(old.points);
    const nextRubric = b.rubric_id === undefined ? old.rubric_id : b.rubric_id;
    if (nextCloses && new Date(nextCloses) < new Date(nextDue))
      throw new BadRequestException("Ngày đóng phải sau hạn nộp.");
    if (nextRubric) {
      const ru = await owned(this.db, "rubrics", nextRubric);
      if (
        ru.section_id !== old.section_id ||
        Math.abs(
          ru.criteria.reduce((s: number, c: Row) => s + c.max, 0) - nextPoints,
        ) > 0.001
      )
        throw new BadRequestException(
          "Rubric phải thuộc lớp và có tổng điểm bằng điểm bài tập.",
        );
    }
    const row = await this.db.one(
      `UPDATE assignments
       SET title=coalesce($2,title),
           description=coalesce($3,description),
           due_at=coalesce($4,due_at),
           available_at=coalesce($5,available_at),
           closes_at=$6,
           points=coalesce($7,points),
           max_attempts=coalesce($8,max_attempts),
           late_allowed=coalesce($9,late_allowed),
           status=coalesce($10,status),
           rubric_id=$11,
           category=coalesce($12,category),
           anonymous_grading=coalesce($13,anonymous_grading),
           group_assignment=coalesce($14,group_assignment)
       WHERE id=$1 RETURNING *`,
      [
        aid,
        b.title,
        b.description,
        b.due_at,
        b.available_at,
        nextCloses,
        b.points,
        b.max_attempts,
        b.late_allowed,
        b.status,
        nextRubric,
        b.category,
        b.anonymous_grading,
        b.group_assignment,
      ],
    );
    await audit(this.db, r, "ASSIGNMENT_UPDATED", "assignment", aid, old, b);
    return ok(row);
  }

  @Delete("assignments/:id") async deleteAssignment(
    @Req() r: any,
    @Param("id") aid: string,
  ) {
    const old = await owned(this.db, "assignments", aid);
    await access(this.db, r, old.section_id, "assignment.manage", true);
    await this.db.q("UPDATE assignments SET deleted_at=now() WHERE id=$1", [
      aid,
    ]);
    await audit(this.db, r, "ASSIGNMENT_ARCHIVED", "assignment", aid);
    return ok({ archived: true });
  }

  @Get("assignments/:id/submissions") async history(
    @Req() r: any,
    @Param("id") aid: string,
  ) {
    const a = await owned(this.db, "assignments", aid),
      s = await access(this.db, r, a.section_id);
    const p = paging(r);
    const isGrader = s.manage && can(r, "assignment.grade");
    const rows = await this.db.q(
      `SELECT sub.*,u.name student,u.student_code,
        (SELECT g.status FROM grades g WHERE g.source_type='ASSIGNMENT' AND g.source_id=sub.assignment_id AND g.user_id=sub.user_id LIMIT 1) grade_status
       FROM submissions sub JOIN users u ON u.id=sub.user_id
       WHERE sub.assignment_id=$1 AND ($2 OR sub.user_id=$3)
       ORDER BY sub.created_at DESC LIMIT $4 OFFSET $5`,
      [aid, isGrader, user(r).id, p.limit, p.offset],
    );
    return ok(
      rows.map((row) => {
        if (
          isGrader &&
          a.anonymous_grading &&
          row.grade_status !== "RELEASED"
        ) {
          return {
            ...row,
            student: `Ẩn danh #${String(row.user_id).slice(0, 6).toUpperCase()}`,
            student_code: "ANON",
          };
        }
        return row;
      }),
      p,
    );
  }

  @Get("assignments/:id/submissions/export.zip") async exportSubmissionsZip(
    @Req() r: any,
    @Res() res: any,
    @Param("id") aid: string,
  ) {
    const a = await owned(this.db, "assignments", aid);
    await access(this.db, r, a.section_id, "assignment.grade");
    const subs = await this.db.q(
      `SELECT DISTINCT ON (sub.user_id) sub.*, u.name student, u.student_code
       FROM submissions sub JOIN users u ON u.id=sub.user_id
       WHERE sub.assignment_id=$1
       ORDER BY sub.user_id, sub.attempt DESC`,
      [aid],
    );
    const entries: ZipEntry[] = [];
    const container = blobContainer();
    for (const sub of subs) {
      const folder = `${(sub.student_code || "SV").replace(/[^a-zA-Z0-9_-]/g, "_")}_${String(sub.student).replace(/[\\/:*?"<>|]/g, "_")}`;
      const summary = [
        `Bài tập: ${a.title}`,
        `Sinh viên: ${sub.student} (${sub.student_code || "—"})`,
        `Lần nộp: ${sub.attempt} (${sub.status})`,
        `Thời gian nộp: ${new Date(sub.created_at).toISOString()}`,
        sub.url ? `Liên kết: ${sub.url}` : "",
        `Điểm: ${sub.score ?? "Chưa chấm"} / ${a.points}`,
        sub.feedback ? `Nhận xét: ${sub.feedback}` : "",
        "",
        "--- Nội dung bài nộp ---",
        sub.text || "(Trống)",
      ]
        .filter((x) => x !== undefined)
        .join("\r\n");
      entries.push({
        name: `${folder}/bai-nop.txt`,
        data: Buffer.from(summary, "utf8"),
      });
      const files: string[] = Array.isArray(sub.files) ? sub.files : [];
      for (const fid of files) {
        const f = await this.db.one(
          "SELECT name, storage_key FROM file_assets WHERE id=$1 AND status='READY'",
          [fid],
        );
        if (!f) continue;
        try {
          const data = container
            ? await container.getBlockBlobClient(f.storage_key).downloadToBuffer()
            : await fs.readFile(path.resolve(".data/files", f.storage_key));
          entries.push({
            name: `${folder}/${path.basename(f.name)}`,
            data,
          });
        } catch {}
      }
    }
    if (!entries.length) {
      entries.push({
        name: "README.txt",
        data: Buffer.from("Chưa có bài nộp nào cho bài tập này.", "utf8"),
      });
    }
    const zipBuf = buildZip(entries);
    await audit(this.db, r, "SUBMISSIONS_ZIP_EXPORTED", "assignment", aid, null, {
      students: subs.length,
    });
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(`bai-nop-${a.title.slice(0, 40)}.zip`)}`,
    );
    return res.send(zipBuf);
  }

  @Post("assignments/:id/submissions") async submit(
    @Req() r: any,
    @Param("id") aid: string,
  ) {
    const a = await owned(this.db, "assignments", aid);
    await access(this.db, r, a.section_id, "submission.create", true);
    const b = parse(
      z.object({
        text: z.string().max(50000).default(""),
        url: url.optional(),
        files: z.array(uuid).max(10).default([]),
      }),
      r.body,
    );
    if (!b.text.trim() && !b.url && !b.files.length)
      throw new BadRequestException(
        "Cần có nội dung, tệp hoặc liên kết bài nộp.",
      );
    const key = parse(z.string().min(8).max(100), r.headers["idempotency-key"]);
    return ok(
      await this.db.tx(async (tx) => {
        const current = (await tx.one(
          "SELECT * FROM assignments WHERE id=$1 FOR UPDATE",
          [aid],
        ))!;
        const existing = await tx.one(
          "SELECT * FROM submissions WHERE assignment_id=$1 AND user_id=$2 AND idempotency_key=$3",
          [aid, user(r).id, key],
        );
        if (existing) return existing;
        const now = new Date();
        if (
          current.status !== "PUBLISHED" ||
          current.deleted_at ||
          new Date(current.available_at) > now ||
          (current.closes_at && new Date(current.closes_at) < now)
        )
          throw new ForbiddenException("Bài tập chưa mở hoặc đã đóng.");
        const late = new Date(current.due_at) < now;
        if (late && !current.late_allowed)
          throw new BadRequestException("Bài tập không nhận bài trễ.");
        const n =
          Number(
            (await tx.one(
              "SELECT count(*) n FROM submissions WHERE assignment_id=$1 AND user_id=$2",
              [aid, user(r).id],
            ))!.n,
          ) + 1;
        if (n > current.max_attempts)
          throw new BadRequestException("Bạn đã dùng hết số lần nộp.");
        for (const fid of b.files) {
          const f = await owned(tx, "file_assets", fid);
          if (
            f.owner_id !== user(r).id ||
            f.section_id !== a.section_id ||
            f.status !== "READY"
          )
            throw new ForbiddenException("Tệp không hợp lệ.");
        }
        const sub = await tx.one(
          "INSERT INTO submissions(assignment_id,user_id,attempt,text,url,files,status,idempotency_key) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
          [
            aid,
            user(r).id,
            n,
            b.text,
            b.url || null,
            JSON.stringify(b.files),
            late ? "LATE" : n > 1 ? "RESUBMITTED" : "SUBMITTED",
            key,
          ],
        );
        await audit(tx, r, "SUBMISSION_CREATED", "submission", sub!.id, null, {
          attempt: n,
          late,
        });
        return sub;
      }),
    );
  }

  @Post("submissions/:id/grade") async grade(
    @Req() r: any,
    @Param("id") id: string,
  ) {
    const sub = await owned(this.db, "submissions", id),
      a = await owned(this.db, "assignments", sub.assignment_id);
    await access(this.db, r, a.section_id, "assignment.grade", true);
    await assertGradesUnlocked(this.db, a.section_id);
    const b = parse(
      z.object({
        score: z.number().min(0),
        feedback: z.string().max(10000).default(""),
        rubric_scores: z.record(z.string(), z.number()).default({}),
      }),
      r.body,
    );
    if (b.score > Number(a.points))
      throw new BadRequestException("Điểm vượt quá thang điểm.");
    if (a.rubric_id) {
      const rubric = await owned(this.db, "rubrics", a.rubric_id);
      if (!Object.keys(b.rubric_scores).length)
        throw new BadRequestException("Bài tập có gắn rubric cần nhập điểm theo từng tiêu chí.");
      for (const c of rubric.criteria) {
        if (
          b.rubric_scores[c.id] === undefined ||
          b.rubric_scores[c.id] < 0 ||
          b.rubric_scores[c.id] > c.max
        )
          throw new BadRequestException("Điểm rubric chưa hợp lệ.");
      }
      if (
        Math.abs(
          Object.values(b.rubric_scores).reduce((x, y) => x + y, 0) - b.score,
        ) > 0.001
      )
        throw new BadRequestException("Điểm tổng không khớp rubric.");
    }
    return ok(
      await this.db.tx(async (tx) => {
        const prevGrade = await tx.one(
          "SELECT status, score FROM grades WHERE user_id=$1 AND source_type='ASSIGNMENT' AND source_id=$2",
          [sub.user_id, a.id],
        );

        await tx.q(
          "UPDATE submissions SET status='GRADED', score=$2, feedback=$3, rubric_scores=$4, graded_by=$5, graded_at=now() WHERE id=$1",
          [
            id,
            b.score,
            b.feedback,
            JSON.stringify(b.rubric_scores),
            user(r).id,
          ],
        );

        const highest = await tx.one(
          "SELECT max(score) as max_score FROM submissions WHERE assignment_id=$1 AND user_id=$2 AND status='GRADED'",
          [a.id, sub.user_id],
        );
        const effectiveScore =
          highest && highest.max_score != null
            ? Number(highest.max_score)
            : b.score;

        const bestSub = await tx.one(
          "SELECT * FROM submissions WHERE assignment_id=$1 AND user_id=$2 AND status='GRADED' AND score=$3 ORDER BY graded_at DESC LIMIT 1",
          [a.id, sub.user_id, effectiveScore],
        );

        const targetFeedback = bestSub ? bestSub.feedback : b.feedback;
        const targetRubric = bestSub
          ? JSON.stringify(bestSub.rubric_scores)
          : JSON.stringify(b.rubric_scores);
        const targetGrader = bestSub ? bestSub.graded_by : user(r).id;

        const g = await tx.one(
          `INSERT INTO grades(section_id,user_id,source_type,source_id,title,category,score,max_score,feedback,rubric_scores,graded_by,status) VALUES($1,$2,'ASSIGNMENT',$3,$4,$5,$6,$7,$8,$9,$10,'DRAFT') ON CONFLICT(user_id,source_type,source_id) DO UPDATE SET score=excluded.score,feedback=excluded.feedback,rubric_scores=excluded.rubric_scores,graded_by=excluded.graded_by,status=CASE WHEN grades.status='RELEASED' THEN 'RELEASED' ELSE 'DRAFT' END,updated_at=now() RETURNING *`,
          [
            a.section_id,
            sub.user_id,
            a.id,
            a.title,
            a.category,
            effectiveScore,
            a.points,
            targetFeedback,
            targetRubric,
            targetGrader,
          ],
        );
        if (prevGrade?.status === "RELEASED") {
          await notify(
            tx,
            sub.user_id,
            "Điểm vừa được cập nhật",
            `${a.title}: ${effectiveScore}/${a.points}`,
            `/courses/${a.section_id}?tab=grades`,
          );
        }
        await audit(tx, r, "SUBMISSION_GRADED", "grade", g!.id, prevGrade || null, {
          ...b,
          effectiveScore,
        });
        return g;
      }),
    );
  }

  @Get("courses/:sid/gradebook") async grades(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    permission(r, "gradebook.view");
    const s = await access(this.db, r, sid),
      p = paging(r);
    const manage = s.manage && can(r, "gradebook.manage");
    const rows = await this.db.q(
      "SELECT g.*,u.name student,u.student_code FROM grades g JOIN users u ON u.id=g.user_id WHERE section_id=$1 AND ($2 OR (user_id=$3 AND status='RELEASED')) ORDER BY u.name,u.id,g.title,g.id LIMIT $4 OFFSET $5",
      [sid, manage, user(r).id, p.limit, p.offset],
    );
    const categories = await this.db.q(
      "SELECT * FROM grade_categories WHERE section_id=$1 ORDER BY weight ASC, name ASC",
      [sid],
    );
    const totals = await this.db.q(
      `SELECT u.id user_id,u.name,sum(g.ratio*c.weight/10) weighted,sum(c.weight) "availableWeight" FROM (SELECT user_id,category,avg(score/max_score) ratio FROM grades WHERE section_id=$1 AND status='RELEASED' AND ($2 OR user_id=$3) GROUP BY user_id,category) g JOIN grade_categories c ON c.section_id=$1 AND c.name=g.category JOIN users u ON u.id=g.user_id GROUP BY u.id,u.name ORDER BY u.name`,
      [sid, manage, user(r).id],
    );
    return ok(
      {
        grades: rows,
        categories,
        grade_scheme: s.grade_scheme || "CUSTOM",
        grades_locked: !!s.grades_locked,
        grades_locked_at: s.grades_locked_at || null,
        totals: totals.map((t) => ({
          ...t,
          weighted: Number(t.weighted),
          availableWeight: Number(t.availableWeight),
        })),
        manage,
      },
      p,
    );
  }

  @Get("courses/:sid/gradebook/export") async exportGrades(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    permission(r, "gradebook.view");
    const s = await access(this.db, r, sid),
      manage = s.manage && can(r, "gradebook.manage");
    const rows = await this.db.q(
      "SELECT g.title,g.category,g.score,g.max_score,g.status,g.feedback,u.name student,u.student_code FROM grades g JOIN users u ON u.id=g.user_id WHERE section_id=$1 AND ($2 OR (user_id=$3 AND status='RELEASED')) ORDER BY u.name,u.id,g.title,g.id LIMIT 10001",
      [sid, manage, user(r).id],
    );
    if (rows.length > 10000)
      throw new BadRequestException(
        "Sổ điểm vượt giới hạn xuất 10.000 dòng. Vui lòng liên hệ quản trị.",
      );
    await audit(this.db, r, "GRADEBOOK_EXPORTED", "section", sid, null, {
      rows: rows.length,
    });
    return ok(rows);
  }

  @Patch("grades/:id") async changeGrade(
    @Req() r: any,
    @Param("id") id: string,
  ) {
    const old = await owned(this.db, "grades", id);
    await access(this.db, r, old.section_id, "gradebook.manage", true);
    await assertGradesUnlocked(this.db, old.section_id);
    const b = parse(
      z.object({
        score: z.number().min(0).optional(),
        feedback: z.string().max(10000).optional(),
        status: z.enum(["DRAFT", "RELEASED", "HIDDEN", "EXCUSED"]).optional(),
        category: z.string().trim().min(1).max(80).optional(),
      }),
      r.body,
    );
    if (b.score !== undefined && b.score > Number(old.max_score))
      throw new BadRequestException("Điểm không hợp lệ.");
    return ok(
      await this.db.tx(async (tx) => {
        const next = await tx.one(
          "UPDATE grades SET score=coalesce($2,score),feedback=coalesce($3,feedback),status=coalesce($4,status),category=coalesce($5,category),graded_by=$6,updated_at=now() WHERE id=$1 RETURNING *",
          [id, b.score, b.feedback, b.status, b.category, user(r).id],
        );
        if (b.status === "RELEASED" && old.status !== "RELEASED") {
          await notify(
            tx,
            old.user_id,
            "Điểm vừa công bố",
            old.title,
            `/courses/${old.section_id}?tab=grades`,
          );
        } else if (
          next!.status === "RELEASED" &&
          (b.score !== undefined || b.feedback !== undefined)
        ) {
          await notify(
            tx,
            old.user_id,
            "Điểm vừa được cập nhật",
            `${next!.title}: ${next!.score}/${next!.max_score}`,
            `/courses/${old.section_id}?tab=grades`,
          );
        }
        await audit(tx, r, "GRADE_UPDATED", "grade", id, old, next);
        return next;
      }),
    );
  }

  @Post("courses/:sid/grade-categories") async weights(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid, "gradebook.manage", true);
    await assertGradesUnlocked(this.db, sid);
    const b = parse(
      z
        .array(z.object({ name: title, weight: z.number().min(0).max(100) }))
        .min(1)
        .max(20),
      r.body,
    );
    if (
      new Set(b.map((x) => x.name)).size !== b.length ||
      Math.abs(b.reduce((s, x) => s + x.weight, 0) - 100) > 0.001
    )
      throw new BadRequestException(
        "Các nhóm điểm phải khác tên và có tổng trọng số 100%.",
      );
    await this.db.tx(async (tx) => {
      await tx.q("DELETE FROM grade_categories WHERE section_id=$1", [sid]);
      for (const c of b)
        await tx.q("INSERT INTO grade_categories VALUES($1,$2,$3)", [
          sid,
          c.name,
          c.weight,
        ]);
      await tx.q("UPDATE sections SET grade_scheme='CUSTOM' WHERE id=$1", [sid]);
      await audit(tx, r, "GRADE_WEIGHTS_UPDATED", "section", sid, null, b);
    });
    return ok(b);
  }

  @Post("courses/:sid/grade-scheme") async applyScheme(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid, "gradebook.manage", true);
    await assertGradesUnlocked(this.db, sid);
    const b = parse(
      z.object({
        scheme: z.enum(["LEGACY_10_30_60", "K25_20_30_50"]),
      }),
      r.body,
    );
    const categories = MITUNI_SCHEMES[b.scheme];
    await this.db.tx(async (tx) => {
      await tx.q("DELETE FROM grade_categories WHERE section_id=$1", [sid]);
      for (const c of categories) {
        await tx.q("INSERT INTO grade_categories VALUES($1,$2,$3)", [
          sid,
          c.name,
          c.weight,
        ]);
      }
      await tx.q("UPDATE sections SET grade_scheme=$2 WHERE id=$1", [
        sid,
        b.scheme,
      ]);
      await audit(tx, r, "GRADE_SCHEME_APPLIED", "section", sid, null, {
        scheme: b.scheme,
        categories,
      });
    });
    return ok({ scheme: b.scheme, categories });
  }

  @Patch("courses/:sid/grades/lock") async lockGrades(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid, "gradebook.manage", true);
    const b = parse(z.object({ locked: z.boolean() }), r.body);
    await this.db.q(
      `UPDATE sections
       SET grades_locked=$2,
           grades_locked_at=CASE WHEN $2 THEN now() ELSE NULL END,
           grades_locked_by=$3
       WHERE id=$1`,
      [sid, b.locked, b.locked ? user(r).id : null],
    );
    await audit(
      this.db,
      r,
      b.locked ? "GRADES_LOCKED" : "GRADES_UNLOCKED",
      "section",
      sid,
    );
    return ok({ locked: b.locked });
  }

  @Post("courses/:sid/attendance/sync-grade") async syncAttendanceGrades(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid, "gradebook.manage", true);
    await assertGradesUnlocked(this.db, sid);
    const totalSessions = Number(
      (
        await this.db.one(
          "SELECT count(*) AS n FROM attendance_sessions WHERE section_id=$1",
          [sid],
        )
      )?.n || 0,
    );
    if (!totalSessions)
      throw new BadRequestException("Chưa có buổi điểm danh nào để đồng bộ.");
    const students = await this.db.q(
      `SELECT u.id,
        coalesce(sum(CASE ar.status WHEN 'PRESENT' THEN 1.0 WHEN 'EXCUSED' THEN 1.0 WHEN 'LATE' THEN 0.75 ELSE 0 END), 0) AS points
       FROM enrollments e
       JOIN users u ON u.id=e.user_id
       LEFT JOIN attendance_sessions a ON a.section_id=e.section_id
       LEFT JOIN attendance_records ar ON ar.session_id=a.id AND ar.user_id=u.id
       WHERE e.section_id=$1 AND e.kind='STUDENT' AND e.active
       GROUP BY u.id`,
      [sid],
    );
    await this.db.tx(async (tx) => {
      for (const st of students) {
        const score = Number(
          ((Number(st.points) / totalSessions) * 10).toFixed(2),
        );
        await tx.q(
          `INSERT INTO grades(section_id,user_id,source_type,source_id,title,category,score,max_score,feedback,graded_by,status)
           VALUES($1,$2,'ATTENDANCE',$1,'Điểm Chuyên cần','Chuyên cần',$3,10,$4,$5,'DRAFT')
           ON CONFLICT(user_id,source_type,source_id) DO UPDATE
           SET score=excluded.score,
               category='Chuyên cần',
               feedback=excluded.feedback,
               graded_by=excluded.graded_by,
               status=CASE WHEN grades.status='RELEASED' THEN 'RELEASED' ELSE 'DRAFT' END,
               updated_at=now()`,
          [
            sid,
            st.id,
            score,
            `Đồng bộ từ ${totalSessions} buổi điểm danh`,
            user(r).id,
          ],
        );
      }
      await audit(tx, r, "ATTENDANCE_GRADES_SYNCED", "section", sid, null, {
        students: students.length,
        sessions: totalSessions,
      });
    });
    return ok({ synced: students.length, sessions: totalSessions });
  }

  @Get("courses/:sid/rubrics") async rubrics(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid);
    return ok(
      await this.db.q(
        "SELECT * FROM rubrics WHERE section_id=$1 ORDER BY created_at",
        [sid],
      ),
    );
  }

  @Post("courses/:sid/rubrics") async createRubric(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid, "assignment.manage", true);
    const b = parse(
      z.object({
        title,
        criteria: z
          .array(
            z.object({
              id: title,
              title,
              max: z.number().positive(),
              levels: z
                .array(z.object({ label: title, score: z.number().min(0) }))
                .default([]),
            }),
          )
          .min(1)
          .max(30),
      }),
      r.body,
    );
    if (
      new Set(b.criteria.map((c) => c.id)).size !== b.criteria.length ||
      b.criteria.some((c) => c.levels.some((l) => l.score > c.max))
    )
      throw new BadRequestException("Rubric không hợp lệ.");
    return ok(
      await this.db.one(
        "INSERT INTO rubrics(section_id,title,criteria) VALUES($1,$2,$3) RETURNING *",
        [sid, b.title, JSON.stringify(b.criteria)],
      ),
    );
  }

  @Patch("rubrics/:id") async updateRubric(
    @Req() r: any,
    @Param("id") rid: string,
  ) {
    const old = await owned(this.db, "rubrics", rid);
    await access(this.db, r, old.section_id, "assignment.manage", true);
    const b = parse(
      z.object({
        title: title.optional(),
        criteria: z
          .array(
            z.object({
              id: title,
              title,
              max: z.number().positive(),
              levels: z
                .array(z.object({ label: title, score: z.number().min(0) }))
                .default([]),
            }),
          )
          .min(1)
          .max(30)
          .optional(),
      }),
      r.body,
    );
    if (
      b.criteria &&
      (new Set(b.criteria.map((c) => c.id)).size !== b.criteria.length ||
        b.criteria.some((c) => c.levels.some((l) => l.score > c.max)))
    )
      throw new BadRequestException("Rubric không hợp lệ.");
    const row = await this.db.one(
      "UPDATE rubrics SET title=coalesce($2,title), criteria=coalesce($3,criteria) WHERE id=$1 RETURNING *",
      [rid, b.title, b.criteria ? JSON.stringify(b.criteria) : null],
    );
    await audit(this.db, r, "RUBRIC_UPDATED", "rubric", rid, old, b);
    return ok(row);
  }

  @Delete("rubrics/:id") async deleteRubric(
    @Req() r: any,
    @Param("id") rid: string,
  ) {
    const old = await owned(this.db, "rubrics", rid);
    await access(this.db, r, old.section_id, "assignment.manage", true);
    const inUse = await this.db.one(
      "SELECT 1 FROM assignments WHERE rubric_id=$1 AND deleted_at IS NULL LIMIT 1",
      [rid],
    );
    if (inUse)
      throw new BadRequestException(
        "Rubric đang được sử dụng bởi bài tập. Hãy gỡ liên kết trước khi xóa.",
      );
    await this.db.q("DELETE FROM rubrics WHERE id=$1", [rid]);
    await audit(this.db, r, "RUBRIC_DELETED", "rubric", rid);
    return ok({ deleted: true });
  }

  @Get("courses/:sid/attendance") async attendance(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    const s = await access(this.db, r, sid);
    const sessions = await this.db.q(
      "SELECT id,section_id,title,starts_at,ends_at,status,qr_rotation_seconds FROM attendance_sessions WHERE section_id=$1 ORDER BY starts_at DESC LIMIT 100",
      [sid],
    );
    const records = await this.db.q(
      "SELECT ar.*,u.name FROM attendance_records ar JOIN attendance_sessions a ON a.id=ar.session_id JOIN users u ON u.id=ar.user_id WHERE a.section_id=$1 AND ($2 OR ar.user_id=$3)",
      [sid, s.manage && can(r, "attendance.manage"), user(r).id],
    );
    return ok({ sessions, records });
  }

  @Post("courses/:sid/attendance") async createAttendance(
    @Req() r: any,
    @Param("sid") sid: string,
  ) {
    await access(this.db, r, sid, "attendance.manage", true);
    const b = parse(
      z.object({
        title,
        starts_at: date,
        ends_at: date,
        code: z.string().regex(/^\d{6}$/),
        qr_rotation_seconds: z.number().int().min(10).max(120).default(30),
      }),
      r.body,
    );
    if (new Date(b.ends_at) <= new Date(b.starts_at))
      throw new BadRequestException("Thời gian không hợp lệ.");
    const qrSecret = randomBytes(24).toString("hex");
    const row = await this.db.one(
      "INSERT INTO attendance_sessions(section_id,title,starts_at,ends_at,code_hash,created_by,qr_secret,qr_rotation_seconds) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,title,starts_at,ends_at,status,qr_rotation_seconds",
      [
        sid,
        b.title,
        b.starts_at,
        b.ends_at,
        hash(b.code),
        user(r).id,
        qrSecret,
        b.qr_rotation_seconds,
      ],
    );
    await audit(
      this.db,
      r,
      "ATTENDANCE_SESSION_CREATED",
      "attendance",
      row!.id,
    );
    return ok(row);
  }

  @Patch("attendance/:id") async updateAttendance(
    @Req() r: any,
    @Param("id") aid: string,
  ) {
    const old = await owned(this.db, "attendance_sessions", aid);
    await access(this.db, r, old.section_id, "attendance.manage", true);
    const b = parse(
      z.object({
        title: title.optional(),
        status: z.enum(["OPEN", "CLOSED"]).optional(),
        ends_at: date.optional(),
      }),
      r.body,
    );
    const row = await this.db.one(
      "UPDATE attendance_sessions SET title=coalesce($2,title), status=coalesce($3,status), ends_at=coalesce($4,ends_at) WHERE id=$1 RETURNING id,title,starts_at,ends_at,status,qr_rotation_seconds",
      [aid, b.title, b.status, b.ends_at],
    );
    await audit(this.db, r, "ATTENDANCE_SESSION_UPDATED", "attendance", aid, old, b);
    return ok(row);
  }

  @Delete("attendance/:id") async deleteAttendance(
    @Req() r: any,
    @Param("id") aid: string,
  ) {
    const old = await owned(this.db, "attendance_sessions", aid);
    await access(this.db, r, old.section_id, "attendance.manage", true);
    await this.db.tx(async (tx) => {
      await tx.q("DELETE FROM attendance_records WHERE session_id=$1", [aid]);
      await tx.q("DELETE FROM attendance_sessions WHERE id=$1", [aid]);
      await audit(tx, r, "ATTENDANCE_SESSION_DELETED", "attendance", aid);
    });
    return ok({ deleted: true });
  }

  @Get("attendance/:id/qr-token") async qrToken(
    @Req() r: any,
    @Param("id") aid: string,
  ) {
    const a = await owned(this.db, "attendance_sessions", aid);
    await access(this.db, r, a.section_id, "attendance.manage");
    let secret = a.qr_secret;
    const rot = Number(a.qr_rotation_seconds || 30);
    if (!secret) {
      secret = randomBytes(24).toString("hex");
      await this.db.q(
        "UPDATE attendance_sessions SET qr_secret=$2 WHERE id=$1",
        [aid, secret],
      );
    }
    const rotatingCode = rotatingQrCode(secret, rot, 0);
    const rem = rot - (Math.floor(Date.now() / 1000) % rot);
    return ok({
      session_id: aid,
      rotating_code: rotatingCode,
      rotation_seconds: rot,
      expires_in_seconds: rem,
      payload: `MITUNI-ATT:${aid}:${rotatingCode}`,
    });
  }

  @Post("attendance/:id/check-in") async checkIn(
    @Req() r: any,
    @Param("id") id: string,
  ) {
    const a = await owned(this.db, "attendance_sessions", id);
    await access(this.db, r, a.section_id, "course.view", true);
    const b = parse(z.object({ code: z.string().regex(/^\d{6}$/) }), r.body);
    const now = Date.now();
    const rot = Number(a.qr_rotation_seconds || 30);
    const qrMatch =
      !!a.qr_secret &&
      (b.code === rotatingQrCode(a.qr_secret, rot, 0) ||
        b.code === rotatingQrCode(a.qr_secret, rot, -1));
    const staticMatch = hash(b.code) === a.code_hash;
    if (
      a.status !== "OPEN" ||
      now < new Date(a.starts_at).getTime() ||
      now > new Date(a.ends_at).getTime() ||
      (!staticMatch && !qrMatch)
    )
      throw new BadRequestException(
        "Mã điểm danh sai hoặc ngoài thời gian cho phép.",
      );
    const status =
      now > new Date(a.starts_at).getTime() + 15 * 60000 ? "LATE" : "PRESENT";
    await this.db.q(
      "INSERT INTO attendance_records VALUES($1,$2,$3,now()) ON CONFLICT DO NOTHING",
      [id, user(r).id, status],
    );
    return ok({ status, method: qrMatch ? "DYNAMIC_QR" : "STATIC_CODE" });
  }

  @Post("attendance/:id/records") async attendanceRecord(
    @Req() r: any,
    @Param("id") id: string,
  ) {
    const a = await owned(this.db, "attendance_sessions", id);
    await access(this.db, r, a.section_id, "attendance.manage", true);
    const b = parse(
      z.object({
        user_id: uuid,
        status: z.enum(["PRESENT", "LATE", "ABSENT", "EXCUSED"]),
      }),
      r.body,
    );
    if (
      !(await this.db.one(
        "SELECT 1 FROM enrollments WHERE section_id=$1 AND user_id=$2 AND kind='STUDENT' AND active",
        [a.section_id, b.user_id],
      ))
    )
      throw new BadRequestException();
    await this.db.tx(async (tx) => {
      await tx.q(
        "INSERT INTO attendance_records VALUES($1,$2,$3,now()) ON CONFLICT(session_id,user_id) DO UPDATE SET status=excluded.status,recorded_at=now()",
        [id, b.user_id, b.status],
      );
      await audit(tx, r, "ATTENDANCE_UPDATED", "attendance", id, null, b);
    });
    return ok(b);
  }
}

@Module({ controllers: [AssessmentController] })
export class AssessmentModule {}
