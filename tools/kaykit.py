"""Copies what the game uses out of the KayKit packs in downloads/ into src/assets/kaykit/.

The animation files are trimmed to the clips listed below, so the game stays small.
Usage: python tools/kaykit.py
"""
import json
import shutil
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'assets' / 'kaykit'
CHARACTERS = ROOT / 'downloads/adventurers/KayKit_Adventurers_2.0_FREE/Characters/gltf'
ANIMATIONS = ROOT / 'downloads/animations/KayKit_Character_Animations_1.1/Animations/gltf/Rig_Medium'

CLIPS = {
    'General': ['Idle_A', 'Idle_B', 'Death_A', 'Hit_A', 'Hit_B', 'Throw', 'Use_Item', 'Interact', 'Spawn_Ground'],
    'MovementBasic': ['Walking_A', 'Running_A'],
    'MovementAdvanced': ['Walking_Backwards', 'Running_Strafe_Left', 'Running_Strafe_Right',
                         'Dodge_Forward', 'Dodge_Backward', 'Dodge_Left', 'Dodge_Right'],
    'CombatMelee': [
        'Melee_1H_Attack_Chop', 'Melee_1H_Attack_Slice_Diagonal', 'Melee_1H_Attack_Slice_Horizontal', 'Melee_1H_Attack_Stab',
        'Melee_2H_Attack_Chop', 'Melee_2H_Attack_Slice', 'Melee_2H_Attack_Spin', 'Melee_2H_Attack_Spinning', 'Melee_2H_Attack_Stab',
        'Melee_2H_Idle', 'Melee_Blocking', 'Melee_Dualwield_Attack_Chop', 'Melee_Dualwield_Attack_Slice', 'Melee_Dualwield_Attack_Stab',
    ],
}


def trim(source: Path, target: Path, wanted: list[str]) -> None:
    data = source.read_bytes()
    length = struct.unpack('<I', data[12:16])[0]
    gltf = json.loads(data[20:20 + length])
    binary = data[20 + length + 8:]
    animations = [a for a in gltf['animations'] if a['name'] in wanted]
    missing = set(wanted) - {a['name'] for a in animations}
    assert not missing, f'{source.name} lacks {missing}'

    accessors, views, chunks = [], [], bytearray()
    moved: dict[int, int] = {}

    def keep(index: int) -> int:
        if index not in moved:
            accessor = dict(gltf['accessors'][index])
            view = gltf['bufferViews'][accessor['bufferView']]
            start = view.get('byteOffset', 0)
            chunk = binary[start:start + view['byteLength']]
            while len(chunks) % 4:
                chunks.append(0)
            views.append({**view, 'buffer': 0, 'byteOffset': len(chunks)})
            chunks.extend(chunk)
            accessor['bufferView'] = len(views) - 1
            moved[index] = len(accessors)
            accessors.append(accessor)
        return moved[index]

    for animation in animations:
        for sampler in animation['samplers']:
            sampler['input'] = keep(sampler['input'])
            sampler['output'] = keep(sampler['output'])
    while len(chunks) % 4:
        chunks.append(0)
    # Only the skeleton stays: the mannequin the clips were shown on is not needed.
    nodes = [{k: v for k, v in node.items() if k not in ('mesh', 'skin')} for node in gltf['nodes']]
    out = {
        'asset': gltf['asset'], 'scene': gltf.get('scene', 0), 'scenes': gltf['scenes'], 'nodes': nodes,
        'animations': animations, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(chunks)}],
    }
    text = json.dumps(out, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    total = 12 + 8 + len(text) + 8 + len(chunks)
    target.write_bytes(struct.pack('<III', 0x46546C67, 2, total) + struct.pack('<II', len(text), 0x4E4F534A) + text
                       + struct.pack('<II', len(chunks), 0x004E4942) + bytes(chunks))


OUT.mkdir(parents=True, exist_ok=True)
for name in ('Knight', 'Rogue'):
    shutil.copyfile(CHARACTERS / f'{name}.glb', OUT / f'{name.lower()}.glb')
for name, clips in CLIPS.items():
    trim(ANIMATIONS / f'Rig_Medium_{name}.glb', OUT / f'anim-{name.lower()}.glb', clips)
shutil.copyfile(CHARACTERS.parent.parent / 'License.txt', OUT / 'License.txt')
for f in sorted(OUT.iterdir()):
    print(f'{f.stat().st_size:>8}  {f.name}')
