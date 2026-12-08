"""Provisional 0.00-1.00 risk score band classification helpers."""
from django.conf import settings


PROVISIONAL_THRESHOLD_NOTE = (
    'Risk bands (0.00-0.29 Low, 0.30-0.49 Moderate, 0.50-0.74 High, '
    '0.75-1.00 Critical) are provisional display thresholds only and are not '
    'scientifically calibrated.'
)


def classify_risk_score(score):
    """Map normalized [0.0, 1.0] score to provisional risk band label."""
    value = max(0.0, min(1.0, float(score)))
    bands = settings.JALNETRA_CONFIG['RISK_BANDS']
    if value <= bands['low'][1]:
        return 'low'
    if value <= bands['moderate'][1]:
        return 'moderate'
    if value <= bands['high'][1]:
        return 'high'
    return 'critical'


def get_risk_band_scale_metadata():
    """Return configurable risk band definition block for API responses."""
    bands = settings.JALNETRA_CONFIG['RISK_BANDS']
    return {
        'scale': '0.00-1.00',
        'provisional': True,
        'note': PROVISIONAL_THRESHOLD_NOTE,
        'bands': {
            'low': [bands['low'][0], bands['low'][1]],
            'moderate': [bands['moderate'][0], bands['moderate'][1]],
            'high': [bands['high'][0], bands['high'][1]],
            'critical': [bands['critical'][0], bands['critical'][1]],
        },
    }
