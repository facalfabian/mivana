'use client';

import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Baby, GrowthMeasurement } from '@baby-food/database-types';
import {
  buildReferenceCurves,
  calculateCorrectedAge,
  computePercentile,
  DEFAULT_PERCENTILE_LINES,
  DAYS_PER_MONTH,
  referenceGroupForSex,
  type GrowthIndicator,
} from '@baby-food/growth-calculations';
import { gramsToKg, mmToCm } from '@baby-food/validation';
import { messages } from '@/lib/i18n';

const INDICATORS: { id: GrowthIndicator; label: string }[] = [
  { id: 'weight_for_age', label: messages.growth.weightForAge },
  { id: 'length_for_age', label: messages.growth.lengthForAge },
  { id: 'weight_for_length', label: messages.growth.weightForLength },
  { id: 'head_circumference_for_age', label: messages.growth.headForAge },
];

const PERCENTILE_STYLES = [
  { stroke: '#69716D', dash: '6 4' },
  { stroke: '#6F8296', dash: '4 4' },
  { stroke: '#657A6A', dash: '' },
  { stroke: '#6F8296', dash: '4 4' },
  { stroke: '#69716D', dash: '6 4' },
];

function measurementValue(m: GrowthMeasurement, indicator: GrowthIndicator): number | null {
  switch (indicator) {
    case 'weight_for_age':
    case 'weight_for_length':
      return m.weight_grams != null ? gramsToKg(m.weight_grams) : null;
    case 'length_for_age':
      return m.length_millimeters != null ? mmToCm(m.length_millimeters) : null;
    case 'head_circumference_for_age':
      return m.head_circumference_millimeters != null
        ? mmToCm(m.head_circumference_millimeters)
        : null;
    default:
      return null;
  }
}

function ageMonthsAtMeasurement(baby: Baby, measuredOn: string, useCorrected: boolean): number | null {
  if (!baby.date_of_birth) return null;
  const age = calculateCorrectedAge({
    dateOfBirth: baby.date_of_birth,
    measurementDate: measuredOn,
    gestationalAgeWeeks: baby.gestational_age_weeks,
    gestationalAgeDays: baby.gestational_age_days,
    estimatedDueDate: baby.estimated_due_date,
  });
  const days =
    useCorrected && age.correctionApplied ? age.correctedAgeDays : age.chronologicalAgeDays;
  return days / DAYS_PER_MONTH;
}

function xValue(
  m: GrowthMeasurement,
  indicator: GrowthIndicator,
  baby: Baby,
  useCorrected: boolean,
): number | null {
  if (indicator === 'weight_for_length') {
    return m.length_millimeters != null ? mmToCm(m.length_millimeters) : null;
  }
  return ageMonthsAtMeasurement(baby, m.measured_on, useCorrected);
}

export function GrowthChart({
  baby,
  measurements,
}: {
  baby: Baby;
  measurements: GrowthMeasurement[];
}) {
  const [indicator, setIndicator] = useState<GrowthIndicator>('weight_for_age');

  const useCorrected = useMemo(() => {
    if (!baby.date_of_birth) return false;
    const sample = measurements[0];
    if (!sample) return false;
    const age = calculateCorrectedAge({
      dateOfBirth: baby.date_of_birth,
      measurementDate: sample.measured_on,
      gestationalAgeWeeks: baby.gestational_age_weeks,
      gestationalAgeDays: baby.gestational_age_days,
      estimatedDueDate: baby.estimated_due_date,
    });
    return age.correctionApplied;
  }, [baby, measurements]);

  const hasReference = referenceGroupForSex(baby.sex_at_birth) != null;

  const chartData = useMemo(() => {
    const points = measurements
      .map((m) => {
        const x = xValue(m, indicator, baby, useCorrected);
        const y = measurementValue(m, indicator);
        if (x == null || y == null) return null;
        const percentile = hasReference
          ? computePercentile({
              indicator,
              sex: baby.sex_at_birth,
              x,
              value: y,
              ageBasis: useCorrected ? 'corrected' : 'chronological',
            })
          : null;
        return {
          x,
          y,
          date: m.measured_on,
          percentile,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a!.x - b!.x) as { x: number; y: number; date: string; percentile: ReturnType<typeof computePercentile> }[];

    const refCurves = hasReference
      ? buildReferenceCurves(indicator, baby.sex_at_birth, DEFAULT_PERCENTILE_LINES)
      : [];

    const xs = new Set<number>();
    for (const p of points) xs.add(p.x);
    for (const curve of refCurves) {
      for (const pt of curve.points) xs.add(pt.x);
    }
    const sortedX = Array.from(xs).sort((a, b) => a - b);

    return sortedX.map((x) => {
      const row: Record<string, number | string | null> = { x };
      const babyPoint = points.find((p) => Math.abs(p.x - x) < 0.01);
      row.baby = babyPoint?.y ?? null;
      row.date = babyPoint?.date ?? '';
      for (const curve of refCurves) {
        const pt = curve.points.find((p) => Math.abs(p.x - x) < 0.01);
        if (pt) row[`p${curve.percentile}`] = pt.value;
      }
      return row;
    });
  }, [baby, measurements, indicator, useCorrected, hasReference]);

  const xLabel = indicator === 'weight_for_length' ? 'Länge (cm)' : 'Alter (Monate)';
  const yLabel =
    indicator === 'weight_for_age' || indicator === 'weight_for_length' ? 'Gewicht (kg)' : 'cm';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {INDICATORS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setIndicator(tab.id)}
            className={`rounded-full px-3 py-1.5 text-sm ${
              indicator === tab.id
                ? 'bg-primary/15 font-medium text-primary'
                : 'bg-content/5 text-content-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {useCorrected && (
        <p className="text-sm text-content-muted">{messages.growth.correctedAgeNote}</p>
      )}
      {!hasReference && (
        <p className="text-sm text-content-muted">{messages.growth.noReferenceNote}</p>
      )}

      {chartData.length === 0 ? (
        <p className="text-sm text-content-muted">{messages.growth.emptyHint}</p>
      ) : (
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(105,113,109,0.2)" />
              <XAxis
                dataKey="x"
                type="number"
                domain={['auto', 'auto']}
                tick={{ fontSize: 12 }}
                label={{ value: xLabel, position: 'insideBottom', offset: -4, fontSize: 12 }}
              />
              <YAxis tick={{ fontSize: 12 }} label={{ value: yLabel, angle: -90, position: 'insideLeft', fontSize: 12 }} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0]?.payload as { x: number; y?: number; baby?: number; date?: string };
                  return (
                    <div className="rounded-md border border-content-muted/20 bg-card p-3 text-sm shadow-card">
                      {row.date && <p>{row.date}</p>}
                      {row.baby != null && <p>{messages.growth.individualTrend}: {row.baby}</p>}
                    </div>
                  );
                }}
              />
              <Legend />
              {DEFAULT_PERCENTILE_LINES.map((p, i) => (
                <Line
                  key={p}
                  type="monotone"
                  dataKey={`p${p}`}
                  name={`${p}. Perzentile`}
                  stroke={PERCENTILE_STYLES[i]?.stroke ?? '#69716D'}
                  strokeDasharray={PERCENTILE_STYLES[i]?.dash}
                  dot={false}
                  strokeWidth={1.5}
                  connectNulls
                />
              ))}
              <Line
                type="monotone"
                dataKey="baby"
                name={messages.growth.individualTrend}
                stroke="#657A6A"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#657A6A' }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-xs text-content-muted">
        {messages.growth.referenceCurve}: WHO Child Growth Standards (CDC LMS).{' '}
        {messages.growth.percentileDisclaimer}
      </p>
    </div>
  );
}
