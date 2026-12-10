import type { Page } from "@playwright/test";
export const continueWizard = (page: Page) =>
  page.getByRole("button", { name: "Continue", exact: true }).click();
export async function fillFields(page: Page, fields: Record<string, string>) {
  for (const [name, value] of Object.entries(fields))
    await page.locator(`[name="${name}"]`).fill(value);
}
export async function fillStayWizard(page: Page, pdf: Buffer) {
  await fillFields(page, {
    name: "Synthetic Customer",
    email: "synthetic@example.test",
    phone: "5555550100",
  });
  await continueWizard(page);
  await fillFields(page, {
    petName0: "Synthetic Maple",
    breed0: "Mix",
    age0: "4",
  });
  await page.getByRole("button", { name: "Add another pet" }).click();
  await fillFields(page, {
    petName1: "Synthetic Fern",
    breed1: "Mix",
    age1: "2",
  });
  await continueWizard(page);
  await continueWizard(page);
  await fillFields(page, { arrival: "2030-06-10", departure: "2030-06-12" });
  await continueWizard(page);
  await continueWizard(page);
  await fillFields(page, {
    emergencyName: "Synthetic Contact",
    emergencyPhone: "5555550101",
    vet: "Synthetic Vet",
  });
  await continueWizard(page);
  await page.getByText("Attach a record now", { exact: true }).click();
  await page
    .locator("[name=document]")
    .setInputFiles({
      name: "synthetic.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
  await continueWizard(page);
  await continueWizard(page);
  await page.locator("[name=policy]").check();
}
