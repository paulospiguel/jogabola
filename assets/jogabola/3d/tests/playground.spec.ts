import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("renders and customises JB-001", async ({ page }, testInfo) => {
  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  const glb = page.waitForResponse(
    response => response.url().endsWith("/jb-001/avatar.glb") && response.ok(),
  );
  await page.goto("/");
  await glb;
  const viewport = page.getByRole("figure", { name: /Vista 3D/ });
  await expect(viewport).toHaveAttribute("data-ready", "true");
  const canvas = viewport.locator("canvas");
  await expect(canvas).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  const firstView = await canvas.screenshot();
  const back = page.getByRole("button", { name: "Costas", exact: true });
  await back.click();
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(firstView))
    .toBe(true);
  const rear = await canvas.screenshot();
  await page.getByRole("textbox", { name: "Nome na camisola" }).fill("TESTE");
  await page.getByRole("textbox", { name: "Número" }).fill("27");
  await back.click();
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(rear))
    .toBe(true);
  const rearCustom = await canvas.screenshot();
  await page.getByLabel("Camisola", { exact: true }).fill("#b3314d");
  await page.getByRole("slider", { name: "Volume do tronco" }).fill("0.7");
  await page.getByRole("slider", { name: "Largura do maxilar" }).fill("0.8");
  await page.getByRole("checkbox", { name: "Cabelo" }).uncheck();
  await back.click();
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(rearCustom))
    .toBe(true);
  await canvas.screenshot({ path: testInfo.outputPath("kit-back.png") });

  const front = page.getByRole("button", { name: "Frente", exact: true });
  await front.click();
  const beforeBadge = await canvas.screenshot();
  await page.getByLabel("Emblema da equipa", { exact: true }).setInputFiles({
    name: "emblema.png",
    mimeType: "image/png",
    buffer: await readFile(new URL("../reference/jb-001.png", import.meta.url)),
  });
  await expect(
    page.getByRole("button", { name: "Usar emblema de demonstração" }),
  ).toBeVisible();
  await front.click();
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(beforeBadge))
    .toBe(true);
  await page
    .getByRole("button", { name: "Usar emblema de demonstração" })
    .click();
  await canvas.screenshot({ path: testInfo.outputPath("kit-front.png") });
  const rotation = page.getByRole("button", { name: "Rodar automaticamente" });
  await rotation.click();
  await expect(rotation).toHaveAttribute("aria-pressed", "true");
  const animation = page.getByRole("button", { name: "Animar", exact: true });
  await animation.click();
  await expect(animation).toHaveAttribute("aria-pressed", "true");
  expect(pageErrors).toEqual([]);
});

test("shows a thumbnail when WebGL2 is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      return kind === "webgl2"
        ? null
        : Reflect.apply(native, this, [kind, ...args]);
    } as typeof native;
  });
  await page.goto("/?lang=en");
  await expect(
    page.getByRole("img", { name: "Player thumbnail" }),
  ).toBeVisible();
  await expect(page.getByText("Loading player…")).toHaveCount(0);
});

test("opens all four reference players and offers their GLBs for download", async ({
  page,
}) => {
  await page.goto("/");
  const selector = page.getByRole("combobox", { name: "Escolher jogador" });
  await expect(selector).toHaveValue("jb-001");
  const assetUrl = "/assets/";
  for (const id of ["jb-002", "jb-003", "jb-004"]) {
    const load = page.waitForResponse(
      response =>
        response.url().endsWith(`${assetUrl}${id}/avatar.glb`) && response.ok(),
    );
    await selector.selectOption(id);
    await load;
    await expect(
      page.getByRole("figure", { name: /Vista 3D/ }),
    ).toHaveAttribute("data-ready", "true");
    const file = page.getByRole("link", { name: "Descarregar GLB" });
    await expect(file).toHaveAttribute("href", `.${assetUrl}${id}/avatar.glb`);
    await expect(file).toHaveAttribute("download", `${id}.glb`);
  }
  await expect(page).toHaveURL(/avatar=jb-004/);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descarregar GLB" }).click();
  expect((await download).suggestedFilename()).toBe("jb-004.glb");
});
