"""
Material Estimator — algorithmic quantity takeoff + cost breakdown.
No AI dependency: instant, deterministic, works offline.
Quantities derived from actual wall lengths / room areas in the layout.
"""

from services.layout_engine import COST_REGIONS

SCALE = 10          # px per foot
WALL_HEIGHT_FT = 10  # storey height incl. slab beds

# Base unit rates in PKR (Pakistan market). Other regions scale by the
# ratio of that region's per-sqft construction rate to Pakistan's.
BASE_RATES_PKR = {
    "bricks":        18,      # per brick
    "cement":        1250,    # per 50kg bag
    "sand":          85,      # per cubic ft
    "crush":         110,     # per cubic ft
    "steel":         270,     # per kg
    "tiles":         320,     # per sqft
    "paint":         55,      # per sqft (2 coats, material)
    "door":          18000,   # per door installed
    "window":        14000,   # per window installed (aluminium)
    "electrical":    28000,   # per room point-set
    "plumbing_bath": 65000,   # per bathroom rough-in + fittings share
    "waterproofing": 90,      # per sqft roof
}

LABOR_SHARE = {   # of material subtotal
    "mason_and_helper":   0.22,
    "steel_fixer":        0.05,
    "electrician":        0.05,
    "plumber":            0.05,
    "painter":            0.04,
    "tile_layer":         0.05,
}


def _walls_length_ft(walls):
    ext = inte = 0.0
    for w in walls:
        L = (abs(w["x2"] - w["x1"]) + abs(w["y2"] - w["y1"])) / SCALE
        if w.get("type") == "exterior":
            ext += L
        else:
            inte += L
    return ext, inte


def _collect_floors(layout):
    if layout.get("floors"):
        return layout["floors"]
    return [layout]


def estimate_materials(layout: dict) -> dict:
    region = (layout.get("cost_estimate") or {}).get("region", "Pakistan")
    reg = COST_REGIONS.get(region, COST_REGIONS["Pakistan"])
    fx = reg["min"] / COST_REGIONS["Pakistan"]["min"]  # regional price factor
    cur, sym = reg["currency"], reg["symbol"]

    floors = _collect_floors(layout)

    ext_len = int_len = 0.0
    covered = 0.0
    floor_area = 0.0
    n_doors = n_windows = n_baths = n_rooms = 0

    for fl in floors:
        e, i = _walls_length_ft(fl.get("walls", []))
        ext_len += e
        int_len += i
        n_doors += len(fl.get("doors", []))
        n_windows += len(fl.get("windows", []))
        for r in fl.get("rooms", []):
            a = r.get("area_sqft") or (r.get("width", 0) * r.get("height", 0)) / (SCALE * SCALE)
            rtype = (r.get("type") or "").lower()
            if rtype in ("car_porch", "garden", "balcony"):
                continue  # open areas: no brickwork/tiles inside
            covered += a
            n_rooms += 1
            if rtype != "corridor":
                floor_area += a
            if rtype == "bathroom":
                n_baths += 1

    plot = layout.get("plot", {})
    roof_area = plot.get("width_feet", 30) * plot.get("length_feet", 50)

    # ── Quantity takeoff ────────────────────────────────────────────────────
    # Masonry volume: length × height × thickness (9" ext / 4.5" int)
    ext_vol = ext_len * WALL_HEIGHT_FT * 0.75
    int_vol = int_len * WALL_HEIGHT_FT * 0.375
    bricks = int((ext_vol + int_vol) * 13.5)              # ~13.5 bricks / cuft
    cement_bags = int(covered * 0.42)                     # all uses combined
    sand_cft = int(covered * 1.8)
    crush_cft = int(covered * 0.9)
    steel_kg = int(covered * 3.5)
    tile_sqft = int(floor_area * 1.05)                    # 5% wastage
    plaster_area = int((ext_len + int_len * 2) * WALL_HEIGHT_FT)
    paint_sqft = int(plaster_area * 1.0)

    r = {k: v * fx for k, v in BASE_RATES_PKR.items()}

    materials = [
        {"item": "Bricks (1st class)", "category": "Grey Structure", "quantity": bricks, "unit": "pcs",
         "rate": round(r["bricks"]), "notes": f"{int(ext_len)}ft ext + {int(int_len)}ft int walls"},
        {"item": "Cement", "category": "Grey Structure", "quantity": cement_bags, "unit": "bags",
         "rate": round(r["cement"]), "notes": "masonry + plaster + concrete"},
        {"item": "Sand", "category": "Grey Structure", "quantity": sand_cft, "unit": "cft", "rate": round(r["sand"]), "notes": ""},
        {"item": "Crush / Aggregate", "category": "Grey Structure", "quantity": crush_cft, "unit": "cft", "rate": round(r["crush"]), "notes": ""},
        {"item": "Steel (Grade 60)", "category": "Grey Structure", "quantity": steel_kg, "unit": "kg",
         "rate": round(r["steel"]), "notes": "~3.5 kg/sqft covered"},
        {"item": "Floor Tiles", "category": "Finishing", "quantity": tile_sqft, "unit": "sqft",
         "rate": round(r["tiles"]), "notes": "incl. 5% wastage"},
        {"item": "Paint (int + ext)", "category": "Finishing", "quantity": paint_sqft, "unit": "sqft",
         "rate": round(r["paint"]), "notes": "2 coats"},
        {"item": "Doors (solid wood)", "category": "Finishing", "quantity": n_doors, "unit": "pcs", "rate": round(r["door"]), "notes": ""},
        {"item": "Windows (aluminium)", "category": "Finishing", "quantity": n_windows, "unit": "pcs", "rate": round(r["window"]), "notes": ""},
        {"item": "Electrical (per room)", "category": "Services", "quantity": n_rooms, "unit": "rooms",
         "rate": round(r["electrical"]), "notes": "wiring, points, breakers"},
        {"item": "Plumbing + fittings", "category": "Services", "quantity": max(1, n_baths), "unit": "baths",
         "rate": round(r["plumbing_bath"]), "notes": "rough-in + sanitary fittings"},
        {"item": "Roof waterproofing", "category": "Services", "quantity": int(roof_area), "unit": "sqft",
         "rate": round(r["waterproofing"]), "notes": ""},
    ]
    for m in materials:
        m["total"] = int(m["quantity"] * m["rate"])
        # keep legacy field names the frontend already renders
        m["rate_pkr"] = m["rate"]
        m["total_pkr"] = m["total"]

    material_total = sum(m["total"] for m in materials)
    labor = {k: int(material_total * v) for k, v in LABOR_SHARE.items()}
    labor_total = sum(labor.values())
    grand = material_total + labor_total
    contingency = int(grand * 0.07)

    months = max(4, round(covered / 400) + (2 if len(floors) > 1 else 0))

    return {
        "currency": cur,
        "symbol": sym,
        "region": region,
        "covered_area_sqft": int(covered),
        "summary": {
            "material_total_pkr": material_total,
            "labor_total_pkr": labor_total,
            "contingency_pkr": contingency,
            "grand_total_min_pkr": grand,
            "grand_total_max_pkr": grand + contingency,
        },
        "materials": materials,
        "labor": labor,
        "construction_timeline_months": months,
        "recommended_contractors": (
            f"Is size ({int(covered)} sqft covered, {len(floors)} floor"
            f"{'s' if len(floors) > 1 else ''}) ke liye ek registered contractor + "
            "structural engineer ki drawings zaroor karwayein. Grey structure aur "
            "finishing alag-alag contract dena 8–12% sasta parta hai."
        ),
        "method": "algorithmic-quantity-takeoff",
    }
