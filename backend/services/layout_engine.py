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
    front = ft(min(20, plot_length * 0.22)) if (plot_length >= 52 and not no_porch) else 0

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
        result["cost_estimate"] = cost_breakdown(result["covered_area_sqft"], region)
        result["orientation_analysis"] = analyze_orientation(result["rooms"], result["plot"], facing)
        return result
    else:
        gf = _gen_floor(pw, pl, x0, y0, iw, ih, bedrooms, bathrooms, "ground", 1, req, style, front=front)
        result = {k: v for k, v in gf.items() if not k.startswith("_")}
        result["suggestions"] = _suggestions(bedrooms, bathrooms, req, plot_width, plot_length, 1)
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

    # ── Zone heights ─────────────────────────────────────────────────────────
    beds_per_row = 2 if iw < ft(30) else 3
    bed_rows     = max(1, math.ceil(max(bedrooms,1) / beds_per_row))
    min_bed      = max(ft(10), bed_rows * ft(10))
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

        # Zone C — Corridor then bedrooms
        ypass  = yc
        ybed   = yc + corridor_h
        bed_zone = zc_h - corridor_h

        bath_col_w = max(ft(5), min(ft(8), int(iw * 0.26)))
        bed_area_w = iw - bath_col_w
        bath_x     = x0 + bed_area_w

        # Corridor / Passage
        r_corr = R("Corridor / Passage", x0, ypass, bed_area_w, corridor_h, "corridor")
        W(x0, ypass + corridor_h, x0 + bed_area_w, ypass + corridor_h, "interior")
        W(bath_x, yc, bath_x, yd, "interior")

        D(r_corr, x0 + bed_area_w//2, ypass)             # from living area
        D(r_corr, x0 + bed_area_w//2, ypass + corridor_h) # to bedrooms

        # Bedrooms on ground floor (guest room or 1 main bedroom)
        if bedrooms == 0:
            pass  # no bedroom on GF when 2-story with 1 bed (that goes to FF)
        else:
            _place_bedrooms(R, D, Win, Fix, W, x0, ybed, bed_area_w, bath_x, bath_col_w, bed_zone, bedrooms, bathrooms)

        # Zone D: Kitchen + Store
        W(x0, yd, x0+iw, yd, "interior")
        has_servant = any(w in req for w in ["servant","maid","quarters"])
        if has_servant and iw > ft(15):
            kitchen_w = int(iw * 0.65)
            W(x0 + kitchen_w, yd, x0 + kitchen_w, yd + zd_h, "interior")
            r_kit = R("Kitchen",         x0,             yd, kitchen_w, zd_h, "kitchen")
            r_srv = R("Servant Quarter", x0 + kitchen_w, yd, iw - kitchen_w, zd_h, "servant")
            D(r_srv, x0 + kitchen_w + 5, yd + 10)
            Win(r_srv, x0+iw-1, yd + 15, 40)
        elif iw > ft(18):
            kitchen_w = int(iw * 0.72)
            W(x0 + kitchen_w, yd, x0 + kitchen_w, yd + zd_h, "interior")
            r_kit = R("Kitchen",    x0,             yd, kitchen_w, zd_h, "kitchen")
            r_str = R("Store Room", x0 + kitchen_w, yd, iw - kitchen_w, zd_h, "store")
            D(r_str, x0 + kitchen_w + 5, yd + 10)
        else:
            kitchen_w = iw
            r_kit = R("Kitchen", x0, yd, iw, zd_h, "kitchen")

        D(r_kit, x0 + 20, yd + zd_h - INT_WALL)
        Win(r_kit, x0, yd + 15, 50)
        Win(r_kit, x0 + 40, yd + zd_h - 1, 40)
        Fix(r_kit, "kitchen_sink", x0 + 10, yd + 10)
        Fix(r_kit, "stove", x0 + kitchen_w - 35, yd + 10)

    # ── FIRST FLOOR ──────────────────────────────────────────────────────────
    elif floor_type == "first":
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

        bath_col_w = max(ft(5), min(ft(8), int(iw * 0.26)))
        bed_area_w = iw - bath_col_w
        bath_x     = x0 + bed_area_w

        r_corr = R("Corridor / Passage", x0, ypass, bed_area_w, corridor_h, "corridor")
        W(x0, ypass + corridor_h, x0 + bed_area_w, ypass + corridor_h, "interior")
        W(bath_x, yc, bath_x, yd, "interior")

        D(r_corr, x0 + bed_area_w//2, ypass)
        D(r_corr, x0 + bed_area_w//2, ypass + corridor_h)

        if bedrooms > 0:
            _place_bedrooms(R, D, Win, Fix, W, x0, ybed, bed_area_w, bath_x, bath_col_w, bed_zone, bedrooms, bathrooms)

        # Zone D: Prayer Room / Study / Store (optional)
        W(x0, yd, x0+iw, yd, "interior")
        has_prayer = any(w in req for w in ["prayer","namaz","mosque"])
        has_study  = any(w in req for w in ["study","office","library"])

        if has_prayer and iw > ft(14):
            pray_w = min(ft(12), int(iw * 0.45))
            W(x0 + pray_w, yd, x0 + pray_w, yd + zd_h, "interior")
            r_pray = R("Prayer Room", x0,           yd, pray_w,       zd_h, "prayer")
            r_sto2 = R("Store Room",  x0 + pray_w,  yd, iw - pray_w,  zd_h, "store")
            D(r_pray, x0 + 10, yd + 10)
            D(r_sto2, x0 + pray_w + 5, yd + 10)
        elif has_study and iw > ft(14):
            study_w = min(ft(12), int(iw * 0.45))
            W(x0 + study_w, yd, x0 + study_w, yd + zd_h, "interior")
            r_study = R("Study / Office", x0,           yd, study_w,       zd_h, "study")
            r_sto2  = R("Store Room",     x0 + study_w, yd, iw - study_w,  zd_h, "store")
            D(r_study, x0 + 10, yd + 10)
        else:
            # Shared bathroom at back
            bath2_w = max(ft(6), int(iw * 0.38))
            sto2_w  = iw - bath2_w
            W(x0 + bath2_w, yd, x0 + bath2_w, yd + zd_h, "interior")
            r_bth2 = R("Common Bathroom", x0,            yd, bath2_w, zd_h, "bathroom")
            r_sto2 = R("Store Room",      x0 + bath2_w,  yd, sto2_w,  zd_h, "store")
            D(r_bth2, x0 + 10, yd + 10)
            Fix(r_bth2, "toilet", x0 + 8, yd + 8)
            Fix(r_bth2, "basin",  x0 + 8, yd + 32)
            D(r_sto2, x0 + bath2_w + 5, yd + 10)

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
    }



# ── Bedroom placement helper ──────────────────────────────────────────────────
def _place_bedrooms(R, D, Win, Fix, W, x0, ybed, bed_area_w, bath_x, bath_col_w, bed_zone, bedrooms, bathrooms):
    """Place bedrooms (left area) and bathrooms (right column) in bedroom zone."""

    # Bathrooms — right column, stacked (cap each to 10ft max)
    bath_h_each  = min(ft(10), bed_zone // max(1, bathrooms))
    bath_h_total = bath_h_each * bathrooms
    for i in range(bathrooms):
        bh = bath_h_each
        by = ybed + i * bath_h_each
        bname = "Bathroom" if bathrooms==1 else ("Master Bathroom" if i==0 else f"Bathroom {i+1}")
        rb = R(bname, bath_x, by, bath_col_w, max(ft(5), bh), "bathroom")
        if i < bathrooms-1:
            W(bath_x, by+bh, bath_x+bath_col_w, by+bh, "interior")
        D(rb, bath_x+5, by + max(20, bh//3), rotation=90)
        Fix(rb, "toilet", bath_x+8, by+8)
        if bh >= ft(7): Fix(rb, "basin",  bath_x+8, by+32)
        if bh >= ft(9): Fix(rb, "shower", bath_x+8, by+55)
        Win(rb, bath_x+bath_col_w-1, by+15, 30)
    # Extra space in bathroom column → utility/laundry room
    extra_bath_col = bed_zone - bath_h_total
    if extra_bath_col >= ft(5):
        eby = ybed + bath_h_total
        W(bath_x, eby, bath_x+bath_col_w, eby, "interior")
        ru = R("Laundry / Utility", bath_x, eby, bath_col_w, extra_bath_col, "utility")
        D(ru, bath_x+5, eby+10)

    # Bedrooms — left area
    if bedrooms == 1:
        # If bed_zone is large, add dressing area below bedroom
        if bed_zone > ft(15):
            bh = int(bed_zone * 0.60)
            rb = R("Master Bedroom", x0, ybed, bed_area_w, bh, "bedroom")
            W(x0, ybed+bh, bath_x, ybed+bh, "interior")
            rd = R("Dressing Room", x0, ybed+bh, bed_area_w, bed_zone-bh, "lounge")
            D(rb, x0+15, ybed+bh-INT_WALL); D(rd, x0+15, ybed+bh+8)
            Win(rb, x0, ybed+20, 55); Win(rb, x0+30, ybed, 50)
            Win(rd, x0, ybed+bh+10, 45)
        else:
            rb = R("Master Bedroom", x0, ybed, bed_area_w, bed_zone, "bedroom")
            D(rb, x0+15, ybed+bed_zone-INT_WALL); Win(rb, x0, ybed+20, 55); Win(rb, x0+30, ybed, 50)

    elif bedrooms == 2:
        sh = int(bed_zone*0.55)
        rb1 = R("Master Bedroom", x0, ybed,    bed_area_w, sh,          "bedroom")
        rb2 = R("Bedroom 2",      x0, ybed+sh, bed_area_w, bed_zone-sh, "bedroom")
        W(x0, ybed+sh, bath_x, ybed+sh, "interior")
        D(rb1, x0+15, ybed+sh-INT_WALL); D(rb2, x0+15, ybed+sh+8)
        Win(rb1, x0, ybed+20, 55); Win(rb2, x0, ybed+sh+20, 55); Win(rb1, x0+30, ybed, 50)

    elif bedrooms == 3:
        cw1 = max(ft(10), int(bed_area_w*0.52)); cw2 = bed_area_w - cw1
        W(x0+cw1, ybed, x0+cw1, ybed+bed_zone, "interior")
        b2h = int(bed_zone*0.52)
        rb1 = R("Master Bedroom", x0,      ybed,     cw1, bed_zone,    "bedroom")
        rb2 = R("Bedroom 2",      x0+cw1,  ybed,     cw2, b2h,         "bedroom")
        rb3 = R("Bedroom 3",      x0+cw1,  ybed+b2h, cw2, bed_zone-b2h,"bedroom")
        W(x0+cw1, ybed+b2h, bath_x, ybed+b2h, "interior")
        D(rb1, x0+15, ybed+bed_zone-INT_WALL); D(rb2, x0+cw1+10, ybed+b2h-INT_WALL); D(rb3, x0+cw1+10, ybed+b2h+8)
        Win(rb1, x0, ybed+20, 55); Win(rb1, x0+20, ybed, 55); Win(rb2, x0+cw1+10, ybed, 45); Win(rb3, x0+cw1+10, ybed+bed_zone-1, 45)

    elif bedrooms == 4:
        cw1 = max(ft(10), int(bed_area_w*0.50)); cw2 = bed_area_w-cw1
        rh1 = int(bed_zone*0.52); rh2 = bed_zone-rh1
        W(x0+cw1, ybed, x0+cw1, ybed+bed_zone, "interior")
        W(x0, ybed+rh1, bath_x, ybed+rh1, "interior")
        rb1 = R("Master Bedroom", x0,     ybed,      cw1, rh1, "bedroom")
        rb2 = R("Bedroom 2",      x0+cw1, ybed,      cw2, rh1, "bedroom")
        rb3 = R("Bedroom 3",      x0,     ybed+rh1,  cw1, rh2, "bedroom")
        rb4 = R("Bedroom 4",      x0+cw1, ybed+rh1,  cw2, rh2, "bedroom")
        D(rb1, x0+15, ybed+rh1-INT_WALL); D(rb2, x0+cw1+10, ybed+rh1-INT_WALL)
        D(rb3, x0+15, ybed+rh1+8);        D(rb4, x0+cw1+10, ybed+rh1+8)
        Win(rb1, x0, ybed+20, 55); Win(rb2, x0+cw1+10, ybed, 50)
        Win(rb3, x0, ybed+rh1+20, 55); Win(rb4, x0+cw1+10, ybed+bed_zone-1, 50)

    else:
        cw1 = max(ft(10), int(bed_area_w*0.50)); cw2 = bed_area_w-cw1
        W(x0+cw1, ybed, x0+cw1, ybed+bed_zone, "interior")
        c1n = math.ceil(bedrooms/2); c2n = bedrooms-c1n
        bh1 = bed_zone//c1n; bh2 = bed_zone//max(1,c2n)
        for i in range(c1n):
            bh = bh1 if i<c1n-1 else bed_zone-bh1*(c1n-1)
            by = ybed+i*bh1
            nm = "Master Bedroom" if i==0 else f"Bedroom {i*2+1}"
            rb = R(nm, x0, by, cw1, bh, "bedroom")
            D(rb, x0+15, by+bh-INT_WALL); Win(rb, x0, by+15, 50)
            if i<c1n-1: W(x0, by+bh, x0+cw1, by+bh, "interior")
        for i in range(c2n):
            bh = bh2 if i<c2n-1 else bed_zone-bh2*(c2n-1)
            by = ybed+i*bh2
            rb = R(f"Bedroom {i*2+2}", x0+cw1, by, cw2, bh, "bedroom")
            D(rb, x0+cw1+10, by+bh-INT_WALL); Win(rb, x0+cw1+10, by, 45)
            if i<c2n-1: W(x0+cw1, by+bh, bath_x, by+bh, "interior")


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
