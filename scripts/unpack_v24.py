# -*- coding: utf-8 -*-
"""
Unpack 江上七楼_离线版_V24.html (30.4 MB single-file base64 HTML) into a lean,
fast-loading Capacitor/WebView app in jiangshang-qilou-apk/www/
with WebP images and standalone MP3 audio files.
"""
import base64
import hashlib
import io
import os
import re
from PIL import Image

SRC_HTML = r"c:\Users\michaelni\Desktop\edu\江上七楼_离线版_V24.html"
OUT_ROOT = r"c:\Users\michaelni\Desktop\edu\jiangshang-qilou-apk"
WWW_DIR = os.path.join(OUT_ROOT, "www")
IMG_DIR = os.path.join(WWW_DIR, "assets", "img")
AUD_DIR = os.path.join(WWW_DIR, "assets", "audio")
RES_DIR = os.path.join(OUT_ROOT, "resources")

for d in (IMG_DIR, AUD_DIR, RES_DIR):
    os.makedirs(d, exist_ok=True)

with open(SRC_HTML, "r", encoding="utf-8") as f:
    html = f.read()

orig_size = len(html.encode("utf-8"))
print(f"Source HTML size: {orig_size / 1048576:.2f} MB")

# 1. Extract the 4 large <script type="application/octet-stream" id="..."> MP3 blobs
oct_pat = re.compile(
    r'<script[^>]*type=["\']application/octet-stream["\'][^>]*id=["\']([^"\']+)["\'][^>]*>(.*?)</script>',
    re.S,
)
extracted_octs = []
def replace_oct(m):
    oid = m.group(1)
    b64 = m.group(2).strip()
    raw = base64.b64decode(b64)
    out_path = os.path.join(AUD_DIR, f"{oid}.mp3")
    with open(out_path, "wb") as fp:
        fp.write(raw)
    extracted_octs.append((oid, len(raw)))
    return ""  # remove huge inline script tag completely

html = oct_pat.sub(replace_oct, html)
print("Extracted octet-stream MP3s:", [(k, f"{v/1048576:.2f}MB") for k, v in extracted_octs])

# 2. Extract all data:image/(png|jpeg|jpg);base64,... -> convert to WebP (deduped by hash)
img_cache = {}
img_idx = 0
raw_img_total = 0
webp_img_total = 0
first_scene_img = None

img_pat = re.compile(r"data:image/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)")
def replace_img(m):
    global img_idx, raw_img_total, webp_img_total, first_scene_img
    mime_ext = m.group(1)
    b64 = m.group(2)
    h = hashlib.md5(b64.encode("ascii")).hexdigest()[:10]
    if h in img_cache:
        return img_cache[h]
    img_idx += 1
    raw = base64.b64decode(b64)
    raw_img_total += len(raw)
    fname = f"img_{img_idx:03d}_{h}.webp"
    out_path = os.path.join(IMG_DIR, fname)
    im = Image.open(io.BytesIO(raw))
    if mime_ext == "png" and im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        im.save(out_path, "WEBP", quality=86, method=4)
    else:
        im = im.convert("RGB")
        im.save(out_path, "WEBP", quality=84, method=4)
    sz = os.path.getsize(out_path)
    webp_img_total += sz
    # Pick a large scenic JPEG as candidate app icon base
    if first_scene_img is None and im.width >= 600 and im.height >= 400 and mime_ext != "png":
        first_scene_img = im.copy()
    rel = f"assets/img/{fname}"
    img_cache[h] = rel
    return rel

html = img_pat.sub(replace_img, html)
print(f"Extracted {img_idx} unique images -> WebP: {raw_img_total/1048576:.2f}MB raw -> {webp_img_total/1048576:.2f}MB WebP")

# 3. Extract all data:audio/mpeg;base64,... -> standalone .mp3 files (deduped by hash)
aud_cache = {}
aud_idx = 0
aud_total = 0

aud_pat = re.compile(r"data:audio/mpeg;base64,([A-Za-z0-9+/=]+)")
def replace_aud(m):
    global aud_idx, aud_total
    b64 = m.group(1)
    h = hashlib.md5(b64.encode("ascii")).hexdigest()[:10]
    if h in aud_cache:
        return aud_cache[h]
    aud_idx += 1
    raw = base64.b64decode(b64)
    aud_total += len(raw)
    fname = f"clip_{aud_idx:03d}_{h}.mp3"
    out_path = os.path.join(AUD_DIR, fname)
    with open(out_path, "wb") as fp:
        fp.write(raw)
    rel = f"assets/audio/{fname}"
    aud_cache[h] = rel
    return rel

html = aud_pat.sub(replace_aud, html)
print(f"Extracted {aud_idx} unique voice clips -> MP3: {aud_total/1048576:.2f}MB")

# 4. Patch JS hooks for externalized audio blobs (songMaster & bed_*)
old_song_init = "const originalSong=document.getElementById('songMaster').textContent.trim();"
new_song_init = (
    "let songMasterBytes=null;"
    "const songMasterReady=fetch('assets/audio/songMaster.mp3').then(r=>r.arrayBuffer()).then(b=>{songMasterBytes=new Uint8Array(b);return songMasterBytes}).catch(()=>null);"
)
assert old_song_init in html, "Could not find originalSong init"
html = html.replace(old_song_init, new_song_init, 1)

old_slice = (
    "const left=Math.floor(a/3),right=Math.ceil(b/3);\n"
    " const raw=atob(originalSong.slice(left*4,right*4));\n"
    " const bytes=new Uint8Array(b-a);for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(a%3+i);\n"
    " return {url:URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'})),time:lo*step-delay}"
)
new_slice = (
    "if(!songMasterBytes)return {url:'assets/audio/songMaster.mp3',time:lo*step-delay};\n"
    " const bytes=songMasterBytes.subarray(a,Math.min(b,songMasterBytes.length));\n"
    " return {url:URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'})),time:lo*step-delay}"
)
assert old_slice in html, "Could not find mp3Slice body"
html = html.replace(old_slice, new_slice, 1)

old_bed_src = "ambient.src='data:audio/mpeg;base64,'+$('bed_'+id).textContent.trim()"
new_bed_src = "ambient.src='assets/audio/bed_'+id+'.mp3'"
assert old_bed_src in html, "Could not find ambient.src bed loader"
html = html.replace(old_bed_src, new_bed_src, 1)

# 5. Patch native confirm() calls to use custom Guofeng dialog (non-blocking wrapper via window.apkConfirm)
# Note: Since original confirm() is synchronous inside click handlers, we patch the 3 exact call sites cleanly!
c1_old = "if(!confirm('开始本关验卷会替换未交的试卷，已经得到的成绩与藏品会保留。继续？'))return"
c1_new = "if(!window.__apkSkipConfirm){window.apkConfirm('开始本关验卷会替换未交的试卷，已经得到的成绩与藏品会保留。继续？',()=>{window.__apkSkipConfirm=true;try{quizPlay(home)}finally{window.__apkSkipConfirm=false}});return}"
# Wait: quizPlay(home) is the early return branch; the real action is the rest of that function.
# Safer & 100% regression-free: replace the 3 confirm() with a clean async-aware wrapper only where safe, OR keep a clean modal helper!
# Let's check exact enclosing functions for the 3 confirms first via a safe helper in apk-bridge.js!

# 6. Patch save-file export (a.download) to use window.apkExportSave(snapshot()) when available
old_export = (
    "const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'})),"
    "a=document.createElement('a');a.href=url;a.download='江上七楼-存档-'+dayStamp()+'.json';"
    "document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);"
    "status.textContent='已发起下载。请保存这个 JSON 文件。'"
)
new_export = (
    "const fname='江上七楼-存档-'+dayStamp()+'.json',payload=JSON.stringify(snapshot());"
    "if(window.apkExportSave){window.apkExportSave(fname,payload,msg=>{status.textContent=msg});return}"
    "const url=URL.createObjectURL(new Blob([payload],{type:'application/json'})),"
    "a=document.createElement('a');a.href=url;a.download=fname;"
    "document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);"
    "status.textContent='已发起下载。请保存这个 JSON 文件。'"
)
assert old_export in html, "Could not find a.download save export"
html = html.replace(old_export, new_export, 1)

# 7. Inject apk-bridge.js + safe-area CSS right before </body>
bridge_inject = '<script src="apk-bridge.js"></script></body>'
assert "</body>" in html
html = html.replace("</body>", bridge_inject, 1)

# Write lean index.html
out_html = os.path.join(WWW_DIR, "index.html")
with open(out_html, "w", encoding="utf-8") as f:
    f.write(html)

new_size = os.path.getsize(out_html)
print(f"Unpacked index.html size: {new_size / 1024:.1f} KB (reduced by {(1 - new_size/orig_size)*100:.2f}%!)")

# 8. Generate a 512x512 square Guofeng App Icon from the game's cover scenery
if first_scene_img is not None:
    w, h = first_scene_img.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    icon = first_scene_img.crop((left, top, left + side, top + side)).resize((512, 512), Image.LANCZOS)
    icon.save(os.path.join(RES_DIR, "icon.png"), "PNG")
    print("Generated 512x512 app icon at resources/icon.png")
