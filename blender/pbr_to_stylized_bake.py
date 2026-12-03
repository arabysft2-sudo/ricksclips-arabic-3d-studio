#!/usr/bin/env python3
"""
blender/pbr_to_stylized_bake.py
Headless Blender 4.x Pipeline: Converts Realistic PBR Environments (Poly Haven / Photogrammetry / Hero Meshes)
into RicksClips3000-Grade Painterly-Realistic Stylized Draco GLB worlds that rival native Blender renders in Three.js.

Usage:
  blender --background scene_source.blend --python blender/pbr_to_stylized_bake.py -- \
    --out episodes/ep01/world.glb --warm-grade 1.08 --ao-cavity 0.35
"""
import argparse
import sys
from pathlib import Path

def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True, help="Output Draco-compressed .glb path")
    p.add_argument("--warm-grade", type=float, default=1.08, help="Warm cinematic saturation/value boost")
    p.add_argument("--ao-cavity", type=float, default=0.35, help="Ambient occlusion crevice darkening")
    p.add_argument("--max-roughness", type=float, default=0.82, help="Clamp roughness for clean rim catchlights")
    return p.parse_args(argv)

def stylize_material_nodes(mat, warm_grade: float, ao_cavity: float, max_rough: float):
    if not mat or not mat.use_nodes:
        return
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        return

    # 1. Inject Ambient Occlusion Cavity Darkening + Warm Painterly Grade into Base Color
    base_input = bsdf.inputs["Base Color"]
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.65

    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Saturation"].default_value = warm_grade
    hsv.inputs["Value"].default_value = 0.96

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = ao_cavity

    if base_input.is_linked:
        src_socket = base_input.links[0].from_socket
        nt.links.remove(base_input.links[0])
        nt.links.new(src_socket, hsv.inputs["Color"])
    else:
        hsv.inputs["Color"].default_value = tuple(base_input.default_value)

    nt.links.new(hsv.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["AO"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], base_input)

    # 2. Clamp Roughness so realistic PBR surfaces retain crisp stylized rim highlights
    rough_input = bsdf.inputs["Roughness"]
    if not rough_input.is_linked:
        rough_input.default_value = min(max(rough_input.default_value, 0.28), max_rough)

def tag_cullable_occluders(bpy):
    """Mark walls/ceilings/pillars with custom property 'cullable=True' for Three.js Sight-Line Culler."""
    keywords = ("wall", "ceiling", "roof", "pillar", "column", "doorframe")
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            low = obj.name.lower()
            obj["cullable"] = any(k in low for k in keywords)

def main():
    args = parse_args()
    import bpy  # Available inside Blender's embedded Python runtime

    for mat in bpy.data.materials:
        stylize_material_nodes(mat, args.warm_grade, args.ao_cavity, args.max_roughness)

    tag_cullable_occluders(bpy)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        export_extras=True,            # preserves 'cullable' custom property
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_apply=True
    )
    print(f"[OK] Exported stylized-realistic Draco GLB -> {out_path}")

if __name__ == "__main__":
    main()
