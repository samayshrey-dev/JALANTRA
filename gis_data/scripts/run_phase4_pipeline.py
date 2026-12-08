"""Reproducible sequential Phase 4 pipeline runner (Modules 01 -> 05)."""
import importlib.util
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent


def run_step(filename: str):
    print(f'\n=== Running {filename} ===', flush=True)
    spec = importlib.util.spec_from_file_location(filename[:-3], SCRIPTS_DIR / filename)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.main()


if __name__ == '__main__':
    for script_name in (
        '01_admin_boundaries.py',
        '02_groundwater_rainfall.py',
        '03_supply_reservoirs.py',
        '04_flood_drainage_terrain.py',
        '05_water_quality.py',
    ):
        run_step(script_name)
