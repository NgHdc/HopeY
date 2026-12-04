#!/usr/bin/env python3
"""Dựng mô hình 3D low-poly chibi Cô Hai (non-la) chuẩn glTF 2.0 (.glb) tương thích Mesh2Motion.

Xuất 2 file trong assets/avatars/lab/:
  1. non-la-mesh.glb   — lưới tĩnh tư thế A-pose để thả thẳng vào https://app.mesh2motion.org/
  2. non-la-rigged.glb — cùng lưới đã gắn khung xương tên khớp Mesh2Motion + 6 clip hoạt ảnh
                         (Idle, Walk, Happy_Wave, Sad, Jump, Win_Cheer) để kiểm thử glb_to_sprite.py.

Chỉ dùng Python chuẩn + NumPy (không cần Blender).
"""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
LAB_DIR = ROOT / "assets/avatars/lab"

# Màu vật liệu lấy từ bảng màu A1 (design/themes/palettes.md)
COL_HAT_TOP = (245 / 255, 183 / 255, 26 / 255)      # vàng rơm nón lá
COL_HAT_RIM = (204 / 255, 142 / 255, 24 / 255)      # vành nón đậm
COL_HAIR    = (31 / 255, 26 / 255, 46 / 255)        # tóc đen --ink
COL_SKIN    = (255 / 255, 214 / 255, 182 / 255)     # da ấm
COL_CHEEK   = (242 / 255, 134 / 255, 134 / 255)     # má hồng
COL_EYE     = (31 / 255, 26 / 255, 46 / 255)        # mắt --ink
COL_SHIRT   = (201 / 255, 52 / 255, 32 / 255)       # áo bà ba đỏ son --accent
COL_APRON   = (255 / 255, 246 / 255, 220 / 255)     # tạp dề kem --bg
COL_PANTS   = (63 / 255, 53 / 255, 79 / 255)        # quần sẫm
COL_SHOE    = (148 / 255, 82 / 255, 40 / 255)       # guốc mộc --d1
COL_STRAP   = (201 / 255, 52 / 255, 32 / 255)       # quai nón đỏ dưới cằm

# 16 khớp chính theo quy ước tên xương của Mesh2Motion Human Rig
BONES = [
    # (name, parent_idx, world_pos)
    ("root",        -1, (0.00, 0.00, 0.00)),
    ("pelvis",       0, (0.00, 0.42, 0.00)),
    ("spine_01",     1, (0.00, 0.56, 0.00)),
    ("spine_02",     2, (0.00, 0.78, 0.00)),
    ("neck_01",      3, (0.00, 0.88, 0.00)),
    ("head",         4, (0.00, 1.06, 0.00)),
    ("upperarm_l",   3, (0.25, 0.78, 0.00)),
    ("lowerarm_l",   6, (0.42, 0.62, 0.00)),
    ("upperarm_r",   3, (-0.25, 0.78, 0.00)),
    ("lowerarm_r",   8, (-0.42, 0.62, 0.00)),
    ("thigh_l",      1, (0.11, 0.40, 0.00)),
    ("calf_l",      10, (0.11, 0.21, 0.00)),
    ("foot_l",      11, (0.11, 0.06, 0.04)),
    ("thigh_r",      1, (-0.11, 0.40, 0.00)),
    ("calf_r",      13, (-0.11, 0.21, 0.00)),
    ("foot_r",      14, (-0.11, 0.06, 0.04)),
]
BONE_ID = {name: i for i, (name, _, _) in enumerate(BONES)}


def euler_xyz_to_quat(rx_deg: float, ry_deg: float, rz_deg: float) -> list[float]:
    """Chuyển góc Euler XYZ (độ) sang quaternion glTF [x, y, z, w]."""
    rx, ry, rz = math.radians(rx_deg) / 2, math.radians(ry_deg) / 2, math.radians(rz_deg) / 2
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    # q = qz * qy * qx
    w = cx * cy * cz + sx * sy * sz
    x = sx * cy * cz - cx * sy * sz
    y = cx * sy * cz + sx * cy * sz
    z = cx * cy * sz - sx * sy * cz
    return [float(x), float(y), float(z), float(w)]


class MeshBuilder:
    def __init__(self):
        self.verts: list[tuple[float, float, float]] = []
        self.cols: list[tuple[float, float, float]] = []
        self.joints: list[tuple[int, int, int, int]] = []
        self.weights: list[tuple[float, float, float, float]] = []
        self.tris: list[tuple[int, int, int]] = []

    def add_mesh(
        self,
        verts: list[tuple[float, float, float]],
        tris: list[tuple[int, int, int]],
        color: tuple[float, float, float],
        bone: int,
        bone2: int | None = None,
        w2: float = 0.0,
    ) -> None:
        base = len(self.verts)
        b2 = bone if bone2 is None else bone2
        w1 = 1.0 - w2
        for v in verts:
            self.verts.append(v)
            self.cols.append(color)
            self.joints.append((bone, b2, 0, 0))
            self.weights.append((w1, w2, 0.0, 0.0))
        for a, b, c in tris:
            self.tris.append((base + a, base + b, base + c))

    def add_box(self, center, size, color, bone, rot_z_deg: float = 0.0):
        cx, cy, cz = center
        hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
        raw = [
            (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
            (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
        ]
        rad = math.radians(rot_z_deg)
        c, s = math.cos(rad), math.sin(rad)
        verts = [(cx + x * c - y * s, cy + x * s + y * c, cz + z) for x, y, z in raw]
        tris = [
            (4, 5, 6), (4, 6, 7),  # +Z (front)
            (1, 0, 3), (1, 3, 2),  # -Z (back)
            (5, 1, 2), (5, 2, 6),  # +X
            (0, 4, 7), (0, 7, 3),  # -X
            (7, 6, 2), (7, 2, 3),  # +Y (top)
            (0, 1, 5), (0, 5, 4),  # -Y (bottom)
        ]
        self.add_mesh(verts, tris, color, bone)

    def add_sphere(self, center, radii, color, bone, stacks: int = 8, slices: int = 12):
        cx, cy, cz = center
        rx, ry, rz = radii
        verts = [(cx, cy + ry, cz)]  # cực bắc
        for i in range(1, stacks):
            phi = math.pi * i / stacks
            sp, cp = math.sin(phi), math.cos(phi)
            for j in range(slices):
                theta = 2 * math.pi * j / slices
                x = cx + rx * sp * math.cos(theta)
                y = cy + ry * cp
                z = cz + rz * sp * math.sin(theta)
                verts.append((x, y, z))
        verts.append((cx, cy - ry, cz))  # cực nam
        south = len(verts) - 1

        tris = []
        # Nắp trên (hướng pháp tuyến ra ngoài theo chiều ngược kim đồng hồ)
        for j in range(slices):
            jn = (j + 1) % slices
            tris.append((0, 1 + jn, 1 + j))
        # Dải thân
        for i in range(stacks - 2):
            r0 = 1 + i * slices
            r1 = 1 + (i + 1) * slices
            for j in range(slices):
                jn = (j + 1) % slices
                tris.append((r0 + j, r0 + jn, r1 + jn))
                tris.append((r0 + j, r1 + jn, r1 + j))
        # Nắp dưới
        last = 1 + (stacks - 2) * slices
        for j in range(slices):
            jn = (j + 1) % slices
            tris.append((south, last + j, last + jn))

        self.add_mesh(verts, tris, color, bone)

    def add_cone(self, base_center, radius, height, color, rim_color, bone, segs: int = 16):
        """Hình nón lá Việt Nam (mặt ngoài màu rơm sáng + mặt dưới vành màu rơm đậm)."""
        cx, cy, cz = base_center
        apex = (cx, cy + height, cz)
        ring = [
            (cx + radius * math.cos(2 * math.pi * i / segs), cy, cz + radius * math.sin(2 * math.pi * i / segs))
            for i in range(segs)
        ]
        # Mặt ngoài
        verts = [apex] + ring
        tris = [(0, 1 + ((i + 1) % segs), 1 + i) for i in range(segs)]
        self.add_mesh(verts, tris, color, bone)
        # Mặt đáy nón (hơi lõm lên)
        center_in = (cx, cy + height * 0.28, cz)
        verts_in = [center_in] + ring
        tris_in = [(0, 1 + i, 1 + ((i + 1) % segs)) for i in range(segs)]
        self.add_mesh(verts_in, tris_in, rim_color, bone)

    def add_limb(self, p0, p1, r0, r1, color, bone, segs: int = 8):
        """Khối trụ vát nối 2 điểm khớp (cho cánh tay, cẳng tay, đùi, cẳng chân)."""
        a = np.array(p0, dtype=np.float32)
        b = np.array(p1, dtype=np.float32)
        axis = b - a
        length = float(np.linalg.norm(axis))
        if length < 1e-6:
            return
        u = axis / length
        ref = np.array([0.0, 0.0, 1.0], dtype=np.float32) if abs(u[2]) < 0.9 else np.array([1.0, 0.0, 0.0], dtype=np.float32)
        t1 = np.cross(u, ref)
        t1 /= np.linalg.norm(t1)
        t2 = np.cross(u, t1)

        ring0, ring1 = [], []
        for i in range(segs):
            ang = 2 * math.pi * i / segs
            d = math.cos(ang) * t1 + math.sin(ang) * t2
            ring0.append(tuple((a + r0 * d).tolist()))
            ring1.append(tuple((b + r1 * d).tolist()))

        verts = [tuple(a.tolist()), tuple(b.tolist())] + ring0 + ring1
        tris = []
        for i in range(segs):
            inext = (i + 1) % segs
            i0, i0n = 2 + i, 2 + inext
            i1, i1n = 2 + segs + i, 2 + segs + inext
            # Mặt bên
            tris.append((i0, i1, i1n))
            tris.append((i0, i1n, i0n))
            # Nắp đầu a & b
            tris.append((0, i0n, i0))
            tris.append((1, i1, i1n))
        self.add_mesh(verts, tris, color, bone)


def build_co_hai_mesh() -> MeshBuilder:
    """Dựng nhân vật low-poly chibi Cô Hai (tỷ lệ chibi ~2.5 đầu, khớp phong cách non-la.png)."""
    mb = MeshBuilder()

    # 1. Đầu chibi tròn ấm + tóc đen phía sau/hai bên + 2 mắt & má hồng phía trước (+Z)
    head_b = BONE_ID["head"]
    mb.add_sphere((0.0, 1.14, 0.0), (0.26, 0.24, 0.24), COL_SKIN, head_b, stacks=8, slices=14)
    # Mái tóc đen ôm 2 bên & sau đầu
    mb.add_sphere((0.0, 1.18, -0.05), (0.27, 0.24, 0.23), COL_HAIR, head_b, stacks=7, slices=12)
    mb.add_box((-0.22, 1.07, 0.04), (0.09, 0.19, 0.16), COL_HAIR, head_b)
    mb.add_box((0.22, 1.07, 0.04), (0.09, 0.19, 0.16), COL_HAIR, head_b)
    # 2 mắt đen rõ trên mặt (+Z)
    mb.add_box((-0.085, 1.13, 0.235), (0.045, 0.075, 0.03), COL_EYE, head_b)
    mb.add_box((0.085, 1.13, 0.235), (0.045, 0.075, 0.03), COL_EYE, head_b)
    # 2 má hồng xinh
    mb.add_box((-0.145, 1.06, 0.225), (0.055, 0.035, 0.025), COL_CHEEK, head_b)
    mb.add_box((0.145, 1.06, 0.225), (0.055, 0.035, 0.025), COL_CHEEK, head_b)
    # Quai nón đỏ dưới cằm (không vắt ngang mặt — đúng góp ý A2p)
    mb.add_box((0.0, 0.92, 0.11), (0.24, 0.035, 0.06), COL_STRAP, head_b)
    # Nón lá Việt Nam rộng vành đỉnh nhọn
    mb.add_cone((0.0, 1.30, 0.0), 0.56, 0.27, COL_HAT_TOP, COL_HAT_RIM, head_b, segs=16)

    # 2. Thân áo bà ba đỏ son + tạp dề kem phía trước
    mb.add_box((0.0, 0.65, 0.0), (0.42, 0.42, 0.27), COL_SHIRT, BONE_ID["spine_01"])
    mb.add_box((0.0, 0.78, 0.0), (0.46, 0.20, 0.28), COL_SHIRT, BONE_ID["spine_02"])
    # Tạp dề kem trắng nổi bật phía trước (+Z)
    mb.add_box((0.0, 0.62, 0.145), (0.26, 0.34, 0.04), COL_APRON, BONE_ID["spine_01"])
    # Hông & vạt áo
    mb.add_box((0.0, 0.43, 0.0), (0.40, 0.15, 0.26), COL_PANTS, BONE_ID["pelvis"])

    # 3. Hai cánh tay tư thế A-pose (duỗi chéo xuống 40° chuẩn Mesh2Motion)
    # Trái (+X)
    mb.add_limb((0.23, 0.78, 0.0), (0.42, 0.62, 0.0), 0.085, 0.072, COL_SHIRT, BONE_ID["upperarm_l"])
    mb.add_limb((0.42, 0.62, 0.0), (0.55, 0.47, 0.02), 0.068, 0.060, COL_SHIRT, BONE_ID["lowerarm_l"])
    mb.add_sphere((0.57, 0.45, 0.03), (0.075, 0.075, 0.075), COL_SKIN, BONE_ID["lowerarm_l"], stacks=6, slices=8)
    # Phải (-X)
    mb.add_limb((-0.23, 0.78, 0.0), (-0.42, 0.62, 0.0), 0.085, 0.072, COL_SHIRT, BONE_ID["upperarm_r"])
    mb.add_limb((-0.42, 0.62, 0.0), (-0.55, 0.47, 0.02), 0.068, 0.060, COL_SHIRT, BONE_ID["lowerarm_r"])
    mb.add_sphere((-0.57, 0.45, 0.03), (0.075, 0.075, 0.075), COL_SKIN, BONE_ID["lowerarm_r"], stacks=6, slices=8)

    # 4. Hai chân + guốc mộc nâu
    for side, sign in (("l", 1.0), ("r", -1.0)):
        x = sign * 0.11
        mb.add_limb((x, 0.40, 0.0), (x, 0.21, 0.0), 0.095, 0.082, COL_PANTS, BONE_ID[f"thigh_{side}"])
        mb.add_limb((x, 0.21, 0.0), (x, 0.06, 0.0), 0.080, 0.072, COL_PANTS, BONE_ID[f"calf_{side}"])
        mb.add_box((x, 0.04, 0.05), (0.14, 0.08, 0.20), COL_SHOE, BONE_ID[f"foot_{side}"])

    return mb


def make_animations() -> list[dict]:
    """Tạo 6 clip hoạt ảnh xương khớp tương ứng 6 hàng sprite sheet (gồm 3 clip cốt lõi Mesh2Motion: Walk, Jump, Happy_Wave)."""
    def q(rx=0.0, ry=0.0, rz=0.0):
        return euler_xyz_to_quat(rx, ry, rz)

    pelvis_y0 = BONES[BONE_ID["pelvis"]][2][1]

    def clip(name: str, times: list[float], tracks: list[tuple[str, str, list[list[float]]]]):
        return {"name": name, "times": times, "tracks": tracks}

    # 1. Idle (thở nhịp nhàng + nghiêng đầu nhẹ)
    idle = clip("Idle", [0.0, 0.5, 1.0], [
        ("pelvis", "translation", [[0.0, pelvis_y0, 0.0], [0.0, pelvis_y0 - 0.03, 0.0], [0.0, pelvis_y0, 0.0]]),
        ("head", "rotation", [q(0, 0, -3), q(4, 0, 3), q(0, 0, -3)]),
        ("upperarm_l", "rotation", [q(0, 0, -14), q(0, 0, -20), q(0, 0, -14)]),
        ("upperarm_r", "rotation", [q(0, 0, 14), q(0, 0, 20), q(0, 0, 14)]),
    ])

    # 2. Walk (bước đi tự nhiên: chân tay đánh chéo nhau + gối co + nhún hông)
    walk = clip("Walk", [0.0, 0.25, 0.50, 0.75, 1.0], [
        ("pelvis", "translation", [
            [0.0, pelvis_y0 + 0.02, 0.0], [0.0, pelvis_y0 - 0.04, 0.0],
            [0.0, pelvis_y0 + 0.02, 0.0], [0.0, pelvis_y0 - 0.04, 0.0], [0.0, pelvis_y0 + 0.02, 0.0],
        ]),
        ("spine_01", "rotation", [q(5, 10, 0), q(5, 0, 0), q(5, -10, 0), q(5, 0, 0), q(5, 10, 0)]),
        ("thigh_l", "rotation", [q(-42, 0, 0), q(0, 0, 0), q(36, 0, 0), q(0, 0, 0), q(-42, 0, 0)]),
        ("calf_l",  "rotation", [q(12, 0, 0),  q(40, 0, 0), q(10, 0, 0), q(5, 0, 0),  q(12, 0, 0)]),
        ("thigh_r", "rotation", [q(36, 0, 0),  q(0, 0, 0), q(-42, 0, 0), q(0, 0, 0), q(36, 0, 0)]),
        ("calf_r",  "rotation", [q(10, 0, 0),  q(5, 0, 0), q(12, 0, 0),  q(40, 0, 0), q(10, 0, 0)]),
        ("upperarm_l", "rotation", [q(34, 0, -18), q(0, 0, -18), q(-34, 0, -18), q(0, 0, -18), q(34, 0, -18)]),
        ("upperarm_r", "rotation", [q(-34, 0, 18), q(0, 0, 18), q(34, 0, 18), q(0, 0, 18), q(-34, 0, 18)]),
    ])

    # 3. Happy_Wave (vui mừng vẫy tay phải cao + nhảy nhẹ)
    happy = clip("Happy_Wave", [0.0, 0.33, 0.66, 1.0], [
        ("pelvis", "translation", [
            [0.0, pelvis_y0, 0.0], [0.0, pelvis_y0 + 0.11, 0.0],
            [0.0, pelvis_y0 + 0.03, 0.0], [0.0, pelvis_y0, 0.0],
        ]),
        ("head", "rotation", [q(-4, 0, -8), q(-8, 0, 8), q(-4, 0, -6), q(-4, 0, -8)]),
        # Tay phải (-X) giơ cao vẫy qua lại
        ("upperarm_r", "rotation", [q(0, 0, -82), q(0, 0, -108), q(0, 0, -76), q(0, 0, -82)]),
        ("lowerarm_r", "rotation", [q(0, 0, -25), q(0, 0, 22), q(0, 0, -25), q(0, 0, -25)]),
        # Tay trái (+X) giơ lên vui vẻ
        ("upperarm_l", "rotation", [q(0, 0, 52), q(0, 0, 74), q(0, 0, 52), q(0, 0, 52)]),
    ])

    # 4. Sad (buồn cúi đầu vừa phải để không bị vành nón che kín mặt, vai rũ xuống)
    sad = clip("Sad", [0.0, 0.5, 1.0], [
        ("pelvis", "translation", [[0.0, pelvis_y0 - 0.03, 0.0], [0.0, pelvis_y0 - 0.07, 0.0], [0.0, pelvis_y0 - 0.05, 0.0]]),
        ("spine_01", "rotation", [q(8, 0, 0), q(12, 0, 0), q(10, 0, 0)]),
        ("head", "rotation", [q(10, 0, 0), q(15, 0, -6), q(13, 0, 6)]),
        ("upperarm_l", "rotation", [q(12, 0, -34), q(18, 0, -38), q(15, 0, -36)]),
        ("upperarm_r", "rotation", [q(12, 0, 34), q(18, 0, 38), q(15, 0, 36)]),
    ])

    # 5. Jump (lấy đà khuỵu gối -> bật cao giơ hai tay -> rơi xuống -> đáp đất)
    jump = clip("Jump", [0.0, 0.33, 0.66, 1.0], [
        ("pelvis", "translation", [
            [0.0, pelvis_y0 - 0.10, 0.0],   # khuỵu lấy đà
            [0.0, pelvis_y0 + 0.34, 0.0],   # bật cao đỉnh
            [0.0, pelvis_y0 + 0.16, 0.0],   # đang rơi
            [0.0, pelvis_y0 - 0.06, 0.0],   # tiếp đất nén nhẹ
        ]),
        ("spine_01", "rotation", [q(14, 0, 0), q(-8, 0, 0), q(4, 0, 0), q(10, 0, 0)]),
        ("thigh_l", "rotation", [q(-36, 0, 0), q(-52, 0, 0), q(-15, 0, 0), q(-22, 0, 0)]),
        ("calf_l",  "rotation", [q(48, 0, 0),  q(72, 0, 0),  q(20, 0, 0),  q(32, 0, 0)]),
        ("thigh_r", "rotation", [q(-36, 0, 0), q(-32, 0, 0), q(-10, 0, 0), q(-22, 0, 0)]),
        ("calf_r",  "rotation", [q(48, 0, 0),  q(55, 0, 0),  q(15, 0, 0),  q(32, 0, 0)]),
        ("upperarm_l", "rotation", [q(28, 0, -24), q(0, 0, 92), q(0, 0, 48), q(15, 0, -20)]),
        ("upperarm_r", "rotation", [q(28, 0, 24),  q(0, 0, -92), q(0, 0, -48), q(15, 0, 20)]),
    ])

    # 6. Win_Cheer (ăn mừng 6 khung: nhảy giơ hai tay vẫy liên hoàn)
    win = clip("Win_Cheer", [0.0, 0.2, 0.4, 0.6, 0.8, 1.0], [
        ("pelvis", "translation", [
            [0.0, pelvis_y0, 0.0], [0.0, pelvis_y0 + 0.22, 0.0], [0.0, pelvis_y0, 0.0],
            [0.0, pelvis_y0 + 0.20, 0.0], [0.0, pelvis_y0 + 0.04, 0.0], [0.0, pelvis_y0, 0.0],
        ]),
        ("spine_01", "rotation", [
            q(0, 0, -8), q(-6, 0, 10), q(0, 0, -10), q(-6, 0, 10), q(0, 0, 0), q(0, 0, -8),
        ]),
        ("upperarm_l", "rotation", [
            q(0, 0, 82), q(0, 0, 112), q(0, 0, 72), q(0, 0, 112), q(0, 0, 85), q(0, 0, 82),
        ]),
        ("upperarm_r", "rotation", [
            q(0, 0, -82), q(0, 0, -112), q(0, 0, -72), q(0, 0, -112), q(0, 0, -85), q(0, 0, -82),
        ]),
        ("thigh_l", "rotation", [q(0, 0, 0), q(-26, 0, 0), q(0, 0, 0), q(14, 0, 0), q(0, 0, 0), q(0, 0, 0)]),
        ("thigh_r", "rotation", [q(0, 0, 0), q(14, 0, 0), q(0, 0, 0), q(-26, 0, 0), q(0, 0, 0), q(0, 0, 0)]),
    ])

    return [idle, walk, happy, sad, jump, win]


def write_glb(path: Path, mb: MeshBuilder, rigged: bool) -> None:
    bin_buf = bytearray()
    buffer_views = []
    accessors = []

    def add_buffer_view(raw_bytes: bytes, target: int | None = None) -> int:
        while len(bin_buf) % 4 != 0:
            bin_buf.append(0)
        offset = len(bin_buf)
        bin_buf.extend(raw_bytes)
        bv = {"buffer": 0, "byteOffset": offset, "byteLength": len(raw_bytes)}
        if target is not None:
            bv["target"] = target
        idx = len(buffer_views)
        buffer_views.append(bv)
        return idx

    def add_accessor(arr: np.ndarray, comp_type: int, acc_type: str, target: int | None = None, minmax: bool = False) -> int:
        bv_idx = add_buffer_view(arr.tobytes(), target=target)
        acc = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if minmax:
            if arr.ndim == 1:
                acc["min"] = [float(arr.min())]
                acc["max"] = [float(arr.max())]
            else:
                acc["min"] = [float(x) for x in arr.min(axis=0)]
                acc["max"] = [float(x) for x in arr.max(axis=0)]
        idx = len(accessors)
        accessors.append(acc)
        return idx

    pos_arr = np.array(mb.verts, dtype=np.float32)
    col_arr = np.array(mb.cols, dtype=np.float32)
    idx_arr = np.array(mb.tris, dtype=np.uint16).reshape(-1)

    pos_acc = add_accessor(pos_arr, 5126, "VEC3", target=34962, minmax=True)
    col_acc = add_accessor(col_arr, 5126, "VEC3", target=34962)
    idx_acc = add_accessor(idx_arr, 5123, "SCALAR", target=34963)

    attributes = {"POSITION": pos_acc, "COLOR_0": col_acc}
    nodes: list[dict] = []
    skins: list[dict] = []
    animations: list[dict] = []

    if rigged:
        j_arr = np.array(mb.joints, dtype=np.uint16)
        w_arr = np.array(mb.weights, dtype=np.float32)
        attributes["JOINTS_0"] = add_accessor(j_arr, 5123, "VEC4", target=34962)
        attributes["WEIGHTS_0"] = add_accessor(w_arr, 5126, "VEC4", target=34962)

        # Tạo 16 node xương khớp theo thứ tự BONES (index 0..15), node 16 là mesh skinned
        children_map: dict[int, list[int]] = {i: [] for i in range(len(BONES))}
        for i, (_, parent, _) in enumerate(BONES):
            if parent >= 0:
                children_map[parent].append(i)

        ibms = np.zeros((len(BONES), 4, 4), dtype=np.float32)
        for i, (name, parent, wpos) in enumerate(BONES):
            if parent >= 0:
                ppos = BONES[parent][2]
                local_t = [wpos[0] - ppos[0], wpos[1] - ppos[1], wpos[2] - ppos[2]]
            else:
                local_t = list(wpos)
            nd: dict = {"name": name, "translation": local_t}
            if children_map[i]:
                nd["children"] = children_map[i]
            nodes.append(nd)
            # IBM = nghịch đảo dịch chuyển bind-pose (lưu column-major theo chuẩn glTF)
            m = np.eye(4, dtype=np.float32)
            m[0, 3], m[1, 3], m[2, 3] = -wpos[0], -wpos[1], -wpos[2]
            ibms[i] = m.T

        ibm_acc = add_accessor(ibms.reshape(len(BONES), 16), 5126, "MAT4")
        skins.append({
            "name": "Mesh2Motion_HumanRig",
            "inverseBindMatrices": ibm_acc,
            "joints": list(range(len(BONES))),
            "skeleton": 0,
        })
        mesh_node_idx = len(nodes)
        nodes.append({"name": "CoHai_Mesh", "mesh": 0, "skin": 0})
        scene_nodes = [0, mesh_node_idx]

        # Đóng gói 6 clip hoạt ảnh vào glTF animations
        for clip in make_animations():
            t_arr = np.array(clip["times"], dtype=np.float32)
            t_acc = add_accessor(t_arr, 5126, "SCALAR", minmax=True)
            samplers = []
            channels = []
            for bone_name, prop, values in clip["tracks"]:
                v_arr = np.array(values, dtype=np.float32)
                v_type = "VEC4" if prop == "rotation" else "VEC3"
                v_acc = add_accessor(v_arr, 5126, v_type)
                s_idx = len(samplers)
                samplers.append({"input": t_acc, "interpolation": "LINEAR", "output": v_acc})
                channels.append({"sampler": s_idx, "target": {"node": BONE_ID[bone_name], "path": prop}})
            animations.append({"name": clip["name"], "samplers": samplers, "channels": channels})
    else:
        nodes.append({"name": "CoHai_Mesh", "mesh": 0})
        scene_nodes = [0]

    while len(bin_buf) % 4 != 0:
        bin_buf.append(0)

    gltf: dict = {
        "asset": {
            "version": "2.0",
            "generator": "Monopoly tools/art/make_chibi_glb.py (Mesh2Motion compatible)",
        },
        "scene": 0,
        "scenes": [{"name": "CoHai", "nodes": scene_nodes}],
        "nodes": nodes,
        "materials": [{
            "name": "CoHai_FlatMat",
            "pbrMetallicRoughness": {
                "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                "metallicFactor": 0.0,
                "roughnessFactor": 0.9,
            },
        }],
        "meshes": [{
            "name": "CoHai_Chibi",
            "primitives": [{
                "attributes": attributes,
                "indices": idx_acc,
                "material": 0,
                "mode": 4,
            }],
        }],
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_buf)}],
    }
    if skins:
        gltf["skins"] = skins
    if animations:
        gltf["animations"] = animations

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    j_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    b_chunk = struct.pack("<II", len(bin_buf), 0x004E4942) + bytes(bin_buf)

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + j_chunk + b_chunk)
    print(f"Wrote {path} ({path.stat().st_size} B, {len(mb.verts)} verts, {len(mb.tris)} tris, rigged={rigged})")


def main() -> None:
    mb = build_co_hai_mesh()
    write_glb(LAB_DIR / "non-la-mesh.glb", mb, rigged=False)
    write_glb(LAB_DIR / "non-la-rigged.glb", mb, rigged=True)


if __name__ == "__main__":
    main()
