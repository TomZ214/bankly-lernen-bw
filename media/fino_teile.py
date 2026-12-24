"""Cuts public/fox.webp into the parts that src/fino-live.jsx moves: python3 media/fino_teile.py

Every part keeps the size of the whole picture, so that all of them lie exactly on top of each other. What another part
hides in the drawing is painted here, otherwise a gap would open as soon as something moves."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter, maximum_filter

HERE = Path(__file__).resolve().parent.parent
SIZE, FINE = 600, 4
ORANGE, DEEP, CREAM, SHADE, PINK = (251, 101, 13), (240, 88, 6), (251, 235, 221), (250, 220, 192), (249, 161, 134)

source = np.asarray(Image.open(HERE / 'public/fox.webp').convert('RGBA')).astype(float)
colour = source[..., :3]
# The drawing is a little transparent everywhere.
alpha = np.clip(source[..., 3] / 252, 0, 1)


def curve(points):
    """A smooth line through the points. A point given twice is a corner."""
    p = np.array([points[0], *points, points[-1]], float)
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        if (b == c).all():
            continue
        a, d = (b if (a == b).all() else a), (c if (c == d).all() else d)
        for t in np.linspace(0, 1, 12, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return [*map(tuple, out), tuple(p[-1])]


def area(points):
    """How much of every pixel lies inside: 0 to 1"""
    im = Image.new('L', (SIZE * FINE, SIZE * FINE))
    # Points are the middle of a pixel, as in the source.
    ImageDraw.Draw(im).polygon([((x + 0.5) * FINE, (y + 0.5) * FINE) for x, y in points], fill=255)
    return np.asarray(im.resize((SIZE, SIZE), Image.BOX)) / 255


def oval(x, y, rx, ry):
    a = np.linspace(0, 2 * np.pi, 60)
    return area(list(zip(x + rx * np.cos(a), y + ry * np.sin(a))))


def spread(known, soft=0):
    """Continues the colours of the known pixels into everything else."""
    near = distance_transform_edt(~known, return_distances=False, return_indices=True)
    out = colour[near[0], near[1]]
    if soft:
        blur = np.stack([gaussian_filter(out[..., i], soft) for i in range(3)], -1)
        out = np.where(known[..., None], out, blur)
    return out


def paint(base, mask, tone):
    return base * (1 - mask[..., None]) + np.array(tone, float) * mask[..., None]


def save(name, rgb, a):
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).round().astype(np.uint8)
    path = HERE / f'public/fino/{name}.webp'
    Image.fromarray(out).save(path, quality=93, alpha_quality=100, method=6)
    print(name, path.stat().st_size // 1024, 'KB')
    return out


# Pixels that belong to one part alone: not those on a line where two parts meet, their colours are mixed.
inner = lambda mask, by=2: binary_erosion(mask > 0.99, iterations=by, border_value=1) & (alpha > 0.5)


def both(part, hidden):
    """The part and what goes on behind its neighbour. They overlap a little, otherwise a hairline would show."""
    return np.clip(np.maximum(part, np.maximum(hidden, maximum_filter(hidden, 7) * alpha)), 0, 1)



# Lines along which the parts meet
card = [(150, 209), (164, 206.3), (172, 206.8), (178.5, 210.5), (182.3, 216.5), (184.3, 223), (192, 263), (197, 289), (200.8, 308), (202.6, 319), (202, 328), (197.5, 335), (190, 339), (160, 345.3), (136, 350.6)]
sleeve = [(147.5, 404), (155.3, 409), (157.4, 417), (158, 430), (156.8, 447), (153, 462), (145, 477)]
chin = [(222, 417.8), (240, 422.6), (266, 428.6), (280, 431.4), (300, 433.6), (320, 434), (340, 433.3), (362, 431.6)]
earL = [(150, 209), (160, 193), (170, 178), (180, 166.5), (200, 148.3), (220, 133), (240, 120.3), (254, 114.6), (268, 111.3)]
tuft = [(268, 111.3), (263, 104), (261, 97), (264, 89), (270, 85), (279, 83)]
earR = [(397, 112), (418, 126), (439, 141), (460, 162), (475, 183), (485, 203), (493, 222), (500, 243), (504, 265), (506, 290)]
# Between his cheek and his tail
gap = [(380, 434), (400, 429), (425, 420), (445, 411), (459, 403.5), (470, 396), (480, 388), (500, 371), (545, 335)]
# Sleeve, elbow and hand in front of his tail
arm = [(426, 456), (433, 464), (437, 474.5), (437, 474.5), (446, 482), (453, 491), (457, 503), (456, 513), (450, 524), (440, 537.5), (440, 537.5), (408, 559), (408, 559), (404, 570), (396, 578), (384, 583.5)]

arms = area([(0, 200), (140, 200), (146, 209.9), *curve(card), (133, 352), (134, 392), (147.5, 404), *curve(sleeve), (133, 471.5), (100, 520), (0, 520)])
ears = area([(100, 0), (100, 209), *curve(earL), *curve(tuft)[1:], (300, 60), (300, 0)]), area([(397, 0), *curve(earR), (600, 290), (600, 0)])
behind = area([*curve(arm), (384, 600), (600, 600), (600, 335), *curve(gap)[::-1], (405, 440)])
faces = area([(0, 0), (600, 0), (600, 335), *curve(gap)[::-1], (362, 431.6), *curve(chin)[::-1], (208, 413), (190, 405), (165, 392), (134, 392), (133, 352), (0, 352)])

# Tail: goes on under his arm
save('schweif', spread(inner(behind), 1.5), both(alpha * behind, area(curve([(426, 456), (400, 480), (376, 530), (392, 574), (440, 584), (470, 540), (450, 470)]))))

# Body: shirt and neck go on under the chin, the sleeve is open
left = np.clip(1 - arms - behind - faces * (1 - arms), 0, 1)
rgb = spread(inner(left, 3))
for x in range(214, 372):
    y = int(np.interp(x, [p[0] for p in chin], [p[1] for p in chin])) + 4
    rgb[:y, x] = colour[y, x]
hole = area(curve([(147.5, 404), (155.3, 409), (158, 430), (153, 462), (145, 477), (134, 472), (139, 450), (143, 425), (147.5, 404)]))
rgb = paint(rgb, hole * (arms > 0), (203, 204, 217))
under = area([*curve(chin), (356, 409), (300, 404), (232, 401)])
save('rumpf', rgb, both(alpha * left, np.maximum(under, hole)))
# The front of the sleeve once more, it lies over his arm.
front = area([*curve(sleeve), (133, 471.5), (125, 500), (205, 512), (205, 380), (150, 380)])
save('aermel', rgb, alpha * left * front)

# Arm with the card: goes on inside the sleeve
rgb = spread(inner(arms))
inside = area(curve([(140, 402), (158, 407), (172, 420), (175, 440), (168, 462), (145, 477.5), (130, 470)]))
only = arms * alpha
save('arm', paint(rgb, inside * (1 - arms), ORANGE), both(only, inside))

# Ears: go on under the head
for name, mask, more in (
    ('ohrL', ears[0], area([*curve(earL), *curve(tuft)[1:], (292, 92), (292, 122), (250, 142), (215, 160), (190, 185), (172, 212)])),
    ('ohrR', ears[1], area([*curve(earR), (490, 280), (478, 240), (455, 200), (425, 165), (400, 145)])),
):
    save(name, spread(inner(mask), 1), both(alpha * mask, more))

# Head: the cheek behind the card
face = np.clip(faces - arms, 0, 1) * (1 - ears[0] - ears[1])
rgb = spread(inner(face))
hidden = arms * area([*curve([(151, 207), (147, 235), (142, 262), (135, 288), (125, 305), (112, 319), (112, 319), (121, 336), (134, 351), (150, 372)]), (215, 372), (215, 200)])
fill = np.zeros_like(rgb) + ORANGE
cream = area(curve([(215, 264), (203, 262.8), (192, 264.3), (180, 267.5), (165, 276), (150, 290), (138, 306), (129, 322), (129, 322), (134, 336), (142, 349.5), (152, 366), (152, 366), (215, 372), (215, 264)]))
fill = paint(fill, cream, CREAM)
fill = paint(fill, cream * area(curve([(129, 322), (142, 322), (156, 322), (166, 332), (175, 344), (190, 362), (190, 362), (150, 375), (120, 330)])), SHADE)
fill = paint(fill, oval(218.3, 298, 24.6, 19), PINK)
mix = arms[..., None]
rgb = np.where(inner(np.clip(1 - arms, 0, 1), 1)[..., None], rgb, rgb * (1 - mix) + fill * mix)
rgb = np.where((arms > 0.5)[..., None], fill, rgb)
save('kopf', rgb, both(alpha * face, hidden))
