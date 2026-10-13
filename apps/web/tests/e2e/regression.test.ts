import { test, expect } from '@playwright/test';

test.describe('LMS MITUNI Regression Tests', () => {
  test('Submit assignment and verify grade', async ({ page }) => {
    // 1. Login as Student
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sinh viên', exact: true }).click();
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Navigate to course
    await page.getByRole('link', { name: /Quản trị hệ thống mạng/ }).first().click();

    // Go to assignments tab
    await page.getByRole('link', { name: 'Bài tập', exact: true }).first().click();
    
    // Click Nộp bài / Xem bài đã nộp for Lab 01
    await page.locator('article.assignment-card').filter({ hasText: /Lab 01/ }).getByRole('button').first().click();
    
    // Fill the editor.
    await page.getByLabel('Nội dung bài nộp').fill('Đây là bài nộp E2E Test.');
    
    // Submit
    await page.getByRole('dialog').getByRole('button', { name: 'Nộp bài', exact: true }).click(); // dialog submit
    
    // Wait for submission to appear or toast to appear
    await expect(page.getByText(/Bài nộp đã được lưu/)).toBeVisible();

    // Logout
    await page.getByRole('button', { name: 'Đăng xuất' }).click();

    // 2. Login as Lecturer
    await page.goto('/login');
    await page.getByRole('button', { name: 'Giảng viên', exact: true }).click();
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.getByRole('link', { name: /Quản trị hệ thống mạng/ }).first().click();
    await page.getByRole('link', { name: 'Bài tập', exact: true }).first().click();
    
    // Open grading panel for Lab 01
    await page.locator('article.assignment-card').filter({ hasText: /Lab 01/ }).getByRole('button').first().click();

    // Find the student's submission in the list
    await expect(page.getByText('Bài nộp của lớp')).toBeVisible();
    await page.locator('article.submission').filter({ hasText: /Nguyễn Nam Trung/ }).getByRole('button', { name: 'Chấm bài' }).first().click();

    // Grade the assignment with rubric
    await page.getByLabel('Kết quả kỹ thuật / 7').fill('7');
    await page.getByLabel('Báo cáo và trình bày / 3').fill('3');

    // Click "Lưu điểm nháp"
    await page.getByRole('button', { name: 'Lưu điểm nháp' }).click();
    await expect(page.getByText('Đã lưu điểm nháp')).toBeVisible();

    // Go to grades tab to publish
    await page.getByRole('link', { name: 'Điểm', exact: true }).first().click();
    await page.getByRole('button', { name: 'Sửa / Công bố' }).first().click();
    
    // Set status to RELEASED
    await page.getByLabel('Trạng thái').selectOption('RELEASED');
    await page.getByRole('button', { name: 'Lưu thay đổi', exact: true }).click();
    await expect(page.getByText('Đã cập nhật điểm')).toBeVisible();

    // Logout
    await page.getByRole('button', { name: 'Đăng xuất' }).click();

    // 3. Login as Student and check grade
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sinh viên', exact: true }).click();

    await page.getByRole('link', { name: /Quản trị hệ thống mạng/ }).first().click();
    await page.getByRole('link', { name: 'Điểm', exact: true }).first().click();

    // Verify grade is visible
    await expect(page.locator('table').filter({ hasText: 'Lab 01' })).toContainText('10.0'); 
  });

  test('Add an outcome mapping and check the CLO report', async ({ page }) => {
    // 1. Login as Lecturer
    await page.goto('/login');
    await page.getByRole('button', { name: 'Giảng viên', exact: true }).click();
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.getByRole('link', { name: /Đổi mới sáng tạo/ }).first().click();
    
    // Go to Outcomes tab
    await page.getByRole('link', { name: 'CLO / PLO' }).first().click();

    // 2. Add an outcome mapping
    await page.getByRole('button', { name: 'Thêm CLO' }).click();
    await page.getByLabel('Mã chuẩn đầu ra').fill('CLO-E2E');
    await page.getByLabel('Mô tả').fill('Test CLO for E2E mapping');
    await page.getByLabel('Liên kết PLO').fill('PLO-1');
    
    // Fill the weight of the first assignment
    await page.locator('input[type="number"]').first().fill('100');

    await page.locator('button[type="submit"]').click();
    await expect(page.getByText('Đã tạo chuẩn đầu ra')).toBeVisible();

    // The CLO report table should show up
    await expect(page.locator('table').filter({ hasText: 'Mức đạt' })).toBeVisible();
    await expect(page.locator('table').filter({ hasText: 'Mức đạt' })).toContainText('CLO-E2E');
  });
});
