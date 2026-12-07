import RiskBadge from './RiskBadge';
import { formatConfidence, formatDateTime, formatUnitValue } from '../../utils/formatters';
import { PROVISIONAL_THRESHOLD_NOTICE } from '../../utils/riskHelpers';

export default function PredictionCard({ prediction, title }) {
  if (!prediction) return null;

  return (
    <div className="tech-panel rounded p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#183052] pb-2.5">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#28D7FF]">
            {prediction.module} prediction output
          </span>
          <h3 className="font-display text-sm font-semibold text-[#F5F8FF]">
            {title || prediction.location_name || 'Model Inference Result'}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <RiskBadge level={prediction.risk_level} score={prediction.risk_score} showScore />
          {prediction.is_mock && (
            <span className="rounded border border-[#24466D] bg-[#1677FF]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#28D7FF]">
              MOCK STUB
            </span>
          )}
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-[#91A4BC]">Predicted Output</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold text-[#F5F8FF] tabular-nums">
            {formatUnitValue(prediction.predicted_value, prediction.unit)}
          </dd>
        </div>
        <div>
          <dt className="text-[#91A4BC]">Confidence</dt>
          <dd className="mt-0.5 text-[#F5F8FF]">{formatConfidence(prediction.confidence_score)}</dd>
        </div>
        <div>
          <dt className="text-[#91A4BC]">Analysis Resolution</dt>
          <dd className="mt-0.5 font-mono text-[#F5F8FF]">{prediction.analysis_resolution}</dd>
        </div>
        <div>
          <dt className="text-[#91A4BC]">Model Version</dt>
          <dd className="mt-0.5 font-mono text-[#28D7FF]">{prediction.model_version}</dd>
        </div>
      </dl>

      {prediction.warnings?.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-[#183052] pt-2.5 text-[11px] text-amber-300">
          {prediction.warnings.map((w, idx) => (
            <li key={idx}>• {w}</li>
          ))}
        </ul>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#91A4BC]">
        <span>{PROVISIONAL_THRESHOLD_NOTICE}</span>
        <span>{formatDateTime(prediction.created_at)}</span>
      </div>
    </div>
  );
}
