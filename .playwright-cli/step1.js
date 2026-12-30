async page => {
  const [fc] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('button:has-text("Browse Photo")').click()
  ]);
  await fc.setFiles('/app/applet/.playwright-cli/test_portrait.png');
  const procBox = page.locator('[data-testid="processing-status-box"]');
  await procBox.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(2100);
  const procMetrics = await page.evaluate(() => {
    const box = document.querySelector('[data-testid="processing-status-box"]');
    const label = document.querySelector('[data-testid="processing-rotating-label"]');
    const frame = document.querySelector('[data-testid="studio-preview-card"]');
    const st = label ? getComputedStyle(label) : null;
    const bRect = box ? box.getBoundingClientRect() : null;
    const fRect = frame ? frame.getBoundingClientRect() : null;
    return {
      text: label?.textContent || '',
      fontSize: st ? parseFloat(st.fontSize) : 0,
      whiteSpace: st?.whiteSpace,
      textOverflow: st?.textOverflow,
      hasFadeAnim: label?.className.includes('animate-processing-msg'),
      boxWidth: bRect ? Math.round(bRect.width) : 0,
      boxHeight: bRect ? Math.round(bRect.height) : 0,
      labelHeight: label ? Math.round(label.getBoundingClientRect().height) : 0,
      lineHeight: st ? Math.round(parseFloat(st.lineHeight)) : 0,
      frameWidth: fRect ? Math.round(fRect.width) : 0,
      overflowX: document.documentElement.scrollWidth > window.innerWidth
    };
  });
  await page.screenshot({ path: '/app/applet/.playwright-cli/check_320_proc.png' });

  let procFinished = false;
  try {
    await procBox.waitFor({ state: 'hidden', timeout: 18000 });
    procFinished = true;
  } catch {
    const c = page.locator('[data-testid="cancel-processing-btn"]');
    if (await c.isVisible()) await c.click();
  }

  // Verify Erase/Restore flow if cutout succeeded
  const hasErase = await page.locator('[data-testid="mobile-tool-erase-btn"]').isEnabled().catch(() => false);
  let eraseFlow = null;
  if (hasErase) {
    await page.locator('[data-testid="mobile-tool-erase-btn"]').click();
    await page.locator('[data-testid="mobile-manual-tool-panel"]').waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('[data-testid="tool-panel-choose-btn"]').click();
    await page.locator('[data-testid="tool-floating-bar"]').waitFor({ state: 'visible', timeout: 5000 });
    const eDoneBefore = await page.locator('[data-testid="floating-tool-done-btn"]').getAttribute('data-active');
    const cE = await page.locator('canvas').first().boundingBox();
    await page.mouse.move(cE.x + cE.width * 0.4, cE.y + cE.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(cE.x + cE.width * 0.55, cE.y + cE.height * 0.55, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(100);
    const eDoneAfter = await page.locator('[data-testid="floating-tool-done-btn"]').getAttribute('data-active');
    await page.locator('[data-testid="floating-tool-cancel-btn"]').click();
    await page.locator('[data-testid="tool-floating-bar"]').waitFor({ state: 'hidden', timeout: 5000 });
    eraseFlow = { eDoneBefore, eDoneAfter };
  }

  // Pen: open -> change slider -> X dismiss -> verify reverted & left tool
  await page.locator('[data-testid="mobile-tool-pen-btn"]').click();
  await page.locator('[data-testid="mobile-manual-tool-panel"]').waitFor({ state: 'visible', timeout: 5000 });
  const xVis = await page.locator('[data-testid="tool-panel-close-x"]').isVisible();
  const chooseVis = await page.locator('[data-testid="tool-panel-choose-btn"]').isVisible();
  const origSize = await page.locator('[data-testid="pen-size-slider"]').inputValue();
  await page.locator('[data-testid="pen-size-slider"]').fill('42');
  await page.screenshot({ path: '/app/applet/.playwright-cli/check_320_panel.png' });
  await page.locator('[data-testid="tool-panel-close-x"]').click();
  await page.locator('[data-testid="mobile-manual-tool-panel"]').waitFor({ state: 'hidden', timeout: 5000 });
  const barAfterX = await page.locator('[data-testid="tool-floating-bar"]').isVisible();

  // Re-open Pen -> verify size reverted -> change to 28 -> Choose
  await page.locator('[data-testid="mobile-tool-pen-btn"]').click();
  await page.locator('[data-testid="mobile-manual-tool-panel"]').waitFor({ state: 'visible', timeout: 5000 });
  const revertedSize = await page.locator('[data-testid="pen-size-slider"]').inputValue();
  await page.locator('[data-testid="pen-size-slider"]').fill('28');
  await page.locator('[data-testid="tool-panel-choose-btn"]').click();
  await page.locator('[data-testid="mobile-manual-tool-panel"]').waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('[data-testid="tool-floating-bar"]').waitFor({ state: 'visible', timeout: 5000 });

  const beforeStroke = await page.evaluate(() => {
    const bar = document.querySelector('[data-testid="tool-floating-bar"]')?.getBoundingClientRect();
    const next = document.querySelector('[data-testid="mobile-step-next-btn"]')?.getBoundingClientRect();
    const frame = document.querySelector('[data-testid="studio-preview-card"]')?.getBoundingClientRect();
    const done = document.querySelector('[data-testid="floating-tool-done-btn"]');
    return {
      doneDisabled: done?.hasAttribute('disabled'),
      doneActive: done?.getAttribute('data-active'),
      toolName: document.querySelector('[data-testid="floating-tool-name"]')?.textContent?.trim(),
      barButtons: Array.from(document.querySelectorAll('[data-testid="tool-floating-bar"] button')).map(b => b.getAttribute('data-testid')),
      barRect: bar ? { l: Math.round(bar.left), r: Math.round(bar.right), t: Math.round(bar.top), b: Math.round(bar.bottom), w: Math.round(bar.width) } : null,
      nextRect: next ? { l: Math.round(next.left), r: Math.round(next.right), t: Math.round(next.top), b: Math.round(next.bottom) } : null,
      frameBottom: frame ? Math.round(frame.bottom) : null,
      overflowX: document.documentElement.scrollWidth > window.innerWidth
    };
  });

  // Draw stroke
  const cb = await page.locator('canvas').first().boundingBox();
  await page.mouse.move(cb.x + cb.width * 0.35, cb.y + cb.height * 0.65);
  await page.mouse.down();
  await page.mouse.move(cb.x + cb.width * 0.65, cb.y + cb.height * 0.68, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(150);

  const afterStroke = await page.evaluate(() => ({
    doneDisabled: document.querySelector('[data-testid="floating-tool-done-btn"]')?.hasAttribute('disabled'),
    doneActive: document.querySelector('[data-testid="floating-tool-done-btn"]')?.getAttribute('data-active'),
    undoDisabled: document.querySelector('[data-testid="floating-tool-undo-btn"]')?.hasAttribute('disabled')
  }));
  await page.screenshot({ path: '/app/applet/.playwright-cli/check_320_bar.png' });

  // Settings -> kept 28 -> Choose -> Undo -> Redo -> Cancel
  await page.locator('[data-testid="floating-tool-settings-btn"]').click();
  await page.locator('[data-testid="mobile-manual-tool-panel"]').waitFor({ state: 'visible', timeout: 5000 });
  const keptSize = await page.locator('[data-testid="pen-size-slider"]').inputValue();
  await page.locator('[data-testid="tool-panel-choose-btn"]').click();
  await page.locator('[data-testid="floating-tool-undo-btn"]').click();
  const afterUndo = await page.locator('[data-testid="floating-tool-done-btn"]').getAttribute('data-active');
  await page.locator('[data-testid="floating-tool-redo-btn"]').click();
  const afterRedo = await page.locator('[data-testid="floating-tool-done-btn"]').getAttribute('data-active');
  await page.locator('[data-testid="floating-tool-cancel-btn"]').click();
  await page.locator('[data-testid="tool-floating-bar"]').waitFor({ state: 'hidden', timeout: 5000 });

  // Re-open Pen, Choose, stroke, Done -> returns to Background with Next enabled
  await page.locator('[data-testid="mobile-tool-pen-btn"]').click();
  await page.locator('[data-testid="tool-panel-choose-btn"]').click();
  const cb2 = await page.locator('canvas').first().boundingBox();
  await page.mouse.move(cb2.x + cb2.width * 0.3, cb2.y + cb2.height * 0.65);
  await page.mouse.down();
  await page.mouse.move(cb2.x + cb2.width * 0.7, cb2.y + cb2.height * 0.65, { steps: 5 });
  await page.mouse.up();
  await page.locator('[data-testid="floating-tool-done-btn"]').click();
  await page.locator('[data-testid="tool-floating-bar"]').waitFor({ state: 'hidden', timeout: 5000 });

  const bgStillActive = await page.locator('[data-testid="step-pill-background"]').getAttribute('aria-current');
  await page.locator('[data-testid="mobile-step-next-btn"]').click();
  const closeSheetBtn = page.locator('button[aria-label="Close settings sheet"]');
  if (await closeSheetBtn.isVisible().catch(() => false)) await closeSheetBtn.click();
  const cropActive = await page.locator('[data-testid="step-pill-crop"]').getAttribute('aria-current');

  return {
    procMetrics,
    procFinished,
    hasErase,
    eraseFlow,
    xVis,
    chooseVis,
    origSize,
    revertedSize,
    barAfterX,
    beforeStroke,
    afterStroke,
    keptSize,
    afterUndo,
    afterRedo,
    bgStillActive,
    cropActive
  };
}
