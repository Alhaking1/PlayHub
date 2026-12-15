import cv2
import numpy as np
import os
from PIL import Image
from rembg import remove, new_session

user_uploaded_dir = r"C:\Users\lenovo\.gemini\antigravity\brain\98ef6347-57ec-4347-83be-756942a63164\.user_uploaded"
dest_dirs = [
    r"C:\Users\lenovo\Desktop\QuoridorPro\www\img\chess",
    r"C:\Users\lenovo\Desktop\QuoridorPro\android-manual\assets\www\img\chess"
]

mapping = {
    'wN': ('media_1794611562365_af88f955.jpg', True, 450),
    'bN': ('media_1794611573370_f5ed62f4.jpg', False, 450),
    'wQ': ('media_1794611579723_70471c08.jpg', True, 475),
    'bQ': ('media_1794611588239_74858a42.jpg', False, 475),
    'bP': ('media_1794611594840_6082c498.jpg', False, 410),
    'wB': ('media_1794611605577_7b293258.jpg', True, 460),
    'bB': ('media_1794611611803_bde12f4f.jpg', False, 460),
    'wP': ('media_1794611616970_8e006a71.jpg', True, 410),
    'bR': ('media_1794611625970_96c3ec8e.jpg', False, 440),
    'wR': ('media_1794611631045_3f164b53.jpg', True, 440)
}

session = new_session('u2netp')

def extract_piece_rembg(fname):
    src_path = os.path.join(user_uploaded_dir, fname)
    pil_img = Image.open(src_path)
    res = remove(pil_img, session=session)
    arr = np.array(res)
    # arr is RGBA
    alpha = arr[:, :, 3]
    
    # Clean tiny noise if any: keep only largest connected component
    bin_mask = np.where(alpha > 40, 255, 0).astype(np.uint8)
    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(bin_mask)
    if num_labels > 1:
        largest_idx = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        clean_mask = np.where(labels == largest_idx, alpha, 0).astype(np.uint8)
    else:
        clean_mask = alpha
        
    arr[:, :, 3] = clean_mask
    
    # Bounding box crop
    ys, xs = np.where(clean_mask > 20)
    pad = 2
    ymin, ymax = max(0, ys.min() - pad), min(arr.shape[0], ys.max() + pad)
    xmin, xmax = max(0, xs.min() - pad), min(arr.shape[1], xs.max() + pad)
    return arr[ymin:ymax, xmin:xmax]

def make_king(queen_rgba, is_white):
    qh, qw = queen_rgba.shape[:2]
    cross_h = int(qh * 0.12)
    kh = qh + cross_h
    kw = qw
    king = np.zeros((kh, kw, 4), dtype=np.uint8)
    king[cross_h:, :] = queen_rgba
    
    cx = kw // 2
    cy = cross_h // 2 + 5
    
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
                r = np.clip(avg_color[0] * shade, 0, 255)
                g = np.clip(avg_color[1] * shade, 0, 255)
                b = np.clip(avg_color[2] * shade, 0, 255)
                king[y, x] = [int(r), int(g), int(b), 255]
                
    cross_alpha = king[:cross_h+15, :, 3]
    king[:cross_h+15, :, 3] = cv2.GaussianBlur(cross_alpha, (3, 3), 0.7)
    return king

def place_in_canvas(cropped_rgba, target_height, canvas_size=512, base_margin=14):
    ch, cw = cropped_rgba.shape[:2]
    scale = target_height / float(ch)
    new_w = int(round(cw * scale))
    new_h = int(round(target_height))
    
    # PIL or cv2 resize
    pil_crop = Image.fromarray(cropped_rgba)
    resized_pil = pil_crop.resize((new_w, new_h), Image.Resampling.LANCZOS)
    resized = np.array(resized_pil)
    
    canvas = np.zeros((canvas_size, canvas_size, 4), dtype=np.uint8)
    x_offset = (canvas_size - new_w) // 2
    y_offset = canvas_size - base_margin - new_h
    if y_offset < 0:
        y_offset = 0
    canvas[y_offset:y_offset+new_h, x_offset:x_offset+new_w] = resized
    return canvas

extracted = {}
for code, (fn, is_w, target_h) in mapping.items():
    print(f"Extracting {code} with rembg...")
    cr = extract_piece_rembg(fn)
    extracted[code] = (cr, is_w, target_h)

# Make kings
wQ_cr, _, _ = extracted['wQ']
bQ_cr, _, _ = extracted['bQ']

wK_cr = make_king(wQ_cr, True)
bK_cr = make_king(bQ_cr, False)

extracted['wK'] = (wK_cr, True, 495)
extracted['bK'] = (bK_cr, False, 495)

for code, (cr, is_w, target_h) in extracted.items():
    final_rgba = place_in_canvas(cr, target_h, 512, 14)
    # OpenCV expects BGRA for imwrite
    b, g, r, a = cv2.split(final_rgba)
    bgra = cv2.merge([b, g, r, a])
    for d in dest_dirs:
        os.makedirs(d, exist_ok=True)
        cv2.imwrite(os.path.join(d, f"{code}.png"), bgra)
    print(f"Cleanly saved {code}.png (target_h={target_h})")

print("All 12 chess pieces processed cleanly with u2netp!")
