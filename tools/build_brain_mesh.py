"""Build src/subjects/brain_mesh.ts from FreeSurfer's fsaverage5 pial surfaces (shipped inside the nilearn wheel).

Run: pip install nilearn nibabel numpy && python tools/build_brain_mesh.py
Lobes are assigned with landmark planes in MNI space (central sulcus, Sylvian fissure, parieto-occipital line),
then smoothed: a teaching approximation, not an atlas parcellation. Output units are inches, three.js axes
(x = viewer's right when facing the brain, y = up, z = anterior/toward the viewer).
"""
import base64, json, os
import numpy as np
import nibabel as nb
from nilearn.datasets import fetch_surf_fsaverage

CFG = {
    'center_mm': np.array([0.0, -18.0, 12.0]),   # RAS point the model is centred on
    'quant': 4096,                                # int16 steps per inch
    'smooth_iters': 10,
    'seam_iters': 12,                             # straighten the zig-zag where two lobes meet
    # landmark lines (mm, RAS): y/z intercepts and slopes
    'central': {'y0': -8.0, 'z0': 30.0, 'slope': -0.55},      # frontal if y > y0 + slope*(z - z0)
    'sylvian': {'z0': -12.0, 'y0': 20.0, 'slope': 0.53},      # temporal if z < z0 + slope*(y0 - y)
    'occipital': {'y0': -72.0, 'z0': 20.0, 'slope': 0.2},     # occipital if y < y0 + slope*(z - z0)
}
LOBES = ['frontal', 'parietal', 'temporal', 'occipital']

def label(v):
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
    c, s, o = CFG['central'], CFG['sylvian'], CFG['occipital']
    occ = y < o['y0'] + o['slope'] * (z - o['z0'])
    tem = (z < s['z0'] + s['slope'] * (s['y0'] - y)) & (y < 22) & ~((y > 5) & ((x < 28) | (z > -15))) & ((x > 24) | (z < -8))
    fro = y > c['y0'] + c['slope'] * (z - c['z0'])
    lab = np.full(len(v), 1)              # parietal by default
    lab[fro] = 0
    lab[tem & ~occ] = 2
    lab[occ] = 3
    return lab

def smooth(lab, faces, iters):
    n = len(lab)
    for _ in range(iters):
        votes = np.zeros((n, 4))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(votes, (faces[:, a], lab[faces[:, b]]), 1)
            np.add.at(votes, (faces[:, b], lab[faces[:, a]]), 1)
        votes[np.arange(n), lab] += 1.5
        lab = votes.argmax(1)
    return lab

def straighten_seams(points, faces, flab, iters):
    # Edges whose two faces belong to different lobes form the seams; pull each seam vertex toward its two seam neighbours.
    e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    fl = np.concatenate([flab, flab, flab])
    key = np.sort(e, 1)
    order = np.lexsort((key[:, 1], key[:, 0]))
    k, l = key[order], fl[order]
    same = np.all(k[1:] == k[:-1], 1)
    seam = k[1:][same & (l[1:] != l[:-1])]
    nb_ = {}
    for a, b in seam:
        nb_.setdefault(a, set()).add(b); nb_.setdefault(b, set()).add(a)
    ids = np.array([a for a, n in nb_.items() if len(n) == 2])
    pair = np.array([sorted(nb_[a]) for a in ids])
    for _ in range(iters):
        for P in points:
            P[ids] = 0.5 * P[ids] + 0.25 * (P[pair[:, 0]] + P[pair[:, 1]])

def to_three_in(v):
    p = (v - CFG['center_mm']) / 25.4
    return np.stack([-p[:, 0], p[:, 2], p[:, 1]], 1)

fs = fetch_surf_fsaverage('fsaverage5')
parts = {}
for hemi, side in (('left', 'l'), ('right', 'r')):
    g = nb.load(fs[f'pial_{hemi}'])
    v, f = g.darrays[0].data.astype(np.float64), g.darrays[1].data.astype(np.int64)
    w = nb.load(fs[f'white_{hemi}']).darrays[0].data.astype(np.float64)   # same vertex order as pial
    sulc = nb.load(fs[f'sulc_{hemi}']).darrays[0].data
    lab = smooth(label(v), f, CFG['smooth_iters'])
    flab = np.array([np.bincount(lab[t], minlength=4).argmax() for t in f])
    straighten_seams([v, w], f, flab, CFG['seam_iters'])
    pos, wpos = to_three_in(v), to_three_in(w)
    shade = np.clip((sulc + 1.5) / 3.3, 0, 1)          # 0 = gyrus crown, 1 = deep sulcus
    for li, lobe in enumerate(LOBES):
        ff = f[flab == li]
        keep = np.unique(ff)
        n = len(keep)
        remap = -np.ones(len(v), np.int64); remap[keep] = np.arange(n)
        outer = remap[ff]
        inner = outer[:, ::-1] + n                      # white-matter face, flipped to face inward
        # boundary edges (used by one face only) get a wall joining pial to white: a closed slab
        e = np.concatenate([outer[:, [0, 1]], outer[:, [1, 2]], outer[:, [2, 0]]])
        key = np.sort(e, 1)
        _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
        b = e[cnt[inv.ravel()] == 1]
        walls = np.concatenate([np.stack([b[:, 1], b[:, 0], b[:, 0] + n], 1), np.stack([b[:, 1], b[:, 0] + n, b[:, 1] + n], 1)])
        tris = np.concatenate([outer, inner, walls])
        p = np.concatenate([pos[keep], wpos[keep]])
        parts[f'{lobe}_{side}'] = {
            'center': [round(float(c), 3) for c in pos[keep].mean(0)],
            'outer': int(n),
            'pos': base64.b64encode(np.round(p * CFG['quant']).astype('<i2').tobytes()).decode(),
            'shade': base64.b64encode(np.round(shade[keep] * 255).astype(np.uint8).tobytes()).decode(),
            'index': base64.b64encode(tris.astype('<u2').tobytes()).decode(),
        }

out = os.path.join(os.path.dirname(__file__), '..', 'src', 'subjects', 'brain_mesh.ts')
with open(out, 'w') as fh:
    fh.write('// Generated by tools/build_brain_mesh.py from FreeSurfer fsaverage5 pial surfaces (via nilearn). Do not edit.\n')
    fh.write(f"export const MESH_QUANT = {CFG['quant']};\n")
    fh.write('export const BRAIN_MESH: Record<string, { center: [number, number, number]; outer: number; pos: string; shade: string; index: string }> = ')
    fh.write(json.dumps(parts, separators=(',', ':')) + ';\n')
print(out, os.path.getsize(out), {k: len(base64.b64decode(p['index'])) // 6 for k, p in parts.items()})
