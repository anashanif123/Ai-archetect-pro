import ezdxf
import io
import math


def export_to_dxf(layout: dict, project_name: str = "AI Architect Pro Design") -> bytes:
    """Generate a professional DXF file from floor plan layout JSON."""
    doc = ezdxf.new("R2010")

    # ─── Create Layers ────────────────────────────────────
    doc.layers.new("WALLS", dxfattribs={"color": 7, "lineweight": 50})
    doc.layers.new("WALLS_INT", dxfattribs={"color": 8, "lineweight": 30})
    doc.layers.new("ROOMS", dxfattribs={"color": 3, "lineweight": 13})
    doc.layers.new("DOORS", dxfattribs={"color": 6, "lineweight": 18})
    doc.layers.new("WINDOWS", dxfattribs={"color": 4, "lineweight": 18})
    doc.layers.new("FIXTURES", dxfattribs={"color": 5, "lineweight": 13})
    doc.layers.new("TEXT", dxfattribs={"color": 2, "lineweight": 13})
    doc.layers.new("DIMENSIONS", dxfattribs={"color": 1, "lineweight": 13})
    doc.layers.new("TITLE_BLOCK", dxfattribs={"color": 7, "lineweight": 25})

    msp = doc.modelspace()
    scale = layout.get("scale", 10)
    s = 1.0 / scale  # px to feet

    plot = layout.get("plot", {})
    pw = plot.get("width_feet", 30)
    pl = plot.get("length_feet", 50)

    # ─── Draw Plot Boundary ───────────────────────────────
    msp.add_lwpolyline(
        [(0, 0), (pw, 0), (pw, -pl), (0, -pl), (0, 0)],
        dxfattribs={"layer": "WALLS", "lineweight": 70},
    )

    # ─── Draw Walls ───────────────────────────────────────
    for wall in layout.get("walls", []):
        layer = "WALLS" if wall.get("type") == "exterior" else "WALLS_INT"
        lw = 50 if wall.get("type") == "exterior" else 30
        msp.add_line(
            (wall["x1"] * s, -wall["y1"] * s),
            (wall["x2"] * s, -wall["y2"] * s),
            dxfattribs={"layer": layer, "lineweight": lw},
        )

    # ─── Draw Rooms (Labels + Area) ──────────────────────
    for room in layout.get("rooms", []):
        cx = (room["x"] + room["width"] / 2) * s
        cy = -(room["y"] + room["height"] / 2) * s
        area = room.get("area_sqft", 0)
        label = f"{room['name']}\n{area} sq ft"
        msp.add_text(
            room["name"],
            dxfattribs={
                "layer": "TEXT",
                "height": 0.8,
                "insert": (cx, cy + 0.5),
                "halign": 1,  # center
            },
        )
        msp.add_text(
            f"{area} sq ft",
            dxfattribs={
                "layer": "TEXT",
                "height": 0.5,
                "insert": (cx, cy - 0.5),
                "halign": 1,
            },
        )

    # ─── Draw Doors ───────────────────────────────────────
    for door in layout.get("doors", []):
        dx = door["x"] * s
        dy = -door["y"] * s
        dw = door.get("width_px", 36) * s
        rot = door.get("rotation_degrees", 0)
        # Door panel line
        angle_rad = math.radians(rot)
        end_x = dx + dw * math.cos(angle_rad)
        end_y = dy + dw * math.sin(angle_rad)
        msp.add_line(
            (dx, dy), (end_x, end_y),
            dxfattribs={"layer": "DOORS", "lineweight": 18},
        )
        # Swing arc
        if door.get("type") in ("single_swing", "double_swing", None):
            msp.add_arc(
                center=(dx, dy),
                radius=dw,
                start_angle=rot,
                end_angle=rot + 90,
                dxfattribs={"layer": "DOORS", "lineweight": 13},
            )

    # ─── Draw Windows ─────────────────────────────────────
    for win in layout.get("windows", []):
        wx = win["x"] * s
        wy = -win["y"] * s
        ww = win.get("width_px", 48) * s
        # Three parallel lines for window symbol
        for offset in [-0.15, 0, 0.15]:
            msp.add_line(
                (wx, wy + offset),
                (wx + ww, wy + offset),
                dxfattribs={"layer": "WINDOWS", "lineweight": 13},
            )

    # ─── Draw Fixtures ────────────────────────────────────
    for fix in layout.get("fixtures", []):
        fx = fix["x"] * s
        fy = -fix["y"] * s
        ftype = fix.get("type", "unknown")
        # Simple circle marker for fixtures
        msp.add_circle(
            center=(fx, fy),
            radius=0.5,
            dxfattribs={"layer": "FIXTURES"},
        )
        msp.add_text(
            ftype.replace("_", " ").title(),
            dxfattribs={
                "layer": "FIXTURES",
                "height": 0.35,
                "insert": (fx + 0.7, fy - 0.2),
            },
        )

    # ─── Title Block ──────────────────────────────────────
    tb_y = -(pl + 5)
    msp.add_line((0, tb_y), (pw, tb_y), dxfattribs={"layer": "TITLE_BLOCK"})
    msp.add_line((0, tb_y - 5), (pw, tb_y - 5), dxfattribs={"layer": "TITLE_BLOCK"})
    msp.add_line((0, tb_y), (0, tb_y - 5), dxfattribs={"layer": "TITLE_BLOCK"})
    msp.add_line((pw, tb_y), (pw, tb_y - 5), dxfattribs={"layer": "TITLE_BLOCK"})

    msp.add_text(
        project_name,
        dxfattribs={"layer": "TITLE_BLOCK", "height": 1.2, "insert": (1, tb_y - 2)},
    )
    msp.add_text(
        f"Plot: {pw}' x {pl}' | Scale: 1\" = {scale}'",
        dxfattribs={"layer": "TITLE_BLOCK", "height": 0.6, "insert": (1, tb_y - 3.5)},
    )
    msp.add_text(
        "Generated by AI Architect Pro",
        dxfattribs={"layer": "TITLE_BLOCK", "height": 0.5, "insert": (1, tb_y - 4.5)},
    )

    # ─── North Arrow ──────────────────────────────────────
    na_x = pw - 3
    na_y = -2
    msp.add_line((na_x, na_y), (na_x, na_y + 3), dxfattribs={"layer": "TITLE_BLOCK"})
    msp.add_line((na_x, na_y + 3), (na_x - 0.5, na_y + 2.5), dxfattribs={"layer": "TITLE_BLOCK"})
    msp.add_line((na_x, na_y + 3), (na_x + 0.5, na_y + 2.5), dxfattribs={"layer": "TITLE_BLOCK"})
    msp.add_text("N", dxfattribs={"layer": "TITLE_BLOCK", "height": 0.8, "insert": (na_x - 0.3, na_y + 3.3)})

    # ─── Write to bytes ───────────────────────────────────
    # ezdxf writes DXF as TEXT — use StringIO then encode to bytes.
    text_stream = io.StringIO()
    doc.write(text_stream)
    return text_stream.getvalue().encode("utf-8")
