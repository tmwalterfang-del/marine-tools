#!/usr/bin/env python3
"""Independent package oracles; Python >=3.12, including python -I execution.

Usage: python -I tests/oracle-check-20261207.py /temporary/path/oracle.json
Dependencies: gsw==3.6.23 Pint==0.26.2 geographiclib==2.1 (no local imports).

Density: app seawater-density-20261117.js implements TEOS-10 Gibbs at SA=SR,
not a simplified density fit. It documents t=0..40 C and no geographic SA
anomaly; it gives no physical accuracy bound for that assumption. The requested
-2 C states therefore test refusal, not extrapolation. For supported states:
  * requested ocean comparison: SA_from_SP at fixed lon=-30 E, lat=30 N,
    p=0 sea dbar, CT_from_t, rho, tolerance 0.05 kg/m3;
  * same documented model: SR_from_SP, rho_t_exact, tolerance 2e-9 kg/m3
    (the existing published-GSW numerical tolerance, not physical accuracy).
The first comparison includes geographic salinity anomaly AND the GSW 75-term
fit error. The second isolates implementation error. Neither calls app code.
https://teos-10.github.io/GSW-Python/gsw_flat.html

WGS84: Python GeographicLib is a separate implementation of the same Karney
algorithm as the JS vendor, not an independent geodesic algorithm. Direct inputs
are independent of JS inverse outputs. Distances/endpoints: 1 mm; azimuths:
1e-6 degree, wrapped across +/-180. azi2 is the forward terminal azimuth.
Rhumb: app.js uses a sphere R=3440.065 NM, NOT the WGS84 ellipsoid.
Use geographiclib.rhumb on that sphere if installed; the pinned Python 2.1
distribution normally has no rhumb module. Print an explicit SKIP in that case.
https://geographiclib.sourceforge.io/html/python/

Units: Pint Quantity(...).to(...), including affine temperature offsets;
1e-9 relative for factors/results, 1e-12 absolute only for roundoff at zero.
hp means mechanical (550 ft*lbf/s); PS means metric horsepower, never hp.
https://pint.readthedocs.io/en/stable/user/nonmult.html
"""

import importlib.metadata
import json
import math
from pathlib import Path
import sys

import gsw
from geographiclib.geodesic import Geodesic
from pint import UnitRegistry


LONGITUDE, LATITUDE = -30.0, 30.0
DENSITY_TOL = 0.05
GIBBS_TOL = 2e-9
DISTANCE_TOL = 0.001
AZIMUTH_TOL = 1e-6
UNIT_REL_TOL = 1e-9

# Translate app labels only. All factors/offsets come from Pint's registry.
UNIT_NAMES = {
    "NM": "nautical_mile", "kn": "knot", "t": "metric_ton",
    "hp (mechanical)": "horsepower", "PS (metric)": "metric_horsepower",
    "°C": "degC", "°F": "degF", "m³": "meter**3", "mL": "milliliter",
    "m³/h": "meter**3/hour", "m³/s": "meter**3/second", "L/min": "liter/minute",
    "kg/m³": "kg/meter**3", "t/m³": "metric_ton/meter**3",
    "t/day": "metric_ton/day", "N·m": "newton*meter", "kN·m": "kilonewton*meter",
    "fraction": "dimensionless", "%": "percent",
}


def angle_error(actual, expected):
    return abs((actual - expected + 180.0) % 360.0 - 180.0)


def main():
    if len(sys.argv) != 2:
        raise ValueError("Supply the exported JSON path")
    for package, expected in (("gsw", "3.6.23"), ("Pint", "0.26.2"), ("geographiclib", "2.1")):
        actual = importlib.metadata.version(package)
        if actual != expected:
            raise ValueError(f"{package}: expected {expected}, installed {actual}")
    data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    if data["schema"] != 1:
        raise ValueError("Unsupported oracle export schema")
    groups, failures = {}, []

    def check(group, error, limit, label):
        row = groups.setdefault(group, {"count": 0, "max": 0.0, "limit": limit, "failed": 0})
        row["count"] += 1
        row["max"] = max(row["max"], error) if math.isfinite(error) else math.inf
        if not math.isfinite(error) or error > limit:
            row["failed"] += 1
            failures.append(f"{group}: {label}: deviation {error:.12g} > {limit:.12g}")

    states = data["seawater"]["cases"]
    expected_grid = {(sp, t, 0) for sp in range(0, 41, 5) for t in [-2, 0, *range(1, 35, 3), 35]}
    if len(states) != len(expected_grid) or {(r["sp"], r["tC"], r["pDbar"]) for r in states} != expected_grid:
        raise ValueError("Incomplete or duplicate density grid")
    refused = 0
    for row in states:
        sp, t, p = row["sp"], row["tC"], row["pDbar"]
        label = f"SP={sp}, t={t}, p={p}"
        if t < 0:
            if row.get("refused") != "E_TEMPERATURE_RANGE" or "result" in row:
                raise ValueError(f"Expected documented temperature refusal: {label}")
            refused += 1
            continue
        result = row["result"]
        if result["model"] != "TEOS-10-SA=SR-GIBBS":
            raise ValueError("Review density oracle assumptions for changed app model")
        sa = gsw.SA_from_SP(sp, p, LONGITUDE, LATITUDE)
        ct = gsw.CT_from_t(sa, t, p)
        reference = float(gsw.rho(sa, ct, p))
        check("density ocean [kg/m³]", abs(result["rho"] - reference), DENSITY_TOL, label)
        sr = float(gsw.SR_from_SP(sp))
        check("density Gibbs [kg/m³]", abs(result["rho"] - float(gsw.rho_t_exact(sr, t, p))), GIBBS_TOL, label)
        check("salinity SR [g/kg]", abs(result["assumedAbsoluteSalinityGPerKg"] - sr), 2e-13, label)
    print(f"Density: SA_from_SP at lon={LONGITUDE}, lat={LATITUDE}; {refused} documented negative-temperature refusals.")
    print("App assumes SA=SR; ocean comparison includes salinity anomaly and GSW rho fit error.")

    routes = data["geodesics"]["cases"]
    if len(routes) != 60 or len({r["id"] for r in routes}) != 60:
        raise ValueError("Expected 60 distinct geodesic inverse/direct cases")
    wgs84 = Geodesic.WGS84
    for row in routes:
        inv_input, actual = row["inverseInput"], row["inverse"]
        ref = wgs84.Inverse(**inv_input)
        check("inverse distance [m]", abs(actual["s12"] - ref["s12"]), DISTANCE_TOL, str(row["id"]))
        for key in ("azi1", "azi2"):
            check("inverse azimuth [deg]", angle_error(actual[key], ref[key]), AZIMUTH_TOL, f'{row["id"]} {key}')
        actual, ref = row["direct"], wgs84.Direct(**row["directInput"])
        endpoint_error = wgs84.Inverse(actual["lat2"], actual["lon2"], ref["lat2"], ref["lon2"])["s12"]
        check("direct endpoint [m]", endpoint_error, DISTANCE_TOL, str(row["id"]))
        check("direct azimuth [deg]", angle_error(actual["azi2"], ref["azi2"]), AZIMUTH_TOL, str(row["id"]))

    ureg = UnitRegistry()
    # Only absence of this exact module is optional; broken imports/APIs must fail.
    try:
        from geographiclib.rhumb import Rhumb
    except ModuleNotFoundError as error:
        if error.name != "geographiclib.rhumb":
            raise
        print("SKIP rhumb oracle: geographiclib==2.1 has no geographiclib.rhumb; app spherical outputs exported.")
    else:
        if data["geodesics"]["rhumbModel"] != "sphere":
            raise ValueError("Review changed app rhumb model")
        # The radius belongs to the app's documented sphere; NM -> m comes from Pint.
        radius = ureg.Quantity(data["geodesics"]["rhumbRadiusNm"], "nautical_mile").to("meter").magnitude
        rhumb = Rhumb(radius, 0)
        for row in routes:
            if "skipped" in row["rhumb"]:
                continue
            ref = rhumb.Inverse(**row["inverseInput"])
            actual = row["rhumb"]
            metres = ureg.Quantity(actual["distance"], "nautical_mile").to("meter").magnitude
            check("rhumb distance [m]", abs(metres - ref["s12"]), DISTANCE_TOL, str(row["id"]))
            check("rhumb course [deg]", angle_error(actual["bearing"], ref["azi12"]), AZIMUTH_TOL, str(row["id"]))

    conversions = data["units"]["cases"]
    if len(conversions) < 90 or len({r["id"] for r in conversions}) != len(conversions):
        raise ValueError("Incomplete or duplicate app conversion observations")
    for row in conversions:
        from_unit = UNIT_NAMES.get(row["from"], row["from"])
        to_unit = UNIT_NAMES.get(row["to"], row["to"])

        def oracle(value):
            return float(ureg.Quantity(value, from_unit).to(to_unit).magnitude)

        offset, factor = oracle(0), oracle(1) - oracle(0)
        check("unit factors [relative]", abs(row["factor"] - factor) / abs(factor), UNIT_REL_TOL, row["id"])
        # Scale the absolute roundoff at zero separately; all nonzero offsets/results
        # use the requested relative limit, so a large offset cannot hide a bad slope.
        for label, actual, expected in [("offset", row["offset"], offset),
                                        *[(str(s["input"]), s["actual"], oracle(s["input"])) for s in row["samples"]]]:
            if abs(expected) < 1e-12:
                check("unit zero [absolute]", abs(actual - expected), 1e-12, f'{row["id"]} {label}')
            else:
                check("unit values [relative]", abs(actual - expected) / abs(expected), UNIT_REL_TOL, f'{row["id"]} {label}')
    print("No app conversion to check: " + ", ".join(data["units"]["unavailable"]))
    print("Excluded nonstandard workspace labels: " + ", ".join(data["units"]["nonstandard"]))
    print(f'\n{"Group":<27} {"Checks":>6} {"Max deviation":>15} {"Limit":>10}  Status')
    for name, row in groups.items():
        status = "FAIL" if row["failed"] else "PASS"
        print(f'{name:<27} {row["count"]:6} {row["max"]:15.6g} {row["limit"]:10.3g}  {status}')
    for failure in failures[:12]:
        print("FAIL " + failure, file=sys.stderr)
    if len(failures) > 12:
        print(f"... {len(failures) - 12} further failures", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
