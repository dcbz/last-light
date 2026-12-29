"""Register both portraits to the sculpt grid. Same offline tools as iona-depth.py."""
from pathlib import Path
import numpy as np
import cv2
import mediapipe as mp
from scipy.interpolate import RBFInterpolator

atlas = cv2.imread('docs/assets/keepers.webp')
assert atlas.shape[:2] == (887, 1774)
out = ['// Sculpt depths from tools/keeper-depth.py. Same grid as iona-depth.js.']
samples = np.mgrid[40:1221:20, 190:1071:20].reshape(2, -1).T[:, ::-1]
with mp.solutions.face_mesh.FaceMesh(static_image_mode=True, refine_landmarks=True) as fit:
    for name, start, cx, scale in [('plan', 0, 446, .835), ('shop', 887, 453, .81)]:
        image = atlas[:, start:start+887, ::-1]
        marks = fit.process(image).multi_face_landmarks[0].landmark
        v = np.array([[p.x, p.y, p.z] for p in marks[:468]]) * 887
        print(name, v[[33, 133, 362, 263, 61, 291, 13, 152]])
        v[:, 0] = 635 + (v[:, 0]-cx)/.88
        v[:, 1] = 520 + (v[:, 1]-330)/scale
        v[:, 2] /= .88
        # Level the temples, then anchor the sockets and cranial envelope.
        v[:, 2] -= (v[:, 0]-635)*(v[263, 2]-v[33, 2])/(v[263, 0]-v[33, 0])
        anchors = [[635, 75, -28], [635, 160, -60]]
        for side in (-1, 1):
            anchors.extend([[635+side*x, y, z] for x,y,z in [
                (275, 147, 100), (412, 326, 315), (426, 541, 450),
                (385, 906, 372), (285, 1054, 266), (175, 517, -21),
                (211, 514, -11), (141, 517, -19)]])
        v = np.vstack([v, anchors])
        rbf = RBFInterpolator(v[:, :2], v[:, 2], smoothing=210)
        grid = np.round(rbf(samples)).astype(int).reshape(-1,45)
        out.append(f'export const {name}=[')
        out.extend(' '+','.join(map(str,row))+',' for row in grid)
        out.append(']')
Path('docs/keeper-depth.js').write_text('\n'.join(out)+'\n')
