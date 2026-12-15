import cv2
import numpy as np
import os

user_uploaded_dir = r"C:\Users\lenovo\.gemini\antigravity\brain\98ef6347-57ec-4347-83be-756942a63164\.user_uploaded"
dest_dirs = [
    r"C:\Users\lenovo\Desktop\QuoridorPro\www\img\chess",
    r"C:\Users\lenovo\Desktop\QuoridorPro\android-manual\assets\www\img\chess"
]

mapping = {
    'wN': ('media_1794611562365_af88f955.jpg', True, 380),
    'bN': ('media_1794611573370_f5ed62f4.jpg', False, 380),
    'wQ': ('media_1794611579723_70471c08.jpg', True, 430),
    'bQ': ('media_1794611588239_74858a42.jpg', False, 430),
    'bP': ('media_1794611594840_6082c498.jpg', False, 310),
    'wB': ('media_1794611605577_7b293258.jpg', True, 395),
    'bB': ('media_1794611611803_bde12f4f.jpg', False, 395),
    'wP': ('media_1794611616970_8e006a71.jpg', True, 310),
    'bR': ('media_1794611625970_96c3ec8e.jpg', False, 370),
    'wR': ('media_1794611631045_3f164b53.jpg', True, 370)
}

def extract_piece(fname, is_white):
    img = cv2.imread(os.path.join(user_uploaded_dir, fname))
    h, w = img.shape[:2]
    
    mask = np.full((h, w), cv2.GC_PR_BGD, dtype=np.uint8)
    mask[:, :int(w*0.32)] = cv2.GC_BGD
    mask[:, int(w*0.68):] = cv2.GC_BGD
    mask[:int(h*0.06), :] = cv2.GC_BGD
    mask[int(h*0.87):, :] = cv2.GC_BGD
    
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    if is_white:
        mask[(gray > 65) & (mask != cv2.GC_BGD)] = cv2.GC_FGD
    else:
        mask[int(h*0.28):int(h*0.75), int(w*0.44):int(w*0.56)] = cv2.GC_FGD
        mask[(gray > 80) & (mask != cv2.GC_BGD)] = cv2.GC_FGD

    bgdModel = np.zeros((1, 65), np.float64)
    fgdModel = np.zeros((1, 65), np.float64)
    cv2.grabCut(img, mask, None, bgdModel, fgdModel, 5, cv2.GC_INIT_WITH_MASK)
    
    bin_mask = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    
    # Keep only largest connected component
    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(bin_mask)
    if num_labels > 1:
        largest_idx = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        bin_mask = np.where(labels == largest_idx, 255, 0).astype(np.uint8)

    # Smooth the edges slightly (anti-aliasing)
    smooth_mask = cv2.GaussianBlur(bin_mask, (3, 3), 0.7)
    
    # Merge RGBA
    b, g, r = cv2.split(img)
    rgba = cv2.merge([b, g, r, smooth_mask])
    
    # Crop tightly to piece bounding box
    ys, xs = np.where(bin_mask > 0)
    pad = 4
    ymin, ymax = max(0, ys.min() - pad), min(h, ys.max() + pad)
    xmin, xmax = max(0, xs.min() - pad), min(w, xs.max() + pad)
    return rgba[ymin:ymax, xmin:xmax]

def make_king(queen_rgba, is_white):
    qh, qw = queen_rgba.shape[:2]
    cross_h = int(qh * 0.12)
    kh = qh + cross_h
    kw = qw
    king = np.zeros((kh, kw, 4), dtype=np.uint8)
    king[cross_h:, :] = queen_rgba
    
    cx = kw // 2
    cy = cross_h // 2 + 6
    
    ys, xs = np.where(queen_rgba[:,:,3] > 200)
    top_y = ys.min()
    top_pixels = queen_rgba[top_y:top_y+15, cx-10:cx+10]
    avg_color = top_pixels[top_pixels[:,:,3] > 200].mean(axis=0)
    
    cross_mask = np.zeros((kh, kw), dtype=np.uint8)
    cv2.circle(cross_mask, (cx, cy + 10), int(cross_h * 0.16), 255, -1)
    
    v_top = max(2, cy - int(cross_h * 0.36))
    v_bot = cy + int(cross_h * 0.36)
    v_w = max(4, int(cross_h * 0.12))
    cv2.rectangle(cross_mask, (cx - v_w, v_top), (cx + v_w, v_bot), 255, -1)
    
    h_arm = int(cross_h * 0.28)
    h_w = max(3, int(cross_h * 0.10))
    cv2.rectangle(cross_mask, (cx - h_arm, cy - h_w), (cx + h_arm, cy + h_w), 255, -1)
    
    cv2.circle(cross_mask, (cx, v_top), v_w + 1, 255, -1)
    cv2.circle(cross_mask, (cx - h_arm, cy), h_w + 1, 255, -1)
    cv2.circle(cross_mask, (cx + h_arm, cy), h_w + 1, 255, -1)
    
    for y in range(cross_h + 10):
        for x in range(kw):
            if cross_mask[y, x] > 0:
                dist_x = abs(x - cx)
                shade = 1.0 - (dist_x / float(h_arm + 1)) * 0.25
                if not is_white:
                    if x < cx and y < cy:
                        shade = 1.45
                    elif x > cx:
                        shade = 0.70
                b = np.clip(avg_color[0] * shade, 0, 255)
                g = np.clip(avg_color[1] * shade, 0, 255)
                r = np.clip(avg_color[2] * shade, 0, 255)
                king[y, x] = [int(b), int(g), int(r), 255]
                
    cross_alpha = king[:cross_h+15, :, 3]
    king[:cross_h+15, :, 3] = cv2.GaussianBlur(cross_alpha, (3, 3), 0.7)
    return king

def place_in_canvas(cropped_rgba, target_height, canvas_size=512, base_margin=30):
    ch, cw = cropped_rgba.shape[:2]
    scale = target_height / float(ch)
    new_w = int(round(cw * scale))
    new_h = int(round(target_height))
    
    resized = cv2.resize(cropped_rgba, (new_w, new_h), interpolation=cv2.INTER_LANCZOS4)
    
    canvas = np.zeros((canvas_size, canvas_size, 4), dtype=np.uint8)
    x_offset = (canvas_size - new_w) // 2
    y_offset = canvas_size - base_margin - new_h
    
    if y_offset < 0:
        y_offset = 0
    
    canvas[y_offset:y_offset+new_h, x_offset:x_offset+new_w] = resized
    return canvas

extracted = {}
for code, (fn, is_w, target_h) in mapping.items():
    print(f"Extracting {code} from {fn}...")
    cr = extract_piece(fn, is_w)
    extracted[code] = (cr, is_w, target_h)

# Make kings from queens
wQ_cr, _, _ = extracted['wQ']
bQ_cr, _, _ = extracted['bQ']

wK_cr = make_king(wQ_cr, True)
bK_cr = make_king(bQ_cr, False)

extracted['wK'] = (wK_cr, True, 465)
extracted['bK'] = (bK_cr, False, 465)

# Place in standardized 512x512 canvas and save
for code, (cr, is_w, target_h) in extracted.items():
    final_img = place_in_canvas(cr, target_h, 512, 35)
    for d in dest_dirs:
        os.makedirs(d, exist_ok=True)
        out_file = os.path.join(d, f"{code}.png")
        cv2.imwrite(out_file, final_img)
    print(f"Saved {code}.png (target_h={target_h})")

print("All 12 chess pieces successfully extracted and saved!")
