"""Build the Escape the Theatre tracker workbook (Google Sheets compatible)."""
import sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import FormulaRule
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.chart import BarChart, Reference
from openpyxl.comments import Comment
from openpyxl.utils import get_column_letter as L

OUT = sys.argv[1]
TEST = len(sys.argv) > 2  # fill sample players for formula testing

ROOMS = [
    ("Costume Closet", [("Trick or Treating", 3), ("Jason", 1), ("Witch's Brew", 1)]),
    ("Spirit Parlour", [("Fight and Flight", 1), ("Booby Trap", 1), ("Haunted Mirror", 2)]),
    ("Candy Vault", [("Sugar Free Candy", 1), ("Déjà Boo", 2), ("Sweet or Sour", 1)]),
    ("Verzik's Throne Room", [("King Size Candy Bar", 2), ("I'm Behind You", 1), ("The Sixth Sense", 1)]),
]
TILES = [(room, t, g) for room, ts in ROOMS for t, g in ts]
PURPLES = ["Avernic defender hilt", "Ghrazi rapier", "Sanguinesti staff (uncharged)",
           "Justiciar faceguard", "Justiciar chestguard", "Justiciar legguards",
           "Scythe of vitur (uncharged)", "Lil' Zik"]
FIRST, LAST = 4, 53          # player rows on Progress
TOTAL = LAST + 1
DROPS = 300                   # drop log rows

F = "Arial"
font = lambda **k: Font(name=F, **k)
fill = lambda c: PatternFill("solid", start_color=c, end_color=c)
thin = Side(style="thin", color="776954")
box = Border(left=thin, right=thin, top=thin, bottom=thin)
center = Alignment(horizontal="center", vertical="center", wrap_text=True)
HEAD = fill("302B23"); HEADF = font(bold=True, color="FFE25C")
ROOMFILL = ["4A3B2A", "3A3550", "4A2F3A", "5A2430"]
INPUT = font(color="0000FF")

wb = Workbook()

# ---------------- Progress (the only tab to publish) ----------------
ws = wb.active
ws.title = "Progress"
ws.sheet_properties.tabColor = "FFBF4C"
c_tile = {i: 2 + i for i in range(12)}            # B..M
C_KC, C_SKIP, C_ESC = 14, (15, 16, 17), 18        # N, O-Q, R
C_KEYS, C_USED, C_ROOMS, C_FINAL, C_STATUS = 19, 20, 21, 22, 23  # S..W
headers = (["Player"] + [t for _, t, _ in TILES] + ["Event KC"]
           + [r + " skip" for r, _ in ROOMS[:3]] + ["Escaped at"]
           + ["Keys earned", "Keys used", "Rooms cleared", "Final tiles", "Status"])
for col, h in enumerate(headers, 1):
    c = ws.cell(3, col, h)
    c.font, c.fill, c.alignment, c.border = HEADF, HEAD, center, box
# Room band (row 1) and goal row (row 2)
ws.cell(1, 1, "Escape the Theatre").font = font(bold=True, size=14)
for r, (room, _) in enumerate(ROOMS):
    a = 2 + r * 3
    ws.merge_cells(start_row=1, start_column=a, end_row=1, end_column=a + 2)
    c = ws.cell(1, a, room)
    c.font, c.fill, c.alignment = font(bold=True, color="FFFFFF"), fill(ROOMFILL[r]), center
ws.merge_cells(start_row=1, start_column=C_KC, end_row=1, end_column=C_ESC)
c = ws.cell(1, C_KC, "Skeleton Keys and escape"); c.font, c.fill, c.alignment = font(bold=True, color="FFFFFF"), fill("2F4A3B"), center
ws.merge_cells(start_row=1, start_column=C_KEYS, end_row=1, end_column=C_STATUS)
c = ws.cell(1, C_KEYS, "Calculated — do not edit"); c.font, c.fill, c.alignment = font(italic=True, color="555555"), fill("EEEEEE"), center
ws.cell(2, 1, "Complete at").font = font(italic=True, color="666666")
for i, (_, t, g) in enumerate(TILES):
    c = ws.cell(2, c_tile[i], f"{g}/{g}")
    c.number_format, c.font, c.alignment = "@", font(italic=True, color="666666"), center
ws.cell(2, C_KC, "25 / 50 / 75").font = font(italic=True, color="666666")
ws.cell(2, C_KC).alignment = center
for col in C_SKIP:
    c = ws.cell(2, col, "one tile name"); c.font, c.alignment = font(italic=True, color="666666"), center
c = ws.cell(2, C_ESC, "yyyy-mm-dd hh:mm"); c.font, c.alignment = font(italic=True, color="666666"), center

def T(i, r):  # tile cell ref
    return f"{L(c_tile[i])}{r}"

def done(i, r):
    """Tile i finished on row r: its goal value, a Scythe for King Size, or a skip."""
    cell, goal = T(i, r), f"{L(c_tile[i])}$2"
    parts = [f"{cell}={goal}"]
    if i == 9:
        parts.append(f'UPPER({cell})="SCYTHE"')
    if i < 9:
        parts.append(f"${L(C_SKIP[i // 3])}{r}={L(c_tile[i])}$3")
    return "OR(" + ",".join(parts) + ")"

for r in range(FIRST, LAST + 1):
    A = f"$A{r}"
    rooms = "+".join(f"AND({','.join(done(i, r) for i in range(k*3, k*3+3))})*1" for k in range(3))
    finals = "+".join(f"{done(i, r)}*1" for i in range(9, 12))
    S, U, V, W = (f"{L(c)}{r}" for c in (C_KEYS, C_ROOMS, C_FINAL, C_STATUS))
    used = f"{L(C_USED)}{r}"
    ws.cell(r, C_KEYS, f'=IF({A}="","",MIN(3,INT(N(${L(C_KC)}{r})/25)))')
    ws.cell(r, C_USED, f'=IF({A}="","",COUNTA(${L(C_SKIP[0])}{r}:${L(C_SKIP[2])}{r}))')
    ws.cell(r, C_ROOMS, f'=IF({A}="","",{rooms})')
    ws.cell(r, C_FINAL, f'=IF({A}="","",IF({U}=3,{finals},0))')
    early = (f"SUMPRODUCT(({L(c_tile[9])}{r}:{L(c_tile[11])}{r}<>\"\")"
             f"*(LEFT({L(c_tile[9])}{r}:{L(c_tile[11])}{r},1)<>\"0\"))")
    ws.cell(r, C_STATUS,
            f'=IF({A}="","",'
            f'IF(COUNTIF($A${FIRST}:$A${LAST},{A})>1,"CHECK: duplicate name",'
            f'IF({used}>{S},"CHECK: keys used "&{used}&", earned "&{S},'
            f'IF(AND({U}<3,{early}>0),"CHECK: Throne Room tile before unlock",'
            f'IF({V}>=2,IF(${L(C_ESC)}{r}="","Escaped — enter time in {L(C_ESC)}","Escaped"),'
            f'IF({U}=3,"Throne Room "&{V}&"/2",{U}&"/3 fragments"))))))')
    for col in list(c_tile.values()) + list(C_SKIP):
        ws.cell(r, col).number_format = "@"
    ws.cell(r, C_ESC).number_format = "yyyy-mm-dd hh:mm"
    for col in range(1, C_STATUS + 1):
        c = ws.cell(r, col)
        c.border = box
        c.font = font() if col >= C_KEYS else INPUT
        if col > 1:
            c.alignment = Alignment(horizontal="center", vertical="center")
    if r % 2 == 0:
        for col in range(C_KEYS, C_STATUS + 1):
            ws.cell(r, col).fill = fill("F5F5F5")

# Totals row: the site stops reading at TOTAL.
rng = lambda col: f"{L(col)}${FIRST}:{L(col)}${LAST}"
ws.cell(TOTAL, 1, "TOTAL")
for i, (_, t, _) in enumerate(TILES):
    col = c_tile[i]
    # A tile counts once whether it was finished, skipped with a key, or both.
    f = f"=SUMPRODUCT(({rng(col)}={L(col)}$2)*1)"
    if i == 9:
        f += f'+COUNTIF({rng(col)},"Scythe")'
    if i < 9:
        f = (f"=SUMPRODUCT(((({rng(col)}={L(col)}$2)"
             f"+(${L(C_SKIP[i // 3])}${FIRST}:${L(C_SKIP[i // 3])}${LAST}={L(col)}$3))>0)*1)")
    ws.cell(TOTAL, col, f)
ws.cell(TOTAL, C_KC, f"=SUM({rng(C_KC)})")
for col in C_SKIP:
    ws.cell(TOTAL, col, f'=COUNTA({rng(col)})')
ws.cell(TOTAL, C_ESC, f"=COUNT({rng(C_ESC)})")
ws.cell(TOTAL, C_KEYS, f"=SUM({rng(C_KEYS)})")
ws.cell(TOTAL, C_USED, f"=SUM({rng(C_USED)})")
ws.cell(TOTAL, C_ROOMS, f"=SUM({rng(C_ROOMS)})")
ws.cell(TOTAL, C_FINAL, f"=SUM({rng(C_FINAL)})")
ws.cell(TOTAL, C_STATUS, f'=COUNTIF({rng(C_STATUS)},"CHECK*")&" to check"')
for col in range(1, C_STATUS + 1):
    c = ws.cell(TOTAL, col)
    c.font, c.fill, c.border, c.alignment = font(bold=True), fill("E7D7BA"), box, Alignment(horizontal="center")
ws.cell(TOTAL, 1).alignment = Alignment(horizontal="left")

# Dropdowns
for i, (_, t, g) in enumerate(TILES):
    opts = [f"{n}/{g}" for n in range(g + 1)] + (["Scythe"] if i == 9 else [])
    dv = DataValidation(type="list", formula1='"' + ",".join(opts) + '"', allow_blank=True,
                        showErrorMessage=True, errorTitle=t, error="Pick a value from the list.")
    dv.add(f"{L(c_tile[i])}{FIRST}:{L(c_tile[i])}{LAST}")
    ws.add_data_validation(dv)
for k, col in enumerate(C_SKIP):
    names = [t for t, _ in ROOMS[k][1]]
    dv = DataValidation(type="list", formula1='"' + ",".join(names) + '"', allow_blank=True,
                        showErrorMessage=True, errorTitle="Skeleton Key", error="Pick one tile from this room.")
    dv.add(f"{L(col)}{FIRST}:{L(col)}{LAST}")
    ws.add_data_validation(dv)
dv = DataValidation(type="whole", operator="greaterThanOrEqual", formula1="0", allow_blank=True,
                    showErrorMessage=True, error="Enter event clears as a whole number.")
dv.add(f"{L(C_KC)}{FIRST}:{L(C_KC)}{LAST}")
ws.add_data_validation(dv)

# Conditional formatting (first matching rule wins)
first_tile, last_tile = L(c_tile[0]), L(c_tile[11])
area = f"{first_tile}{FIRST}:{last_tile}{LAST}"
tl = f"{first_tile}{FIRST}"
skip_hit = (f"OR(AND(COLUMN({tl})<=4,$O{FIRST}={first_tile}$3),"
            f"AND(COLUMN({tl})>=5,COLUMN({tl})<=7,$P{FIRST}={first_tile}$3),"
            f"AND(COLUMN({tl})>=8,COLUMN({tl})<=10,$Q{FIRST}={first_tile}$3))")
rules = [
    (skip_hit, "C9B3F2", "3B2560"),
    (f'OR({tl}={first_tile}$2,UPPER({tl})="SCYTHE")', "B7E1C1", "1E5631"),
    (f'AND(COLUMN({tl})>=11,$U{FIRST}<>"",$U{FIRST}<3)', "D9D9D9", "808080"),
    (f'AND({tl}<>"",LEFT({tl},1)<>"0")', "FFE3A0", "7A5520"),
]
for formula, bg, fg in rules:
    ws.conditional_formatting.add(area, FormulaRule(formula=[formula], fill=fill(bg), font=Font(color=fg), stopIfTrue=True))
ws.conditional_formatting.add(f"W{FIRST}:W{LAST}", FormulaRule(formula=[f'LEFT(W{FIRST},5)="CHECK"'], fill=fill("F4B6B6"), font=Font(color="7A1010", bold=True)))
ws.conditional_formatting.add(f"W{FIRST}:W{LAST}", FormulaRule(formula=[f'LEFT(W{FIRST},7)="Escaped"'], fill=fill("B7E1C1"), font=Font(color="1E5631", bold=True)))
ws.conditional_formatting.add(f"U{FIRST}:U{LAST}", FormulaRule(formula=[f"U{FIRST}=3"], fill=fill("B7E1C1")))
ws.conditional_formatting.add(f"A{FIRST}:A{LAST}", FormulaRule(formula=[f'AND(A{FIRST}<>"",COUNTIF($A${FIRST}:$A${LAST},A{FIRST})>1)'], fill=fill("F4B6B6")))

ws.freeze_panes = "B4"
ws.column_dimensions["A"].width = 18
for col in range(2, C_STATUS + 1):
    ws.column_dimensions[L(col)].width = 12
ws.column_dimensions[L(C_ESC)].width = 17
ws.column_dimensions[L(C_STATUS)].width = 30
for col in C_SKIP:
    ws.column_dimensions[L(col)].width = 16
ws.row_dimensions[3].height = 32
ws.cell(3, C_ESC).comment = Comment("Host: enter the date and time the player finished their second final tile. The site ranks the escapes by this.", "Host")
ws.cell(3, C_KC).comment = Comment("Host: event clears. A Skeleton Key unlocks at 25, 50 and 75 KC.", "Host")

# ---------------- Signups ----------------
su = wb.create_sheet("Signups")
for col, h in enumerate(["Username", "Buy-in (M)", "Notes", "On Progress tab?"], 1):
    c = su.cell(1, col, h); c.font, c.fill, c.alignment, c.border = HEADF, HEAD, center, box
for r in range(2, 101):
    su.cell(r, 1).font = INPUT
    su.cell(r, 2).font = INPUT
    su.cell(r, 2).number_format = "0.0"
    su.cell(r, 3).font = INPUT
    su.cell(r, 4, f'=IF(A{r}="","",IF(COUNTIF(Progress!$A${FIRST}:$A${LAST},A{r})>0,"Yes","Add to Progress"))')
su.conditional_formatting.add("D2:D100", FormulaRule(formula=['D2="Add to Progress"'], fill=fill("F4B6B6")))
su.column_dimensions["A"].width = 20; su.column_dimensions["B"].width = 12
su.column_dimensions["C"].width = 36; su.column_dimensions["D"].width = 18
su.freeze_panes = "A2"

# ---------------- Drops ----------------
dr = wb.create_sheet("Drops")
for col, h in enumerate(["Date", "Recipient", "Item", "Team size", "Raiders present", "Tiles credited / notes"], 1):
    c = dr.cell(1, col, h); c.font, c.fill, c.alignment, c.border = HEADF, HEAD, center, box
for r in range(2, DROPS + 2):
    for col in range(1, 7):
        dr.cell(r, col).font = INPUT
    dr.cell(r, 1).number_format = "yyyy-mm-dd"
dr_dv = DataValidation(type="list", formula1=f"Stats!$A$25:$A${24 + len(PURPLES)}", allow_blank=True,
                       showErrorMessage=True, error="Pick an item from the list.")
dr_dv.add(f"C2:C{DROPS + 1}")
dr.add_data_validation(dr_dv)
dvs = DataValidation(type="whole", operator="between", formula1="1", formula2="5", allow_blank=True)
dvs.add(f"D2:D{DROPS + 1}")
dr.add_data_validation(dvs)
for col, w in zip("ABCDEF", (12, 18, 28, 10, 40, 44)):
    dr.column_dimensions[col].width = w
dr.freeze_panes = "A2"

# ---------------- Stats ----------------
st = wb.create_sheet("Stats")
P = "Progress!"
st["A1"] = "Escape the Theatre — event stats"; st["A1"].font = font(bold=True, size=14)
summary = [
    ("Participants", f'=COUNTA({P}$A${FIRST}:$A${LAST})', "0"),
    ("Buy-in pot (M)", "=SUM(Signups!$B$2:$B$100)", "0.0"),
    ("Event KC (all players)", f"={P}{L(C_KC)}{TOTAL}", "#,##0"),
    ("Purples logged", f'=COUNTA(Drops!$C$2:$C${DROPS + 1})', "0"),
]
for k, (label, f, fmt) in enumerate(summary):
    st.cell(3 + k, 1, label).font = font(bold=True)
    c = st.cell(3 + k, 2, f); c.number_format, c.font = fmt, font()

# Milestones
st["D2"] = "Milestone"; st["E2"] = "Players"
for c in (st["D2"], st["E2"]):
    c.font, c.fill, c.alignment = HEADF, HEAD, center
ms = [("1+ fragment", ">=1"), ("2+ fragments", ">=2"), ("Throne Room unlocked", "=3")]
for k, (label, crit) in enumerate(ms):
    st.cell(3 + k, 4, label)
    st.cell(3 + k, 5, f'=COUNTIF({P}$U${FIRST}:$U${LAST},"{crit}")')
st.cell(6, 4, "Escaped")
st.cell(6, 5, f'=COUNTIF({P}$W${FIRST}:$W${LAST},"Escaped*")')
for r in range(3, 7):
    st.cell(r, 4).font = font(); st.cell(r, 5).font = font()

# Podium
st["G2"] = "Escape order"; st["H2"] = "Player"; st["I2"] = "Escaped at"
for c in (st["G2"], st["H2"], st["I2"]):
    c.font, c.fill, c.alignment = HEADF, HEAD, center
esc_rng = f"{P}${L(C_ESC)}${FIRST}:${L(C_ESC)}${LAST}"
for k in range(3):
    r = 3 + k
    st.cell(r, 7, ["1st", "2nd", "3rd"][k]).font = font(bold=True)
    st.cell(r, 9, f'=IF(COUNT({esc_rng})>={k + 1},SMALL({esc_rng},{k + 1}),"")').number_format = "yyyy-mm-dd hh:mm"
    st.cell(r, 8, f'=IF(I{r}="","—",INDEX({P}$A${FIRST}:$A${LAST},MATCH(I{r},{esc_rng},0)))')
    st.cell(r, 8).font = font(); st.cell(r, 9).font = font()

# Tile table
st["A9"] = "Room"; st["B9"] = "Tile"; st["C9"] = "Started"; st["D9"] = "Completed"; st["E9"] = "% of players"
for col in range(1, 6):
    c = st.cell(9, col); c.font, c.fill, c.alignment = HEADF, HEAD, center
for i, (room, t, g) in enumerate(TILES):
    r = 10 + i
    col = L(c_tile[i])
    st.cell(r, 1, room); st.cell(r, 2, t)
    started = (f'=SUMPRODUCT(({P}$A${FIRST}:$A${LAST}<>"")*({P}{col}${FIRST}:{col}${LAST}<>"")'
               f'*(LEFT({P}{col}${FIRST}:{col}${LAST},1)<>"0"))')
    if i < 9:
        tile = f"{P}{col}${FIRST}:{col}${LAST}"
        skip = f"{P}${L(C_SKIP[i // 3])}${FIRST}:${L(C_SKIP[i // 3])}${LAST}"
        started = (f'=SUMPRODUCT(({P}$A${FIRST}:$A${LAST}<>"")*(((({tile}<>"")*(LEFT({tile},1)<>"0"))'
                   f"+({skip}=$B{r}))>0))")
    st.cell(r, 3, started)
    st.cell(r, 4, f"={P}{col}{TOTAL}")
    st.cell(r, 5, f"=IF($B$3=0,0,D{r}/$B$3)").number_format = "0%"
    for c in range(1, 6):
        st.cell(r, c).font = font()

# Purples table
st["A24"] = "Purple"; st["B24"] = "Logged"; st["C24"] = "GE price (M)"; st["D24"] = "Value (M)"
for col in range(1, 5):
    c = st.cell(24, col); c.font, c.fill, c.alignment = HEADF, HEAD, center
for k, item in enumerate(PURPLES):
    r = 25 + k
    st.cell(r, 1, item).font = font()
    st.cell(r, 2, f'=COUNTIF(Drops!$C$2:$C${DROPS + 1},A{r})').font = font()
    c = st.cell(r, 3); c.font, c.fill, c.number_format = INPUT, fill("FFFF00"), "#,##0.0"
    st.cell(r, 4, f"=B{r}*N(C{r})").number_format = "#,##0.0"
    st.cell(r, 4).font = font()
tr = 25 + len(PURPLES)
st.cell(tr, 1, "Total").font = font(bold=True)
st.cell(tr, 2, f"=SUM(B25:B{tr - 1})").font = font(bold=True)
st.cell(tr, 4, f"=SUM(D25:D{tr - 1})").font = font(bold=True)
st.cell(tr, 4).number_format = "#,##0.0"
st["C24"].comment = Comment("Host: type each item's current Grand Exchange price in millions. The yellow cells are the only inputs on this tab.", "Host")
for col, w in zip("ABCDEFGHI", (26, 22, 12, 12, 22, 10, 13, 18, 17)):
    st.column_dimensions[col].width = w

def bar(title, cats, data, anchor, ytitle, horizontal=True, w=18, h=9):
    ch = BarChart()
    ch.type = "bar" if horizontal else "col"
    ch.title = title
    ch.y_axis.title = ytitle
    ch.add_data(data, titles_from_data=True)
    ch.set_categories(cats)
    ch.width, ch.height = w, h
    ch.roundedCorners = False
    ch.x_axis.delete = False
    ch.y_axis.delete = False
    if ch.legend is not None:
        ch.legend.overlay = False
        ch.legend.position = "b"
    st.add_chart(ch, anchor)
    return ch

bar("Tiles started and completed", Reference(st, min_col=2, min_row=10, max_row=21),
    Reference(st, min_col=3, max_col=4, min_row=9, max_row=21), "K2", "Players", w=20, h=12)
c2 = bar("Player milestones", Reference(st, min_col=4, min_row=3, max_row=6),
         Reference(st, min_col=5, min_row=2, max_row=6), "K27", "Players", horizontal=False, w=14, h=8)
c2.legend = None
c3 = bar("Purples logged", Reference(st, min_col=1, min_row=25, max_row=24 + len(PURPLES)),
         Reference(st, min_col=2, min_row=24, max_row=24 + len(PURPLES)), "T27", "Drops", w=16, h=8)
c3.legend = None

# ---------------- Host guide ----------------
g = wb.create_sheet("Host guide", 0)
lines = [
    ("Escape the Theatre — host guide", True),
    ("", False),
    ("Progress (publish this tab only)", True),
    ("• One row per player in column A, starting at row 4. Names must be unique and match RuneScape names.", False),
    ("• Pick tile values from each cell's dropdown. A blank cell counts as 0. Green = complete, amber = started, purple = finished with a Skeleton Key, grey = Throne Room still locked.", False),
    ("• King Size Candy Bar: use 1/2 and 2/2 for personal purples, or pick Scythe when the player witnessed one.", False),
    ("• Event KC: event clears. Keys unlock at 25, 50 and 75 KC. To spend one, pick the tile in that room's skip column (one per room).", False),
    ("• Escaped at: when a player finishes their second final tile, enter the date and time (yyyy-mm-dd hh:mm). The site and the Stats podium rank escapes by it.", False),
    ("• Columns S–W are calculated. Fix any red CHECK in Status: the website ignores the whole sheet update while one of those problems is in it.", False),
    ("• Keep the TOTAL row directly below the last player row. The website stops reading there.", False),
    ("• Don't rename the column headers in row 3; the website finds columns by those names.", False),
    ("", False),
    ("Publishing", True),
    ("• File → Share → Publish to web → choose the Progress tab (not Entire document) → Web page → Publish.", False),
    ("• Copy the link (it contains /pubhtml and gid=) into js/config.js in the website repo. Anything on the Progress tab is public.", False),
    ("• Google can take a few minutes to republish edits. The site checks every minute.", False),
    ("", False),
    ("Other tabs (private)", True),
    ("• Signups: usernames and buy-ins. 'On Progress tab?' flags anyone missing from Progress.", False),
    ("• Drops: one row per purple seen in an event raid. Use it to settle 'one purple, one tile' questions.", False),
    ("• Stats: totals, the escape podium and charts. Only the yellow GE price cells are inputs.", False),
    ("", False),
    ("Blue text marks the cells you type in.", False),
]
for k, (text, bold) in enumerate(lines, 1):
    c = g.cell(k, 1, text)
    c.font = font(bold=bold, size=14 if k == 1 else 11)
    c.alignment = Alignment(wrap_text=True, vertical="top")
g.column_dimensions["A"].width = 120

# ---------------- Optional test data ----------------
if TEST:
    sample = [
        # name, 12 tiles, KC, skips(3), escaped
        ["Astroferrous", "3/3", "0/1", "1/1", "1/1", "1/1", "1/2", "1/1", "1/2", "0/1", "", "", "", 36, "", "", "", None],
        ["soft plum", "3/3", "1/1", "1/1", "1/1", "1/1", "2/2", "1/1", "2/2", "0/1", "1/2", "0/1", "1/1", 68, "", "", "Sweet or Sour", None],
        ["im ass", "0/3", "", "", "", "", "", "", "", "", "", "", "", 0, "", "", "", None],
        ["iHydroxityv2", "3/3", "1/1", "1/1", "1/1", "1/1", "0/2", "1/1", "1/2", "1/1", "Scythe", "0/1", "1/1", 75, "Jason", "Haunted Mirror", "Déjà Boo", "2026-12-14 21:30"],
        ["Cheater", "1/3", "1/1", "0/1", "", "", "", "", "", "", "1/2", "", "", 10, "Witch's Brew", "", "", None],
    ]
    from datetime import datetime
    for k, row in enumerate(sample):
        r = FIRST + k
        for col, v in enumerate(row[:17], 1):
            if v != "":
                ws.cell(r, col, v)
        if row[17]:
            ws.cell(r, C_ESC, datetime.strptime(row[17], "%Y-%m-%d %H:%M"))
    su["A2"], su["B2"] = "Astroferrous", 2.5
    su["A3"], su["B3"] = "newbie", 2.5
    dr["A2"], dr["B2"], dr["C2"] = datetime(2026, 12, 12), "soft plum", "Ghrazi rapier"
    dr["A3"], dr["B3"], dr["C3"] = datetime(2026, 12, 13), "iHydroxityv2", "Scythe of vitur (uncharged)"

wb.save(OUT)
print("saved", OUT)
