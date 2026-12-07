import RiskBadge from './RiskBadge';
import { formatConfidence, formatDateTime, formatUnitValue } from '../../utils/formatters';
import { PROVISIONAL_THRESHOLD_NOTICE } from '../../utils/riskHelpers';

export default function PredictionCard({ prediction, title }) {
  if (!prediction) return null;

  return (
    <div className="rounded border border-[#E2E8F0] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#1677FF]">
            {prediction.module} output
          </span>
          <h3 className="text-sm font-medium text-[#0B1F3A]">
            {title || prediction.location_name || 'Model Inference Result'}
          </h3>
        </div>
        <RiskBadge level={prediction.risk_level} score={prediction.risk_score} showScore />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-[#64748B]">Predicted Output</dt>
          <dd className="mt-0.5 font-mono text-sm font-medium text-[#0B1F3A] tabular-nums">
            {formatUnitValue(prediction.predicted_value, prediction.unit)}
          </dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Confidence</dt>
          <dd className="mt-0.5 text-[#334155]">{formatConfidence(prediction.confidence_score)}</dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Analysis Resolution</dt>
          <dd className="mt-0.5 font-mono text-[#334155]">{prediction.analysis_resolution}</dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Model Version</dt>
          <dd className="mt-0.5 font-mono text-[#1677FF]">{prediction.model_version}</dd>
        </div>
      </dl>

      {prediction.warnings?.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-[#F1F5F9] pt-2.5 text-[11px] text-amber-700">
          {prediction.warnings.map((w, idx) => (
            <li key={idx}>• {w}</li>
          ))}
        </ul>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
        <span>{PROVISIONAL_THRESHOLD_NOTICE}</span>
        <span>{formatDateTime(prediction.created_at)}</span>
      </div>
    </div>
  );
}
