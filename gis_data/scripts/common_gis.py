"""Shared GIS processing, validation, projection (EPSG:32644), and Django bootstrap helpers."""
import hashlib
import json
import os
import ssl
import sys
import urllib.request
from pathlib import Path

RAW_DIR = Path('/gis_data/raw')
PROCESSED_DIR = Path('/gis_data/processed')

CHENNAI_EXCHANGE_SRID = 4326
CHENNAI_PROJECTED_SRID = 32644  # WGS 84 / UTM Zone 44N (verified for 80.00°E-80.35°E)


def setup_django():
    if '/app' not in sys.path:
        sys.path.insert(0, '/app')
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'jalnetra_backend.settings')
    import django
    django.setup()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(65536), b''):
            h.update(chunk)
    return h.hexdigest()


def download_raw_file(url: str, rel_path: str, timeout: int = 60) -> dict:
    """Download an immutable source file into gis_data/raw/ if absent."""
    dest = RAW_DIR / rel_path
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        ctx = ssl._create_unverified_context()
        req = urllib.request.Request(url, headers={'User-Agent': 'JALNETRA-Phase4-Ingest/1.0'})
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp, dest.open('wb') as out:
            while True:
                buf = resp.read(65536)
                if not buf:
                    break
                out.write(buf)
    return {
        'raw_path': str(dest),
        'bytes': dest.stat().st_size,
        'sha256': sha256_file(dest),
        'source_url': url,
    }


def validate_and_normalize_geometry(geom_dict: dict, force_multipolygon: bool = False):
    """Parse GeoJSON geometry in EPSG:4326, validate topology, and record any repair."""
    from django.contrib.gis.geos import GEOSGeometry, MultiPolygon, Polygon

    geom = GEOSGeometry(json.dumps(geom_dict), srid=CHENNAI_EXCHANGE_SRID)
    repaired = False
    if not geom.valid:
        geom = geom.buffer(0)
        repaired = True
        if not geom.valid:
            raise ValueError(f'Unrecoverable invalid geometry: {geom.valid_reason}')
    geom.srid = CHENNAI_EXCHANGE_SRID
    if force_multipolygon:
        if isinstance(geom, Polygon):
            geom = MultiPolygon(geom, srid=CHENNAI_EXCHANGE_SRID)
        elif not isinstance(geom, MultiPolygon):
            raise ValueError(f'Expected Polygon/MultiPolygon, got {geom.geom_type}')
    return geom, repaired


def metric_area_sq_km(geom_4326) -> float:
    proj = geom_4326.transform(CHENNAI_PROJECTED_SRID, clone=True)
    return round(proj.area / 1_000_000.0, 4)


def metric_length_m(geom_4326) -> float:
    proj = geom_4326.transform(CHENNAI_PROJECTED_SRID, clone=True)
    return round(proj.length, 2)


def verify_bbox_in_chennai(geom_4326) -> bool:
    minx, miny, maxx, maxy = geom_4326.extent
    return (79.7 <= minx <= maxx <= 80.6) and (12.6 <= miny <= maxy <= 13.6)


def write_manifest(filename: str, payload: dict):
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    path = PROCESSED_DIR / filename
    with path.open('w', encoding='utf-8') as f:
        json.dump(payload, f, indent=2)
    return path
