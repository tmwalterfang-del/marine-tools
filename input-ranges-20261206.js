/* Advisory typo/unit checks for inputs rendered on index.html by app.js.
 * These deliberately broad engineering envelopes are not specification,
 * operating, approval or formula-validity limits. Endpoints are inclusive.
 * Unit/product selectors (e.g. fwaDensity and fuDensity) are intentionally
 * excluded: a fixed range would be misleading when their meaning changes.
 * No viscosity, SFOC, LCV, engine MCR or electrical-frequency input exists
 * in the main-page calculator templates in this checkout.
 * Fuel context: CIMAC, Marine fuels containing FAME (04/2024), Table 2:
 * https://www.cimac.com/cms/upload/workinggroups/WG7/CIMAC_Guideline_Marine-fuels_containing_FAME_04-2024.pdf
 * Voltage context (marine HV cable classes, not these advisory endpoints):
 * https://webstore.iec.ch/en/publication/66517 (IEC 60092-354:2020).
 */
window.MT_INPUT_RANGES = {
  // ISO 8217/CIMAC fuel-density context, widened for distillates, residuals and observed temperature; not a 15 °C compliance limit.
  fuelDensity: {min:600, max:1100, unit:'kg/m³', hint:'Use density at the observed temperature; 0.85 t/m³ equals 850 kg/m³.'},
  // ISO 8217/CIMAC fuel-density context with generous margin around marine distillate/residual densities.
  blendDA: {min:600, max:1100, unit:'kg/m³', hint:'Use fuel A density at the same temperature as its volume.'},
  // ISO 8217/CIMAC fuel-density context with generous margin around marine distillate/residual densities.
  blendDB: {min:600, max:1100, unit:'kg/m³', hint:'Use fuel B density at the same temperature as its volume.'},
  // ISO 8217/CIMAC fuel-density context; catches a t/m³ value entered in a kg/m³ field.
  bhDensity: {min:600, max:1100, unit:'kg/m³', hint:'Use the delivery density in kg/m³.'},
  // Engineering envelope widened beyond fuel densities to include the urea-solution option in the daily log.
  consDensity: {min:600, max:1200, unit:'kg/m³', hint:'Use the selected product density at the measured temperature.'},

  // Engineering envelope from cold distillate storage through heated residual-fuel handling; not a safe heating limit.
  fuelTemp: {min:-30, max:150, unit:'°C', hint:'Enter the observed fuel temperature in Celsius.'},
  // Same broad fuel-handling envelope; 15 °C is the usual density/volume reference, not a mandatory input.
  fuelRef: {min:-30, max:150, unit:'°C', hint:'Enter the requested reference temperature in Celsius.'},

  // Engineering typo check covering stationary vessels through fast merchant/service vessels; faster craft can calculate normally.
  etaStw: {min:0, max:45, unit:'kn', hint:'Enter vessel speed through water in knots.'},
  // Engineering vessel-speed envelope; current drift is a separate input.
  sdStw: {min:0, max:45, unit:'kn', hint:'Enter vessel speed through water in knots.'},
  // Engineering vessel-speed envelope, not a manoeuvring or turning-model validity limit.
  woSpeed: {min:0, max:45, unit:'kn', hint:'Enter vessel speed in knots.'},
  // Engineering vessel-speed envelope for the propeller-slip comparison.
  slipSpeed: {min:0, max:45, unit:'kn', hint:'Enter observed vessel speed in knots.'},
  // Engineering vessel-speed envelope; do not apply this to apparent wind speed.
  twShip: {min:0, max:45, unit:'kn', hint:'Enter vessel speed in knots, not wind speed.'},
  // Engineering vessel-speed envelope for the reference point in the route fuel estimate.
  scRef: {min:0, max:45, unit:'kn', hint:'Enter the reference vessel speed in knots.'},
  // Engineering vessel-speed envelope for fuel-consumption interpolation.
  targetSpeed: {min:0, max:45, unit:'kn', hint:'Enter the target vessel speed in knots.'},
  // Engineering vessel-speed envelope; this is not the wave propagation speed.
  weSpeed: {min:0, max:45, unit:'kn', hint:'Enter vessel speed in knots.'},
  // Engineering vessel-speed envelope, not a statement that the squat approximation is valid up to 45 kn.
  ukcSpeed: {min:0, max:45, unit:'kn', hint:'Enter speed through water in knots; check the squat model limitations.'},
  // Engineering vessel-speed envelope for the speed/distance/time helper.
  qSpeed: {min:0, max:45, unit:'kn', hint:'Enter vessel speed in knots.'},

  // Broad engineering shaft-speed envelope covering direct-drive and geared propellers; shaft rpm is not engine rpm.
  slipRpm: {min:0, max:3000, unit:'rpm', hint:'Enter propeller shaft revolutions per minute.'},
  // Broad engineering pump-speed envelope covering ordinary motor-driven and faster pumps.
  pumpN1: {min:0, max:10000, unit:'rpm', hint:'Enter the current pump speed in revolutions per minute.'},
  // Same pump-speed envelope; affinity-law limitations remain in the calculator guidance.
  pumpN2: {min:0, max:10000, unit:'rpm', hint:'Enter the new pump speed in revolutions per minute.'},

  // Broad engineering power envelope from small equipment to large shipboard plants; catches W entered as kW.
  genCap: {min:0, max:150000, unit:'kW', hint:'Enter the total capacity currently online in kW.'},
  // Same generous plant-power envelope; capacity/load comparison remains the calculator responsibility.
  genLoad: {min:0, max:150000, unit:'kW', hint:'Enter the current total load in kW.'},
  // Broad engineering power envelope; no pump rating or operating limit is inferred.
  pumpW1: {min:0, max:150000, unit:'kW', hint:'Enter current pump power in kW, not W.'},
  // Broad engineering power envelope allowing large electric loads.
  batLoad: {min:0, max:150000, unit:'kW', hint:'Enter battery load in kW, not W.'},
  // Broad engineering power envelope including large propulsion motors.
  motKw: {min:0, max:150000, unit:'kW', hint:'Enter motor output power in kW, not W.'},
  // Broad engineering power envelope for single equipment and aggregate plant calculations.
  pfKw: {min:0, max:150000, unit:'kW', hint:'Enter active power in kW.'},

  // Power factor is a dimensionless ratio bounded by unity; existing zero/negative fallback advice is retained.
  elPf: {min:0, max:1, unit:'', hint:'Enter a ratio such as 0.85, not 85 percent.'},
  // Power factor is a dimensionless ratio bounded by unity.
  motPf: {min:0, max:1, unit:'', hint:'Enter a ratio such as 0.85, not 85 percent.'},
  // Power factor is a dimensionless ratio bounded by unity.
  pfNow: {min:0, max:1, unit:'', hint:'Enter the present power factor as a ratio.'},
  // Power factor is a dimensionless ratio bounded by unity.
  pfTarget: {min:0, max:1, unit:'', hint:'Enter the target power factor as a ratio.'},

  // Engineering margin spanning control supplies and IEC 60092-354 marine HV cable classes; not a standard voltage limit.
  elV: {min:1, max:36000, unit:'V', hint:'Enter line voltage in volts, not kV.'},
  // Same broad marine voltage envelope, allowing both low-voltage and high-voltage systems.
  vdV: {min:1, max:36000, unit:'V', hint:'Enter system voltage in volts.'},
  // Same broad marine voltage envelope, including high-voltage propulsion motors.
  motV: {min:1, max:36000, unit:'V', hint:'Enter motor line voltage in volts.'},
  // Same broad marine voltage envelope, including high-voltage transformer windings.
  trV1: {min:1, max:36000, unit:'V', hint:'Enter primary voltage in volts, not kV.'},
  // Same broad marine voltage envelope, allowing low-voltage secondary windings.
  trV2: {min:1, max:36000, unit:'V', hint:'Enter secondary voltage in volts.'},

  // Engineering magnitude check covering shallow craft through deep-draft merchant ships; not a load-line limit.
  ukcDraft: {min:0, max:30, unit:'m', hint:'Enter the deepest static draft in metres.'},
  // Same draft envelope; trim is calculated from these drafts, not entered as a separate input.
  trimFwd: {min:0, max:30, unit:'m', hint:'Enter forward draft in metres, not centimetres.'},
  // Same draft envelope; aft and forward drafts may legitimately differ in either direction.
  trimAft: {min:0, max:30, unit:'m', hint:'Enter aft draft in metres, not centimetres.'},
  // Broad engineering GM magnitude check; this is not a minimum stability criterion or approval.
  listGm: {min:0, max:20, unit:'m', hint:'Use GM corrected for free surface from the stability data.'},
  // Broad engineering displacement envelope spanning small vessels through the largest merchant ships.
  fwaDisp: {min:1, max:1000000, unit:'t', hint:'Enter displacement in tonnes, not kilograms.'},
  // Same broad displacement envelope; use displacement after the specified change.
  listDisp: {min:1, max:1000000, unit:'t', hint:'Enter displacement after the change in tonnes.'},
  // Same broad displacement envelope for free-surface correction.
  fsDisp: {min:1, max:1000000, unit:'t', hint:'Enter displacement in tonnes.'},

  // Generous engineering tank/parcel-volume envelope up to large cargo-tank scale; catches litres entered as m³.
  rob: {min:0, max:100000, unit:'m³', hint:'Enter remaining volume in cubic metres.'},
  // Same tank-volume envelope for endurance analysis.
  endRob: {min:0, max:100000, unit:'m³', hint:'Enter remaining volume in cubic metres.'},
  // Same tank/parcel-volume envelope for temperature correction.
  fuelVol: {min:0, max:100000, unit:'m³', hint:'Enter observed volume in cubic metres, not litres.'},
  // Same generous tank-volume envelope; the actual tank capacity must come from vessel data.
  tankCap: {min:0, max:100000, unit:'m³', hint:'Enter receiving tank capacity in cubic metres.'},
  // Same tank-volume envelope; the calculator still checks the requested transfer against capacity.
  tankNow: {min:0, max:100000, unit:'m³', hint:'Enter the current tank volume in cubic metres.'},
  // Same tank/parcel-volume envelope for a transfer quantity.
  tankMove: {min:0, max:100000, unit:'m³', hint:'Enter transfer volume in cubic metres.'},
  // Same tank/parcel-volume envelope for fuel A.
  blendVA: {min:0, max:100000, unit:'m³', hint:'Enter fuel A volume in cubic metres.'},
  // Same tank/parcel-volume envelope for fuel B.
  blendVB: {min:0, max:100000, unit:'m³', hint:'Enter fuel B volume in cubic metres.'},
  // Same tank/parcel-volume envelope for bunkering deliveries.
  bhVolume: {min:0, max:100000, unit:'m³', hint:'Enter delivered volume in cubic metres.'},
  // Same tank-volume envelope for the low tank-table point.
  tankLowV: {min:0, max:100000, unit:'m³', hint:'Enter the lower table volume in cubic metres.'},
  // Same tank-volume envelope for the high tank-table point.
  tankHighV: {min:0, max:100000, unit:'m³', hint:'Enter the upper table volume in cubic metres.'},
  // Same parcel-volume envelope for the volume/flow/time helper.
  flowVol: {min:0, max:100000, unit:'m³', hint:'Enter volume in cubic metres.'},
  // Same generous system/tank-volume envelope; chemical dose remains product-specific.
  chemVol: {min:0, max:100000, unit:'m³', hint:'Enter system or tank volume in cubic metres.'},

  // Generous engineering flow envelope covering service pumps through high-rate cargo transfer; not a pump rating.
  tankRate: {min:0, max:20000, unit:'m³/h', hint:'Enter pump rate in cubic metres per hour.'},
  // Same broad volumetric-flow envelope; the field has a fixed m³/h unit.
  pumpQ1: {min:0, max:20000, unit:'m³/h', hint:'Enter current flow in cubic metres per hour.'},
  // Same broad volumetric-flow envelope for the volume/flow/time helper.
  flowRate: {min:0, max:20000, unit:'m³/h', hint:'Enter flow in cubic metres per hour.'},
  // Broad engineering hydraulic-flow envelope; explicitly in L/min rather than m³/h.
  hydQ: {min:0, max:10000, unit:'L/min', hint:'Enter hydraulic flow in litres per minute.'},

  // Reserve is a percentage of ROB, bounded by 0 and 100 by definition.
  robRes: {min:0, max:100, unit:'%', hint:'Enter reserve as a percentage, not a fraction.'},
  // Reserve is a percentage of ROB, bounded by 0 and 100 by definition.
  endReserve: {min:0, max:100, unit:'%', hint:'Enter reserve as a percentage.'},
  // Efficiency is a percentage ratio; this range is not an equipment-performance guarantee.
  hydEff: {min:0, max:100, unit:'%', hint:'Enter hydraulic efficiency as a percentage.'},
  // Battery state of charge is a percentage bounded by 0 and 100.
  batSoc: {min:0, max:100, unit:'%', hint:'Enter current state of charge as a percentage.'},
  // Battery state of charge is a percentage bounded by 0 and 100.
  batMin: {min:0, max:100, unit:'%', hint:'Enter minimum state of charge as a percentage.'},
  // Efficiency is a percentage ratio; existing calculator validation remains authoritative.
  batEff: {min:0, max:100, unit:'%', hint:'Enter usable efficiency as a percentage.'},
  // Efficiency is a percentage ratio; existing calculator validation remains authoritative.
  motEff: {min:0, max:100, unit:'%', hint:'Enter motor efficiency as a percentage.'},
  // Sulphur mass percentage is mathematically bounded by 0 and 100; this is not a MARPOL limit.
  blendSA: {min:0, max:100, unit:'%', hint:'Enter sulphur mass percentage from the fuel analysis.'},
  // Sulphur mass percentage is mathematically bounded by 0 and 100; this is not a MARPOL limit.
  blendSB: {min:0, max:100, unit:'%', hint:'Enter sulphur mass percentage from the fuel analysis.'}
};
