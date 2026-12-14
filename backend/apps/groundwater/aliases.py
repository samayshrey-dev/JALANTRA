"""Evidence-gated CGWB groundwater station alias grouping helper.

Rules:
1. Original Location IDs, names, codes, and GroundwaterData observations are NEVER modified.
2. Variant station spellings are grouped ONLY when verified evidence holds:
   spatial proximity (<= 250 m when coordinates exist) AND zero divergent readings
   on overlapping observation dates (tolerance <= 0.05 m).
3. Distinct monitoring points or name-similar pairs with spatial separation > 250 m or
   divergent simultaneous readings are NEVER merged; instead they are documented cleanly
   under `unverified_name_pairs` for full transparency.
"""

import math
import re
import statistics
from collections import defaultdict

# Verified spelling/punctuation aliases that may represent a single physical well IF
# runtime spatial + simultaneous-reading evidence also passes (no conflicting depths).
COORDINATED_CANDIDATE_KEYS = {
    'adyar': 'cgwb-adyar-pair',
    'adayar_1': 'cgwb-adyar-pair',
    'adayar1': 'cgwb-adyar-pair',
    'chepauk': 'cgwb-chepauk-pair',
    'chepauk (a)': 'cgwb-chepauk-pair',
    'guindy (clri)': 'cgwb-guindy-pair',
    'guindy(clri)': 'cgwb-guindy-pair',
    'k.k.nagar': 'cgwb-kknagar-pair',
    'kk.nagar': 'cgwb-kknagar-pair',
    'k.k. nagar': 'cgwb-kknagar-pair',
    'taramani': 'cgwb-taramani-pair',
    'taramani (nittr pz)': 'cgwb-taramani-pair',
    'nittr, taramani': 'cgwb-taramani-pair',
    'vallalar nagar': 'cgwb-vallalar-pair',
    'vallalar nagar1': 'cgwb-vallalar-pair',
    'velachery': 'cgwb-velachery-pair',
    'velacherry': 'cgwb-velachery-pair',
}

CANONICAL_PAIR_LABELS = {
    'cgwb-adyar-pair': 'Adyar / ADAYAR_1 (CGWB)',
    'cgwb-chepauk-pair': 'Chepauk / Chepauk (A) (CGWB)',
    'cgwb-guindy-pair': 'Guindy CLRI Variants (CGWB)',
    'cgwb-kknagar-pair': 'K.K. Nagar Variants (CGWB)',
    'cgwb-taramani-pair': 'Taramani / NITTR Variants (CGWB)',
    'cgwb-vallalar-pair': 'Vallalar Nagar Variants (CGWB)',
    'cgwb-velachery-pair': 'Velachery / Velacherry (CGWB)',
}

MAX_VERIFIED_ALIAS_DISTANCE_M = 250.0
MAX_SIMULTANEOUS_DEPTH_DIFF_M = 0.05


def strip_cgwb_station_suffix(raw_name):
    """Strip display suffix `' (CGWB Well)'` safely while leaving source text intact."""
    text = str(raw_name or '').strip()
    if text.endswith(' (CGWB Well)'):
        return text[:-len(' (CGWB Well)')].strip()
    return text


def _normalize_label(raw_name):
    base = strip_cgwb_station_suffix(raw_name)
    return re.sub(r'\s+', ' ', base.lower()).strip()


def _haversine_m(pt_a, pt_b):
    if pt_a is None or pt_b is None:
        return None
    earth_r = 6371000.0
    lat1, lon1 = math.radians(pt_a.y), math.radians(pt_a.x)
    lat2, lon2 = math.radians(pt_b.y), math.radians(pt_b.x)
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return round(2 * earth_r * math.asin(math.sqrt(h)), 1)


def resolve_station_alias(raw_name):
    """Return `(candidate_key, display_name, has_name_similarity_candidate)` for a station name."""
    base = strip_cgwb_station_suffix(raw_name)
    key = _normalize_label(raw_name)
    if key in COORDINATED_CANDIDATE_KEYS:
        cand_id = COORDINATED_CANDIDATE_KEYS[key]
        return cand_id, CANONICAL_PAIR_LABELS[cand_id], True
    slug = re.sub(r'[^a-z0-9]+', '-', key).strip('-') or 'station'
    return f'cgwb-{slug}', base, False


def _evaluate_candidate_evidence(station_recs_map, station_locs_map):
    """Verify whether multi-station candidate members truly represent one physical well."""
    loc_ids = sorted(station_recs_map.keys())
    if len(loc_ids) <= 1:
        return True, 'single_station', None, 0

    max_dist_m = None
    centroids = [
        (lid, getattr(station_locs_map[lid], 'centroid', None))
        for lid in loc_ids
        if getattr(station_locs_map[lid], 'centroid', None) is not None
    ]
    if len(centroids) >= 2:
        dists = []
        for i in range(len(centroids)):
            for j in range(i + 1, len(centroids)):
                d = _haversine_m(centroids[i][1], centroids[j][1])
                if d is not None:
                    dists.append(d)
        if dists:
            max_dist_m = max(dists)

    # Check overlapping observation dates across distinct raw stations
    date_depth_by_loc = {}
    for lid in loc_ids:
        date_depth_by_loc[lid] = {
            r.recorded_at.date().isoformat(): float(r.water_table_depth_m)
            for r in station_recs_map[lid]
        }

    divergent_dates = 0
    for i in range(len(loc_ids)):
        for j in range(i + 1, len(loc_ids)):
            map_a = date_depth_by_loc[loc_ids[i]]
            map_b = date_depth_by_loc[loc_ids[j]]
            for dt in set(map_a.keys()) & set(map_b.keys()):
                if abs(map_a[dt] - map_b[dt]) > MAX_SIMULTANEOUS_DEPTH_DIFF_M:
                    divergent_dates += 1

    if divergent_dates > 0:
        dist_note = f'{max_dist_m} m apart; ' if max_dist_m is not None else ''
        return (
            False,
            'divergent_simultaneous_readings',
            f'{dist_note}{divergent_dates} shared date(s) show conflicting depths (> {MAX_SIMULTANEOUS_DEPTH_DIFF_M} m) — kept strictly separate.',
            divergent_dates,
        )

    if max_dist_m is not None and max_dist_m > MAX_VERIFIED_ALIAS_DISTANCE_M:
        return (
            False,
            'spatial_separation_exceeds_threshold',
            f'Stations are {max_dist_m} m apart (> {int(MAX_VERIFIED_ALIAS_DISTANCE_M)} m) without matching CGWB well ID — kept strictly separate.',
            0,
        )

    return True, 'verified_alias', None, 0


def build_alias_analysis(records):
    """Evaluate candidate CGWB aliases strictly from empirical coordinate & temporal evidence.

    Returns `(verified_groups, unverified_name_pairs, station_alias_meta_by_loc_id)`.
    """
    by_candidate = defaultdict(lambda: defaultdict(list))
    locs_by_id = {}

    for rec in records:
        cand_id, cand_label, _ = resolve_station_alias(rec.location.name)
        lid = str(rec.location_id)
        locs_by_id[lid] = rec.location
        by_candidate[cand_id][lid].append(rec)

    verified_groups = []
    unverified_pairs = []
    station_meta = {}

    for cand_id, station_recs_map in by_candidate.items():
        all_recs = [r for recs in station_recs_map.values() for r in recs]
        all_recs.sort(key=lambda r: r.recorded_at)
        loc_ids = sorted(station_recs_map.keys())
        is_verified, status_code, rejection_reason, divergent_cnt = _evaluate_candidate_evidence(
            station_recs_map, locs_by_id
        )

        members = [
            {
                'location_id': lid,
                'code': locs_by_id[lid].code,
                'location_name': locs_by_id[lid].name,
                'raw_station_label': strip_cgwb_station_suffix(locs_by_id[lid].name),
                'observation_count': len(station_recs_map[lid]),
            }
            for lid in loc_ids
        ]
        members.sort(key=lambda m: m['location_name'])

        if len(loc_ids) > 1 and is_verified:
            vals = [float(r.water_table_depth_m) for r in all_recs]
            canonical = CANONICAL_PAIR_LABELS.get(cand_id, members[0]['raw_station_label'])
            for lid in loc_ids:
                station_meta[lid] = {
                    'alias_group_id': cand_id,
                    'canonical_station_name': canonical,
                    'is_aliased_group': True,
                    'evidence_status': 'verified_alias',
                    'grouped_raw_names': [m['raw_station_label'] for m in members],
                }
            verified_groups.append(
                {
                    'alias_group_id': cand_id,
                    'canonical_station_name': canonical,
                    'is_aliased_group': True,
                    'evidence_status': 'verified_alias',
                    'member_station_count': len(members),
                    'member_stations': members,
                    'grouped_raw_names': [m['raw_station_label'] for m in members],
                    'observation_count': len(vals),
                    'earliest_recorded_at': all_recs[0].recorded_at.date().isoformat(),
                    'latest_recorded_at': all_recs[-1].recorded_at.date().isoformat(),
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
                        for r in all_recs[-80:]
                    ],
                }
            )
        else:
            # Keep every monitoring point strictly separate when unverified or single-station
            if len(loc_ids) > 1:
                unverified_pairs.append(
                    {
                        'candidate_key': cand_id,
                        'candidate_label': CANONICAL_PAIR_LABELS.get(cand_id, cand_id),
                        'merged': False,
                        'evidence_status': status_code,
                        'divergent_shared_dates': divergent_cnt,
                        'reason': rejection_reason,
                        'stations': members,
                    }
                )
            for lid in loc_ids:
                raw_label = strip_cgwb_station_suffix(locs_by_id[lid].name)
                station_meta[lid] = {
                    'alias_group_id': None,
                    'canonical_station_name': raw_label,
                    'is_aliased_group': False,
                    'evidence_status': status_code if len(loc_ids) > 1 else 'distinct_station',
                    'grouped_raw_names': [raw_label],
                }

    verified_groups.sort(key=lambda item: (-item['observation_count'], item['canonical_station_name']))
    unverified_pairs.sort(key=lambda item: item['candidate_label'])
    return verified_groups, unverified_pairs, station_meta
