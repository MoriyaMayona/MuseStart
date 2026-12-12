"""Run in Blender. Independent procedural concept model; dimensions are provisional metres."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'exports'
OUT.mkdir(exist_ok=True)
# Build in a fresh scene; preserve any pre-existing scenes in the running file.
scene = bpy.data.scenes.new('DianPai_Concept')
if bpy.context.window: bpy.context.window.scene = scene
def mat(name, color, metal=0):
    m = bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if bs is None: bs=m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
    output=next((n for n in m.node_tree.nodes if n.type=='OUTPUT_MATERIAL'),None)
    if output is None: output=m.node_tree.nodes.new('ShaderNodeOutputMaterial')
    m.node_tree.links.new(bs.outputs['BSDF'],output.inputs['Surface'])
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Metallic'].default_value=metal; bs.inputs['Roughness'].default_value=.38
    return m
navy=mat('Navy',(.035,.065,.09)); black=mat('Recess',(.012,.018,.023))
orange=mat('Orange',(.95,.22,.075)); teal=mat('Teal',(.035,.64,.68)); ivory=mat('Ivory',(.76,.75,.69))
white=mat('Legend',(.88,.89,.86)); silver=mat('Silver',(.45,.49,.5),.5)
def cube(name, loc, size, material, bevel=.002):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name
    o.dimensions=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new('Rounded edges','BEVEL'); mod.width=bevel; mod.segments=4
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
font=bpy.data.fonts.load('C:/Windows/Fonts/msyh.ttc')
def text(name, body, x,y,z,size=.003, material=white):
    cr=bpy.data.curves.new(name,'FONT'); cr.body=body; cr.font=font; cr.size=size; cr.align_x='CENTER'; cr.align_y='CENTER'
    ob=bpy.data.objects.new(name,cr); scene.collection.objects.link(ob); ob.location=(x,y,z); cr.materials.append(material)
    return ob
cube('Housing', (0,0,.014),(.36,.19,.028),navy,.009)
cube('Faceplate', (0,0,.028),(.352,.182,.004),navy,.007)
cube('Voice_Recess',(-.158,0,.031),(.027,.171,.003),black,.012)
cube('Voice_PTT',(-.158,0,.035),(.023,.166,.008),orange,.01)
text('Voice_Label','按\n住\n说\n话',-.158,0,.0395,.005,black)
controls=[]
def key(name,x,y,w,h,material,kind,**meta):
    cube(name+'_Socket',(x,y,.031),(w+.002,h+.002,.004),black,.002)
    o=cube(name,(x,y,.035),(w,h,.007),material,.002)
    controls.append(dict(name=name,kind=kind,**meta)); return o
labels=['开镲','闭镲','拍手','底鼓']
for r,label in enumerate(labels):
    y=-.006-r*.019
    key('Audition_'+str(r),-.124,y,.024,.016,teal,'momentary',track=r)
    text('Audition_Label_'+str(r),label,-.124,y,.039,.004,black)
    for s in range(16):
        x=-.102+s*.0164+(s//4)*.0025
        key(f'Step_{r}_{s:02}',x,y,.0144,.016,ivory,'latching',track=r,step=s)
        if r==0: text(f'Step_Number_{s}',str(s+1),x,.007,.031,.003)
for i,(name,label) in enumerate([('Play','播放'),('Pause','暂停'),('Reset','从头'),('Loop','循/串')]):
    x=-.119+i*.027
    key(name,x,.032,.024,.022,black,'toggle' if name=='Loop' else 'momentary')
    text(name+'_Label',label,x,.032,.039,.005)
for i in range(6):
    x=.023+i*.021
    key(f'Pattern_{i}',x,.032,.018,.022,orange,'exclusive',pattern=i)
    text(f'Pattern_Label_{i}',str(i+1),x,.032,.039,.006,black)
for x,name,label in [(-.005,'Previous','‹'),(.153,'Next','›')]:
    key(name,x,.032,.018,.022,black,'momentary'); text(name+'_Label',label,x,.032,.039,.008)
for x,name,material,label in [(-.041,'Meter',orange,'拍数 / 单位'),(.012,'LevelTempo',teal,'音量 / 速度')]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.015,depth=.004,location=(x,.071,.033))
    bpy.context.object.name=name+'_Ring'; bpy.context.object.data.materials.append(material)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.013,depth=.012,location=(x,.071,.04))
    o=bpy.context.object; o.name='Knob_'+name; o.data.materials.append(black)
    mod=o.modifiers.new('Edge','BEVEL'); mod.width=.001; mod.segments=3
    cube(name+'_Pointer',(x,.08,.0465),(.0015,.007,.001),material,.0006)
    text(name+'_Label',label,x,.049,.031,.0034)
    controls.append(dict(name=o.name,kind='push_encoder'))
key('Narration',-.124,.071,.022,.021,teal,'toggle'); text('Narration_Label','播报',-.124,.071,.039,.004,black)
key('Metronome',-.089,.071,.021,.021,orange,'toggle'); text('Metronome_Label','节拍器',-.089,.053,.031,.0035)
text('Brand','点拍',.064,.074,.031,.012,silver)
for x,name,label in [(.117,'Save','保存'),(.149,'Export','导出')]:
    key(name,x,.074,.025,.021,orange,'momentary'); text(name+'_Label',label,x,.074,.039,.004,black)
cube('Braille_Plate_PENDING_VERIFICATION',(.107,.052,.0305),(.116,.013,.001),navy,.002)
# Deliberately no invented braille dots. Replace this plate only with verified cells.
controls.append(dict(name='Voice_PTT',kind='momentary'))
for x in [-.145,.145]:
    for y in [-.069,.069]: cube('Foot',(x,y,-.002),(.018,.018,.006),black,.004)
cube('Desk',(0,0,-.013),(.7,.5,.014),mat('Desk',(.23,.25,.27)),.005)
bpy.ops.object.camera_add(location=(.16,-.28,.43)); cam=bpy.context.object
cam.rotation_euler=(Vector((0,0,.02))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'; cam.data.ortho_scale=.44; scene.camera=cam
for loc,power,size in [((-.2,.1,.45),22,.3),((.25,-.15,.3),12,.2)]:
    bpy.ops.object.light_add(type='AREA',location=loc); o=bpy.context.object; o.data.energy=power; o.data.shape='DISK'; o.data.size=size
    o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Studio'); scene.world.color=(.35,.35,.35)
scene.render.engine='CYCLES'; scene.cycles.samples=24
scene.render.resolution_x=1600; scene.render.resolution_y=1000; scene.render.resolution_percentage=100
# Export only product meshes and legends (no desk, camera, lights).
bpy.ops.object.select_all(action='DESELECT')
for ob in scene.objects:
    if ob.type in {'MESH','FONT'} and ob.name!='Desk': ob.select_set(True)
bpy.ops.export_scene.fbx(filepath=str(OUT/'DianPai.fbx'),use_selection=True,object_types={'MESH','OTHER'},axis_forward='-Z',axis_up='Y',bake_anim=False)
(OUT/'controls.json').write_text(json.dumps(controls,ensure_ascii=False,indent=2),encoding='utf-8')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'DianPai.blend'))
scene.render.filepath=str(OUT/'DianPai_preview.png'); bpy.ops.render.render(write_still=True)
print('DIANPAI_MODEL_COMPLETE',len(controls))

