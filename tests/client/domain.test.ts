import { describe, expect, it } from 'vitest';
import { categoryForAqi } from '../../shared/aqi';
import {
  buildAlerts,
  buildDailyPlan,
  buildIndoorTips,
  deterministicAdvice,
  findBestWindow,
  ventilationAdvice,
} from '../../shared/planning';
import { assistantContext, profile, sampleAirQuality } from '../fixtures';

describe('AQI category rules', () => {
  it('maps every EPA band including boundaries', () => {
    expect(categoryForAqi(0).level).toBe('good');
    expect(categoryForAqi(50).level).toBe('good');
    expect(categoryForAqi(51).level).toBe('moderate');
    expect(categoryForAqi(150).level).toBe('sensitive');
    expect(categoryForAqi(151).level).toBe('unhealthy');
    expect(categoryForAqi(300).level).toBe('very-unhealthy');
    expect(categoryForAqi(301).level).toBe('hazardous');
    expect(categoryForAqi(null).level).toBe('unknown');
  });
});

describe('deterministic planning', () => {
  it('chooses a lower-index window from the forecast', () => {
    const window = findBestWindow(sampleAirQuality.hourly, profile, new Date('2026-11-28T00:00:00'));
    expect(window.meanAqi).not.toBeNull();
    expect(window.label).toBeTruthy();
  });

  it('keeps windows closed on polluted days', () => {
    expect(ventilationAdvice(sampleAirQuality).openWindows).toBe(false);
    const clean = { ...sampleAirQuality, aqi: 25, pollutants: { ...sampleAirQuality.pollutants, pm2_5: 8 } };
    expect(ventilationAdvice(clean).openWindows).toBe(true);
  });

  it('builds personalised blocks and indoor guidance', () => {
    const plan = buildDailyPlan(sampleAirQuality, profile, new Date('2026-11-28T00:00:00'));
    expect(plan.blocks).toHaveLength(5);
    expect(plan.blocks.some((block) => block.mode === 'commute')).toBe(true);
    const tips = buildIndoorTips(sampleAirQuality);
    expect(tips.length).toBeGreaterThanOrEqual(7);
    expect(tips.every((tip) => tip.what && tip.why && tip.when && tip.steps.length)).toBe(true);
    expect(tips.some((tip) => /ozone generator/i.test(tip.caution ?? ''))).toBe(true);
  });

  it('creates alerts from preferences and avoids false push claims', () => {
    const alerts = buildAlerts(sampleAirQuality, profile.alerts, new Date('2026-11-28T09:00:00'));
    expect(alerts.some((alert) => alert.id === 'poor-aqi')).toBe(true);
    const none = buildAlerts(sampleAirQuality, {
      poorAqi: false,
      risingPm25: false,
      forecastSpike: false,
      activityChanges: false,
      staleData: false,
      aqiThreshold: 100,
    });
    expect(none).toHaveLength(0);
  });

  it('falls back to rule-based advice without claiming medical safety', () => {
    const advice = deterministicAdvice(assistantContext);
    expect(advice.fallback).toBe(true);
    expect(advice.dataUsed.join(' ')).toContain('US AQI');
    expect(advice.answer.toLowerCase()).not.toContain('medically safe');
  });
});
