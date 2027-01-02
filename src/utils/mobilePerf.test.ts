import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DESKTOP_INFERENCE_MAX_SIDE,
  HIGH_QUALITY_LOSSY_EXPORT,
  MOBILE_INFERENCE_MAX_SIDE,
  MOBILE_OUTPUT_MAX_SIDE,
  computeConstrainedDimensions,
  formatDurationMs,
  getInferenceMaxSide,
  getOutputMaxSide,
  releaseCanvas,
  resolveExportQuality,
  resolveSourceDimensionsForOutput,
  scheduleIdleTask,
  shouldPreloadOnDeviceModel,
  shouldUseMobileBudget,
  yieldNextFrame
} from './mobilePerf.ts';

test('shouldUseMobileBudget triggers on mobile viewport or low memory/CPU hints', () => {
  assert.equal(shouldUseMobileBudget({ viewportWidth: 1440, deviceMemory: 8, hardwareConcurrency: 8 }), false);
  assert.equal(shouldUseMobileBudget({ viewportWidth: 390, deviceMemory: 8, hardwareConcurrency: 8 }), true);
  assert.equal(shouldUseMobileBudget({ viewportWidth: 767, deviceMemory: 8, hardwareConcurrency: 8 }), true);
  assert.equal(shouldUseMobileBudget({ viewportWidth: 768, deviceMemory: 8, hardwareConcurrency: 8 }), false);
  assert.equal(shouldUseMobileBudget({ viewportWidth: 1440, deviceMemory: 4, hardwareConcurrency: 8 }), true);
  assert.equal(shouldUseMobileBudget({ viewportWidth: 1440, deviceMemory: 2, hardwareConcurrency: 8 }), true);
  assert.equal(shouldUseMobileBudget({ viewportWidth: 1440, deviceMemory: 8, hardwareConcurrency: 4 }), true);
  assert.equal(shouldUseMobileBudget({ viewportWidth: 1440, deviceMemory: 8, hardwareConcurrency: 2 }), true);
  assert.equal(shouldUseMobileBudget({}), false);
});

test('getInferenceMaxSide and getOutputMaxSide return exact desktop and mobile caps', () => {
  const desktop = { viewportWidth: 1440, deviceMemory: 8, hardwareConcurrency: 8 };
  const mobile = { viewportWidth: 390, deviceMemory: 4, hardwareConcurrency: 4 };

  assert.equal(getInferenceMaxSide(desktop), DESKTOP_INFERENCE_MAX_SIDE);
  assert.equal(getInferenceMaxSide(mobile), MOBILE_INFERENCE_MAX_SIDE);
  assert.equal(getOutputMaxSide(desktop), Infinity);
  assert.equal(getOutputMaxSide(mobile), MOBILE_OUTPUT_MAX_SIDE);
});

test('computeConstrainedDimensions scales proportionally without upscaling', () => {
  assert.deepEqual(computeConstrainedDimensions(800, 600, 1200), {
    width: 800,
    height: 600,
    scaled: false
  });
  assert.deepEqual(computeConstrainedDimensions(1200, 900, 1200), {
    width: 1200,
    height: 900,
    scaled: false
  });
  assert.deepEqual(computeConstrainedDimensions(2400, 1800, 1200), {
    width: 1200,
    height: 900,
    scaled: true
  });
  assert.deepEqual(computeConstrainedDimensions(3000, 4000, 1024), {
    width: 768,
    height: 1024,
    scaled: true
  });
  assert.deepEqual(computeConstrainedDimensions(4000, 3000, 1600), {
    width: 1600,
    height: 1200,
    scaled: true
  });
  assert.deepEqual(computeConstrainedDimensions(4000, 3000, Infinity), {
    width: 4000,
    height: 3000,
    scaled: false
  });
});

test('releaseCanvas zeroes width and height safely', () => {
  const fakeCanvas = { width: 1200, height: 1600 };
  releaseCanvas(fakeCanvas);
  assert.equal(fakeCanvas.width, 0);
  assert.equal(fakeCanvas.height, 0);
  assert.doesNotThrow(() => releaseCanvas(null));
  assert.doesNotThrow(() => releaseCanvas(undefined));
});

test('yieldNextFrame resolves asynchronously', async () => {
  let done = false;
  const p = yieldNextFrame().then(() => {
    done = true;
  });
  assert.equal(done, false);
  await p;
  assert.equal(done, true);
});

test('scheduleIdleTask prefers requestIdleCallback and falls back to setTimeout', () => {
  let cancelledIdle: number | null = null;
  let ranIdle = false;
  const cancelIdle = scheduleIdleTask(
    () => {
      ranIdle = true;
    },
    { idleTimeoutMs: 2500 },
    {
      requestIdleCallback: (cb) => {
        cb();
        return 42;
      },
      cancelIdleCallback: (id) => {
        cancelledIdle = id;
      },
      setTimeout: () => 99,
      clearTimeout: () => {}
    }
  );
  assert.equal(ranIdle, true);
  cancelIdle();
  assert.equal(cancelledIdle, 42);

  let clearedTimer: number | null = null;
  let ranTimer = false;
  const cancelTimer = scheduleIdleTask(
    () => {
      ranTimer = true;
    },
    { fallbackDelayMs: 900 },
    {
      setTimeout: (cb, ms) => {
        assert.equal(ms, 900);
        cb();
        return 77;
      },
      clearTimeout: (id) => {
        clearedTimer = id;
      }
    }
  );
  assert.equal(ranTimer, true);
  cancelTimer();
  assert.equal(clearedTimer, 77);
});

test('resolveExportQuality returns lossless PNG and 0.98 for standard JPG/WebP', () => {
  assert.equal(HIGH_QUALITY_LOSSY_EXPORT, 0.98);
  assert.equal(resolveExportQuality('high_png'), undefined);
  assert.equal(resolveExportQuality('std_jpg'), 0.98);
  assert.equal(resolveExportQuality('std_webp'), 0.98);
  assert.equal(resolveExportQuality('under_50kb'), 0.92);
  assert.equal(resolveExportQuality('custom_kb'), 0.92);
});

test('resolveSourceDimensionsForOutput always prefers original naturalWidth x naturalHeight over preview cutout', () => {
  assert.deepEqual(
    resolveSourceDimensionsForOutput(
      { naturalWidth: 4000, naturalHeight: 3000, width: 400, height: 300 },
      { width: 1600, height: 1200 }
    ),
    { width: 4000, height: 3000 }
  );
  assert.deepEqual(
    resolveSourceDimensionsForOutput(null, { width: 1600, height: 1200 }),
    { width: 1600, height: 1200 }
  );
  assert.deepEqual(resolveSourceDimensionsForOutput(null, null), { width: 413, height: 531 });
});

test('shouldPreloadOnDeviceModel allows desktop or Wi-Fi/ethernet and blocks mobile non-Wi-Fi and saveData', () => {
  assert.equal(shouldPreloadOnDeviceModel({ viewportWidth: 1440, deviceMemory: 8, hardwareConcurrency: 8 }), true);
  assert.equal(shouldPreloadOnDeviceModel({ viewportWidth: 1440, saveData: true }), false);
  assert.equal(shouldPreloadOnDeviceModel({ viewportWidth: 360, connectionType: 'wifi' }), true);
  assert.equal(shouldPreloadOnDeviceModel({ viewportWidth: 360, connectionType: 'cellular' }), false);
  assert.equal(shouldPreloadOnDeviceModel({ viewportWidth: 360 }), false);
  assert.equal(shouldPreloadOnDeviceModel({ viewportWidth: 360, connectionType: 'wifi', saveData: true }), false);
});

test('formatDurationMs formats sub-second and multi-second timings cleanly', () => {
  assert.equal(formatDurationMs(0), '0 ms');
  assert.equal(formatDurationMs(245.4), '245 ms');
  assert.equal(formatDurationMs(1000), '1.00 s');
  assert.equal(formatDurationMs(2840), '2.84 s');
  assert.equal(formatDurationMs(-5), '0 ms');
});
