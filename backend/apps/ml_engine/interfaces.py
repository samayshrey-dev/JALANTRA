"""Four isolated ML inference interfaces and mock-stub persistence orchestrator."""
from datetime import timedelta
from decimal import Decimal
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from jalnetra_backend.risk_bands import classify_risk_score
from .contracts import validate_module_input, validate_prediction_output
from .models import ModelVersion, Prediction


def _mock_guardrail(module):
    if not settings.JALNETRA_CONFIG.get('ALLOW_MOCK_ML', False):
        raise RuntimeError(
            f'No active trained model registered for {module} and ALLOW_MOCK_ML is false.'
        )


def predict_groundwater(input_data: dict) -> dict:
    """Isolated groundwater depletion predictor interface (mock stub in Phase 3)."""
    validate_module_input('groundwater', input_data)
    active_model = ModelVersion.objects.filter(module='groundwater', is_active=True).first()
    if active_model:
        raise NotImplementedError('Live Member 1 model loading integrates in Phase 5.')

    _mock_guardrail('groundwater')
    base_depth = float(input_data['current_depth_m'])
    rainfall = float(input_data['rainfall_mm'])
    extraction = float(input_data['extraction_rate_mld'])
    horizon = int(input_data['horizon_days'])

    delta = (extraction * 0.08 - rainfall * 0.012) * (horizon / 30.0)
    predicted_depth = round(max(0.5, base_depth + delta), 2)
    risk_score = round(min(1.0, max(0.05, predicted_depth / 18.0)), 2)

    output = {
        'module': 'groundwater',
        'city': input_data['city'],
        'analysis_resolution': input_data['analysis_resolution'],
        'predicted_value': predicted_depth,
        'unit': 'm_bgl',
        'risk_score': risk_score,
        'risk_level': classify_risk_score(risk_score),
        'provisional_thresholds': True,
        'confidence_score': None,
        'model_version': 'mock-stub-v0',
        'is_mock': True,
        'warnings': [
            'Simulated mock adapter response — pending Member 1 trained groundwater model.',
        ],
    }
    validate_prediction_output(output)
    return output


def predict_scarcity(input_data: dict) -> dict:
    """Isolated urban water scarcity predictor interface (mock stub in Phase 3)."""
    validate_module_input('scarcity', input_data)
    active_model = ModelVersion.objects.filter(module='scarcity', is_active=True).first()
    if active_model:
        raise NotImplementedError('Live Member 1 model loading integrates in Phase 5.')

    _mock_guardrail('scarcity')
    supply = float(input_data['water_supply_mld'])
    demand = float(input_data['water_demand_mld'])
    gap = round(max(0.0, demand - supply), 2)
    ratio = (gap / demand) if demand > 0 else 0.0
    risk_score = round(min(1.0, max(0.05, ratio * 2.2)), 2)

    output = {
        'module': 'scarcity',
        'city': input_data['city'],
        'analysis_resolution': input_data['analysis_resolution'],
        'predicted_value': gap,
        'unit': 'MLD',
        'risk_score': risk_score,
        'risk_level': classify_risk_score(risk_score),
        'provisional_thresholds': True,
        'confidence_score': None,
        'model_version': 'mock-stub-v0',
        'is_mock': True,
        'warnings': [
            'Simulated mock adapter response — pending Member 1 trained scarcity model.',
        ],
    }
    validate_prediction_output(output)
    return output


def predict_flood(input_data: dict) -> dict:
    """Isolated urban flood susceptibility interface (NOT real-time flood forecasting)."""
    validate_module_input('flooding', input_data)
    active_model = ModelVersion.objects.filter(module='flooding', is_active=True).first()
    if active_model:
        raise NotImplementedError('Live Member 1 model loading integrates in Phase 5.')

    _mock_guardrail('flooding')
    rainfall = float(input_data['rainfall_mm'])
    drainage = float(input_data['drainage_capacity_index'])
    impervious = float(input_data['impervious_surface_pct'])

    score = round(
        min(
            1.0,
            max(0.05, (rainfall / 300.0) * 0.45 + (1.0 - drainage) * 0.35 + (impervious / 100.0) * 0.20),
        ),
        2,
    )

    output = {
        'module': 'flooding',
        'city': input_data['city'],
        'analysis_resolution': input_data['analysis_resolution'],
        'predicted_value': score,
        'unit': 'index_0_1',
        'risk_score': score,
        'risk_level': classify_risk_score(score),
        'provisional_thresholds': True,
        'confidence_score': None,
        'model_version': 'mock-stub-v0',
        'is_mock': True,
        'warnings': [
            'Flood susceptibility mapping only; not a real-time flood forecast.',
            'Simulated mock adapter response — pending Member 1 trained susceptibility model.',
        ],
    }
    validate_prediction_output(output)
    return output


def predict_contamination(input_data: dict) -> dict:
    """Isolated water contamination risk screening interface."""
    validate_module_input('contamination', input_data)
    active_model = ModelVersion.objects.filter(module='contamination', is_active=True).first()
    if active_model:
        raise NotImplementedError('Live Member 1 model loading integrates in Phase 5.')

    _mock_guardrail('contamination')
    tds = float(input_data['tds_mg_l'])
    turbidity = float(input_data['turbidity_ntu'])
    nitrate = float(input_data['nitrate_mg_l'])
    coliform = float(input_data.get('fecal_coliform_cfu') or 0.0)

    raw_score = (tds / 2000.0) * 0.35 + (turbidity / 15.0) * 0.25 + (nitrate / 100.0) * 0.25 + min(1.0, coliform / 50.0) * 0.15
    risk_score = round(min(1.0, max(0.08, raw_score)), 2)

    warnings = [
        'Indicator screening only; never claims water is safe or unsafe without validated laboratory evidence.',
        'Simulated mock adapter response — pending Member 1 trained contamination model.',
    ]
    if not input_data.get('lab_verified'):
        warnings.append('Underlying water-quality sample is not lab-verified.')

    output = {
        'module': 'contamination',
        'city': input_data['city'],
        'analysis_resolution': input_data['analysis_resolution'],
        'predicted_value': risk_score,
        'unit': 'index_0_1',
        'risk_score': risk_score,
        'risk_level': classify_risk_score(risk_score),
        'provisional_thresholds': True,
        'confidence_score': None,
        'model_version': 'mock-stub-v0',
        'is_mock': True,
        'warnings': warnings,
    }
    validate_prediction_output(output)
    return output


PREDICTOR_MAP = {
    'groundwater': predict_groundwater,
    'scarcity': predict_scarcity,
    'flooding': predict_flood,
    'contamination': predict_contamination,
}


def execute_and_persist_prediction(
    *,
    module,
    location,
    input_data,
    input_provenance,
    requested_by=None,
    horizon_days=None,
):
    """Run predictor contract, persist Prediction row separately from observations, and serialize."""
    predictor = PREDICTOR_MAP[module]
    result = predictor(input_data)

    active_model = ModelVersion.objects.filter(module=module, is_active=True).first()
    confidence_val = None
    if active_model and active_model.supports_confidence and result.get('confidence_score') is not None:
        confidence_val = Decimal(str(result['confidence_score']))

    target_date = None
    if horizon_days is not None:
        target_date = (timezone.now() + timedelta(days=int(horizon_days))).date()

    with transaction.atomic():
        pred = Prediction.objects.create(
            module=module,
            location=location,
            model_version=active_model,
            requested_by=requested_by if getattr(requested_by, 'is_authenticated', False) else None,
            analysis_resolution=result['analysis_resolution'],
            input_snapshot=input_data,
            input_provenance=input_provenance,
            predicted_value=(
                Decimal(str(result['predicted_value']))
                if result['predicted_value'] is not None
                else None
            ),
            prediction_unit=result['unit'],
            risk_score=Decimal(str(result['risk_score'])),
            risk_level=result['risk_level'],
            confidence_score=confidence_val,
            target_date=target_date,
            horizon_days=horizon_days,
            warnings=result['warnings'],
            is_mock=result['is_mock'],
        )
    return pred, result
