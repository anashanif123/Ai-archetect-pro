"""
Layout Engine v3 — International Residential Architecture
Generates architecturally correct floor plans.
Zones: Entrance → Living → Corridor → Bedrooms → Service
"""

import math
from typing import Dict, Any, Optional

SCALE = 10  # 10 px = 1 foot

COLORS = {
    "car_porch":  "#E8E0D0",
    "drawing":    "#D4E1F5",
    "lobby":      "#F5EFE0",
    "living":     "#FADADD",
    "dining":     "#E8D5F5",
    "kitchen":    "#FFF9C4",
    "bedroom":    "#C8E6C9",
    "bathroom":   "#BBDEFB",
    "store":      "#FFE0B2",
    "servant":    "#F0E6D3",
    "stairs":     "#D4D4D4",
    "corridor":   "#EEF0EC",
    "utility":    "#FFE0B2",
    "lounge":     "#FCE4D6",
    "study":      "#E3D5FA",
    "prayer":     "#FFF3CD",
    "garden":     "#C8E6C0",
    "balcony":    "#E0EAD8",
}

EXT_WALL = 7
INT_WALL = 4


def ft(feet: float) -> int:
    return int(feet * SCALE)


# ── Public entry point ────────────────────────────────────────────────────────
def generate_layout(
    plot_width: float,
    plot_length: float,
    bedrooms: int,
    bathrooms: int,
    style: str = "Modern",
    family_size: int = 5,
    stories: int = 1,
    special_requirements: str = "",
    budget: int = 5000000,
    facing: str = "North",
    region: str = "Pakistan",
) -> Dict[str, Any]:
    """Returns layout with optional `floors` list for multi-story designs."""

    req = (special_requirements or "").lower()
    pw, pl = ft(plot_width), ft(plot_length)
    x0, y0 = EXT_WALL, EXT_WALL
    iw = pw - 2 * EXT_WALL
    ih = pl - 2 * EXT_WALL

    # Front setback (car porch + lawn) — only on deep enough plots so rooms
    # don't get cramped. Small plots (3/5 Marla) stay full-depth (realistic).
    no_porch = any(w in req for w in ["no porch", "no parking", "no lawn"])
    # Skip porch when a 1-story plan needs the depth for 4+ bedrooms
    fits = bedrooms <= 3 or stories >= 2
    front = ft(min(20, plot_length * 0.22)) if (plot_length >= 52 and not no_porch and fits) else 0

    if stories >= 2:
        # Split bedrooms: 1 on ground floor (guest), rest on first floor
        gf_beds  = min(1, bedrooms)
        gf_baths = 1
        ff_beds  = max(0, bedrooms - gf_beds)
        ff_baths = max(0, bathrooms - gf_baths)

        gf = _gen_floor(pw, pl, x0, y0, iw, ih, gf_beds, gf_baths, "ground", stories, req, style, front=front)
        ff = _gen_floor(pw, pl, x0, y0, iw, ih, ff_beds, ff_baths, "first",  stories, req, style,
                        stairs_x=gf.get("_stairs_x"), stairs_w=gf.get("_stairs_w"), front=front)

        # Merge for backward-compat (ground floor data at top level)
        result = {k: v for k, v in gf.items() if not k.startswith("_")}
        result["floors"] = [
            {"floor_num": 1, "label": "Ground Floor",
             "rooms": gf["rooms"], "walls": gf["walls"],
             "doors": gf["doors"], "windows": gf["windows"], "fixtures": gf["fixtures"]},
            {"floor_num": 2, "label": "First Floor",
             "rooms": ff["rooms"], "walls": ff["walls"],
             "doors": ff["doors"], "windows": ff["windows"], "fixtures": ff["fixtures"]},
        ]
        result["total_stories"] = 2
        result["covered_area_sqft"] = gf["covered_area_sqft"] + ff["covered_area_sqft"]
        result["cost_estimate_pkr"]["min"] = result["covered_area_sqft"] * 3000
        result["cost_estimate_pkr"]["max"] = result["covered_area_sqft"] * 5000
        result["suggestions"] = _suggestions(bedrooms, bathrooms, req, plot_width, plot_length, stories)
        clamped = gf.get("_beds_clamped", 0) + ff.get("_beds_clamped", 0)
        if clamped:
            result["suggestions"].insert(0,
                f"Plot too small for {bedrooms} bedrooms at usable sizes — placed "
                f"{bedrooms - clamped} instead. Consider a bigger plot or more stories.")
        result["cost_estimate"] = cost_breakdown(result["covered_area_sqft"], region)
        result["orientation_analysis"] = analyze_orientation(result["rooms"], result["plot"], facing)
        return result
    else:
        gf = _gen_floor(pw, pl, x0, y0, iw, ih, bedrooms, bathrooms, "ground", 1, req, style, front=front)
        result = {k: v for k, v in gf.items() if not k.startswith("_")}
        result["suggestions"] = _suggestions(bedrooms, bathrooms, req, plot_width, plot_length, 1)
        if gf.get("_beds_clamped"):
            result["suggestions"].insert(0,
                f"Plot too small for {bedrooms} bedrooms at usable sizes — placed "
                f"{bedrooms - gf['_beds_clamped']} instead. Go 2-story to fit all {bedrooms}.")
        result["cost_estimate"] = cost_breakdown(result["covered_area_sqft"], region)
        result["orientation_analysis"] = analyze_orientation(result["rooms"], result["plot"], facing)
        return result


# ── Floor generator ───────────────────────────────────────────────────────────
def _gen_floor(
    pw, pl, x0, y0, iw, ih,
    bedrooms, bathrooms,
    floor_type,       # "ground" | "first"
    stories,
    req,
    style,
    stairs_x=None,
    stairs_w=None,
    front=0,          # front setback px (car porch + lawn / balcony)
) -> dict:
    """Generate rooms/walls/doors/windows/fixtures for one floor."""

    rooms, walls, doors, windows, fixtures = [], [], [], [], []
    _wid=[1]; _rid=[1]; _did=[1]; _wnd=[1]; _fid=[1]

    def W(x1, y1, x2, y2, wtype="interior"):
        walls.append({"id": f"w{_wid[0]}", "x1":x1,"y1":y1,"x2":x2,"y2":y2,
                      "thickness_inches": 9 if wtype=="exterior" else 4.5,
                      "thickness_px": EXT_WALL if wtype=="exterior" else INT_WALL,
                      "type": wtype})
        _wid[0] += 1

    def R(name, rx, ry, rw, rh, rtype, color=None):
        rid = f"r{_rid[0]}"
        rooms.append({"id":rid,"name":name,"x":rx,"y":ry,"width":rw,"height":rh,
                      "fill_color": color or COLORS.get(rtype,"#D5E8D4"),
                      "area_sqft": round((rw/SCALE)*(rh/SCALE)), "type":rtype})
        _rid[0] += 1
        return rid

    def D(rid, dx, dy, rotation=0, dtype="single_swing"):
        doors.append({"id":f"d{_did[0]}","room_id":rid,"x":dx,"y":dy,
                      "width_px":36,"width_inches":36,
                      "type":dtype,"swing_direction":"left","rotation_degrees":rotation})
        _did[0] += 1

    def Win(rid, wx, wy, ww=50):
        windows.append({"id":f"win{_wnd[0]}","room_id":rid,"x":wx,"y":wy,
                        "width_px":ww,"width_inches":ww,"type":"sliding","sill_height_inches":36})
        _wnd[0] += 1

    def Fix(rid, ftype, fx, fy, rotation=0):
        fixtures.append({"id":f"f{_fid[0]}","room_id":rid,"type":ftype,
                         "x":fx,"y":fy,"rotation_degrees":rotation})
        _fid[0] += 1

    # ── House envelope (after front setback) + open front strip ───────────────
    # House occupies plot from y=front to y=pl. Strip y=0..front is open yard.
    W(0, front, pw, front, "exterior")   # house front wall
    W(pw, front, pw, pl,   "exterior")   # right
    W(pw, pl, 0, pl,       "exterior")   # back
    W(0, pl, 0, front,     "exterior")   # left

    # Re-base interior origin to the house envelope
    x0 = EXT_WALL
    y0 = front + EXT_WALL
    iw = pw - 2 * EXT_WALL
    ih = pl - front - 2 * EXT_WALL

    # Front yard elements (open — no surrounding walls)
    if front > ft(6):
        if floor_type == "ground":
            porch_w = int(pw * 0.52)
            R("Car Porch", EXT_WALL, EXT_WALL, porch_w - EXT_WALL, front - EXT_WALL, "car_porch")
            R("Front Lawn", porch_w, EXT_WALL, pw - porch_w - EXT_WALL, front - EXT_WALL, "garden")
        else:  # first floor — terrace over porch + open balcony
            R("Front Terrace", EXT_WALL, EXT_WALL, pw - 2 * EXT_WALL, front - EXT_WALL, "balcony")

    # ── Clamp bedrooms to what the floor can physically hold ────────────────
    # A real architect refuses 5 bedrooms on a 3-Marla single floor — rooms
    # would become unusable slivers. Cap so every bedroom stays >= ~7ft deep.
    requested_beds = bedrooms
    def _abs_min_bed(n):
        if iw < ft(25):
            return max(ft(10), n * ft(7) + (ft(5) if bathrooms else 0))
        nl = math.ceil(n / 2)
        return max(ft(10), nl * ft(8), ft(5) + (n - nl) * ft(7))
    while bedrooms > 1 and ft(21) + ft(3) + _abs_min_bed(bedrooms) > ih:
        bedrooms -= 1
    beds_clamped = requested_beds - bedrooms

    # ── Zone heights (matched to the corridor-spine bedroom scheme) ─────────
    nb_ = max(bedrooms, 1)
    if iw < ft(25):   # narrow: bedrooms stacked in one column + baths on top
        min_bed = max(ft(12), nb_ * ft(8) + (ft(6) if bathrooms else 0))
    else:             # wide: two columns; right column also holds bath strip
        n_l = math.ceil(nb_ / 2)
        n_r = nb_ - n_l
        min_bed = max(ft(12), n_l * ft(10), ft(6) + n_r * ft(9))
    corridor_h   = ft(4)      # passage between living and bedrooms
    min_za       = ft(10)
    min_zb       = ft(10)
    min_zd       = ft(10)

    total_min = min_za + min_zb + min_bed + corridor_h + min_zd
    spare = ih - total_min

    if spare < 0:
        ratio = ih / total_min
        za_h = max(ft(7),  int(min_za  * ratio))
        zb_h = max(ft(7),  int(min_zb  * ratio))
        zc_h = max(ft(9),  int((min_bed + corridor_h) * ratio))
        zd_h = max(ft(7),  ih - za_h - zb_h - zc_h)
        corridor_h = max(ft(3), int(corridor_h * ratio))
    else:
        za_h = min_za  + int(spare * 0.15)
        zb_h = min_zb  + int(spare * 0.25)
        zc_h = (min_bed + corridor_h) + int(spare * 0.45)
        zd_h = max(min_zd, ih - za_h - zb_h - zc_h)

    ya = y0
    yb = ya + za_h
    yc = yb + zb_h
    yd = yc + zc_h

    # Stairs dimensions
    need_stairs = stories >= 2
    stw = stairs_w if stairs_w else ft(9)
    stx = stairs_x  # may be None on ground floor first time

    # ── GROUND FLOOR ─────────────────────────────────────────────────────────
    if floor_type == "ground":
        # Zone A: Drawing Room + Lobby [+ Staircase if 2-story]
        draw_w = max(ft(10), int(iw * 0.58))
        if need_stairs:
            stw    = max(ft(8), min(ft(10), int((iw - draw_w) * 0.45)))
            lobby_w = iw - draw_w - stw
            stx    = x0 + draw_w + lobby_w
        else:
            lobby_w = iw - draw_w
            stx = None

        r_draw  = R("Drawing Room", x0,           ya, draw_w,  za_h, "drawing")
        r_lobby = R("Main Lobby",   x0 + draw_w,  ya, lobby_w, za_h, "lobby")

        W(x0 + draw_w, ya, x0 + draw_w, yb, "interior")
        if need_stairs:
            W(x0 + draw_w + lobby_w, ya, x0 + draw_w + lobby_w, yb, "interior")
            r_stair = R("Staircase", stx, ya, stw, za_h, "stairs")
            D(r_stair, stx + stw//2, yb - INT_WALL)
            # Stair tread lines (decorative marks via extra fixture entry)

        W(x0, yb, x0+iw, yb, "interior")

        # Entrances and windows
        D(r_draw, x0 + 20, ya, rotation=0)  # main entrance (front)
        D(r_lobby, x0 + draw_w + lobby_w//2, yb - INT_WALL)
        Win(r_draw,  x0,           ya + 20, 50)
        Win(r_draw,  x0 + 40,     ya,       50)
        Win(r_lobby, x0 + draw_w + 10, ya,  40)

        # Zone B: Living + Dining
        living_w = max(ft(12), int(iw * 0.58))
        dining_w = iw - living_w

        r_living = R("Living Room",  x0,            yb, living_w, zb_h, "living")
        r_dining = R("Dining Room",  x0 + living_w, yb, dining_w, zb_h, "dining")

        W(x0 + living_w, yb, x0 + living_w, yc, "interior")
        W(x0, yc, x0+iw, yc, "interior")

        D(r_living, x0 + 15,            yc - INT_WALL)
        D(r_dining, x0 + living_w + 10, yc - INT_WALL)
        Win(r_living, x0,           yb + 15, 60)
        Win(r_dining, x0 + iw - 1, yb + 15, 50)

        # Zone C — Corridor + bedroom wing (every room opens onto a corridor)
        ypass  = yc
        ybed   = yc + corridor_h
        bed_zone = zc_h - corridor_h

        r_corr = R("Corridor / Passage", x0, ypass, iw, corridor_h, "corridor")
        W(x0, ypass + corridor_h, x0 + iw, ypass + corridor_h, "interior")
        D(r_corr, x0 + iw//2, ypass)   # from living area

        spx = None
        if bedrooms > 0:
            spx = _place_bedrooms(R, D, Win, Fix, W, x0, ybed, iw, bed_zone, bedrooms, bathrooms)

        # Zone D: Kitchen + Store
        W(x0, yd, x0+iw, yd, "interior")
        has_servant = any(w in req for w in ["servant","maid","quarters"])
        if has_servant and iw > ft(15):
            kitchen_w = int(iw * 0.65)
            W(x0 + kitchen_w, yd, x0 + kitchen_w, yd + zd_h, "interior")
            r_kit = R("Kitchen",         x0,             yd, kitchen_w, zd_h, "kitchen")
            r_srv = R("Servant Quarter", x0 + kitchen_w, yd, iw - kitchen_w, zd_h, "servant")
            # servant quarter: separate rear entrance (not through bedrooms)
            D(r_srv, x0 + kitchen_w + (iw - kitchen_w)//2, yd + zd_h)
            Win(r_srv, x0+iw-1, yd + 15, 40)
        elif iw > ft(18):
            kitchen_w = int(iw * 0.72)
            W(x0 + kitchen_w, yd, x0 + kitchen_w, yd + zd_h, "interior")
            r_kit = R("Kitchen",    x0,             yd, kitchen_w, zd_h, "kitchen")
            r_str = R("Store Room", x0 + kitchen_w, yd, iw - kitchen_w, zd_h, "store")
            # store/pantry opens from the kitchen (standard pantry pattern)
            D(r_str, x0 + kitchen_w, yd + zd_h//2, rotation=90)
        else:
            kitchen_w = iw
            r_kit = R("Kitchen", x0, yd, iw, zd_h, "kitchen")

        # kitchen door from the corridor spine (falls inside kitchen span)
        D(r_kit, min(spx or (x0 + 20), x0 + kitchen_w - 25), yd)
        Win(r_kit, x0, yd + 15, 50)
        Win(r_kit, x0 + 40, yd + zd_h - 1, 40)
        Fix(r_kit, "kitchen_sink", x0 + 10, yd + 10)
        Fix(r_kit, "stove", x0 + kitchen_w - 35, yd + 10)

    # ── FIRST FLOOR ──────────────────────────────────────────────────────────
    elif floor_type == "first":
        # FF back zone doesn't need depth (no kitchen) — give it to bedrooms
        if zd_h > ft(9):
            zc_h += zd_h - ft(9)
            zd_h = ft(9)
            yd = yc + zc_h

        # Zone A: Family Lounge + Stairs Landing
        draw_w  = max(ft(10), int(iw * 0.58))
        stw     = stairs_w or ft(9)
        stx     = stairs_x or (x0 + iw - stw)
        lounge_w = iw - draw_w - stw

        r_lounge  = R("Family Lounge",   x0,           ya, draw_w,   za_h, "lounge")
        r_landing = R("Stairs Landing",  x0 + draw_w,  ya, lounge_w, za_h, "lobby")
        r_stair2  = R("Staircase",       stx,           ya, stw,      za_h, "stairs")

        W(x0 + draw_w, ya, x0 + draw_w, yb, "interior")
        W(stx, ya, stx, yb, "interior")
        W(x0, yb, x0+iw, yb, "interior")

        D(r_lounge,  x0 + 20, yb - INT_WALL)
        D(r_landing, x0 + draw_w + lounge_w//2, yb - INT_WALL)
        Win(r_lounge, x0, ya + 20, 50)
        Win(r_lounge, x0 + 40, ya, 50)

        # Zone B: TV Lounge / Sitting area
        tv_w   = max(ft(12), int(iw * 0.58))
        sit_w  = iw - tv_w

        r_tv  = R("TV Lounge",    x0,        yb, tv_w,  zb_h, "living")
        r_sit = R("Sitting Area", x0 + tv_w, yb, sit_w, zb_h, "dining")

        W(x0 + tv_w, yb, x0 + tv_w, yc, "interior")
        W(x0, yc, x0+iw, yc, "interior")

        D(r_tv,  x0 + 15,        yc - INT_WALL)
        D(r_sit, x0 + tv_w + 10, yc - INT_WALL)
        Win(r_tv,  x0,          yb + 15, 60)
        Win(r_sit, x0 + iw - 1, yb + 15, 50)

        # Zone C — Corridor + Bedrooms (most bedrooms are here)
        ypass  = yc
        ybed   = yc + corridor_h
        bed_zone = zc_h - corridor_h

        r_corr = R("Corridor / Passage", x0, ypass, iw, corridor_h, "corridor")
        W(x0, ypass + corridor_h, x0 + iw, ypass + corridor_h, "interior")
        D(r_corr, x0 + iw//2, ypass)

        spx = None
        if bedrooms > 0:
            spx = _place_bedrooms(R, D, Win, Fix, W, x0, ybed, iw, bed_zone, bedrooms, bathrooms)

        # Zone D: back zone — spine continues through it so every back room
        # opens off the corridor (and the bathroom stays a sensible size).
        W(x0, yd, x0+iw, yd, "interior")
        has_prayer = any(w in req for w in ["prayer","namaz","mosque"])
        has_study  = any(w in req for w in ["study","office","library"])

        if spx and bedrooms >= 2:
            sp_w = ft(5) if iw >= ft(25) else ft(4)
            spine_x2 = spx - sp_w // 2
            right_x2 = spine_x2 + sp_w
            rsp2 = R("Corridor", spine_x2, yd, sp_w, zd_h, "corridor")
            W(spine_x2, yd, spine_x2, yd + zd_h, "interior")
            W(right_x2, yd, right_x2, yd + zd_h, "interior")
            D(rsp2, spx, yd)   # opening between bedroom spine and back spine

            left_nm, left_t = (("Prayer Room", "prayer") if has_prayer
                               else (("Study / Office", "study") if has_study
                               else ("Store Room", "store")))
            rL = R(left_nm, x0, yd, spine_x2 - x0, zd_h, left_t)
            D(rL, spine_x2, yd + zd_h//2, rotation=90)
            Win(rL, x0, yd + zd_h//2, 40)

            rw2 = x0 + iw - right_x2
            if rw2 > ft(12):
                # wide plot: laundry (off spine) leads to bath — utility-bath suite
                lw2 = ft(8)
                rLau = R("Laundry / Utility", right_x2, yd, lw2, zd_h, "utility")
                D(rLau, right_x2, yd + zd_h//2, rotation=90)
                W(right_x2 + lw2, yd, right_x2 + lw2, yd + zd_h, "interior")
                rR = R("Common Bathroom", right_x2 + lw2, yd, rw2 - lw2, zd_h, "bathroom")
                D(rR, right_x2 + lw2, yd + zd_h//2, rotation=90)
                Fix(rR, "toilet", right_x2 + lw2 + 8, yd + 8)
                Fix(rR, "basin",  right_x2 + lw2 + 8, yd + 32)
                Win(rR, x0 + iw - 1, yd + zd_h//2, 30)
            else:
                rR = R("Common Bathroom", right_x2, yd, rw2, zd_h, "bathroom")
                D(rR, right_x2, yd + zd_h//2, rotation=90)
                Fix(rR, "toilet", right_x2 + 8, yd + 8)
                Fix(rR, "basin",  right_x2 + 8, yd + 32)
                Win(rR, x0 + iw - 1, yd + zd_h//2, 30)
        else:
            # single-bedroom floor: back zone joins the master suite —
            # bath capped at 9ft, rest is storage (suite-style access)
            split = max(x0 + ft(6), min(x0 + ft(9), x0 + int(iw * 0.3)))
            W(split, yd, split, yd + zd_h, "interior")
            r_bth2 = R("Attached Bath", x0,    yd, split - x0,      zd_h, "bathroom")
            r_sto2 = R("Store Room",    split, yd, x0 + iw - split, zd_h, "store")
            D(r_bth2, x0 + (split - x0) // 2, yd)
            Fix(r_bth2, "toilet", x0 + 8, yd + 8)
            Fix(r_bth2, "basin",  x0 + 8, yd + 32)
            D(r_sto2, split + 22, yd)

    # ── Deduplicate walls ─────────────────────────────────────────────────────
    seen, unique_walls = set(), []
    for w in walls:
        key = (min(w['x1'],w['x2']), min(w['y1'],w['y2']),
               max(w['x1'],w['x2']), max(w['y1'],w['y2']))
        if key not in seen:
            seen.add(key)
            unique_walls.append(w)

    covered = sum(r['area_sqft'] for r in rooms)
    total   = int((pw/SCALE) * (pl/SCALE))

    return {
        "plot": {"width_feet": pw/SCALE, "length_feet": pl/SCALE, "width_px": pw, "length_px": pl},
        "scale": SCALE,
        "walls": unique_walls,
        "rooms": rooms,
        "doors": doors,
        "windows": windows,
        "fixtures": fixtures,
        "stairs": None,
        "total_area_sqft": total,
        "covered_area_sqft": covered,
        "suggestions": [],
        "architect_notes": {
            "design_concept": f"{style} style residential — zone-based layout",
            "ventilation_strategy": "Cross ventilation via aligned windows",
            "privacy_zoning": "Entrance → Public → Corridor → Private → Service",
            "structural_notes": "9\" exterior brick walls, 4.5\" interior partitions, RCC flat slab",
        },
        "cost_estimate_pkr": {"min": covered*3000, "max": covered*5000,
                               "per_sqft_min": 3000, "per_sqft_max": 5000},
        # Internal keys (stripped from final output)
        "_stairs_x": stx if floor_type=="ground" else stairs_x,
        "_stairs_w": stw if floor_type=="ground" else stairs_w,
        "_beds_clamped": beds_clamped,
    }



# ── Bedroom wing — corridor-spine circulation ─────────────────────────────────
def _place_bedrooms(R, D, Win, Fix, W, x0, ybed, iw, bed_zone, bedrooms, bathrooms):
    """Place bedrooms around a corridor spine so EVERY room's door opens onto
    a corridor — never through another bedroom (proper architect circulation).

    Wide plots  (iw >= 25ft):  | left beds | spine | bath strip / right beds |
    Narrow plots (iw < 25ft):  | beds stacked        | side spine |
    Returns the spine centre x so downstream zones can hang doors off it."""

    x_end = x0 + iw
    y_end = ybed + bed_zone

    # ── Case 1: single bedroom — master suite with attached bath ────────────
    if bedrooms == 1:
        col_w = min(ft(9), max(ft(7), int(iw * 0.28)))
        bed_w = iw - col_w
        if bed_zone >= ft(18):
            # don't make a 20ft hall — master on top, sitting room below (suite)
            mh = int(bed_zone * 0.60)
            rb = R("Master Bedroom", x0, ybed, bed_w, mh, "bedroom")
            D(rb, x0 + bed_w // 2, ybed)                # door → corridor above
            Win(rb, x0, ybed + mh // 2, 55)
            W(x0, ybed + mh, x0 + bed_w, ybed + mh, "interior")
            rsit = R("Sitting / Study", x0, ybed + mh, bed_w, bed_zone - mh, "study")
            D(rsit, x0 + bed_w // 2, ybed + mh)         # suite door from master
            Win(rsit, x0, ybed + mh + (bed_zone - mh) // 2, 45)
        else:
            rb = R("Master Bedroom", x0, ybed, bed_w, bed_zone, "bedroom")
            D(rb, x0 + bed_w // 2, ybed)                # door → corridor above
            Win(rb, x0, ybed + bed_zone // 2, 55)
        W(x0 + bed_w, ybed, x0 + bed_w, y_end, "interior")
        bath_h = min(ft(8), max(ft(6), bed_zone // 2))
        rbath = R("Attached Bath", x0 + bed_w, ybed, col_w, bath_h, "bathroom")
        D(rbath, x0 + bed_w + col_w // 2, ybed)         # door → corridor above
        Fix(rbath, "toilet", x0 + bed_w + 8, ybed + 8)
        Fix(rbath, "basin",  x0 + bed_w + 8, ybed + 30)
        Win(rbath, x_end - 1, ybed + 12, 30)
        if bed_zone - bath_h >= ft(5):
            W(x0 + bed_w, ybed + bath_h, x_end, ybed + bath_h, "interior")
            rdr = R("Dressing", x0 + bed_w, ybed + bath_h, col_w, bed_zone - bath_h, "lounge")
            D(rdr, x0 + bed_w, ybed + bath_h + (bed_zone - bath_h) // 2, rotation=90)
        return x0 + bed_w + col_w // 2

    # ── Case 2: narrow plot — bedrooms stacked along a side spine ───────────
    if iw < ft(25):
        SP = ft(4)
        spine_x = x_end - SP
        spine_cx = spine_x + SP // 2
        rsp = R("Corridor", spine_x, ybed, SP, bed_zone, "corridor")
        W(spine_x, ybed, spine_x, y_end, "interior")
        D(rsp, spine_cx, ybed)                          # opening from top corridor
        left_w = spine_x - x0

        y = ybed
        # bath(s) first (top of stack, close to corridor)
        nb = min(bathrooms, 2)
        bath_h = ft(6)
        while nb and (y_end - ybed) - nb * bath_h < bedrooms * ft(7):
            nb -= 1
        for i in range(nb):
            rbth = R("Bathroom" if nb == 1 else ("Common Bath" if i == 0 else "Bathroom 2"),
                     x0, y, left_w, bath_h, "bathroom")
            D(rbth, spine_x, y + bath_h // 2, rotation=90)   # door → spine
            Fix(rbth, "toilet", x0 + 8, y + 8)
            Fix(rbth, "basin",  x0 + 8, y + 30)
            Win(rbth, x0, y + bath_h // 2, 25)
            W(x0, y + bath_h, spine_x, y + bath_h, "interior")
            y += bath_h

        rem = y_end - y
        rh = rem // bedrooms
        for i in range(bedrooms):
            h = rh if i < bedrooms - 1 else (y_end - y)
            rb = R("Master Bedroom" if i == 0 else f"Bedroom {i+1}",
                   x0, y, left_w, h, "bedroom")
            D(rb, spine_x, y + h // 2, rotation=90)          # door → spine
            Win(rb, x0, y + h // 2, 50)
            if i < bedrooms - 1:
                W(x0, y + h, spine_x, y + h, "interior")
            y += h
        return spine_cx

    # ── Case 3: wide plot — central spine, bedrooms both sides ──────────────
    SP = ft(5)
    n_left  = math.ceil(bedrooms / 2)
    n_right = bedrooms - n_left
    left_w  = (iw - SP) // 2
    spine_x = x0 + left_w
    right_x = spine_x + SP
    right_w = x_end - right_x
    spine_cx = spine_x + SP // 2

    rsp = R("Corridor", spine_x, ybed, SP, bed_zone, "corridor")
    W(spine_x, ybed, spine_x, y_end, "interior")
    W(right_x, ybed, right_x, y_end, "interior")
    D(rsp, spine_cx, ybed)                               # opening from top corridor

    names = ["Master Bedroom"] + [f"Bedroom {i}" for i in range(2, bedrooms + 1)]

    # Left column — doors east onto the spine, windows on west exterior
    y = ybed
    if n_left == 1 and bed_zone >= ft(20):
        # one room would be a 20ft+ hall — split off a study/dressing
        bh = int(bed_zone * 0.62)
        rb = R(names[1] if n_right else names[0], x0, ybed, left_w, bh, "bedroom")
        D(rb, spine_x, ybed + bh // 2, rotation=90)
        Win(rb, x0, ybed + bh // 2, 50)
        W(x0, ybed + bh, spine_x, ybed + bh, "interior")
        rs = R("Study / Dressing", x0, ybed + bh, left_w, bed_zone - bh, "study")
        D(rs, spine_x, ybed + bh + (bed_zone - bh) // 2, rotation=90)
        Win(rs, x0, ybed + bh + (bed_zone - bh) // 2, 40)
    else:
        lh = bed_zone // n_left
        for i in range(n_left):
            h = lh if i < n_left - 1 else (y_end - y)
            rb = R(names[1 + i] if n_right else names[i], x0, y, left_w, h, "bedroom")
            D(rb, spine_x, y + h // 2, rotation=90)
            Win(rb, x0, y + h // 2, 50)
            if i < n_left - 1:
                W(x0, y + h, spine_x, y + h, "interior")
            y += h

    # Right column — bath strip on top, then bedrooms (incl. Master)
    bath_h = min(ft(8), max(ft(6), bed_zone // 3))
    nb = max(1, min(bathrooms, 3))
    while nb > 1 and right_w // nb < ft(5):
        nb -= 1
    bw = right_w // nb
    last_bath = None
    for i in range(nb):
        bx = right_x + i * bw
        wdt = bw if i < nb - 1 else (x_end - bx)
        nm = "Common Bath" if i == 0 else ("Master Bath" if i == 1 else f"Bath {i+1}")
        last_bath = R(nm, bx, ybed, wdt, bath_h, "bathroom")
        if i == 0:
            D(last_bath, right_x, ybed + bath_h // 2, rotation=90)  # → spine
        else:
            D(last_bath, bx + wdt // 2, ybed + bath_h)              # ↓ attached to master
        Fix(last_bath, "toilet", bx + 8, ybed + 8)
        if wdt >= ft(6):
            Fix(last_bath, "basin", bx + wdt - 20, ybed + 10)
        if i < nb - 1:
            W(bx + wdt, ybed, bx + wdt, ybed + bath_h, "interior")
    Win(last_bath, x_end - 1, ybed + bath_h // 2, 25)
    W(right_x, ybed + bath_h, x_end, ybed + bath_h, "interior")

    if n_right > 0:
        ry = ybed + bath_h
        rzone = y_end - ry
        if n_right == 1 and rzone >= ft(20):
            # master + walk-in dressing instead of one 20ft+ hall
            bh2 = int(rzone * 0.68)
            rb = R(names[0], right_x, ry, right_w, bh2, "bedroom")
            D(rb, right_x, ry + bh2 // 2, rotation=90)
            Win(rb, x_end - 1, ry + bh2 // 2, 50)
            W(right_x, ry + bh2, x_end, ry + bh2, "interior")
            rdw = R("Dressing / Walk-in", right_x, ry + bh2, right_w, rzone - bh2, "lounge")
            D(rdw, right_x, ry + bh2 + (rzone - bh2) // 2, rotation=90)
            Win(rdw, x_end - 1, ry + bh2 + (rzone - bh2) // 2, 35)
        else:
            rh2 = rzone // n_right
            for i in range(n_right):
                h = rh2 if i < n_right - 1 else (y_end - ry)
                nm = names[0] if i == 0 else names[n_left + i]
                rb = R(nm, right_x, ry, right_w, h, "bedroom")
                D(rb, right_x, ry + h // 2, rotation=90)     # door ← spine
                Win(rb, x_end - 1, ry + h // 2, 50)
                if i < n_right - 1:
                    W(right_x, ry + h, x_end, ry + h, "interior")
                ry += h
    return spine_cx



# ── Region-based cost (global market) ──────────────────────────────────────────
# Construction rates per sq ft in LOCAL currency (grey structure → finished).
COST_REGIONS = {
    "Pakistan":     {"currency": "PKR", "symbol": "₨",   "min": 3000, "max": 5500},
    "India":        {"currency": "INR", "symbol": "₹",   "min": 1500, "max": 2800},
    "UAE":          {"currency": "AED", "symbol": "AED", "min": 250,  "max": 480},
    "Saudi Arabia": {"currency": "SAR", "symbol": "SAR", "min": 220,  "max": 420},
    "USA":          {"currency": "USD", "symbol": "$",   "min": 130,  "max": 280},
    "UK":           {"currency": "GBP", "symbol": "£",   "min": 110,  "max": 220},
    "Canada":       {"currency": "CAD", "symbol": "C$",  "min": 150,  "max": 300},
    "Australia":    {"currency": "AUD", "symbol": "A$",  "min": 160,  "max": 320},
}


def cost_breakdown(covered_sqft, region="Pakistan"):
    r = COST_REGIONS.get(region, COST_REGIONS["Pakistan"])
    lo = int(covered_sqft * r["min"])
    hi = int(covered_sqft * r["max"])
    mid = (lo + hi) // 2
    return {
        "region": region,
        "currency": r["currency"],
        "symbol": r["symbol"],
        "per_sqft_min": r["min"],
        "per_sqft_max": r["max"],
        "min": lo,
        "max": hi,
        "breakdown": {
            "Grey Structure": int(mid * 0.45),
            "Finishing":      int(mid * 0.30),
            "Electrical & Plumbing": int(mid * 0.12),
            "Fixtures & Fittings":   int(mid * 0.08),
            "Misc / Contingency":    int(mid * 0.05),
        },
    }


# ── Orientation analysis (Vaastu + Sun + Ventilation) ──────────────────────────
# Maps plot-local edges to true compass based on the direction the FRONT faces.
_FACE_MAP = {
    "North": {"top": "N", "bottom": "S", "left": "W", "right": "E"},
    "East":  {"top": "E", "bottom": "W", "left": "N", "right": "S"},
    "South": {"top": "S", "bottom": "N", "left": "E", "right": "W"},
    "West":  {"top": "W", "bottom": "E", "left": "S", "right": "N"},
}

# Ideal compass zones per room type (Vaastu Shastra + Northern-hemisphere sun)
_IDEAL = {
    "kitchen":  {"SE", "NW", "E"},
    "bedroom":  {"SW", "S", "W"},
    "drawing":  {"N", "NE", "E"},
    "living":   {"N", "NE", "E", "Center"},
    "lounge":   {"N", "NE", "E", "Center"},
    "dining":   {"W", "E", "Center"},
    "prayer":   {"NE", "N", "E"},
    "bathroom": {"W", "NW", "S"},
    "store":    {"SW", "S", "W"},
    "stairs":   {"S", "SW", "W"},
    "study":    {"W", "NE", "N"},
}
_NOTES = {
    "kitchen":  "Kitchen ideally in South-East (Agni/fire corner) for morning sun",
    "bedroom":  "Master bedroom best in South-West for stability & privacy",
    "drawing":  "Drawing/guest room in North-East welcomes positive energy",
    "prayer":   "Prayer/worship space belongs in the North-East (sacred zone)",
    "bathroom": "Bathrooms suit West/North-West; avoid the North-East",
    "store":    "Heavy storage in South-West keeps the structure grounded",
    "kitchen_alt": "",
}


def _room_compass(room, pw, pl, facing):
    m = _FACE_MAP.get(facing, _FACE_MAP["North"])
    cx = (room["x"] + room["width"] / 2) / pw
    cy = (room["y"] + room["height"] / 2) / pl
    v = "top" if cy < 0.40 else ("bottom" if cy > 0.60 else None)
    h = "left" if cx < 0.40 else ("right" if cx > 0.60 else None)
    parts = []
    if v:
        parts.append(m[v])
    if h:
        parts.append(m[h])
    if not parts:
        return "Center"
    ns = [p for p in parts if p in ("N", "S")]
    ew = [p for p in parts if p in ("E", "W")]
    return "".join(ns + ew)


def analyze_orientation(rooms, plot, facing="North"):
    pw = plot.get("width_px", 250)
    pl = plot.get("length_px", 450)
    facing = facing if facing in _FACE_MAP else "North"

    findings = []
    good = total = 0
    sun_good = sun_total = 0

    for room in rooms:
        rtype = (room.get("type") or "").lower()
        if rtype in ("corridor", "lobby", "stairs", "car_porch", "garden",
                     "balcony", "utility", "servant"):
            continue
        ideal = _IDEAL.get(rtype)
        if not ideal:
            continue
        comp = _room_compass(room, pw, pl, facing)
        ok = comp in ideal
        total += 1
        if ok:
            good += 1
        # Sun scoring for habitable rooms — hot-climate logic:
        # West side gets harsh afternoon heat (bad); E/N/S all give usable light.
        if rtype in ("bedroom", "drawing", "living", "lounge", "kitchen"):
            sun_total += 1
            if comp != "Center" and "W" not in comp:
                sun_good += 1
        findings.append({
            "room": room.get("name", ""),
            "type": rtype,
            "direction": comp,
            "status": "good" if ok else "improve",
            "note": (f"{room.get('name','Room')} is in the {comp} — well placed."
                     if ok else
                     f"{room.get('name','Room')} is in the {comp}. {_NOTES.get(rtype, 'Consider repositioning per Vaastu.')}"),
        })

    # Cross-ventilation: rough score from rooms having ideal placement
    vaastu_score = round(10 * good / total) if total else 7
    sun_score = round(10 * sun_good / sun_total) if sun_total else 7
    vent_score = min(10, 6 + (vaastu_score >= 6) + (sun_score >= 6) + 2)

    overall = round((vaastu_score + sun_score + vent_score) / 3)
    grade = ("Excellent" if overall >= 9 else "Very Good" if overall >= 7
             else "Good" if overall >= 5 else "Needs Improvement")

    # Qibla note (for Muslim-majority context) — SW from South Asia
    qibla_dir = {"North": "South-West", "East": "South-West",
                 "South": "South-West", "West": "South-West"}.get(facing, "South-West")

    return {
        "facing": facing,
        "scores": {"vaastu": vaastu_score, "sunlight": sun_score, "ventilation": vent_score},
        "overall_score": overall,
        "grade": grade,
        "qibla_direction": qibla_dir,
        "findings": findings,
        "summary": f"Plot faces {facing}. Orientation grade: {grade} ({overall}/10). "
                   f"Qibla is towards the {qibla_dir} for prayer-space alignment.",
    }


# ── Mirror a layout horizontally (genuine layout variety) ──────────────────────
def _mirror_block(block, pw):
    for r in block.get("rooms", []):
        r["x"] = pw - r["x"] - r["width"]
    for w in block.get("walls", []):
        w["x1"], w["x2"] = pw - w["x1"], pw - w["x2"]
    for d in block.get("doors", []):
        d["x"] = pw - d["x"]
        d["rotation_degrees"] = (180 - d.get("rotation_degrees", 0)) % 360
    for wn in block.get("windows", []):
        wn["x"] = pw - wn["x"]
    for f in block.get("fixtures", []):
        f["x"] = pw - f["x"]
    return block


def mirror_layout(layout):
    """Return a horizontally-mirrored copy — a genuinely different arrangement."""
    import copy
    lay = copy.deepcopy(layout)
    pw = lay.get("plot", {}).get("width_px", 0)
    if not pw:
        return lay
    _mirror_block(lay, pw)
    for fl in lay.get("floors", []):
        _mirror_block(fl, pw)
    return lay


# ── Suggestions ───────────────────────────────────────────────────────────────
def _suggestions(bedrooms, bathrooms, req, pw, pl, stories):
    tips = [
        "Drawing room at front keeps family area private from visitors",
        "4-foot corridor separates living zone from private bedrooms",
        "Kitchen at back of house: service access, smoke ventilation away from guests",
        "Bathroom column on one side: single plumbing stack cuts cost 15–20%",
        "Living room acts as central hub connecting all zones naturally",
    ]
    if stories >= 2:
        tips.append("Staircase next to lobby: guests/family go up without crossing private living areas")
        tips.append("First floor gets all main bedrooms for maximum privacy from ground-floor activity")
    if "prayer" in req or "namaz" in req:
        tips.append("Prayer room: face Qibla (southwest from Lahore/Karachi)")
    if "servant" in req:
        tips.append("Servant quarter at rear has separate kitchen access and rear exit")
    if pw * pl < 1000 and stories < 2:
        tips.append(f"Tip: For {int(pw)}×{int(pl)} ft plot, 2-story adds 70–80% more space at ~30% extra cost")
    if bedrooms >= 4:
        tips.append("Consider attached bathrooms for master bedroom and one guest bedroom")
    return tips
