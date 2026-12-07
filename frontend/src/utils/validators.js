function isFiniteNonNegative(val) {
  return val !== '' && val !== null && val !== undefined && Number.isFinite(Number(val)) && Number(val) >= 0;
}

function isInRange(val, min, max) {
  if (val === '' || val === null || val === undefined) return false;
  const num = Number(val);
  return Number.isFinite(num) && num >= min && num <= max;
}

export function validatePredictionPayload(module, payload) {
  const errors = {};
  if (!payload?.location_id) {
    errors.location_id = 'Select a location first.';
  }

  const overrides = payload?.overrides || {};

  if (module === 'groundwater' || module === 'scarcity') {
    if (!isInRange(payload?.horizon_days, 1, 365) || !Number.isInteger(Number(payload?.horizon_days))) {
      errors.horizon_days = 'Horizon must be a whole number between 1 and 365 days.';
    }
  }

  if (module === 'groundwater') {
    if (overrides.current_depth_m !== undefined && !isFiniteNonNegative(overrides.current_depth_m)) {
      errors.current_depth_m = 'Depth (m bgl) must be >= 0.';
    }
    if (overrides.rainfall_mm !== undefined && !isFiniteNonNegative(overrides.rainfall_mm)) {
      errors.rainfall_mm = 'Rainfall (mm) must be >= 0.';
    }
    if (overrides.extraction_rate_mld !== undefined && !isFiniteNonNegative(overrides.extraction_rate_mld)) {
      errors.extraction_rate_mld = 'Extraction rate (MLD) must be >= 0.';
    }
  }

  if (module === 'scarcity') {
    if (overrides.water_supply_mld !== undefined && !isFiniteNonNegative(overrides.water_supply_mld)) {
      errors.water_supply_mld = 'Water supply (MLD) must be >= 0.';
    }
    if (overrides.water_demand_mld !== undefined && !isFiniteNonNegative(overrides.water_demand_mld)) {
      errors.water_demand_mld = 'Water demand (MLD) must be >= 0.';
    }
    if (overrides.rainfall_mm !== undefined && !isFiniteNonNegative(overrides.rainfall_mm)) {
      errors.rainfall_mm = 'Rainfall (mm) must be >= 0.';
    }
  }

  if (module === 'flooding') {
    if (overrides.rainfall_mm !== undefined && !isFiniteNonNegative(overrides.rainfall_mm)) {
      errors.rainfall_mm = 'Rainfall (mm) must be >= 0.';
    }
    if (overrides.slope_deg !== undefined && !isInRange(overrides.slope_deg, 0, 90)) {
      errors.slope_deg = 'Slope must be between 0 and 90 degrees.';
    }
    if (overrides.drainage_capacity_index !== undefined && !isInRange(overrides.drainage_capacity_index, 0, 1)) {
      errors.drainage_capacity_index = 'Drainage index must be between 0 and 1.';
    }
    if (overrides.impervious_surface_pct !== undefined && !isInRange(overrides.impervious_surface_pct, 0, 100)) {
      errors.impervious_surface_pct = 'Impervious surface must be between 0 and 100%.';
    }
  }

  if (module === 'contamination') {
    if (overrides.ph !== undefined && !isInRange(overrides.ph, 0, 14)) {
      errors.ph = 'pH must be between 0 and 14.';
    }
    ['tds_mg_l', 'turbidity_ntu', 'dissolved_oxygen_mg_l', 'nitrate_mg_l', 'fecal_coliform_cfu'].forEach((field) => {
      if (overrides[field] !== undefined && overrides[field] !== '' && !isFiniteNonNegative(overrides[field])) {
        errors[field] = 'Measurement must be >= 0.';
      }
    });
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
