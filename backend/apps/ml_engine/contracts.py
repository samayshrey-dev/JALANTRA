"""JSON Schema validation helpers against Phase 1 `ml_integration/contracts/`."""
import json
from functools import lru_cache
from pathlib import Path
from django.conf import settings
import jsonschema


@lru_cache(maxsize=8)
def load_contract_schema(filename):
    contracts_dir = Path(settings.JALNETRA_CONFIG['ML_CONTRACTS_DIR'])
    schema_path = contracts_dir / filename
    with schema_path.open('r', encoding='utf-8') as f:
        return json.load(f)


def validate_module_input(module, payload):
    schema = load_contract_schema(f'{module}.schema.json')
    jsonschema.validate(instance=payload, schema=schema)


def validate_prediction_output(payload):
    schema = load_contract_schema('prediction_response.schema.json')
    jsonschema.validate(instance=payload, schema=schema)
