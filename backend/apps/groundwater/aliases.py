"""Non-destructive CGWB groundwater station alias grouping helper.

Variant spellings and well-suffix variants across CGWB historical CSV exports
are grouped for analytical continuity without mutating original Location names,
codes, or observation records in PostGIS.
"""

import re
import statistics
from collections import defaultdict

# Verified spelling/suffix pairs audited in gis_data/processed/chennai_cgwb_groundwater_station_series.csv
CGWB_STATION_ALIASES = {
    'adyar': ('cgwb-adyar', 'Adyar (CGWB Cluster)'),
    'adayar_1': ('cgwb-adyar', 'Adyar (CGWB Cluster)'),
    'adayar1': ('cgwb-adyar', 'Adyar (CGWB Cluster)'),
    'chepauk': ('cgwb-chepauk', 'Chepauk (CGWB Cluster)'),
    'chepauk (a)': ('cgwb-chepauk', 'Chepauk (CGWB Cluster)'),
    'guindy (clri)': ('cgwb-guindy-clri', 'Guindy CLRI (CGWB Cluster)'),
    'guindy(clri)': ('cgwb-guindy-clri', 'Guindy CLRI (CGWB Cluster)'),
    'k.k.nagar': ('cgwb-kk-nagar', 'K.K. Nagar (CGWB Cluster)'),
    'kk.nagar': ('cgwb-kk-nagar', 'K.K. Nagar (CGWB Cluster)'),
    'k.k. nagar': ('cgwb-kk-nagar', 'K.K. Nagar (CGWB Cluster)'),
    'taramani': ('cgwb-taramani-nittr', 'Taramani / NITTR (CGWB Cluster)'),
    'taramani (nittr pz)': ('cgwb-taramani-nittr', 'Taramani / NITTR (CGWB Cluster)'),
    'nittr, taramani': ('cgwb-taramani-nittr', 'Taramani / NITTR (CGWB Cluster)'),
    'vallalar nagar': ('cgwb-vallalar-nagar', 'Vallalar Nagar (CGWB Cluster)'),
    'vallalar nagar1': ('cgwb-vallalar-nagar', 'Vallalar Nagar (CGWB Cluster)'),
    'velachery': ('cgwb-velachery', 'Velachery (CGWB Cluster)'),
    'velacherry': ('cgwb-velachery', 'Velachery (CGWB Cluster)'),
}


def strip_cgwb_station_suffix(raw_name):
    """Strip display suffix `' (CGWB Well)'` safely while leaving source text intact."""
    text = str(raw_name or '').strip()
    if text.endswith(' (CGWB Well)'):
        return text[:-len(' (CGWB Well)')].strip()
    return text


def resolve_station_alias(raw_name):
    """Return `(alias_group_id, canonical_name, is_curated_alias)` for a station name."""
    base = strip_cgwb_station_suffix(raw_name)
    key = re.sub(r'\s+', ' ', base.lower()).strip()
    if key in CGWB_STATION_ALIASES:
        group_id, canonical = CGWB_STATION_ALIASES[key]
        return group_id, canonical, True
    slug = re.sub(r'[^a-z0-9]+', '-', key).strip('-') or 'station'
    return f'cgwb-{slug}', base, False


def build_alias_groups(records):
    """Aggregate read-only alias-group statistics from GroundwaterData records."""
    buckets = defaultdict(list)
    station_meta = defaultdict(dict)

    for rec in records:
        group_id, canonical_name, is_curated = resolve_station_alias(rec.location.name)
        buckets[group_id].append(rec)
        station_meta[group_id]['canonical_station_name'] = canonical_name
        station_meta[group_id]['is_curated_alias'] = is_curated
        station_meta[group_id].setdefault('members', {})[str(rec.location_id)] = {
            'location_id': str(rec.location_id),
            'code': rec.location.code,
            'location_name': rec.location.name,
            'raw_station_label': strip_cgwb_station_suffix(rec.location.name),
        }

    groups = []
    for group_id, group_recs in buckets.items():
        group_recs.sort(key=lambda r: r.recorded_at)
        vals = [float(r.water_table_depth_m) for r in group_recs]
        members = sorted(station_meta[group_id]['members'].values(), key=lambda m: m['location_name'])
        is_multi = len(members) > 1 or station_meta[group_id]['is_curated_alias']
        groups.append(
            {
                'alias_group_id': group_id,
                'canonical_station_name': station_meta[group_id]['canonical_station_name'],
                'is_aliased_group': is_multi,
                'member_station_count': len(members),
                'member_stations': members,
                'grouped_raw_names': [m['raw_station_label'] for m in members],
                'observation_count': len(vals),
                'earliest_recorded_at': group_recs[0].recorded_at.date().isoformat(),
                'latest_recorded_at': group_recs[-1].recorded_at.date().isoformat(),
                'latest_depth_m': round(vals[-1], 2),
                'min_depth_m': round(min(vals), 2),
                'max_depth_m': round(max(vals), 2),
                'median_depth_m': round(statistics.median(vals), 2),
                'net_observed_change_m': round(vals[-1] - vals[0], 2) if len(vals) >= 2 else 0.0,
                'identifiers_preserved': True,
                'series': [
                    {
                        'recorded_at': r.recorded_at.date().isoformat(),
                        'depth_m_bgl': round(float(r.water_table_depth_m), 2),
                        'raw_station_name': strip_cgwb_station_suffix(r.location.name),
                    }
                    for r in group_recs[-80:]
                ],
            }
        )

    groups.sort(key=lambda item: (not item['is_aliased_group'], -item['observation_count'], item['canonical_station_name']))
    return groups
