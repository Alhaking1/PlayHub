import os
from PIL import Image, ImageDraw

res_dirs = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192
}

base_path = r"C:\Users\lenovo\Desktop\QuoridorPro\android-manual\res"

def draw_playhub_icon(size, is_round=False):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    
    # 1. Background
    bg_color = (10, 15, 29, 255)
    border_color = (56, 189, 248, 255) # cyan
    
    if is_round:
        d.ellipse([2, 2, size - 3, size - 3], fill=bg_color, outline=border_color, width=max(2, size // 32))
    else:
        r = size // 5
        d.rounded_rectangle([2, 2, size - 3, size - 3], radius=r, fill=bg_color, outline=border_color, width=max(2, size // 32))
        
    s = size / 108.0
    
    # Draw Gamepad Arcade contour (center)
    gp_pts = [
        (int(32*s), int(38*s)), (int(46*s), int(32*s)), (int(62*s), int(32*s)),
        (int(76*s), int(38*s)), (int(80*s), int(62*s)), (int(66*s), int(76*s)),
        (int(54*s), int(66*s)), (int(42*s), int(76*s)), (int(28*s), int(62*s))
    ]
    d.polygon(gp_pts, fill=(24, 33, 52, 255), outline=(51, 65, 85, 255))
    
    # 1. Top-Left: UNO Card (Red with yellow oval)
    card_box = [int(18*s), int(22*s), int(38*s), int(52*s)]
    d.rounded_rectangle(card_box, radius=int(3*s), fill=(239, 68, 68, 255), outline=(255, 255, 255, 255), width=max(1, int(1.2*s)))
    d.ellipse([int(22*s), int(31*s), int(34*s), int(43*s)], fill=(250, 204, 21, 255))
    d.polygon([(int(26*s), int(34*s)), (int(31*s), int(37*s)), (int(26*s), int(40*s))], fill=(255, 255, 255, 255))
    
    # 2. Top-Right: Casino Dice (White cube with dots)
    dice_box = [int(70*s), int(22*s), int(90*s), int(42*s)]
    d.rounded_rectangle(dice_box, radius=int(4*s), fill=(248, 250, 252, 255), outline=(148, 163, 184, 255), width=max(1, int(1.2*s)))
    pr = max(1, int(1.8*s))
    # 5-dot pips
    d.ellipse([int(74*s)-pr, int(26*s)-pr, int(74*s)+pr, int(26*s)+pr], fill=(15, 23, 42, 255))
    d.ellipse([int(86*s)-pr, int(26*s)-pr, int(86*s)+pr, int(26*s)+pr], fill=(15, 23, 42, 255))
    d.ellipse([int(80*s)-pr-1, int(32*s)-pr-1, int(80*s)+pr+1, int(32*s)+pr+1], fill=(220, 38, 38, 255)) # red center
    d.ellipse([int(74*s)-pr, int(38*s)-pr, int(74*s)+pr, int(38*s)+pr], fill=(15, 23, 42, 255))
    d.ellipse([int(86*s)-pr, int(38*s)-pr, int(86*s)+pr, int(38*s)+pr], fill=(15, 23, 42, 255))
    
    # 3. Bottom-Left: Tournament Carrom Striker
    cx, cy, cr = int(32*s), int(72*s), int(13*s)
    d.ellipse([cx-cr, cy-cr, cx+cr, cy+cr], fill=(255, 255, 255, 255), outline=(71, 85, 105, 255), width=max(1, int(1.2*s)))
    ir = int(9*s)
    d.ellipse([cx-ir, cy-ir, cx+ir, cy+ir], outline=(220, 38, 38, 255), width=max(1, int(1.2*s)))
    jr = int(5*s)
    d.ellipse([cx-jr, cy-jr, cx+jr, cy+jr], fill=(22, 163, 74, 255), outline=(20, 83, 45, 255))
    d.ellipse([cx-int(1.5*s), cy-int(1.5*s), cx+int(1.5*s), cy+int(1.5*s)], fill=(254, 240, 138, 255))
    
    # 4. Bottom-Right: Domino Tile
    dom_box = [int(68*s), int(54*s), int(86*s), int(84*s)]
    d.rounded_rectangle(dom_box, radius=int(3*s), fill=(255, 255, 255, 255), outline=(30, 41, 59, 255), width=max(1, int(1.2*s)))
    d.line([(int(69*s), int(69*s)), (int(85*s), int(69*s))], fill=(100, 116, 139, 255), width=max(1, int(1.2*s)))
    dp = max(1, int(1.5*s))
    # dots
    d.ellipse([int(73*s)-dp, int(59*s)-dp, int(73*s)+dp, int(59*s)+dp], fill=(15, 23, 42, 255))
    d.ellipse([int(81*s)-dp, int(64*s)-dp, int(81*s)+dp, int(64*s)+dp], fill=(15, 23, 42, 255))
    d.ellipse([int(73*s)-dp, int(74*s)-dp, int(73*s)+dp, int(74*s)+dp], fill=(15, 23, 42, 255))
    d.ellipse([int(81*s)-dp, int(74*s)-dp, int(81*s)+dp, int(74*s)+dp], fill=(15, 23, 42, 255))
    d.ellipse([int(73*s)-dp, int(79*s)-dp, int(73*s)+dp, int(79*s)+dp], fill=(15, 23, 42, 255))
    d.ellipse([int(81*s)-dp, int(79*s)-dp, int(81*s)+dp, int(79*s)+dp], fill=(15, 23, 42, 255))
    
    # 5. Center Golden Hub Badge
    hx, hy, hr = int(54*s), int(54*s), int(12*s)
    d.ellipse([hx-hr, hy-hr, hx+hr, hy+hr], fill=(245, 158, 11, 255), outline=(255, 255, 255, 255), width=max(1, int(1.5*s)))
    # Play triangle
    tri = [(int(hx-3*s), int(hy-5*s)), (int(hx+5*s), int(hy)), (int(hx-3*s), int(hy+5*s))]
    d.polygon(tri, fill=(15, 23, 42, 255))
    
    return img

for folder, sz in res_dirs.items():
    dir_path = os.path.join(base_path, folder)
    if os.path.exists(dir_path):
        icon = draw_playhub_icon(sz, False)
        icon.save(os.path.join(dir_path, "ic_launcher.png"))
        
        round_icon = draw_playhub_icon(sz, True)
        round_icon.save(os.path.join(dir_path, "ic_launcher_round.png"))

        fg_path = os.path.join(dir_path, "ic_launcher_foreground.png")
        if os.path.exists(fg_path):
            icon.save(fg_path)
        print(f"Generated icons for {folder} ({sz})")
print("All PlayHub launcher icons generated successfully!")
