/**
 * Mission 18 — Engineering Materials, Alloy Tempers & Sensor Datasheet Comparator
 * Outcomes 02 & 05: Exact alloy/temper disambiguation, SI units, operating temperature limits,
 * and public sensor datasheet compatibility matrices.
 */

export const ALLOY_DATASHEETS = {
  '6061-T6': {
    id: 'AA6061-T6',
    family: 'Aluminum-Magnesium-Silicon (Solution heat-treated & artificially aged)',
    uns: 'A96061',
    temper: 'T6',
    density_kg_m3: 2700,
    yield_strength_mpa: 276,
    ultimate_tensile_mpa: 310,
    youngs_modulus_gpa: 68.9,
    thermal_conductivity_w_mk: 167,
    cte_um_mk_20_100c: 23.6,
    max_continuous_service_temp_c: 150,
    overaging_onset_temp_c: 175,
    weldability: 'Good (TIG/MIG with ER4043/ER5356; HAZ softens toward T4/O without post-weld heat treatment)',
    reference_source: 'ASM Handbook Vol. 2 / Aluminum Standards and Data (20 degC reference)',
  },
  '6061-O': {
    id: 'AA6061-O',
    family: 'Aluminum-Magnesium-Silicon (Annealed temper)',
    uns: 'A96061',
    temper: 'O',
    density_kg_m3: 2700,
    yield_strength_mpa: 55,
    ultimate_tensile_mpa: 124,
    youngs_modulus_gpa: 68.9,
    thermal_conductivity_w_mk: 180,
    cte_um_mk_20_100c: 23.6,
    max_continuous_service_temp_c: 150,
    overaging_onset_temp_c: 175,
    weldability: 'Excellent formability and weldability; 80% lower yield strength than 6061-T6',
    reference_source: 'ASM Handbook Vol. 2 (20 degC annealed reference)',
  },
  '7075-T6': {
    id: 'AA7075-T6',
    family: 'Aluminum-Zinc-Magnesium-Copper (High-strength aerospace grade)',
    uns: 'A97075',
    temper: 'T6',
    density_kg_m3: 2810,
    yield_strength_mpa: 503,
    ultimate_tensile_mpa: 572,
    youngs_modulus_gpa: 71.7,
    thermal_conductivity_w_mk: 130,
    cte_um_mk_20_100c: 23.4,
    max_continuous_service_temp_c: 120,
    overaging_onset_temp_c: 135,
    weldability: 'Not recommended for fusion welding (hot-cracking & SCC susceptibility; T73 temper preferred for SCC resistance)',
    reference_source: 'ASM Handbook Vol. 2 / MMPDS Public Summary (20 degC reference)',
  },
  '5083-H116': {
    id: 'AA5083-H116',
    family: 'Aluminum-Magnesium (Strain-hardened marine structural grade)',
    uns: 'A95083',
    temper: 'H116',
    density_kg_m3: 2660,
    yield_strength_mpa: 215,
    ultimate_tensile_mpa: 305,
    youngs_modulus_gpa: 70.3,
    thermal_conductivity_w_mk: 117,
    cte_um_mk_20_100c: 23.8,
    max_continuous_service_temp_c: 65,
    overaging_onset_temp_c: 66,
    weldability: 'Excellent fusion weldability; continuous service >65 degC prohibited due to grain-boundary beta-phase sensitization (ASTM B928)',
    reference_source: 'ASTM B928 / ASM Handbook Vol. 2 (20 degC reference)',
  },
  '2024-T3': {
    id: 'AA2024-T3',
    family: 'Aluminum-Copper-Magnesium (Solution heat-treated, cold worked, naturally aged)',
    uns: 'A92024',
    temper: 'T3',
    density_kg_m3: 2780,
    yield_strength_mpa: 345,
    ultimate_tensile_mpa: 483,
    youngs_modulus_gpa: 73.1,
    thermal_conductivity_w_mk: 121,
    cte_um_mk_20_100c: 23.2,
    max_continuous_service_temp_c: 150,
    overaging_onset_temp_c: 165,
    weldability: 'Poor fusion weldability; strong fatigue crack-growth resistance',
    reference_source: 'ASM Handbook Vol. 2 (20 degC reference)',
  },
  'TI-6AL-4V': {
    id: 'Ti-6Al-4V-Grade5',
    family: 'Alpha-Beta Titanium Alloy (Annealed Grade 5)',
    uns: 'R56400',
    temper: 'Annealed',
    density_kg_m3: 4430,
    yield_strength_mpa: 880,
    ultimate_tensile_mpa: 950,
    youngs_modulus_gpa: 113.8,
    thermal_conductivity_w_mk: 6.7,
    cte_um_mk_20_100c: 8.6,
    max_continuous_service_temp_c: 350,
    overaging_onset_temp_c: 400,
    weldability: 'Weldable under inert argon shielding (ASTM B265)',
    reference_source: 'ASTM B265 / ASM Aerospace Structural Metals Reference',
  },
  '316L': {
    id: 'AISI-316L',
    family: 'Austenitic Chromium-Nickel-Molybdenum Stainless Steel (Annealed)',
    uns: 'S31603',
    temper: 'Annealed',
    density_kg_m3: 8000,
    yield_strength_mpa: 170,
    ultimate_tensile_mpa: 485,
    youngs_modulus_gpa: 193.0,
    thermal_conductivity_w_mk: 16.3,
    cte_um_mk_20_100c: 15.9,
    max_continuous_service_temp_c: 870,
    overaging_onset_temp_c: 425,
    weldability: 'Excellent low-carbon weldability (ASTM A240)',
    reference_source: 'ASTM A240 Public Mechanical Minimums (20 degC reference)',
  },
};

export const SENSOR_DATASHEETS = {
  'TMP117': {
    part_number: 'TMP117AIDRVR',
    manufacturer: 'Texas Instruments',
    sensor_type: 'High-Precision Digital I2C Temperature Sensor',
    accuracy_max_c: 0.1,
    accuracy_window_c: '-20 to +50 (max +/-0.1 degC); -55 to +150 (max +/-0.3 degC)',
    range_min_c: -55,
    range_max_c: 150,
    supply_voltage_v: '1.7 to 5.5',
    active_current_ua: 135,
    shutdown_current_ua: 0.15,
    interface: 'I2C / SMBus',
    standards: ['IEC 60751 Class AA electronic RTD replacement traceability', 'NIST traceable factory calibration'],
    similar_part_warning: 'Do NOT confuse with TMP1075 (+/-1.0 degC max accuracy) or TMP116 (+/-0.2 degC max).',
    datasheet_rev: 'SNOSD82D Public Datasheet',
  },
  'PT100-CLASS-A': {
    part_number: 'PT100-IEC60751-CLASS-A',
    manufacturer: 'IEC 60751 Standard Platinum RTD (100 Ohm at 0 degC)',
    sensor_type: 'Wire-Wound / Thin-Film Platinum Resistance Thermometer',
    accuracy_max_c: 0.15,
    accuracy_window_c: '+/-(0.15 + 0.002 * |T|) degC across -100 to +450 degC (wire-wound) or -30 to +300 degC (thin-film)',
    range_min_c: -100,
    range_max_c: 450,
    supply_voltage_v: 'Passive resistive element (requires precision AFE e.g. MAX31865 with <=1 mA excitation to limit self-heating)',
    active_current_ua: 1000,
    shutdown_current_ua: 0,
    interface: 'Analog 2/3/4-Wire RTD (SPI via external AFE)',
    standards: ['IEC 60751:2022 Class A', 'alpha = 0.00385055 /degC'],
    similar_part_warning: 'Do NOT confuse PT100 (100 Ohm) with PT1000 (1000 Ohm) or Class B (+/-(0.30 + 0.005*|T|) degC).',
    datasheet_rev: 'IEC 60751:2022 Public Tolerance Formula',
  },
  'DS18B20': {
    part_number: 'DS18B20+',
    manufacturer: 'Analog Devices / Maxim Integrated',
    sensor_type: 'Programmable Resolution 1-Wire Digital Thermometer',
    accuracy_max_c: 0.5,
    accuracy_window_c: '+/-0.5 degC from -10 to +85 degC; +/-2.0 degC from -55 to +125 degC',
    range_min_c: -55,
    range_max_c: 125,
    supply_voltage_v: '3.0 to 5.5',
    active_current_ua: 1000,
    shutdown_current_ua: 0.75,
    interface: '1-Wire',
    standards: ['Factory laser-trimmed 64-bit ROM'],
    similar_part_warning: 'Power-on reset register value is +85.0 degC (0x0550), which must be filtered as an uninitialized sentinel if read before conversion completes. Do NOT confuse with DS18S20 (fixed 9-bit).',
    datasheet_rev: '19-7487 Rev 6 Public Datasheet',
  },
  'SHT45': {
    part_number: 'SHT45-AD1B',
    manufacturer: 'Sensirion',
    sensor_type: 'Ultra-Low-Power Digital I2C Humidity & Temperature Sensor',
    accuracy_max_c: 0.1,
    accuracy_window_c: '+/-0.1 degC typ (+/-0.2 degC max) across 0 to +60 degC; +/-1.0 %RH typ',
    range_min_c: -40,
    range_max_c: 125,
    supply_voltage_v: '1.08 to 3.6 (WARNING: 3.6 V absolute max; 5 V supply damages SHT4x)',
    active_current_ua: 320,
    shutdown_current_ua: 0.08,
    interface: 'I2C',
    standards: ['ISO/IEC 17025 three-point factory temperature calibration'],
    similar_part_warning: 'Do NOT confuse SHT45-AD1B (+/-0.1 degC typ, 3.3V max) with SHT40 (+/-0.2 degC typ) or 5V-tolerant SHT3x.',
    datasheet_rev: 'Sensirion SHT4x Datasheet v7',
  },
};

function detectAlloys(text, explicitGrades) {
  const src = `${text || ''} ${Array.isArray(explicitGrades) ? explicitGrades.join(' ') : explicitGrades || ''}`.toUpperCase();
  const matched = [];
  for (const key of Object.keys(ALLOY_DATASHEETS)) {
    if (src.includes(key)) matched.push(key);
  }
  if (matched.length === 0 && /\b6061\b/.test(src)) {
    matched.push('6061-T6', '6061-O');
  }
  if (matched.length === 0 && /\bALUMIN(?:I)?UM\b|\bALLOY\b/.test(src)) {
    matched.push('6061-T6', '7075-T6', '5083-H116');
  }
  return [...new Set(matched)];
}

function detectSensors(text, explicitSensors) {
  const src = `${text || ''} ${Array.isArray(explicitSensors) ? explicitSensors.join(' ') : explicitSensors || ''}`.toUpperCase();
  const matched = [];
  if (src.includes('TMP117') || src.includes('TMP1075')) matched.push('TMP117');
  if (src.includes('PT100')) matched.push('PT100-CLASS-A');
  if (src.includes('DS18B20') || src.includes('DS18S20')) matched.push('DS18B20');
  if (src.includes('SHT45') || src.includes('SHT40')) matched.push('SHT45');
  if (matched.length === 0 && /\bSENSOR\b|\bTHERMOMETER\b|\bRTD\b/.test(src)) {
    matched.push('TMP117', 'PT100-CLASS-A', 'DS18B20');
  }
  return [...new Set(matched)];
}

export async function handleMaterialsAndSensors(params = {}) {
  const rawInput = String(params.query || params.content || params.question || '').trim();
  const alloys = detectAlloys(rawInput, params.grades);
  const sensors = detectSensors(rawInput, params.sensors);

  if (alloys.length === 0 && sensors.length === 0 && !rawInput) {
    return { status: 400, body: { error: 'Supply query, content, grades, or sensors parameter.' } };
  }

  const maxTempC = params.max_temp_c != null && params.max_temp_c !== '' ? Number(params.max_temp_c) : null;
  const maxDensity = params.max_density_kg_m3 != null && params.max_density_kg_m3 !== '' ? Number(params.max_density_kg_m3) : null;
  const reqAccC = params.accuracy_c != null && params.accuracy_c !== '' ? Number(params.accuracy_c) : null;
  const reqInterface = params.interface ? String(params.interface).toUpperCase() : null;

  const warnings = [];
  const entities = [];

  const alloyComparison = alloys.map((code) => {
    const spec = ALLOY_DATASHEETS[code];
    entities.push(spec.id);
    const tempOk = maxTempC == null || spec.max_continuous_service_temp_c >= maxTempC;
    const densityOk = maxDensity == null || spec.density_kg_m3 <= maxDensity;
    const specificStrengthKnMPerKg = Number((spec.yield_strength_mpa / (spec.density_kg_m3 / 1000)).toFixed(2));
    if (code === '6061-O') {
      warnings.push('TEMPER ALERT: AA6061-O (annealed, 55 MPa yield) has 80% lower yield strength than AA6061-T6 (276 MPa); verify structural drawing specifies T6 vs O temper.');
    }
    if (code === '5083-H116' && maxTempC != null && maxTempC > 65) {
      warnings.push(`THERMAL SENSITIZATION ALERT: AA5083-H116 exceeds its 65 degC ASTM B928 limit at requested ${maxTempC} degC.`);
    }
    return {
      ...spec,
      specific_yield_strength_knm_kg: specificStrengthKnMPerKg,
      meets_temperature_constraint: tempOk,
      meets_density_constraint: densityOk,
      qualified_for_constraints: tempOk && densityOk,
    };
  });

  const sensorComparison = sensors.map((code) => {
    const spec = SENSOR_DATASHEETS[code];
    entities.push(spec.part_number);
    const accOk = reqAccC == null || spec.accuracy_max_c <= reqAccC;
    const tempOk = maxTempC == null || (maxTempC >= spec.range_min_c && maxTempC <= spec.range_max_c);
    const ifaceOk = !reqInterface || spec.interface.toUpperCase().includes(reqInterface);
    warnings.push(spec.similar_part_warning);
    return {
      ...spec,
      meets_accuracy_constraint: accOk,
      meets_range_constraint: tempOk,
      meets_interface_constraint: ifaceOk,
      qualified_for_constraints: accOk && tempOk && ifaceOk,
    };
  });

  const summaryParts = [];
  if (alloyComparison.length > 0) {
    summaryParts.push(
      'Alloy Datasheet Comparison (20 degC SI Reference): ' +
        alloyComparison
          .map(
            (a) =>
              `${a.id} [rho=${a.density_kg_m3} kg/m^3, Sy=${a.yield_strength_mpa} MPa, E=${a.youngs_modulus_gpa} GPa, Tmax=${a.max_continuous_service_temp_c} degC, fit=${a.qualified_for_constraints ? 'PASS' : 'FAIL'}]`
          )
          .join('; ')
    );
  }
  if (sensorComparison.length > 0) {
    summaryParts.push(
      'Sensor Compatibility Matrix: ' +
        sensorComparison
          .map(
            (s) =>
              `${s.part_number} [acc=+/-${s.accuracy_max_c} degC, range=${s.range_min_c}..${s.range_max_c} degC, Vdd=${s.supply_voltage_v} V, bus=${s.interface}, fit=${s.qualified_for_constraints ? 'PASS' : 'FAIL'}]`
          )
          .join('; ')
    );
  }
  if (summaryParts.length === 0) {
    summaryParts.push(`Extracted technical specification entities from input (${rawInput.slice(0, 120)}).`);
  }

  const brief = summaryParts.join(' | ');
  const fullText = `${brief}\nWarnings & Limitations: ${warnings.join(' ') || 'Verify batch mill certificates and latest manufacturer errata prior to safety-critical deployment.'}`;

  return {
    status: 200,
    body: {
      title: 'Engineering Material & Component Datasheet Matrix',
      content: fullText,
      url: 'urn:telegraph:mission18:datasheets:v2',
      entities,
      brief,
      answer: fullText,
      confidence: 0.95,
      constraints_evaluated: {
        max_temp_c: maxTempC,
        max_density_kg_m3: maxDensity,
        accuracy_c: reqAccC,
        interface: reqInterface,
      },
      alloy_comparison: alloyComparison,
      sensor_comparison: sensorComparison,
      warnings,
      missing_evidence_note: 'Fatigue S-N curves above 10^7 cycles, corrosive media derating, and radiation tolerance are excluded and must be verified against lot-certified datasheets.',
    },
  };
}
