"""Optional offline fit for Iona's sculpt. Run from the repo root with
mediapipe 0.10.21 and scipy. The game uses the checked-in depth controls.
Only measures geometry. The texture remains the original WebP.
"""
from pathlib import Path
import numpy as np
import cv2
import mediapipe as mp
from scipy.interpolate import RBFInterpolator
with mp.solutions.face_mesh.FaceMesh(static_image_mode=True, refine_landmarks=True) as fit:
    image = cv2.imread("docs/assets/iona.webp")
    marks = fit.process(image[:, :, ::-1]).multi_face_landmarks[0].landmark
v = np.array([[p.x, p.y, p.z] for p in marks])[:468] * 1254
# Remove capture yaw. Anchor the hairline, temples and orbital cavities
# outside the measured front plane before fitting a thin plate spline.
v[:, 2] -= .026 * (v[:, 0] - 635)
extra = [[635, 64, -25], [635, 147, -73]]
for side in [-1, 1]:
    extra.extend([[635 + side * x, y, z] for x, y, z in [
        (207, 115, 11), (328, 188, 114), (402, 305, 253),
        (422, 568, 474), (382, 881, 387), (276, 1060, 273),
        (171, 516, -26), (211, 515, -13), (145, 517, -23)]])
v = np.vstack((v, extra))
surface = RBFInterpolator(v[:, :2], v[:, 2], smoothing=180, kernel='thin_plate_spline')
samples = np.mgrid[40:1221:20, 190:1071:20].reshape(2, -1).T
grid = np.round(surface(samples[:, ::-1])).astype(int).reshape(-1,45)
Path("docs/iona-depth.js").write_text("// Iona, front depth controls in registration pixels. See tools/iona-depth.py.\nexport const depth=[\n"+
    ''.join(" "+','.join(map(str,row))+",\n" for row in grid)+"]\n")
