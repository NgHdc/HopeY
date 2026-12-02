#!/usr/bin/env python3
"""Chuyển file 3D GLB có khung xương & hoạt ảnh (Mesh2Motion / Blender) thành sprite sheet pixel 32×32.

Chỉ dùng Python chuẩn + Pillow + NumPy (không cần Blender hay Three.js).
Hỗ trợ đầy đủ glTF 2.0 binary (.glb): meshes, materials/vertex colors/baseColorTexture,
skins (JOINTS_0, WEIGHTS_0, inverseBindMatrices), animations (translation/rotation/scale).

Ví dụ:
    python -I tools/art/glb_to_sprite.py assets/avatars/lab/non-la-rigged.glb ^
        -o assets/avatars/lab/non-la-3d.png --palette vietnam
"""
from __future__ import annotations

import argparse
import io
import json
import math
import struct
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image


# Bảng màu A1 rút gọn (design/themes/palettes.md + 3 sắc độ cho từng vật liệu)
PALETTES: dict[str, list[tuple[int, int, int]]] = {
    "vietnam": [
        # Mực & tối
        (31, 26, 46),     # --ink
        (63, 53, 79),     # quần tối / tóc sáng
        (80, 70, 100),    # --ink-2
        # Trắng & kem
        (255, 255, 255),
        (255, 246, 220),  # --bg
        (255, 232, 176),  # --surface-2
        (222, 194, 143),
        # Da người (3 sắc độ)
        (255, 222, 196),
        (244, 194, 158),
        (209, 148, 114),
        (242, 134, 134),  # má hồng
        # Đỏ son (--accent)
        (236, 90, 66),
        (201, 52, 32),
        (142, 32, 20),
        # Vàng mai / rơm nón lá (--accent-2)
        (255, 232, 122),
        (245, 183, 26),
        (204, 142, 24),
        (156, 102, 20),
        # Gỗ / nâu đất (--d1)
        (196, 122, 66),
        (148, 82, 40),
        (102, 53, 24),
        # Xanh lá (--good)
        (68, 178, 106),
        (26, 125, 67),
        (18, 86, 46),
        # Xanh lam / ngọc (--d2 / --util)
        (100, 180, 240),
        (29, 115, 178),
        (23, 125, 140),
        # Hồng sen / tím (--d4)
        (235, 110, 166),
        (212, 63, 132),
        (127, 56, 173),
    ],
    "classic": [
        (27, 38, 59),     # --ink
        (69, 85, 112),    # --ink-2
        (255, 255, 255),
        (244, 248, 253),  # --bg
        (225, 237, 249),  # --surface-2
        (255, 222, 196),
        (244, 194, 158),
        (209, 148, 114),
        (232, 102, 58),
        (199, 70, 30),    # --accent
        (142, 46, 18),
        (86, 154, 224),
        (37, 112, 196),   # --accent-2
        (24, 78, 145),
        (240, 180, 28),
        (196, 138, 14),
        (27, 125, 68),
        (189, 62, 109),
        (148, 88, 50),
    ],
}

INK_BY_PALETTE = {
    "vietnam": (31, 26, 46, 255),
    "classic": (27, 38, 59, 255),
}

# Bố cục 6 hàng chuẩn của assets/avatars/<map>/avatars.json (192x192 = 6x6 ô 32x32)
DEFAULT_ROWS = [
    ("idle", 4, 0.0),
    ("walk", 4, 28.0),   # hơi xoay nghiêng 28° sang phải để nhìn rõ sải bước
    ("happy", 4, 0.0),
    ("sad", 3, 0.0),
    ("jump", 4, 14.0),
    ("win", 6, 0.0),
]

CLIP_ALIASES = {
    "idle": ("idle", "stand", "breath", "wait"),
    "walk": ("walk", "run", "jog", "move", "locomotion"),
    "happy": ("happy", "wave", "greet", "hello", "clap"),
    "sad": ("sad", "defeat", "cry", "lose", "hurt", "bow"),
    "jump": ("jump", "hop", "leap"),
    "win": ("win", "victory", "cheer", "dance", "celebrate", "happy"),
}

COMPONENT_DTYPE = {
    5120: np.int8,
    5121: np.uint8,
    5122: np.int16,
    5123: np.uint16,
    5125: np.uint32,
    5126: np.float32,
}

TYPE_COUNT = {
    "SCALAR": 1,
    "VEC2": 2,
    "VEC3": 3,
    "VEC4": 4,
    "MAT2": 4,
    "MAT3": 9,
    "MAT4": 16,
}


# ------------------------------------------------------------------
# Toán 3D (Ma trận 4x4 & Quaternion chuẩn glTF [x, y, z, w])
# ------------------------------------------------------------------
def quat_to_mat4(q: np.ndarray) -> np.ndarray:
    x, y, z, w = q
    n = math.sqrt(x * x + y * y + z * z + w * w)
    if n < 1e-12:
        return np.eye(4, dtype=np.float32)
    x, y, z, w = x / n, y / n, z / n, w / n
    xx, yy, zz = x * x, y * y, z * z
    xy, xz, yz = x * y, x * z, y * z
    wx, wy, wz = w * x, w * y, w * z
    return np.array([
        [1 - 2 * (yy + zz), 2 * (xy - wz),     2 * (xz + wy),     0.0],
        [2 * (xy + wz),     1 - 2 * (xx + zz), 2 * (yz - wx),     0.0],
        [2 * (xz - wy),     2 * (yz + wx),     1 - 2 * (xx + yy), 0.0],
        [0.0,               0.0,               0.0,               1.0],
    ], dtype=np.float32)


def trs_matrix(t, r, s) -> np.ndarray:
    m = quat_to_mat4(np.asarray(r, dtype=np.float32))
    m[0, :3] *= s[0]
    m[1, :3] *= s[1]
    m[2, :3] *= s[2]
    m[0, 3] = t[0]
    m[1, 3] = t[1]
    m[2, 3] = t[2]
    return m


def slerp(q0: np.ndarray, q1: np.ndarray, alpha: float) -> np.ndarray:
    dot = float(np.dot(q0, q1))
    if dot < 0.0:
        q1 = -q1
        dot = -dot
    if dot > 0.9995:
        out = q0 + alpha * (q1 - q0)
        return out / (np.linalg.norm(out) + 1e-12)
    theta_0 = math.acos(max(-1.0, min(1.0, dot)))
    theta = theta_0 * alpha
    sin_theta = math.sin(theta)
    sin_theta_0 = math.sin(theta_0)
    s0 = math.cos(theta) - dot * sin_theta / sin_theta_0
    s1 = sin_theta / sin_theta_0
    return s0 * q0 + s1 * q1


def rot_y_mat3(deg: float) -> np.ndarray:
    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    return np.array([
        [c, 0.0, s],
        [0.0, 1.0, 0.0],
        [-s, 0.0, c],
    ], dtype=np.float32)


def rot_x_mat3(deg: float) -> np.ndarray:
    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    return np.array([
        [1.0, 0.0, 0.0],
        [0.0, c, -s],
        [0.0, s, c],
    ], dtype=np.float32)


# ------------------------------------------------------------------
# Đọc GLB (glTF 2.0 binary)
# ------------------------------------------------------------------
class GLBModel:
    def __init__(self, path: Path):
        data = path.read_bytes()
        if len(data) < 20:
            raise ValueError(f"File GLB quá ngắn: {path}")
        magic, version, total_len = struct.unpack_from("<III", data, 0)
        if magic != 0x46546C67 or version != 2:
            raise ValueError(f"Không phải glTF 2.0 GLB hợp lệ: {path}")

        offset = 12
        gltf_json = None
        bin_chunk = b""
        while offset + 8 <= len(data):
            chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
            offset += 8
            chunk_data = data[offset:offset + chunk_len]
            offset += chunk_len
            if chunk_type == 0x4E4F534A:
                gltf_json = json.loads(chunk_data.decode("utf-8"))
            elif chunk_type == 0x004E4942:
                bin_chunk = chunk_data

        if gltf_json is None:
            raise ValueError(f"Thiếu JSON chunk trong GLB: {path}")

        self.gltf: dict[str, Any] = gltf_json
        self.bin: bytes = bin_chunk
        self.nodes: list[dict[str, Any]] = gltf_json.get("nodes", [])
        self.parents: list[int] = [-1] * len(self.nodes)
        for idx, node in enumerate(self.nodes):
            for child in node.get("children", []):
                self.parents[child] = idx

        self.textures: list[np.ndarray | None] = self._load_textures()
        self.animations: dict[str, dict[str, Any]] = self._parse_animations()
        self.primitives: list[dict[str, Any]] = self._parse_primitives()

    def read_accessor(self, acc_idx: int) -> np.ndarray:
        acc = self.gltf["accessors"][acc_idx]
        bv = self.gltf["bufferViews"][acc["bufferView"]]
        dtype = np.dtype(COMPONENT_DTYPE[acc["componentType"]])
        comp_count = TYPE_COUNT[acc["type"]]
        count = acc["count"]
        byte_offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        elem_size = dtype.itemsize * comp_count
        stride = bv.get("byteStride", elem_size)

        if stride == elem_size:
            raw = np.frombuffer(self.bin, dtype=dtype, count=count * comp_count, offset=byte_offset)
            arr = raw.reshape((count, comp_count)) if comp_count > 1 else raw.copy()
        else:
            arr = np.empty((count, comp_count), dtype=dtype)
            for i in range(count):
                off = byte_offset + i * stride
                arr[i] = np.frombuffer(self.bin, dtype=dtype, count=comp_count, offset=off)
            if comp_count == 1:
                arr = arr[:, 0]

        if acc.get("normalized", False):
            if dtype == np.uint8:
                arr = arr.astype(np.float32) / 255.0
            elif dtype == np.uint16:
                arr = arr.astype(np.float32) / 65535.0
            elif dtype == np.int8:
                arr = np.maximum(arr.astype(np.float32) / 127.0, -1.0)
            elif dtype == np.int16:
                arr = np.maximum(arr.astype(np.float32) / 32767.0, -1.0)

        if acc["type"] == "MAT4":
            # glTF lưu ma trận theo column-major -> reshape (count, 4, 4) rồi transpose trục (0, 2, 1)
            arr = arr.astype(np.float32).reshape((count, 4, 4)).transpose(0, 2, 1)
        return arr

    def _load_textures(self) -> list[np.ndarray | None]:
        images_meta = self.gltf.get("images", [])
        decoded_images: list[np.ndarray | None] = []
        for img_meta in images_meta:
            if "bufferView" in img_meta:
                bv = self.gltf["bufferViews"][img_meta["bufferView"]]
                off = bv.get("byteOffset", 0)
                length = bv["byteLength"]
                im = Image.open(io.BytesIO(self.bin[off:off + length])).convert("RGBA")
                decoded_images.append(np.asarray(im, dtype=np.uint8))
            else:
                decoded_images.append(None)

        textures: list[np.ndarray | None] = []
        for tex in self.gltf.get("textures", []):
            src = tex.get("source")
            textures.append(decoded_images[src] if src is not None and src < len(decoded_images) else None)
        return textures

    def _parse_animations(self) -> dict[str, dict[str, Any]]:
        result: dict[str, dict[str, Any]] = {}
        for idx, anim in enumerate(self.gltf.get("animations", [])):
            name = anim.get("name") or f"anim_{idx}"
            samplers = []
            duration = 0.0
            for s in anim.get("samplers", []):
                times = self.read_accessor(s["input"]).astype(np.float32).reshape(-1)
                values = self.read_accessor(s["output"]).astype(np.float32)
                if len(times) > 0:
                    duration = max(duration, float(times[-1]))
                samplers.append({
                    "times": times,
                    "values": values,
                    "interp": s.get("interpolation", "LINEAR"),
                })
            channels = []
            for ch in anim.get("channels", []):
                target = ch.get("target", {})
                if "node" not in target:
                    continue
                channels.append({
                    "node": target["node"],
                    "path": target["path"],
                    "sampler": samplers[ch["sampler"]],
                })
            result[name] = {"name": name, "duration": duration, "channels": channels}
        return result

    def _parse_primitives(self) -> list[dict[str, Any]]:
        meshes = self.gltf.get("meshes", [])
        materials = self.gltf.get("materials", [])
        skins = self.gltf.get("skins", [])
        prims: list[dict[str, Any]] = []

        for node_idx, node in enumerate(self.nodes):
            if "mesh" not in node:
                continue
            mesh = meshes[node["mesh"]]
            skin_idx = node.get("skin")
            skin_data = None
            if skin_idx is not None:
                skin = skins[skin_idx]
                joints = skin["joints"]
                if "inverseBindMatrices" in skin:
                    ibms = self.read_accessor(skin["inverseBindMatrices"])
                else:
                    ibms = np.repeat(np.eye(4, dtype=np.float32)[None, :, :], len(joints), axis=0)
                skin_data = {"joints": joints, "ibms": ibms}

            for prim in mesh.get("primitives", []):
                if prim.get("mode", 4) != 4:
                    continue
                attrs = prim["attributes"]
                pos = self.read_accessor(attrs["POSITION"]).astype(np.float32)
                n_verts = len(pos)
                if "indices" in prim:
                    indices = self.read_accessor(prim["indices"]).astype(np.int32).reshape(-1, 3)
                else:
                    indices = np.arange(n_verts, dtype=np.int32).reshape(-1, 3)

                if "NORMAL" in attrs:
                    normals = self.read_accessor(attrs["NORMAL"]).astype(np.float32)
                else:
                    normals = self._compute_normals(pos, indices)

                # Màu vật liệu / đỉnh / texture
                base_col = np.array([220.0, 220.0, 220.0], dtype=np.float32)
                tex = None
                uvs = None
                if "material" in prim:
                    mat = materials[prim["material"]]
                    pbr = mat.get("pbrMetallicRoughness", {})
                    if "baseColorFactor" in pbr:
                        bcf = pbr["baseColorFactor"]
                        base_col = np.array([bcf[0] * 255.0, bcf[1] * 255.0, bcf[2] * 255.0], dtype=np.float32)
                    if "baseColorTexture" in pbr and "TEXCOORD_0" in attrs:
                        tidx = pbr["baseColorTexture"]["index"]
                        if tidx < len(self.textures) and self.textures[tidx] is not None:
                            tex = self.textures[tidx]
                            uvs = self.read_accessor(attrs["TEXCOORD_0"]).astype(np.float32)

                if "COLOR_0" in attrs:
                    vcol = self.read_accessor(attrs["COLOR_0"]).astype(np.float32)
                    if vcol.max() <= 1.01:
                        vcol = vcol * 255.0
                    vert_colors = np.clip(vcol[:, :3] * (base_col / 255.0), 0, 255)
                else:
                    vert_colors = np.tile(base_col[None, :], (n_verts, 1))

                # Nếu có texture, lấy màu trung bình trên từng tam giác từ tâm UV (nhanh và rất hợp low-poly pixel)
                tri_colors = vert_colors[indices].mean(axis=1)
                if tex is not None and uvs is not None:
                    th, tw = tex.shape[:2]
                    tri_uv = uvs[indices].mean(axis=1)
                    u = np.clip((tri_uv[:, 0] % 1.0) * (tw - 1), 0, tw - 1).astype(np.int32)
                    v = np.clip((tri_uv[:, 1] % 1.0) * (th - 1), 0, th - 1).astype(np.int32)
                    tex_rgb = tex[v, u, :3].astype(np.float32)
                    tri_colors = np.clip(tex_rgb * (base_col / 255.0), 0, 255)

                joints_0 = self.read_accessor(attrs["JOINTS_0"]).astype(np.int32) if "JOINTS_0" in attrs else None
                weights_0 = self.read_accessor(attrs["WEIGHTS_0"]).astype(np.float32) if "WEIGHTS_0" in attrs else None

                prims.append({
                    "node": node_idx,
                    "pos": pos,
                    "normals": normals,
                    "indices": indices,
                    "tri_colors": tri_colors,
                    "joints": joints_0,
                    "weights": weights_0,
                    "skin": skin_data,
                })
        return prims

    @staticmethod
    def _compute_normals(pos: np.ndarray, indices: np.ndarray) -> np.ndarray:
        nrm = np.zeros_like(pos)
        v0, v1, v2 = pos[indices[:, 0]], pos[indices[:, 1]], pos[indices[:, 2]]
        fn = np.cross(v1 - v0, v2 - v0)
        for k in range(3):
            np.add.at(nrm, indices[:, k], fn)
        lens = np.linalg.norm(nrm, axis=1, keepdims=True)
        return nrm / np.maximum(lens, 1e-8)

    def eval_world_matrices(self, anim_name: str | None = None, t: float = 0.0) -> list[np.ndarray]:
        n = len(self.nodes)
        local_t = [np.array(nd.get("translation", [0.0, 0.0, 0.0]), dtype=np.float32) for nd in self.nodes]
        local_r = [np.array(nd.get("rotation", [0.0, 0.0, 0.0, 1.0]), dtype=np.float32) for nd in self.nodes]
        local_s = [np.array(nd.get("scale", [1.0, 1.0, 1.0]), dtype=np.float32) for nd in self.nodes]
        fixed_mat = [
            np.array(nd["matrix"], dtype=np.float32).reshape((4, 4)).T if "matrix" in nd else None
            for nd in self.nodes
        ]

        if anim_name and anim_name in self.animations:
            anim = self.animations[anim_name]
            for ch in anim["channels"]:
                samp = ch["sampler"]
                times = samp["times"]
                vals = samp["values"]
                if len(times) == 0:
                    continue
                if t <= times[0] or len(times) == 1:
                    val = vals[0]
                elif t >= times[-1]:
                    val = vals[-1]
                else:
                    hi = int(np.searchsorted(times, t, side="right"))
                    lo = max(0, hi - 1)
                    hi = min(len(times) - 1, hi)
                    dt = float(times[hi] - times[lo])
                    alpha = (t - float(times[lo])) / dt if dt > 1e-8 else 0.0
                    if samp["interp"] == "STEP":
                        val = vals[lo]
                    elif ch["path"] == "rotation":
                        val = slerp(vals[lo], vals[hi], alpha)
                    else:
                        val = vals[lo] * (1.0 - alpha) + vals[hi] * alpha

                nid = ch["node"]
                fixed_mat[nid] = None
                if ch["path"] == "translation":
                    local_t[nid] = val
                elif ch["path"] == "rotation":
                    local_r[nid] = val
                elif ch["path"] == "scale":
                    local_s[nid] = val

        local_mats = [
            fixed_mat[i] if fixed_mat[i] is not None else trs_matrix(local_t[i], local_r[i], local_s[i])
            for i in range(n)
        ]

        worlds: list[np.ndarray | None] = [None] * n

        def get_world(i: int) -> np.ndarray:
            if worlds[i] is not None:
                return worlds[i]
            p = self.parents[i]
            worlds[i] = local_mats[i] if p < 0 else (get_world(p) @ local_mats[i])
            return worlds[i]

        return [get_world(i) for i in range(n)]

    def posed_triangles(self, anim_name: str | None = None, t: float = 0.0) -> tuple[np.ndarray, np.ndarray]:
        """Trả về (verts_tri [M, 3, 3], colors_tri [M, 3]) đã áp dụng skinning tại thời điểm t."""
        worlds = self.eval_world_matrices(anim_name, t)
        all_tris = []
        all_cols = []

        for prim in self.primitives:
            pos = prim["pos"]
            n_verts = len(pos)
            pos_h = np.concatenate([pos, np.ones((n_verts, 1), dtype=np.float32)], axis=1)

            if prim["skin"] is not None and prim["joints"] is not None and prim["weights"] is not None:
                joints = prim["skin"]["joints"]
                ibms = prim["skin"]["ibms"]
                skin_mats = np.stack([worlds[j] @ ibms[k] for k, j in enumerate(joints)], axis=0)
                j_idx = prim["joints"]
                w = prim["weights"]
                w_sum = np.maximum(w.sum(axis=1, keepdims=True), 1e-8)
                w = w / w_sum

                out_pos = np.zeros((n_verts, 3), dtype=np.float32)
                for k in range(4):
                    wk = w[:, k:k + 1]
                    if np.all(wk == 0):
                        continue
                    mk = skin_mats[j_idx[:, k]]  # (V, 4, 4)
                    transformed = np.einsum("vij,vj->vi", mk[:, :3, :], pos_h)
                    out_pos += wk * transformed
            else:
                m = worlds[prim["node"]]
                out_pos = (pos_h @ m.T)[:, :3]

            tris = out_pos[prim["indices"]]  # (T, 3, 3)
            all_tris.append(tris)
            all_cols.append(prim["tri_colors"])

        return np.concatenate(all_tris, axis=0), np.concatenate(all_cols, axis=0)


# ------------------------------------------------------------------
# Bộ rasterizer trực giao thuần NumPy + tô 3 tông sáng + nén bảng màu A1
# ------------------------------------------------------------------
def quantize_to_palette(rgb_arr: np.ndarray, alpha_mask: np.ndarray, palette_rgb: np.ndarray) -> np.ndarray:
    """Ánh xạ mỗi pixel đục sang màu gần nhất trong bảng màu A1 (có trọng số cảm nhận thị giác)."""
    h, w = alpha_mask.shape
    out = np.zeros((h, w, 4), dtype=np.uint8)
    ys, xs = np.nonzero(alpha_mask)
    if len(ys) == 0:
        return out
    pixels = rgb_arr[ys, xs].astype(np.float32)  # (N, 3)
    # Trọng số gần giống cảm nhận mắt người (0.30 R, 0.59 G, 0.11 B)
    weights = np.array([0.30, 0.59, 0.11], dtype=np.float32)
    diff = pixels[:, None, :] - palette_rgb[None, :, :]
    dist = np.sum((diff * diff) * weights[None, None, :], axis=2)
    best = np.argmin(dist, axis=1)
    out[ys, xs, :3] = palette_rgb[best].astype(np.uint8)
    out[ys, xs, 3] = 255
    return out


def add_pixel_outline(rgba: np.ndarray, ink_rgba: tuple[int, int, int, int]) -> np.ndarray:
    """Viền ngoài 1px màu --ink cho toàn bộ silhouette (4 hướng lân cận)."""
    h, w = rgba.shape[:2]
    opaque = rgba[..., 3] > 0
    padded = np.pad(opaque, 1, mode="constant", constant_values=False)
    neighbor = (
        padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    )
    outline = neighbor & (~opaque)
    out = rgba.copy()
    out[outline] = ink_rgba
    return out


def rasterize_frame(
    tris: np.ndarray,
    tri_cols: np.ndarray,
    bounds_center: np.ndarray,
    scale_px: float,
    out_size: int = 32,
    supersample: int = 1,
    yaw_deg: float = 0.0,
    pitch_deg: float = 10.0,
    bottom_margin: int = 2,
) -> tuple[np.ndarray, np.ndarray]:
    """Vẽ lưới tam giác 3D trực giao ra ảnh RGB + alpha mask ở kích thước out_size * supersample."""
    res = out_size * supersample
    rot = rot_x_mat3(pitch_deg) @ rot_y_mat3(yaw_deg)

    # Dịch về tâm theo trục X, Z nhưng giữ chân (min Y nghỉ) neo sát đáy khung để nhân vật nhảy/đứng ổn định
    shifted = tris - bounds_center[None, None, :]
    rotated = shifted @ rot.T

    # Tính pháp tuyến tam giác sau xoay & loại mặt quay hẳn ra sau (-Z nhẹ)
    e1 = rotated[:, 1] - rotated[:, 0]
    e2 = rotated[:, 2] - rotated[:, 0]
    fn = np.cross(e1, e2)
    lens = np.linalg.norm(fn, axis=1, keepdims=True)
    fn_unit = fn / np.maximum(lens, 1e-8)

    # Ánh sáng trên-trái-trước cố định (khớp STYLE.md), tô 3 bậc cel-shading rõ nét
    light_dir = np.array([-0.42, 0.68, 0.60], dtype=np.float32)
    light_dir /= np.linalg.norm(light_dir)
    ndotl = np.sum(fn_unit * light_dir[None, :], axis=1)
    # 3 nấc rõ ràng cho pixel art: sáng (+12%), giữa (0%), bóng (-22%)
    shade = np.where(ndotl > 0.45, 1.12, np.where(ndotl > -0.05, 1.0, 0.78))
    shaded_cols = np.clip(tri_cols * shade[:, None], 0, 255)

    # Chiếu trực giao sang toạ độ ảnh (x sang phải, y xuống dưới)
    px_scale = scale_px * supersample
    sx = rotated[:, :, 0] * px_scale + res * 0.5
    sy = (res - bottom_margin * supersample) - rotated[:, :, 1] * px_scale
    sz = rotated[:, :, 2]  # lớn hơn = gần camera hơn (+Z)

    zbuf = np.full((res, res), -1e9, dtype=np.float32)
    color_buf = np.zeros((res, res, 3), dtype=np.float32)
    mask = np.zeros((res, res), dtype=bool)

    for i in range(len(tris)):
        # Backface culling nhẹ: giữ tam giác hướng về camera (fn_z >= -1e-4)
        if fn[i, 2] < -1e-5:
            continue
        x0, x1, x2 = sx[i]
        y0, y1, y2 = sy[i]
        z0, z1, z2 = sz[i]

        min_x = max(0, int(math.floor(min(x0, x1, x2))))
        max_x = min(res - 1, int(math.ceil(max(x0, x1, x2))))
        min_y = max(0, int(math.floor(min(y0, y1, y2))))
        max_y = min(res - 1, int(math.ceil(max(y0, y1, y2))))
        if min_x > max_x or min_y > max_y:
            continue

        area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
        if abs(area) < 1e-6:
            continue
        inv_area = 1.0 / area

        xs = np.arange(min_x, max_x + 1, dtype=np.float32) + 0.5
        ys = np.arange(min_y, max_y + 1, dtype=np.float32) + 0.5
        gx, gy = np.meshgrid(xs, ys)

        w0 = ((x1 - gx) * (y2 - gy) - (y1 - gy) * (x2 - gx)) * inv_area
        w1 = ((x2 - gx) * (y0 - gy) - (y2 - gy) * (x0 - gx)) * inv_area
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(inside):
            continue

        z_vals = w0 * z0 + w1 * z1 + w2 * z2
        sub_z = zbuf[min_y:max_y + 1, min_x:max_x + 1]
        hit = inside & (z_vals > sub_z)
        if not np.any(hit):
            continue

        sub_z[hit] = z_vals[hit]
        sub_c = color_buf[min_y:max_y + 1, min_x:max_x + 1]
        sub_c[hit] = shaded_cols[i]
        mask[min_y:max_y + 1, min_x:max_x + 1] |= hit

    return color_buf, mask


def downsample_crisp(color_buf: np.ndarray, mask: np.ndarray, out_size: int) -> tuple[np.ndarray, np.ndarray]:
    """Thu về out_size×out_size không pha trộn màu (chọn subpixel đại diện để không làm mờ mắt/chi tiết nhỏ)."""
    res = mask.shape[0]
    if res == out_size:
        return color_buf, mask
    factor = res // out_size
    c_blocks = color_buf.reshape(out_size, factor, out_size, factor, 3)
    m_blocks = mask.reshape(out_size, factor, out_size, factor)
    cov = m_blocks.sum(axis=(1, 3))
    out_mask = cov >= max(1, (factor * factor) // 2)

    # Chọn subpixel gần tâm khối nhất mà đục (giữ cạnh cứng và giữ nguyên chấm mắt tối thay vì trung bình thành nâu nhạt)
    flat_c = c_blocks.transpose(0, 2, 1, 3, 4).reshape(out_size, out_size, factor * factor, 3)
    flat_m = m_blocks.transpose(0, 2, 1, 3).reshape(out_size, out_size, factor * factor)
    # Ưu tiên subpixel tối hơn (như mắt/đường ranh) nếu có tương phản rõ, ngược lại lấy subpixel đầu tiên đục
    luma = flat_c[..., 0] * 0.30 + flat_c[..., 1] * 0.59 + flat_c[..., 2] * 0.11
    luma_masked = np.where(flat_m, luma, 999.0)
    darkest_idx = np.argmin(luma_masked, axis=2)
    first_idx = np.argmax(flat_m, axis=2)
    min_luma = np.min(luma_masked, axis=2)
    max_luma = np.max(np.where(flat_m, luma, -1.0), axis=2)
    # Nếu trong cùng 1 ô 2×2 có chi tiết tối đậm nổi bật (mắt / viền áo) trên nền sáng -> giữ chi tiết tối đó
    pick = np.where((max_luma - min_luma > 90.0) & (min_luma < 85.0), darkest_idx, first_idx)
    yy, xx = np.indices((out_size, out_size))
    out_col = flat_c[yy, xx, pick]
    return out_col, out_mask


def match_clip(anim_names: list[str], row_key: str, overrides: dict[str, str]) -> str | None:
    if row_key in overrides and overrides[row_key] in anim_names:
        return overrides[row_key]
    lower_map = {a.lower(): a for a in anim_names}
    for alias in CLIP_ALIASES.get(row_key, (row_key,)):
        if alias in lower_map:
            return lower_map[alias]
    for alias in CLIP_ALIASES.get(row_key, (row_key,)):
        for lname, orig in lower_map.items():
            if alias in lname:
                return orig
    return anim_names[0] if anim_names else None


def convert_glb_to_sheet(
    glb_path: Path,
    out_path: Path,
    palette_name: str = "vietnam",
    frame_size: int = 32,
    supersample: int = 2,
    pitch_deg: float = 10.0,
    overrides: dict[str, str] | None = None,
    raw_preview_path: Path | None = None,
) -> dict[str, Any]:
    model = GLBModel(glb_path)
    anim_names = list(model.animations.keys())
    overrides = overrides or {}

    # Tính khung bao ổn định từ dáng nghỉ (t=0) để toàn bộ 6 hàng cùng tỉ lệ, chân đặt chắc trên mặt đất
    rest_tris, _ = model.posed_triangles(None, 0.0)
    flat_v = rest_tris.reshape(-1, 3)
    vmin = flat_v.min(axis=0)
    vmax = flat_v.max(axis=0)
    # Neo gốc Y ở đáy chân (vmin[1]) và căn giữa theo X, Z
    bounds_center = np.array([(vmin[0] + vmax[0]) * 0.5, vmin[1], (vmin[2] + vmax[2]) * 0.5], dtype=np.float32)
    height_3d = max(float(vmax[1] - vmin[1]), 1e-4)
    width_3d = max(float(vmax[0] - vmin[0]), float(vmax[2] - vmin[2]), 1e-4)
    # Chừa khoảng trống trên đầu để nhảy (jump/win) và viền 1px quanh nhân vật
    target_h = frame_size * 0.72
    target_w = frame_size * 0.76
    scale_px = min(target_h / height_3d, target_w / width_3d)

    pal_rgb = np.array(PALETTES[palette_name], dtype=np.float32)
    ink_rgba = INK_BY_PALETTE[palette_name]

    cols_max = max(n for _, n, _ in DEFAULT_ROWS)
    rows_count = len(DEFAULT_ROWS)
    sheet = Image.new("RGBA", (cols_max * frame_size, rows_count * frame_size), (0, 0, 0, 0))

    raw_size = 96
    raw_sheet = Image.new("RGBA", (cols_max * raw_size, rows_count * raw_size), (0, 0, 0, 0)) if raw_preview_path else None
    mapping_used: dict[str, str | None] = {}

    for row_idx, (row_key, n_frames, yaw_deg) in enumerate(DEFAULT_ROWS):
        clip = match_clip(anim_names, row_key, overrides)
        mapping_used[row_key] = clip
        dur = model.animations[clip]["duration"] if clip and clip in model.animations else 0.0

        for fi in range(n_frames):
            # Mẫu đều vòng lặp cho idle/walk/win; mẫu trọn 0..dur cho jump/sad
            if dur <= 1e-6:
                t = 0.0
            elif row_key in ("jump", "sad"):
                t = dur * (fi / max(1, n_frames - 1))
            else:
                t = dur * (fi / n_frames)

            tris, tri_cols = model.posed_triangles(clip, t)
            c_hi, m_hi = rasterize_frame(
                tris, tri_cols, bounds_center, scale_px,
                out_size=frame_size, supersample=supersample,
                yaw_deg=yaw_deg, pitch_deg=pitch_deg, bottom_margin=3,
            )
            c_lo, m_lo = downsample_crisp(c_hi, m_hi, frame_size)
            rgba = quantize_to_palette(c_lo, m_lo, pal_rgb)
            rgba = add_pixel_outline(rgba, ink_rgba)
            frame_img = Image.fromarray(rgba, mode="RGBA")
            sheet.paste(frame_img, (fi * frame_size, row_idx * frame_size))

            if raw_sheet is not None:
                c_raw, m_raw = rasterize_frame(
                    tris, tri_cols, bounds_center, scale_px * (raw_size / frame_size),
                    out_size=raw_size, supersample=1,
                    yaw_deg=yaw_deg, pitch_deg=pitch_deg, bottom_margin=9,
                )
                raw_rgba = np.zeros((raw_size, raw_size, 4), dtype=np.uint8)
                raw_rgba[m_raw, :3] = np.clip(c_raw[m_raw], 0, 255).astype(np.uint8)
                raw_rgba[m_raw, 3] = 255
                raw_sheet.paste(Image.fromarray(raw_rgba, mode="RGBA"), (fi * raw_size, row_idx * raw_size))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, optimize=True)
    if raw_sheet is not None and raw_preview_path is not None:
        raw_preview_path.parent.mkdir(parents=True, exist_ok=True)
        raw_sheet.save(raw_preview_path, optimize=True)

    return {
        "input": str(glb_path),
        "output": str(out_path),
        "sheet_size": sheet.size,
        "bytes": out_path.stat().st_size,
        "animations_found": anim_names,
        "row_mapping": mapping_used,
    }


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("glb", type=Path, help="Đường dẫn file .glb (xuất từ Mesh2Motion / Blender)")
    parser.add_argument("-o", "--out", type=Path, required=True, help="Đường dẫn ảnh sprite sheet PNG đầu ra")
    parser.add_argument("--palette", choices=sorted(PALETTES), default="vietnam", help="Bảng màu A1")
    parser.add_argument("--frame-size", type=int, default=32, help="Kích thước 1 khung pixel (mặc định 32)")
    parser.add_argument("--supersample", type=int, default=2, help="Hệ số lấy mẫu trước khi thu về 32×32")
    parser.add_argument("--pitch", type=float, default=10.0, help="Góc nhìn chéo từ trên xuống (độ)")
    parser.add_argument("--map", default="", help="Gán thủ công hàng=tên_clip, ví dụ: walk=Walk,jump=Jump")
    parser.add_argument("--raw-preview", type=Path, default=None, help="Lưu thêm bản render 3D gốc 96×96 để so sánh")
    args = parser.parse_args()

    overrides: dict[str, str] = {}
    if args.map.strip():
        for pair in args.map.split(","):
            if "=" in pair:
                k, v = pair.split("=", 1)
                overrides[k.strip()] = v.strip()

    info = convert_glb_to_sheet(
        args.glb, args.out,
        palette_name=args.palette,
        frame_size=args.frame_size,
        supersample=args.supersample,
        pitch_deg=args.pitch,
        overrides=overrides,
        raw_preview_path=args.raw_preview,
    )
    print(json.dumps(info, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
