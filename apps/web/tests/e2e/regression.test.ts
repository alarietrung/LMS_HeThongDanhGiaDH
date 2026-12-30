import { test, expect } from "@playwright/test";

test.describe("MITUNI LMS Isolated E2E Regression Suite", () => {
  test("Submit assignment, grade with rubric, release, and regrade immediately", async ({
    page,
  }) => {
    // 1. Login as Student
    await page.goto("/login");
    await page.getByRole("button", { name: "Sinh viên", exact: true }).click();
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Navigate to course
    await page
      .getByRole("link", { name: /Quản trị hệ thống mạng/ })
      .first()
      .click();

    // Go to Assignments tab
    await page.getByRole("link", { name: "Bài tập", exact: true }).first().click();

    // Open Lab 01 submission modal
    await page
      .locator("article.assignment-card")
      .filter({ hasText: /Lab 01/ })
      .getByRole("button")
      .first()
      .click();

    await page
      .getByLabel("Nội dung bài nộp")
      .fill("Đây là bài nộp E2E Test trên DB cô lập.");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Nộp bài", exact: true })
      .click();
    await expect(page.getByText(/Bài nộp đã được lưu/)).toBeVisible();
    const closeSub = page.getByRole("button", { name: "Đóng" });
    if (await closeSub.isVisible()) await closeSub.click();

    // Logout via footer button
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/.*\/login/);

    // 2. Login as Lecturer
    await page.getByRole("button", { name: "Giảng viên", exact: true }).click();
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page
      .getByRole("link", { name: /Quản trị hệ thống mạng/ })
      .first()
      .click();
    await page.getByRole("link", { name: "Bài tập", exact: true }).first().click();

    await page
      .locator("article.assignment-card")
      .filter({ hasText: /Lab 01/ })
      .getByRole("button", { name: /Xem bài & chấm/ })
      .click();

    await expect(page.getByText("Bài nộp của lớp")).toBeVisible();
    await page
      .locator("article.submission")
      .filter({ hasText: /Nguyễn Nam Trung/ })
      .getByRole("button", { name: "Chấm bài" })
      .first()
      .click();

    await page.getByLabel("Kết quả kỹ thuật / 7").fill("6");
    await page.getByLabel("Báo cáo và trình bày / 3").fill("3");
    await page.getByRole("button", { name: "Lưu điểm nháp" }).click();
    await expect(page.getByText(/Đã lưu điểm nháp/)).toBeVisible();
    const closeGrade = page.getByRole("button", { name: "Đóng" });
    if (await closeGrade.isVisible()) await closeGrade.click();

    // Publish grade & test MITUNI K25/K26+ preset (20/30/50)
    await page.getByRole("link", { name: "Điểm", exact: true }).first().click();
    await page.getByRole("button", { name: "Sửa / Công bố" }).first().click();
    await page.getByLabel("Trạng thái").selectOption("RELEASED");
    await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
    await expect(page.getByText(/Đã cập nhật điểm/)).toBeVisible();

    await page.getByRole("button", { name: "Trọng số / Quy chế điểm" }).click();
    await page
      .getByRole("button", { name: /Khóa K25, K26\+/ })
      .click();
    await expect(page.getByText(/20% Chuyên cần/)).toBeVisible();

    await page.getByRole("button", { name: "Đăng xuất" }).click();

    // 3. Login as Student and verify released grade + K25 scheme badge
    await page.getByRole("button", { name: "Sinh viên", exact: true }).click();
    await page
      .getByRole("link", { name: /Quản trị hệ thống mạng/ })
      .first()
      .click();
    await page.getByRole("link", { name: "Điểm", exact: true }).first().click();
    await expect(
      page.locator("table").filter({ hasText: "Lab 01" }),
    ).toContainText("9.0");
    await expect(page.getByText("Chuẩn K25, K26+ (20/30/50)")).toBeVisible();
  });

  test("Add an outcome mapping and verify CLO report", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Giảng viên", exact: true }).click();
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page
      .getByRole("link", { name: /Đổi mới sáng tạo/ })
      .first()
      .click();
    await page.getByRole("link", { name: "CLO / PLO" }).first().click();

    await page.getByRole("button", { name: "Thêm CLO" }).click();
    await page.getByLabel("Mã chuẩn đầu ra").fill("CLO-E2E");
    await page.getByLabel("Mô tả").fill("Test CLO for isolated E2E mapping");
    await page.getByLabel("Liên kết PLO").fill("PLO-1");
    await page.locator('input[type="number"]').first().fill("100");
    await page.getByRole("dialog").locator('button[type="submit"]').click();
    await expect(page.getByText("Đã tạo chuẩn đầu ra")).toBeVisible();
    await expect(
      page.locator("table").filter({ hasText: "Mức đạt" }),
    ).toContainText("CLO-E2E");
  });
});
