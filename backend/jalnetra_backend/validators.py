"""Shared query parameter validators returning structured DRF 400 validation errors."""
import datetime
import uuid
from rest_framework import serializers

ALLOWED_LOCATION_TYPES = {'city', 'district', 'zone', 'ward', 'station'}
ALLOWED_MODULES = {'groundwater', 'scarcity', 'flooding', 'contamination'}
ALLOWED_MAP_MODULES = ALLOWED_MODULES | {'hotspots', 'rivers', 'gwr_blocks', 'all'}
ALLOWED_ALERT_STATUSES = {'active', 'acknowledged', 'resolved'}
ALLOWED_ALERT_SEVERITIES = {'info', 'warning', 'high', 'critical'}
ALLOWED_RISK_LEVELS = {'low', 'moderate', 'high', 'critical'}
ALLOWED_GW_RANGES = {'1y', '5y', '10y', 'all'}
ALLOWED_WQ_SOURCES = {'groundwater_tn', 'surface_cpcb'}
ALLOWED_REPORT_TYPES = {'historical', 'predictions', 'all'}


def validate_uuid_param(raw_value, field_name='location_id'):
    """Validate optional UUID query parameter; return normalized UUID string or None."""
    if raw_value in (None, ''):
        return None
    try:
        return str(uuid.UUID(str(raw_value).strip()))
    except ValueError as exc:
        raise serializers.ValidationError({field_name: [f'"{raw_value}" is not a valid UUID.']}) from exc


def validate_uuid_list_param(raw_value, field_name='location_ids', max_items=10):
    """Validate optional comma-separated UUID list query parameter."""
    if raw_value in (None, ''):
        return []
    parts = [p.strip() for p in str(raw_value).split(',') if p.strip()]
    if len(parts) > max_items:
        raise serializers.ValidationError(
            {field_name: [f'Maximum of {max_items} UUIDs may be requested at once.']}
        )
    out = []
    for item in parts:
        out.append(validate_uuid_param(item, field_name=field_name))
    return out


def validate_bool_param(raw_value, field_name='include_mock', default=False):
    """Validate optional boolean query string (`true` | `false`)."""
    if raw_value in (None, ''):
        return default
    norm = str(raw_value).strip().lower()
    if norm in ('true', '1', 'yes'):
        return True
    if norm in ('false', '0', 'no'):
        return False
    raise serializers.ValidationError({field_name: ['Must be a boolean (true or false).']})


def validate_enum_param(raw_value, allowed, field_name, allow_all=False):
    """Validate optional enum query parameter cleanly."""
    if raw_value in (None, ''):
        return None
    val = str(raw_value).strip().lower()
    valid_set = set(allowed) | ({'all'} if allow_all else set())
    if val not in valid_set:
        raise serializers.ValidationError(
            {field_name: [f'Invalid value "{raw_value}". Expected one of {sorted(valid_set)}.']}
        )
    return val


def validate_date_range(date_from_raw, date_to_raw):
    """Validate optional ISO YYYY-MM-DD bounds and ensure `from <= to`."""
    dt_from = None
    dt_to = None
    errors = {}

    if date_from_raw not in (None, ''):
        try:
            dt_from = datetime.date.fromisoformat(str(date_from_raw).strip())
        except ValueError:
            errors['from'] = ['Invalid ISO date format. Expected YYYY-MM-DD.']

    if date_to_raw not in (None, ''):
        try:
            dt_to = datetime.date.fromisoformat(str(date_to_raw).strip())
        except ValueError:
            errors['to'] = ['Invalid ISO date format. Expected YYYY-MM-DD.']

    if errors:
        raise serializers.ValidationError(errors)

    if dt_from and dt_to and dt_from > dt_to:
        raise serializers.ValidationError({'date_range': ['`from` date must be <= `to` date.']})

    return dt_from, dt_to


def validate_bbox_param(bbox_raw):
    """Validate EPSG:4326 bounding box `min_lon,min_lat,max_lon,max_lat`."""
    if bbox_raw in (None, ''):
        return None
    try:
        parts = [float(x) for x in str(bbox_raw).split(',')]
        if len(parts) != 4:
            raise ValueError('Must contain exactly 4 comma-separated floats.')
        min_lon, min_lat, max_lon, max_lat = parts
        if not (-180 <= min_lon < max_lon <= 180 and -90 <= min_lat < max_lat <= 90):
            raise ValueError('Coordinates out of valid EPSG:4326 bbox bounds.')
        return (min_lon, min_lat, max_lon, max_lat)
    except ValueError as exc:
        raise serializers.ValidationError({'bbox': [str(exc)]}) from exc
