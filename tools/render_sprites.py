#!/usr/bin/env python3
"""Renderiza os sprites extraídos por dump_sprites.js numa folha de contato PNG.

Uso: python3 tools/render_sprites.py [sprites.json] [saida.png] [escala]
"""
import json
import sys
from PIL import Image, ImageDraw

src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/opencode/sprites.json'
dst = sys.argv[2] if len(sys.argv) > 2 else '/tmp/opencode/sprites_sheet.png'
scale = int(sys.argv[3]) if len(sys.argv) > 3 else 6

data = json.load(open(src))

pad = 8
label_h = 12
max_frames = max(len(s['frames']) for s in data.values())
cell_w = max(s['w'] for s in data.values()) * scale
cell_h = max(s['h'] for s in data.values()) * scale

cols = max_frames
rows = len(data)
sheet = Image.new('RGB', (cols * (cell_w + pad) + pad, rows * (cell_h + pad + label_h) + pad), (24, 20, 28))
draw = ImageDraw.Draw(sheet)

bg = Image.new('RGB', (cell_w, cell_h), (40, 34, 44))

for r, (name, s) in enumerate(data.items()):
    y0 = pad + r * (cell_h + pad + label_h)
    draw.text((pad, y0), f"{name}  ({s['w']}x{s['h']}, {len(s['frames'])}f)", fill=(230, 220, 200))
    for c, frame in enumerate(s['frames']):
        cell = bg.copy()
        px = cell.load()
        for yy, row in enumerate(frame):
            for xx, color in enumerate(row):
                if color is None:
                    continue
                hexv = color.lstrip('#')
                if len(hexv) == 3:
                    hexv = ''.join(ch * 2 for ch in hexv)
                rgb = tuple(int(hexv[i:i + 2], 16) for i in (0, 2, 4))
                px[xx, yy] = rgb
        cell = cell.resize((cell_w, cell_h), Image.NEAREST)
        sheet.paste(cell, (pad + c * (cell_w + pad), y0 + label_h))

sheet.save(dst)
print('folha salva em', dst, sheet.size)
