import { chromium } from "playwright";

const URL = "http://localhost:3000";

async function run() {
  const browser = await chromium.launch({ headless: true });
  const consoleErrors = [];
  const pageErrors = [];

  try {
    // 1) TEST AT 320x568 (Processing text + Full Tool Flow + Floating Bar + Erase/Restore check)
    const ctx320 = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 });
    const page = await ctx320.newPage();
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push("[320] " + m.text()); });
    page.on("pageerror", (e) => pageErrors.push("[320] " + e.message));

    await page.goto(URL, { waitUntil: "domcontentloaded" });
    await page.locator("input[type=file]").first().setInputFiles(".playwright-cli/test_portrait.png");

    // Check processing overlay quickly while active
    const procBox = page.locator("[data-testid=processing-status-box]");
    await procBox.waitFor({ state: "visible", timeout: 10000 });
    await page.waitForTimeout(2100); // let rotating message advance once too
    const procMetrics = await page.evaluate(() => {
      const box = document.querySelector("[data-testid=processing-status-box]");
      const label = document.querySelector("[data-testid=processing-rotating-label]");
      const frame = document.querySelector("[data-testid=studio-preview-card]");
      const style = label ? getComputedStyle(label) : null;
      const boxRect = box ? box.getBoundingClientRect() : null;
      const frameRect = frame ? frame.getBoundingClientRect() : null;
      return {
        text: label?.textContent || "",
        fontSize: style ? parseFloat(style.fontSize) : 0,
        whiteSpace: style?.whiteSpace,
        textOverflow: style?.textOverflow,
        hasFadeAnim: label?.className.includes("animate-processing-msg"),
        boxHeight: boxRect?.height,
        labelHeight: label?.getBoundingClientRect().height,
        lineHeight: style ? parseFloat(style.lineHeight) : 0,
        boxRect: boxRect ? { left: boxRect.left, right: boxRect.right, width: boxRect.width, top: boxRect.top, bottom: boxRect.bottom } : null,
        frameRect: frameRect ? { left: frameRect.left, right: frameRect.right, width: frameRect.width } : null,
        overflowX: document.documentElement.scrollWidth > window.innerWidth
      };
    });
    console.log("320_PROCESSING_METRICS:", JSON.stringify(procMetrics));
    await page.screenshot({ path: ".playwright-cli/check_320_processing.png" });

    // Wait for processing to finish (standard matting finishes or fallback; cancel if > 20s)
    try {
      await procBox.waitFor({ state: "hidden", timeout: 22000 });
      console.log("320_PROCESSING_FINISHED: true");
    } catch {
      console.log("320_PROCESSING_FINISHED: timeout_canceling");
      const cancelBtn = page.locator("[data-testid=cancel-processing-btn]");
      if (await cancelBtn.isVisible()) await cancelBtn.click();
    }

    await page.locator("[data-testid=mobile-step-next-btn]").waitFor({ state: "visible", timeout: 5000 });
    const hasEraseCutout = await page.locator("[data-testid=mobile-tool-erase-btn]").isEnabled().catch(() => false);
    const hasRestoreCutout = await page.locator("[data-testid=mobile-tool-restore-btn]").isEnabled().catch(() => false);
    console.log("320_CUTOUT_TOOLS_ENABLED:", { hasEraseCutout, hasRestoreCutout });

    // Test Erase tool if cutout ready, and always test Pen tool
    if (hasEraseCutout) {
      await page.locator("[data-testid=mobile-tool-erase-btn]").click();
      await page.locator("[data-testid=mobile-manual-tool-panel]").waitFor({ state: "visible", timeout: 5000 });
      await page.locator("[data-testid=tool-panel-choose-btn]").click();
      await page.locator("[data-testid=tool-floating-bar]").waitFor({ state: "visible", timeout: 5000 });
      const eraseName = await page.locator("[data-testid=floating-tool-name]").textContent();
      const eraseDoneBefore = await page.locator("[data-testid=floating-tool-done-btn]").getAttribute("data-active");
      const cE = await page.locator("canvas").first().boundingBox();
      await page.mouse.move(cE.x + cE.width * 0.4, cE.y + cE.height * 0.5);
      await page.mouse.down();
      await page.mouse.move(cE.x + cE.width * 0.55, cE.y + cE.height * 0.55, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(100);
      const eraseDoneAfter = await page.locator("[data-testid=floating-tool-done-btn]").getAttribute("data-active");
      await page.locator("[data-testid=floating-tool-cancel-btn]").click();
      await page.locator("[data-testid=tool-floating-bar]").waitFor({ state: "hidden", timeout: 5000 });
      console.log("320_ERASE_FLOW:", { eraseName: eraseName?.trim(), eraseDoneBefore, eraseDoneAfter });
    }

    // Open Pen tool -> test X dismiss reverts settings & leaves tool
    await page.locator("[data-testid=mobile-tool-pen-btn]").click();
    await page.locator("[data-testid=mobile-manual-tool-panel]").waitFor({ state: "visible", timeout: 5000 });
    const xBtnVisible = await page.locator("[data-testid=tool-panel-close-x]").isVisible();
    const chooseBtnVisible = await page.locator("[data-testid=tool-panel-choose-btn]").isVisible();
    const origPenSize = await page.locator("[data-testid=pen-size-slider]").inputValue();
    await page.locator("[data-testid=pen-size-slider]").fill("42");
    await page.locator("[data-testid=pen-size-slider]").dispatchEvent("change");
    await page.screenshot({ path: ".playwright-cli/check_320_tool_panel.png" });
    await page.locator("[data-testid=tool-panel-close-x]").click();
    await page.locator("[data-testid=mobile-manual-tool-panel]").waitFor({ state: "hidden", timeout: 5000 });
    const floatingVisibleAfterX = await page.locator("[data-testid=tool-floating-bar]").isVisible();

    // Open Pen again -> confirm size reverted, change to 28, click Choose
    await page.locator("[data-testid=mobile-tool-pen-btn]").click();
    await page.locator("[data-testid=mobile-manual-tool-panel]").waitFor({ state: "visible", timeout: 5000 });
    const revertedPenSize = await page.locator("[data-testid=pen-size-slider]").inputValue();
    await page.locator("[data-testid=pen-size-slider]").fill("28");
    await page.locator("[data-testid=pen-size-slider]").dispatchEvent("change");
    await page.locator("[data-testid=tool-panel-choose-btn]").click();
    await page.locator("[data-testid=mobile-manual-tool-panel]").waitFor({ state: "hidden", timeout: 5000 });
    await page.locator("[data-testid=tool-floating-bar]").waitFor({ state: "visible", timeout: 5000 });

    const doneBeforeStroke = await page.evaluate(() => {
      const done = document.querySelector("[data-testid=floating-tool-done-btn]");
      const bar = document.querySelector("[data-testid=tool-floating-bar]");
      const next = document.querySelector("[data-testid=mobile-step-next-btn]");
      const frame = document.querySelector("[data-testid=studio-preview-card]");
      const bRect = bar?.getBoundingClientRect();
      const nRect = next?.getBoundingClientRect();
      const fRect = frame?.getBoundingClientRect();
      return {
        disabled: done?.hasAttribute("disabled"),
        dataActive: done?.getAttribute("data-active"),
        toolName: document.querySelector("[data-testid=floating-tool-name]")?.textContent?.trim(),
        hasSettings: Boolean(document.querySelector("[data-testid=floating-tool-settings-btn]")),
        hasUndo: Boolean(document.querySelector("[data-testid=floating-tool-undo-btn]")),
        hasRedo: Boolean(document.querySelector("[data-testid=floating-tool-redo-btn]")),
        hasCancel: Boolean(document.querySelector("[data-testid=floating-tool-cancel-btn]")),
        barRect: bRect ? { left: Math.round(bRect.left), right: Math.round(bRect.right), top: Math.round(bRect.top), bottom: Math.round(bRect.bottom), width: Math.round(bRect.width) } : null,
        nextRect: nRect ? { left: Math.round(nRect.left), right: Math.round(nRect.right), top: Math.round(nRect.top), bottom: Math.round(nRect.bottom) } : null,
        frameRect: fRect ? { left: Math.round(fRect.left), right: Math.round(fRect.right), top: Math.round(fRect.top), bottom: Math.round(fRect.bottom), height: Math.round(fRect.height) } : null,
        overflowX: document.documentElement.scrollWidth > window.innerWidth
      };
    });
    console.log("320_FLOATING_BAR_BEFORE_STROKE:", JSON.stringify({ xBtnVisible, chooseBtnVisible, floatingVisibleAfterX, origPenSize, revertedPenSize, ...doneBeforeStroke }));

    // Draw a stroke on canvas
    const canvasBox = await page.locator("canvas").first().boundingBox();
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.35, canvasBox.y + canvasBox.height * 0.65);
    await page.mouse.down();
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.65, canvasBox.y + canvasBox.height * 0.68, { steps: 6 });
    await page.mouse.up();

    await page.waitForTimeout(150);
    const doneAfterStroke = await page.evaluate(() => {
      const done = document.querySelector("[data-testid=floating-tool-done-btn]");
      const undo = document.querySelector("[data-testid=floating-tool-undo-btn]");
      return {
        disabled: done?.hasAttribute("disabled"),
        dataActive: done?.getAttribute("data-active"),
        undoDisabled: undo?.hasAttribute("disabled")
      };
    });
    console.log("320_AFTER_STROKE:", JSON.stringify(doneAfterStroke));
    await page.screenshot({ path: ".playwright-cli/check_320_floating_bar.png" });

    // Test Settings button re-opens settings panel cleanly and Choose keeps active & settings (28)
    await page.locator("[data-testid=floating-tool-settings-btn]").click();
    await page.locator("[data-testid=mobile-manual-tool-panel]").waitFor({ state: "visible", timeout: 5000 });
    const keptPenSize = await page.locator("[data-testid=pen-size-slider]").inputValue();
    await page.locator("[data-testid=tool-panel-choose-btn]").click();
    await page.locator("[data-testid=tool-floating-bar]").waitFor({ state: "visible", timeout: 5000 });

    // Test Undo & Redo on floating bar
    await page.locator("[data-testid=floating-tool-undo-btn]").click();
    const afterUndo = await page.locator("[data-testid=floating-tool-done-btn]").getAttribute("data-active");
    await page.locator("[data-testid=floating-tool-redo-btn]").click();
    const afterRedo = await page.locator("[data-testid=floating-tool-done-btn]").getAttribute("data-active");

    // Test Cancel discards session stroke
    await page.locator("[data-testid=floating-tool-cancel-btn]").click();
    await page.locator("[data-testid=tool-floating-bar]").waitFor({ state: "hidden", timeout: 5000 });

    // Re-open Pen, Choose, draw stroke, click Done -> returns to Background with Next enabled!
    await page.locator("[data-testid=mobile-tool-pen-btn]").click();
    await page.locator("[data-testid=tool-panel-choose-btn]").click();
    const cBox2 = await page.locator("canvas").first().boundingBox();
    await page.mouse.move(cBox2.x + cBox2.width * 0.3, cBox2.y + cBox2.height * 0.65);
    await page.mouse.down();
    await page.mouse.move(cBox2.x + cBox2.width * 0.7, cBox2.y + cBox2.height * 0.65, { steps: 5 });
    await page.mouse.up();
    await page.locator("[data-testid=floating-tool-done-btn]").click();
    await page.locator("[data-testid=tool-floating-bar]").waitFor({ state: "hidden", timeout: 5000 });

    // Check active step is still Background and Next button works to advance to Crop!
    const bgStillActive = await page.locator("[data-testid=step-pill-background]").getAttribute("aria-current");
    const nextEnabledAfterDone = await page.locator("[data-testid=mobile-step-next-btn]").isEnabled();
    await page.locator("[data-testid=mobile-step-next-btn]").click();
    const closeSheet = page.locator("button[aria-label='Close settings sheet']");
    if (await closeSheet.isVisible().catch(() => false)) {
      await closeSheet.click();
    }
    const cropActive = await page.locator("[data-testid=step-pill-crop]").getAttribute("aria-current");
    console.log("320_FLOW_RESULTS:", JSON.stringify({ keptPenSize, afterUndo, afterRedo, bgStillActive, nextEnabledAfterDone, cropActive }));
    await ctx320.close();

    // 2) TEST AT 375x667 AND 414x896
    for (const vp of [{ w: 375, h: 667 }, { w: 414, h: 896 }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      p.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`[${vp.w}] ` + m.text()); });
      p.on("pageerror", (e) => pageErrors.push(`[${vp.w}] ` + e.message));

      await p.goto(URL, { waitUntil: "domcontentloaded" });
      await p.locator("input[type=file]").first().setInputFiles(".playwright-cli/test_portrait.png");
      await p.locator("[data-testid=processing-status-box]").waitFor({ state: "visible", timeout: 10000 });
      const proc = await p.evaluate(() => {
        const lbl = document.querySelector("[data-testid=processing-rotating-label]");
        const st = lbl ? getComputedStyle(lbl) : null;
        return { text: lbl?.textContent, fontSize: st ? parseFloat(st.fontSize) : 0, overflowX: document.documentElement.scrollWidth > window.innerWidth };
      });
      try {
        await p.locator("[data-testid=processing-status-box]").waitFor({ state: "hidden", timeout: 22000 });
      } catch {
        const cBtn = p.locator("[data-testid=cancel-processing-btn]");
        if (await cBtn.isVisible()) await cBtn.click();
      }
      await p.locator("[data-testid=mobile-tool-pen-btn]").click();
      await p.locator("[data-testid=tool-panel-choose-btn]").click();
      await p.locator("[data-testid=tool-floating-bar]").waitFor({ state: "visible", timeout: 5000 });
      const cb = await p.locator("canvas").first().boundingBox();
      await p.mouse.move(cb.x + cb.width * 0.35, cb.y + cb.height * 0.65);
      await p.mouse.down();
      await p.mouse.move(cb.x + cb.width * 0.65, cb.y + cb.height * 0.65, { steps: 5 });
      await p.mouse.up();
      const layout = await p.evaluate(() => {
        const bar = document.querySelector("[data-testid=tool-floating-bar]")?.getBoundingClientRect();
        const next = document.querySelector("[data-testid=mobile-step-next-btn]")?.getBoundingClientRect();
        const done = document.querySelector("[data-testid=floating-tool-done-btn]");
        return {
          barRight: Math.round(bar?.right ?? 0), barWidth: Math.round(bar?.width ?? 0),
          nextBottom: Math.round(next?.bottom ?? 0), barTop: Math.round(bar?.top ?? 0),
          doneActive: done?.getAttribute("data-active"),
          overflowX: document.documentElement.scrollWidth > window.innerWidth
        };
      });
      if (vp.w === 414) {
        await p.screenshot({ path: ".playwright-cli/check_414_floating_bar.png" });
      }
      console.log(`VP_${vp.w}_METRICS:`, JSON.stringify({ proc, layout }));
      await ctx.close();
    }

    // 3) NARROW FRAME PROCESSING BOX CHECK (1440x900)
    const ctxDesk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pd = await ctxDesk.newPage();
    pd.on("console", (m) => { if (m.type() === "error") consoleErrors.push("[desk] " + m.text()); });
    pd.on("pageerror", (e) => pageErrors.push("[desk] " + e.message));
    await pd.goto(URL, { waitUntil: "domcontentloaded" });
    await pd.locator("input[type=file]").first().setInputFiles(".playwright-cli/test_narrow.png");
    await pd.locator("[data-testid=processing-status-box]").waitFor({ state: "visible", timeout: 10000 });
    const narrowProc = await pd.evaluate(() => {
      const box = document.querySelector("[data-testid=processing-status-box]")?.getBoundingClientRect();
      const frame = document.querySelector("[data-testid=studio-preview-card]")?.getBoundingClientRect();
      const lbl = document.querySelector("[data-testid=processing-rotating-label]");
      const st = lbl ? getComputedStyle(lbl) : null;
      return {
        text: lbl?.textContent,
        fontSize: st ? parseFloat(st.fontSize) : 0,
        boxWidth: Math.round(box?.width ?? 0),
        frameWidth: Math.round(frame?.width ?? 0),
        widerThanFrame: (box?.width ?? 0) > (frame?.width ?? 0),
        centeredOffsetPx: box && frame ? Math.round(Math.abs((box.left + box.width/2) - (frame.left + frame.width/2))) : -1
      };
    });
    console.log("NARROW_FRAME_PROCESSING:", JSON.stringify(narrowProc));
    await ctxDesk.close();

    console.log("CONSOLE_ERRORS:", JSON.stringify(consoleErrors));
    console.log("PAGE_ERRORS:", JSON.stringify(pageErrors));
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
