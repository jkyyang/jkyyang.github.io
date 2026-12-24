"""Draws every frame, sign, icon and piece of scenery of the station game. Nothing is copied from another game.
One pixel here is one art pixel; the page shows it at 2 or more whole CSS pixels. Frames are saved four times larger, so that no browser blurs a border-image.
Run: python3 scripts/draw_game_ui.py  ->  public/art/game/*.png. A file ending in -n is the night version. src/lib/load.ts lists the files the game loads."""
from PIL import Image
import math, os, random
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "art", "game")
os.makedirs(OUT, exist_ok=True)
P = dict(k="#0e1a30",
    a="#d79a62", b="#a9653d", c="#84482f", d="#5f3128", e="#3f2024",                 # timber
    i="#aab6c6", j="#6c7a90", J="#434f66",                                           # iron
    w="#ffffff", W="#e6edf6", g="#c3ccd8", s="#8b97a8", S="#8b97a8", D="#4a5568",                 # white to grey
    r="#d5342e", R="#9c1f24", o="#f0852d", O="#c25e16", y="#f7c948", Y="#d99a1c", p="#f2a7a7",
    u="#2f74dd", U="#1d3f86", q="#7cc7ef", n="#8a4d2b", N="#57301f", t="#d9a066", T="#f0cda0",
    m="#3f9a5c", M="#256b41", v="#7a4bb5",
    G="#2b7a52", H="#48a273", F="#1c5539", B="#0f5bd0", C="#4a8ff0", V="#0a3f94")    # the site's green and blue
WOOD_NIGHT, PAINT_NIGHT = (.55, .6, .74), (.86, .9, .96)

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) + (255,)
def new(w, h, f=None): return Image.new("RGBA", (w, h), rgb(P[f]) if f else (0, 0, 0, 0))
def R(im, x, y, w, h, c): im.paste(rgb(P[c]) if c else (0, 0, 0, 0), (x, y, x+w, y+h))
def ring(im, i, c):
    w, h = im.size
    R(im, i, i, w-2*i, 1, c); R(im, i, h-1-i, w-2*i, 1, c); R(im, i, i, 1, h-2*i, c); R(im, w-1-i, i, 1, h-2*i, c)
def corners(im, i, c):
    w, h = im.size
    for x, y in ((i, i), (w-1-i, i), (i, h-1-i), (w-1-i, h-1-i)): R(im, x, y, 1, 1, c)
def night(im, k):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]; px[x, y] = (int(r*k[0]), int(g*k[1]), int(b*k[2]), a)
    return im
def save(im, name, up=1): im.resize((im.width*up, im.height*up), 0).save(f"{OUT}/{name}.png", optimize=True)
def both(im, name, k=WOOD_NIGHT, up=4): save(im, name, up); save(night(im, k), name+"-n", up)

# ---- The timber around the first and last board: 32 by 32, slices of 6.
def frame():
    im = new(32, 32)
    for i, c in enumerate("kbbcdk"): ring(im, i, c)
    R(im, 1, 1, 30, 1, "a"); R(im, 1, 26, 30, 1, "a"); R(im, 1, 29, 30, 1, "c"); R(im, 1, 30, 30, 1, "d")
    for x, l, y in ((9, 6, 3), (18, 5, 2)): R(im, x, y, l, 1, "c"); R(im, x+3, 29-y+1, l, 1, "c")
    for y, l, x in ((9, 6, 3), (18, 5, 2)): R(im, x, y, 1, l, "c"); R(im, 30-x, y+3, 1, l, "c")
    R(im, 6, 6, 20, 20, None); corners(im, 0, None)
    return im
both(frame(), "frame")

# ---- An order's board on the map, slices of 4: timber, or white paper for the chosen one.
def sign():
    im = new(24, 16, "c"); ring(im, 0, "k"); ring(im, 1, "b")
    R(im, 1, 1, 22, 1, "a"); R(im, 1, 14, 22, 1, "d"); R(im, 22, 2, 1, 13, "d")
    corners(im, 0, None); corners(im, 1, "k"); R(im, 8, 5, 5, 1, "d"); R(im, 12, 10, 6, 1, "d")
    return im
def paper():
    im = new(16, 16, "w"); ring(im, 0, "k"); R(im, 1, 13, 14, 2, "g"); corners(im, 0, None); corners(im, 1, "k")
    return im
both(sign(), "sign"); both(paper(), "paper", (.84, .89, .96))
def post():
    im = new(6, 10); R(im, 0, 0, 6, 10, "k"); R(im, 1, 0, 4, 9, "c"); R(im, 1, 0, 1, 9, "b"); R(im, 4, 0, 1, 9, "d"); R(im, 1, 0, 4, 1, "e")
    return im
both(post(), "post")

# ---- Buttons, slices of 4 and 5 at the foot, with a lip. "-in" is pressed.
def button(l, m, d, pressed=False):
    im = new(16, 18); R(im, 1, 0, 14, 18, "k"); R(im, 0, 1, 16, 16, "k")
    if pressed:
        R(im, 1, 3, 14, 14, m); R(im, 1, 3, 14, 1, d); R(im, 0, 0, 16, 2, None); R(im, 1, 2, 14, 1, "k"); R(im, 0, 2, 1, 1, None); R(im, 15, 2, 1, 1, None)
    else:
        R(im, 1, 1, 14, 16, m); R(im, 1, 1, 14, 1, l); R(im, 1, 1, 1, 13, l); R(im, 1, 14, 14, 3, d)
    return im
for n, c in (("green", "HGF"), ("wood", "abd")): both(button(*c), n, PAINT_NIGHT); both(button(*c, True), n+"-in", PAINT_NIGHT)
both(button(*"WgS"), "grey", (.42, .48, .62))

# ---- A white enamel plate for writing in, slices of 3, and a key cap with its number, 11 by 11.
def plate():
    im = new(14, 14, "w"); ring(im, 0, "k"); R(im, 1, 1, 12, 1, "s"); R(im, 1, 2, 12, 1, "g"); corners(im, 0, None); corners(im, 1, "k")
    return im
both(plate(), "plate", (.84, .89, .96))
def cap():
    im = new(12, 12, "W"); ring(im, 0, "s"); R(im, 1, 9, 10, 2, "g"); corners(im, 0, None)
    return im
both(cap(), "cap", (.42, .48, .62))

# ---- White corners around the vehicle whose way is on the map: slices of 8.
def pick():
    im = new(24, 24)
    for x, y, dx, dy in ((0, 0, 1, 1), (23, 0, -1, 1), (0, 23, 1, -1), (23, 23, -1, -1)):
        def put(a, b, c): im.putpixel((x+dx*a, y+dy*b), rgb(P[c]))
        for a in range(8):
            for b in range(4): put(a, b, "k"); put(b, a, "k")
        for a in range(1, 7):
            for b in (1, 2): put(a, b, "w"); put(b, a, "w")
        for a in range(4, 8):
            for b in range(4, 8): im.putpixel((x+dx*a, y+dy*b), (0, 0, 0, 0))
    return im
save(pick(), "pick", 4)

# ---- The station: slate roof with a gutter, 48 by 26, and a timber post, 5 by 32.
SLATE = ["#2b3a5c", "#394c74", "#4a608c", "#6880ad"]
def roof():
    im = Image.new("RGBA", (48, 26), rgb(SLATE[1])); rnd = random.Random(5)
    def B(x, y, w, h, c):
        for a in range(w):
            for b in range(h): im.putpixel(((x+a) % 48, y+b), rgb(c))
    for row in range(4):
        y = 4+row*5
        for k in range(6):
            x = k*8+(4 if row % 2 else 0); c = rnd.choice([SLATE[1], SLATE[1], SLATE[2]])
            B(x, y, 8, 5, c); B(x, y, 1, 4, SLATE[0]); B(x+1, y, 7, 1, SLATE[3] if c == SLATE[2] else SLATE[2])
        B(0, y+4, 48, 1, SLATE[0])
    B(0, 0, 48, 4, P["k"]); B(0, 1, 48, 2, SLATE[3]); B(0, 2, 48, 1, SLATE[2])
    for x in (15, 31, 47): B(x, 1, 1, 2, P["k"])
    B(0, 23, 48, 3, P["k"]); B(0, 24, 48, 1, P["b"])
    return im
both(roof(), "roof", (.52, .56, .72), 1)
def pillar():
    im = new(5, 32, "b"); R(im, 0, 0, 1, 32, "k"); R(im, 4, 0, 1, 32, "k"); R(im, 1, 0, 1, 32, "a"); R(im, 3, 0, 1, 32, "d")
    for y, l in ((3, 5), (14, 3), (21, 7)): R(im, 2, y, 1, l, "c")
    return im
both(pillar(), "pillar", up=1)

# ---- Scenery. `c` darkens a colour at night, `lit` has a colour of its own then.
class Scene:
    def __init__(s, w, h, dark, sky=False, far=0.0):
        s.dark, s.far = dark, far
        s.sky = "#16285a" if dark else "#8fcbf2"
        s.im = Image.new("RGBA", (w, h), rgb(s.sky) if sky else (0, 0, 0, 0))
    def c(s, h, haze=None):
        v = [int(h[i:i+2], 16) for i in (1, 3, 5)]
        if s.dark: v = [v[0]*.40+4, v[1]*.47+6, v[2]*.68+16]
        k = s.far if haze is None else haze; sky = [int(s.sky[i:i+2], 16) for i in (1, 3, 5)]
        return tuple(round(a+(b-a)*k) for a, b in zip(v, sky)) + (255,)
    def box(s, x, y, w, h, colour, haze=None):
        s.fill(x, y, w, h, s.c(colour, haze))
    def lit(s, x, y, w, h, day, night):
        s.fill(x, y, w, h, rgb(night) if s.dark else s.c(day))
    def fill(s, x, y, w, h, v):
        for b in range(max(0, y), min(s.im.height, y+h)):
            for a in range(x, x+w):
                if 0 <= a < s.im.width: s.im.putpixel((a, b), v)
    def rows(s, x, y, rows, pal):
        for j, r in enumerate(rows):
            for i, l in enumerate(r):
                if l in pal: s.box(x+i, y+j, 1, 1, pal[l])
INK = P["k"]
def cloud(s, x, y, k=1):
    a, b = ("#2c4680", "#22386d") if s.dark else ("#ffffff", "#d3e9fa")
    s.fill(x+4*k, y, 7*k, 2, rgb(a)); s.fill(x+2, y+2, 14*k, 2, rgb(a)); s.fill(x, y+4, 18*k, 1, rgb(b))
def stars(s, n, h, seed):
    rnd = random.Random(seed)
    for _ in range(n): s.fill(rnd.randrange(s.im.width), rnd.randrange(h), 1, 1, rgb("#ffffff" if rnd.random() < .5 else "#8fa6dc"))
def hills(s, base, high, colour, seed, low=False):
    W = s.im.width
    for x in range(W):
        t = 2*math.pi*x/W*(W//140); v = math.sin(t+seed)*.5+math.sin(2*t+1+seed)*.3+math.sin(5*t)*.1
        h = round(high*(.62+v*.42)); s.box(x, base-h, 1, h, colour)
def firs(s, base, seed, every=15, haze=None):
    rnd = random.Random(seed)
    for x in range(3, s.im.width-3, every):
        x += rnd.randrange(every-5); t = rnd.randrange(7, 13)
        for k in range(t):
            w = 1+2*((k % 4+k//2)*5//12); s.box(x-w//2, base-t+k, w, 1, "#23663f" if k % 4 == 3 else "#2f7d4a", haze)
def tree(s, x, y):
    s.box(x+7, y-6, 3, 6, "#6e4129")
    s.rows(x+1, y-15, ["....bbbbbb....", "..bbaaabbbbb..", ".baaaabbbbbbb.", ".baabbbbabbbc.", "baabbbbaabbbbc", "bbbbbbbbbbbbcc", "bbabbbbbbabbcc", ".bbbbabbbbbcc.", "..bbbbbbbccc..", "....ccccc....."], dict(a="#6cbf5a", b="#3f9450", c="#2a6e40"))
def station(s, x, y, W=118):
    """A brick station with a clock. (x, y) is its foot at the left."""
    wall, mort, trim, roof_, hi = "#b9604a", "#a35240", "#e6e2dc", "#3f5688", "#5a74ab"
    s.box(x, y-20, W, 20, INK); s.box(x+1, y-20, W-2, 20, wall)
    for r in range(0, 20, 3):
        for i in range((r % 2)*4, W-6, 9): s.box(x+1+i, y-20+r, 4, 1, mort)
    for k in range(8): s.box(x-3+k, y-20-k, W+6-2*k, 1, INK if k in (0, 7) else hi if k == 3 else roof_)
    m = x+W//2-12
    for i in range(6, W-12, 14):
        if m-9 < x+i < m+24: continue
        s.box(x+i, y-17, 8, 11, trim); s.lit(x+i+1, y-16, 6, 9, "#7fb4dc", "#ffd978"); s.box(x+i+4, y-16, 1, 9, trim); s.box(x+i+1, y-12, 6, 1, trim)
    s.box(m, y-22, 24, 22, INK); s.box(m+1, y-22, 22, 22, wall)
    for k in range(9): s.box(m+10-int(k*1.35), y-31+k, 4+2*int(k*1.35), 1, INK)
    for k in range(1, 8): s.box(m+11-int(k*1.35), y-31+k, 2+2*int(k*1.35), 1, hi if k < 3 else roof_)
    s.box(m+7, y-25, 10, 10, INK); s.box(m+6, y-24, 12, 8, INK); s.lit(m+8, y-24, 8, 8, "#ffffff", "#fff0b0"); s.lit(m+7, y-23, 10, 6, "#ffffff", "#fff0b0")
    s.fill(m+11, y-23, 1, 4, rgb(INK)); s.fill(m+11, y-20, 4, 1, rgb(INK))
    s.box(m+6, y-12, 12, 12, trim); s.box(m+7, y-11, 10, 11, "#6e3a28"); s.lit(m+8, y-10, 3, 5, "#7fb4dc", "#ffd978"); s.lit(m+13, y-10, 3, 5, "#7fb4dc", "#ffd978")
def terminal(s, x, y, W, h=20):
    s.box(x, y-h, W, h, INK); s.box(x+1, y-h+1, W-2, 3, "#f1f5fa"); s.box(x+1, y-h+4, W-2, 1, "#9fb0c8"); s.lit(x+1, y-h+5, W-2, h-8, "#7fb9de", "#ffd372"); s.box(x+1, y-3, W-2, 3, "#c3cddb")
    for i in range(1, W-1, 7): s.box(x+i, y-h+5, 1, h-8, "#e8eff7")
    s.box(x+1, y-h//2+1, W-2, 1, "#e8eff7")
def tower(s, x, y, h=34):
    s.box(x+7, y-h+12, 9, h-12, INK); s.box(x+8, y-h+12, 7, h-12, "#e6edf5"); s.box(x+13, y-h+12, 2, h-12, "#b3c0d2")
    for k in range(5, h-14, 6): s.lit(x+9, y-k, 2, 3, "#5b8fc0", "#ffd372")
    s.box(x+1, y-h+11, 21, 3, INK); s.box(x+2, y-h+12, 19, 1, "#f1f5fa"); s.box(x, y-h+4, 23, 7, INK); s.lit(x+1, y-h+5, 21, 5, "#69aede", "#ffe08a")
    for i in range(5, 22, 5): s.box(x+i, y-h+5, 1, 5, "#f1f5fa")
    s.box(x+2, y-h+2, 19, 2, INK); s.box(x+3, y-h+3, 17, 1, "#d5342e"); s.box(x+11, y-h-1, 1, 3, INK); s.lit(x+11, y-h-2, 1, 1, "#d5342e", "#ff5a4d")
def tank(s, x, y):
    """A water tower for steam engines, 24 wide, 27 high."""
    for a in (3, 11, 19): s.box(x+a, y-12, 2, 12, INK)
    for k in range(0, 9, 4): s.box(x+4, y-3-k, 16, 1, "#5f3128")
    s.box(x, y-23, 24, 12, INK); s.box(x+1, y-22, 22, 10, "#a9653d")
    for a in range(4, 23, 4): s.box(x+a, y-22, 1, 10, "#84482f")
    s.box(x+1, y-19, 22, 1, "#6c7a90"); s.box(x+1, y-14, 22, 1, "#6c7a90")
    for k in range(4): s.box(x-1+k*3, y-23-k, 26-6*k, 1, INK if k in (0, 3) else "#3f5688")
def lamp(s, x, y, h=19):
    s.box(x+2, y-h, 1, h, INK); s.box(x+1, y-1, 3, 1, INK); s.box(x, y-h-1, 5, 1, INK); s.lit(x+1, y-h, 3, 3, "#fff3c4", "#ffe38a"); s.box(x+1, y-h+3, 3, 1, INK)
def signal(s, x, y):
    s.box(x+3, y-26, 1, 26, INK); s.box(x, y-28, 7, 13, INK); s.lit(x+2, y-26, 3, 3, "#5c2a2a", "#5c2a2a"); s.fill(x+2, y-20, 3, 3, rgb("#4fe08a"))
def shelter(s, x, y):
    s.box(x+4, y-14, 2, 14, INK); s.box(x+44, y-14, 2, 14, INK); s.lit(x+7, y-12, 36, 9, "#b9dcf2", "#ffe5a0"); s.box(x+6, y-12, 1, 12, "#6c7a90"); s.box(x+24, y-12, 1, 9, "#6c7a90"); s.box(x+43, y-12, 1, 12, "#6c7a90"); s.box(x+10, y-5, 30, 1, "#84482f")
    s.box(x, y-17, 50, 4, INK); s.box(x+1, y-16, 48, 2, "#3f5688"); s.box(x+1, y-16, 48, 1, "#5a74ab")
def rails(s, base):
    """Rails whose top is at `base`, with a platform behind them."""
    W = s.im.width; h = s.im.height
    s.box(0, base-9, W, 6, "#b9bdc6", 0); s.box(0, base-9, W, 1, "#d8dbe2", 0); s.box(0, base-5, W, 1, "#f1f5fa", 0); s.box(0, base-4, W, 4, "#6d7484", 0)
    for x in range(5, W, 12): s.box(x, base-8, 1, 3, "#a3a8b4", 0); s.box(x+3, base-3, 1, 3, "#585f70", 0)
    s.box(0, base, W, h-base, "#7d828e", 0)
    for x in range(0, W, 6): s.box(x, base+1, 4, 2, "#5f3128", 0)
    s.box(0, base, W, 1, "#dfe6ee", 0)
    for x in range(1, W, 5): s.box(x+(x*3) % 4, h-1, 1, 1, "#5d6270", 0)
def tarmac(s, top):
    W = s.im.width; h = s.im.height
    s.box(0, top-2, W, 2, "#3f9450", 0); s.box(0, top, W, h-top, "#8f99a8", 0); s.box(0, top, W, 1, "#b3bcc9", 0)
    for x in range(12, W, 30): s.box(x, top+1, 1, h-top-1, "#828c9c", 0)
    for x in range(0, W, 16): s.box(x+3, h-3, 9, 1, "#f1f5fa", 0)
    for x in range(20, W, 40): s.lit(x, top, 2, 1, "#4a8ff0", "#7fd0ff")

# ---- What stands behind the three vehicles, 420 by 50, shown from its middle. The page cuts the top in low windows.
for dark in (False, True):
    n = "-n" if dark else ""
    def place(seed):
        s = Scene(420, 50, dark, True, .16)
        if dark: stars(s, 60, 30, seed)
        else:
            for x, y in ((30, 6), (96, 3), (232, 5), (300, 9), (380, 4)): cloud(s, x+seed*7 % 20, y)
        hills(s, 38, 17, "#74b0b4" if not dark else "#5f8fb8", seed); hills(s, 38, 9, "#4f9a7a", seed+2)
        return s
    s = place(1); firs(s, 38, 3); s.box(0, 37, 420, 1, "#377d3d"); station(s, 138, 37); tree(s, 104, 37); tree(s, 270, 37); lamp(s, 262, 37); rails(s, 45); save(s.im, "place-1"+n)
    s = place(2); firs(s, 38, 8, 12); s.box(0, 37, 420, 1, "#377d3d"); tank(s, 140, 37); shelter(s, 186, 37); lamp(s, 176, 37); signal(s, 262, 37); tree(s, 290, 37); rails(s, 45); save(s.im, "place-2"+n)
    s = place(3); terminal(s, 176, 38, 74, 22); tower(s, 254, 38, 37); terminal(s, 40, 38, 80, 18); terminal(s, 300, 38, 90, 18); tarmac(s, 38); save(s.im, "place-3"+n)

    # The first and last screens: hills, 420 by 60, the ground with a track, and what stands on it.
    s = Scene(420, 60, dark); hills(s, 60, 46, "#74b0b4" if not dark else "#5f8fb8", 1); hills(s, 60, 27, "#4f9a7a", 3); firs(s, 60, 5, 14); save(s.im, "hills"+n)
    s = Scene(96, 40, dark)
    s.box(0, 0, 96, 12, "#3f9450"); s.box(0, 0, 96, 1, "#6cbf5a")
    rnd = random.Random(2)
    for _ in range(26): x, y = rnd.randrange(94), rnd.randrange(2, 10); s.box(x, y, 1, 1, "#6cbf5a"); s.box(x+2, y, 1, 1, "#6cbf5a"); s.box(x+1, y+1, 1, 1, "#2a6e40")
    s.box(0, 12, 96, 28, "#7d828e")
    for x in range(0, 96, 6): s.box(x, 25, 4, 3, "#5f3128")
    s.box(0, 24, 96, 1, "#dfe6ee"); s.box(0, 27, 96, 1, "#aab4c4")
    for _ in range(120): s.box(rnd.randrange(96), rnd.choice([13, 14, 16, 18, 20, 22, 30, 31, 33, 35, 37, 39]), 1, 1, rnd.choice(["#5d6270", "#9ba0ac"]))
    save(s.im, "ground"+n)
    for name, w, h, f in (("station", 124, 34, lambda s: station(s, 3, 34)), ("tower", 23, 47, lambda s: tower(s, 0, 47, 45)), ("terminal", 120, 24, lambda s: terminal(s, 0, 24, 120, 24)), ("tree", 16, 16, lambda s: tree(s, 0, 16)), ("lamp", 5, 24, lambda s: lamp(s, 0, 24, 23))):
        s = Scene(w, h, dark); f(s); save(s.im, name+n)

# ---- A bay for a vehicle that is out, 34 by 20: rails and a buffer stop.
for dark in (False, True):
    im = Image.new("RGBA", (34, 20), rgb("#22304f" if not dark else "#131d36"))
    ring(im, 0, "k"); R(im, 1, 15, 32, 1, "j"); R(im, 1, 16, 32, 1, "J")
    for x in range(1, 33, 4): R(im, x, 16, 2, 1, "d")
    R(im, 25, 11, 1, 4, "j"); R(im, 27, 11, 1, 4, "J"); R(im, 23, 8, 8, 3, "k"); R(im, 24, 9, 6, 1, "w"); R(im, 26, 9, 2, 1, "r")
    save(im, "bay"+("-n" if dark else ""), 4)

# ---- Icons, 16 by 16 at the most, outlined by the script.
def icon(name, rows, pad=1):
    h, w = len(rows), max(map(len, rows)); im = new(w+2*pad, h+2*pad)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch not in ". ": im.putpixel((x+pad, y+pad), rgb(P[ch]))
    src = im.copy(); solid = lambda x, y: 0 <= x < im.width and 0 <= y < im.height and src.getpixel((x, y))[3]
    for y in range(im.height):
        for x in range(im.width):
            if not solid(x, y) and any(solid(x+a, y+b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): im.putpixel((x, y), rgb(P["k"]))
    return im
I = {}
I['salmon']=["..............","......pp......","....opppo.....","..oooooooo..oo",".owooooooooooo","okoooOoooooop.","oooooooOoooop.",".pooooooooooop","..ppppppppo.oo","....pppp.....o","......pp......"]
I['wheat']=["......yy......","..y...yY...y..",".yyY..yy..yyY.",".yYy.yYyy.yYy.","..yyY.yy.yyY..","...yY.Yy.yY...","....y.yy.y....","....yYyyYy....",".....rRrr.....",".....yYyY.....","....yy.Y.yy...","...yy..Y..Yy.."]
I['lobster']=["rr..........rr","rRr........rRr","rr.r......r.rr",".rrr.r..r.rrr.","...rr.rr.rr...","....rrrrrr....","..r.rwrrwr.r..","...rrrrrrrr...","..r.RrrrrR.r..",".....rrrr.....","....rRrrRr....","....rr..rr...."]
I['orange']=["......mM......",".....mmmM.....","....ooNooo....","...oooooooo...","..owwooooooo..","..owooooooOo..","..oooooooOoo..","..ooooooooOo..","..OoooooooOo..","...OoooOoOO...","....OOOOOO...."]
I['coffee']=["....w...w.....",".....w...w....","....w...w.....","..............","..NNNNNNNN....","..wwwwwwwwggg.","..wwwwwwww..g.","..wwmmmwww..g.","..wwmmmwwwgg..","..gwwwwwwg....","...ggwwgg.....","..ssssssss...."]
I['helmet']=["....wwwwww....","..wwwwwwwwww..",".wwUUUUUUwww..",".wUUqqUUUUww..",".wUqqUUUUUwg..",".wUqUUUUUUwg..",".wUUUUUUUUwg..",".wwUUUUUUwgg..","..wwwwwwwgg...","..rrwwwwuuu...",".ggggggggggg.."]
I['medicine']=["....rrrrr.....","....rRRRr.....","....wwwww.....","...oooooooo...","..ooooooooO...","..wwwwwwwwg...","..wwwrrwwwg...","..wrrrrrrwg...","..wrrrrrrwg...","..wwwrrwwwg...","..wwwwwwwwg...","..OOOOOOOOO..."]
I['books']=["..............","....uuuuuuuu..","...uUuuuuuuu..","...uwwwwwwww..","...UUUUUUUUU..",".rrrrrrrrrr...",".rRrrrrrrrr...",".rwwwwwwwww...",".RRRRRRRRRR...","...mmmmmmmmm..","...mMmmmmmmm..","...mwwwwwwww..","...MMMMMMMMM.."]
I['bagel']=["....tttttt....","..ttwtttwttt..",".ttttttttttTt.",".twtttnntttwt.","ttttnkkkkntttt","ttttk....kttwt","twttk....ktttt","tttttkkkkttttn",".ttwtttttttwt.",".ntttttwttttn.","..nnttttttnn..","....nnnnnn...."]
I['trumpet']=["..............",".....y.y.y....","............yy",".....Y.Y.Y.yyy","y....y.y.yyyyy","yyyyyyyyyyyyyy","y...yYyYyYYYYY","....yY.Y.YyYYy","....yyYYYYy.yy",".....yyyyy...y"]
I['parcel']=["..............","..tttttrttttt.",".tTttttrttttn.",".ttttttrtttnn.","tttttttrttnnn.","tttttttrttnnn.","nnnnnnnRnnnnn.","tttttttrttnnn.","ttwwwttrttnnn.","ttwwwttrttnnn.","tttttttrttnn..","tttttttrttn..."]
I['cap']=["......DD......","....DDDDDD....","..DDDDDDDDDD..","DDDDDDyDDDDDDD","..DDDDDyDDDD..","...sDDDDyDsy..","...DsDDDDs.y..","...DDssssD.y..","...DDDDDDD.y..","....DDDDD.yyy.","..........yYy."]
I['skis']=["..r........u..",".rr........uu.",".rr........uu.",".rr..s..s..uu.",".rr..s..s..uu.",".rr..s..s..uu.",".wr..s..s..uw.",".rr..s..s..uu.",".rr..s..s..uu.",".rr..s..s..uu.",".rr.sss.sssuu.",".RR..s..s..UU."]
I['hockey']=["...........tt.","..........tt..",".........tt...",".........tt...","........tt....",".......tt.....",".......tt.....","......tt......",".....ntn......","..wwwwtn...DDD",".twwwwn...DDDD","..........DDD."]
I['camera']=["..............","....ggggg.....","...ggggggg.rr.",".ssssssssssss.",".DDDDDwwDDDDy.",".DDDDwqqwDDDD.",".DDDwqUUqwDDD.",".DDDwqUUqwDDD.",".DDDDwqqwDDDD.",".DDDDDwwDDDDD.",".JJJJJJJJJJJJ."]
I['case']=[".....JJJJ.....",".....J..J.....",".....J..J.....","..uuuuuuuuuu..",".uuuyuuuuyuuu.",".uuuyuuuuyuuu.",".uuuyuuuuyuuu.",".uuuyuuuuyuuu.",".uuuyuuuuyuuu.",".uuuyuuuuyuuU.","..UUUUUUUUUU..","...J......J..."]
I['guitar']=["...........nn.","..........nNN.",".........tn...","........tn....",".......tn.....","...rrrtn......","..rrrtnrr.....",".rrrkkrrr.....",".rrrkkrR......",".rrrrrrr......",".rrwwrrrr.....","..rrrrrR......","...RRRR......."]
I['star']=["......yy......","......yy......",".....yyyy.....",".....ywyy.....","yyyyyywyyyyyyy",".yyyywyyyyyyY.","..yyyyyyyyYY..","...yyyyyyyY...","...yyyyyyYY...","..yyyyYYyyYY..","..yyYY..YYYY..",".yYY......YYY."]
I['brief']=["..............",".....nnnn.....",".....n..n.....","..nnnnnnnnnn..",".nttnnnnnnnnn.",".nnnnnnnnnnnn.",".nnnnnyynnnnn.",".NNNNNyyNNNNN.",".nnnnnnnnnnnn.",".nnnnnnnnnnnN.",".NNNNNNNNNNNN."]
I['doctor']=["..............","....ssssss....","....s....s....",".wwwwwwwwwwww.",".wwwwwrrwwwwg.",".wwwwwrrwwwwg.",".wwwrrrrrrwwg.",".wwwrrrrrrwwg.",".wwwwwrrwwwwg.",".wwwwwrrwwwwg.",".gggggggggggg."]
I['chef']=["....wwwwww....","..wwwwwwwwww..",".wwwwwwwwwwwg.",".wwwwwwwwwwwg.",".wwwwwwwwwwwg.","..wwwgwwgwwg..","...wwgwwgwg...","...wwgwwgwg...","...wwwwwwwg...","...gggggggg...","...wwwwwwwg..."]
ORDER = ["salmon", "wheat", "lobster", "orange", "coffee", "helmet", "medicine", "books", "bagel", "trumpet", "parcel", "cap", "skis", "hockey", "camera", "case", "guitar", "star", "brief", "doctor", "chef"]
sheet = new(16*len(ORDER), 16)
for n, name in enumerate(ORDER):
    im = icon(name, I[name]); sheet.paste(im, (16*n+(16-im.width)//2, (16-im.height)//2))
save(sheet, "cargo")
for name, rows in dict(
    coin=["...yyyyy...", "..ywwyyyY..", ".ywyyOyyyY.", ".yyOOOOyyY.", "yyyOyOyyyyY", "yyyOOOOyyyY", "yyyyyOyOyyY", ".yyOOOOyyY.", ".yyyyOyyYY.", "..YyyyyYY..", "...YYYYY..."],
    pause=["www.www"]*8+["ggg.ggg"],
    flag=["ss..........", "ssrrrr......", "ssrrrrrrrrrr", "sswrrrrrrrr.", "sswrrrrrrr..", "ssrrrrrrrrr.", "ssrrrrRRRRRR", "ssRRRR......", "ss..........", "ss..........", "ss.........."],
    close=["ww...ww", "www.www", ".wwwww.", "..www..", ".wwwww.", "www.www", "ww...ww"],
).items(): save(icon(name, rows), name)
def clock(ink, face):
    im = new(11, 11)
    for y in range(11):
        for x in range(11):
            d = (x-5)**2+(y-5)**2
            if d <= 30: im.putpixel((x, y), rgb(ink))
            if d <= 18: im.putpixel((x, y), rgb(face))
    for x, y in ((5, 2), (5, 3), (5, 4), (5, 5), (6, 5), (7, 5)): im.putpixel((x, y), rgb(ink))
    return im
save(clock(P["k"], P["w"]), "clock"); save(clock(P["R"], "#ffe1de"), "clock-late")
for dark, (ink, face) in ((0, ("#0e1a30", "#ffffff")), (1, ("#e4eff8", "#16233f"))): save(clock(ink, face), "clock-strip"+("-n" if dark else ""))
save(clock("#ffb3a8", "#4a1a22"), "clock-late-n")
def arrow(c):
    im = new(9, 7)
    for y, row in enumerate(["....x....", "....xx...", "xxxxxxx..", "xxxxxxxx.", "xxxxxxx..", "....xx...", "....x...."]):
        for x, ch in enumerate(row):
            if ch == "x": im.putpixel((x, y), rgb(c))
    return im
save(arrow("#ffffff"), "arrow"); save(arrow(P["k"]), "arrow-ink")
# Medals: a round disc on a short ribbon, with a star of light.
for name, (l, m, d) in dict(gold="wyY", silver="wgs", bronze="TtO").items():
    save(icon(name, ["uuu...rrr", ".uuu.rrr.", "..uuurr..", "...uur...", "..mmmmm..".replace("m", m), f".{m}{l}{l}{m}{m}{m}{d}.", f"{m}{l}{l}{m}{d}{m}{m}{m}{d}", f"{m}{l}{m}{d}{d}{d}{m}{m}{d}", f"{m}{m}{m}{m}{d}{m}{m}{m}{d}", f"{m}{m}{m}{d}{m}{d}{m}{d}{d}", f".{m}{m}{m}{m}{m}{d}{d}.", f"..{d}{d}{d}{d}{d}.."]), "medal-"+name)
# The round clock's face, 24 by 24. The page draws the hand.
def face():
    f = new(24, 24)
    for y in range(24):
        for x in range(24):
            d = (x-11.5)**2+(y-11.5)**2
            c = "w" if d <= 76 else "k" if d <= 90 else "ij"[y > 8] if d <= 121 else "k" if d <= 144 else None
            if c: f.putpixel((x, y), rgb(P[c]))
    for x, y in ((11, 4), (11, 18), (4, 11), (18, 11)): R(f, x, y, 2, 2, "D")
    return f
save(face(), "face"); save(night(face(), PAINT_NIGHT), "face-n")
