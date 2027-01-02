"""Run Blender in background, factory startup. Units are metres. Game +Z faces the road."""
import bpy, json, math, os
from math import pi,sin,cos
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
out=os.environ.get("KMX_OUT",".")
mats={}
wood='512c21'; teak='98532d'; blue='16767e'; gold='ecad47'; clay='ac4326'; cream='fff0c4'; steel='bfd2cc'; black='252c2c'
def mat(c):
 if c not in mats:
  m=bpy.data.materials.new(c)
  m.diffuse_color=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
  mats[c]=m
 return mats[c]
def begin(name):
 global v,f,colors,key
 key=name;v=[];f=[];colors=[]
def solid(points,faces,color):
 n=len(v)
 v.extend((x,-z,y) for x,y,z in points)
 for face in faces:
  f.append(tuple(n+i for i in face));colors.append(color)
def box(x,y,z,w,h,d,c,tilt=0,roll=0):
 pts=[]
 for a,b,e in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
  a*=w/2;b*=h/2;e*=d/2
  b,e=b*cos(tilt)-e*sin(tilt),b*sin(tilt)+e*cos(tilt)
  pts.append((x+a*cos(roll)-b*sin(roll),y+b*cos(roll)+a*sin(roll),z+e))
 solid(pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(0,4,7,3)],c)
def pot(x,y,z,r,h,c,ratio=1,n=12):
 pts=[(x+r*k*cos(i*2*pi/n),y+j*h,z+r*k*sin(i*2*pi/n)) for j,k in enumerate([1,ratio]) for i in range(n)]
 solid(pts,[list(range(n)),list(reversed(range(n,n*2)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],c)
parts={}
def finish():
 mesh=bpy.data.meshes.new(key);mesh.from_pydata(v,[],f);mesh.update()
 palette=list(dict.fromkeys(colors))
 for c in palette:mesh.materials.append(mat(c))
 for p,c in zip(mesh.polygons,colors):p.material_index=palette.index(c)
 parts[key]=mesh
begin('roof')
# Ridged Mangalore tiles, timber bargeboards and ventilated gable
for s in [-1,1]:
 a=.39*s
 box(s*1.87,3.88,.55,4.05,.15,8.14,clay,0,-a)
 for i in range(41):
  box(s*1.87,3.97,-3.45+i*.2,4.07,.073,.075,['ce6339','bd502b','d36c40'][i%3],0,-a)
 for i in range(1,10):
  box(s*i*.38,3.963-i*.38*math.tan(.39)+.77,.55,.051,.052,8.16,'842d1a',0,-a)
 for z in [-3.53,4.64]:
  box(s*1.87,3.85,z,4.18,.22,.14,wood,0,-a)
  box(s*1.87,3.89,z+.08,4.16,.044,.035,gold,0,-a)
 for z in [-2.8,2.84,4.22]:
  box(s*2.96,1.61,z,.18,3.2,.18,teak)
  for y,w in [(.24,.31),(.49,.24),(2.71,.24),(2.87,.34)]:
   box(s*2.96,y,z,w,.15,w,wood)
  box(s*2.61,2.69,z,1.04,.105,.15,wood,0,s*.76)
for i in range(-16,17):
 h=1.38-abs(i)*.079
 box(i*.19,3.04+h/2,4.32,.145,h,.105,teak if i%2 else wood)
box(0,3.03,4.31,6.54,.19,.24,wood)
box(0,4.74,.55,.21,.15,8.36,'9e3820')
box(0,2.93,4.46,4.46,.83,.125,blue)
for y in [2.55,3.31]:box(0,y,4.54,4.45,.034,.04,gold)
finish()
begin('portal')
for s in [-1,1]:
 box(s*1.42,1.29,0,.17,2.56,.26,teak)
 box(s*1.42,.36,0,.24,.55,.32,blue)
 box(s*1.14,2.28,0,.74,.095,.15,wood,0,s*.74)
 for i in range(3):box(s*1.42,2.38+i*.085,0,.22+.07*i,.07,.32,gold if i==1 else wood)
box(0,2.56,0,3.2,.17,.36,wood)
for i in range(16):
 box(-1.5+i*.2,2.74,.24,.205,.07,.87,clay if i%2 else 'd26235',.32)
finish()
begin('table')
for s in [-1,1]:
 for k in [-1,1]:
  box(s*.33,.48,k*.49,.078,.76,.078,wood)
  box(s*.33,.28,k*.9,.073,.39,.18,teak)
 for j in [-1,1]:box(0,.49,s*.9+j*.08,.95,.075,.15,blue)
 box(0,.41,s*.9,.83,.08,.125,wood)
 box(0,.79,s*.49,.77,.08,.08,teak)
box(0,.858,0,1,.094,1.35,teak)
for j in range(5):box(-.4+j*.2,.914,0,.195,.023,1.35,'d19757')
pot(.31,.93,0,.061,.23,steel,.79)
pot(.31,1.16,0,.051,.045,blue)
finish()
begin('bar')
box(0,.57,0,1.44,.95,.68,blue)
for i in range(11):box(-.65+i*.13,.58,.352,.104,.79,.04,teak if i%2 else wood)
for y in [.22,.96]:box(0,y,.38,1.46,.045,.048,gold)
box(0,1.075,0,1.55,.11,.82,black)
finish()
begin('kitchen')
box(0,.57,0,2.28,.94,.46,blue)
box(0,1.05,0,2.33,.07,.5,steel)
for y in [1.72,2.22]:
 box(0,y,0,2.27,.068,.37,wood)
 for i in range(8):
  x=-.94+i*.27
  pot(x,y+.035,0,.106,.29,steel,.95,8)
  pot(x,y+.068,0,.109,.21,[gold,'d66b32','a93b22',cream][i%4],.97,8)
  pot(x,y+.325,0,.11,.04,blue if i%2 else 'a32f1c',1,8)
for x in [-.78,-.28,.24]:
 pot(x,1.09,0,.18,.19,steel,1.18)
 pot(x,1.28,0,.222,.055,'819994',.62)
 pot(x,1.335,0,.043,.04,black)
pot(.79,1.09,0,.16,.39,'da9035')
pot(.79,1.48,0,.18,.09,steel,.4)
box(.79,1.19,.19,.05,.045,.16,steel)
finish()
begin('lamp')
pot(0,0,0,.107,.14,'ffdc86',.87)
pot(0,.11,0,.24,.13,blue,.23)
pot(0,.24,0,.017,.26,black,1,6)
finish()
begin('fan')
pot(0,0,0,.13,.14,wood)
pot(0,.14,0,.025,.26,steel)
for j in range(3):
 a=j*pi*2/3
 pts=[]
 for h in [.04,.07]:
  for x,z in [(.09,-.055),(.66,-.085),(.66,.085),(.09,.055)]:
   pts.append((x*cos(a)-z*sin(a),h,z*cos(a)+x*sin(a)))
 solid(pts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'764329')
finish()
# Store indexed Blender geometry with millimetre coordinates and per-face colours.

# Hot line and wash station. Origin is the back wall, positive Z faces the diners.
begin('cookline')
box(0,1.54,.21,2.82,2.7,.06,'cfdfd9')
for j in range(8):box(0,.98+j*.23,.249,2.82,.012,.015,'849998')
for j in range(11):box(-1.35+j*.27,1.8,.249,.011,1.68,.015,'849998')
box(0,.53,.55,2.76,.82,.62,'516963')
box(0,.955,.57,2.83,.085,.7,steel)
for x in [-1.04,-.35,.35,1.04]:
 box(x,.53,.88,.65,.71,.045,'899b99')
 box(x,.78,.915,.28,.035,.04,black)
# Dosa tawa and brass curry pot
for x in [-.98,-.31]:
 box(x,1.02,.59,.61,.054,.58,black)
 pot(x,1.05,.59,.18,.045,'479ec9')
 pot(x,.889,.951,.038,.03,'ae3826')
pot(-.98,1.1,.59,.275,.042,black)
pot(-.98,1.143,.59,.206,.012,'efb354',1,20)
pot(-.31,1.1,.59,.182,.206,'a65020',1.34)
pot(-.31,1.306,.59,.252,.032,gold)
pot(-.31,1.34,.59,.218,.012,'bf4119')
for s in [-1,1]:box(-.31+s*.27,1.27,.59,.112,.035,.06,black)
box(-.62,2.6,.51,.59,.63,.4,'819594')
box(-.62,2.31,.63,1.5,.27,.76,'889b99')
box(-.62,2.15,.63,1.57,.09,.83,steel)
box(-.62,2.096,.87,1.31,.026,.09,'fff0b0')
for j in range(12):box(-1.26+j*.116,2.31,1.018,.067,.135,.018,'384849')
# Cutting board, vegetables and sink
box(.35,1.023,.62,.48,.05,.44,'c18b4d')
for i in range(4):pot(.22+.093*i,1.05,.62+.058*(-1)**i,.054,.09,['de4823','73a12f'][i%2],.8,8)
box(1,1.015,.61,.66,.04,.47,'748d94')
box(1,1.039,.61,.57,.018,.39,'314954')
pot(1,1,.328,.029,.34,steel)
box(1,1.34,.455,.058,.052,.29,steel)
pot(1,1.24,.58,.029,.1,steel)
for y in [1.61,2.16]:
 box(.78,y,.4,1.17,.052,.29,teak)
 for j in range(5):
  x=.335+j*.22
  pot(x,y+.028,.41,.083,.216,[gold,clay,cream,blue,steel][j],1,8)
  pot(x,y+.246,.41,.09,.036,black,1,8)
finish()
begin('pass')
box(0,.575,0,3.2,.95,.23,blue)
for i in range(19):box(-1.53+i*.17,.58,.13,.065,.86,.05,teak)
box(0,1.065,0,3.2,.13,.74,black)
box(0,1.047,.378,3.2,.025,.018,gold)
for s in [-1,1]:box(s*1.52,1.8,0,.16,1.5,.22,wood)
box(0,2.62,0,3.2,.61,.24,blue)
box(0,2.3,0,3.2,.12,.32,teak)
box(0,2.22,0,2.56,.038,.12,'fff1ba')
for x in [-1.15,1.15]:
 for j in range(4):pot(x,1.132+j*.037,.035,.145,.034,cream,1.16)
finish()
begin('galleyDoor')
for s in [-1,1]:
 box(s*1.13,1.51,0,.94,2.82,.17,cream)
 box(s*1.13,.57,.01,.94,.94,.19,blue)
 box(s*.7,1.25,0,.1,2.31,.23,teak)
box(0,2.62,0,3.2,.61,.24,blue)
box(0,2.3,0,3.2,.12,.32,teak)
finish()
data={}
for k,m in parts.items():
 data[k]=[[int(s.name,16) for s in m.materials],[round(q*1000) for p in m.vertices for q in (p.co.x,p.co.z,-p.co.y)],[[p.material_index,*p.vertices] for p in m.polygons]]
with open(os.path.join(out,'dining-mesh.js'),'w') as file:file.write('export default '+json.dumps(data,separators=(',',':'))+';\n')
def place(k,x,y,z):
 obj=bpy.data.objects.new(k,parts[k]);scene.collection.objects.link(obj);obj.location=(x,-z,y);return obj
place('roof',0,0,0)
begin('room')
box(0,.035,.69,6.57,.13,7.14,'b07a56')
box(0,1.54,-2.74,6.4,3,.13,cream)
for s in [-1,1]:
 box(s*3.13,1.54,0,.14,3,5.6,cream)
 box(s*3.03,.59,0,.08,.96,5.58,blue)

box(0,2.99,0,6.4,.08,5.6,teak)
finish()
place('room',0,0,0)

for x in [-2.15,2.15]:
 place('table',x,0,1.02)
 place('lamp',x,2.45,1)
place('kitchen',-1.34,0,-2.39)
place('bar',-1.34,0,-1.07)
place('fan',0,2.54,1)
font=bpy.data.curves.new('Board','FONT');font.body='C H A Y A   K A D A';font.align_x='CENTER';font.align_y='CENTER';font.size=.43;font.extrude=.01;font.materials.append(mat(cream))
ob=bpy.data.objects.new('Board',font);scene.collection.objects.link(ob);ob.location=(0,-4.57,2.93);ob.rotation_euler.x=pi/2
scene.world=bpy.data.worlds.new('Sky');scene.world.color=(.6,.71,.86)
bpy.ops.mesh.primitive_plane_add(size=200);bpy.context.object.data.materials.append(mat('b89871'))
bpy.ops.object.light_add(type='SUN',location=(0,0,10));sun=bpy.context.object;sun.rotation_euler=(.65,-.55,-.23);sun.data.energy=3;sun.data.angle=.14
for x in [-2,2]:
 bpy.ops.object.light_add(type='POINT',location=(x,-.93,2.31));bpy.context.object.data.energy=96;bpy.context.object.data.color=(1,.65,.32)
bpy.ops.object.camera_add(location=(4,-16,2.7));cam=bpy.context.object;scene.camera=cam;cam.data.lens=47
cam.rotation_euler=(Vector((0,-1,2.07))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
scene.render.resolution_x=960;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.render.filepath=os.path.abspath(os.path.join(out,'chaya.png'))
# Second editable set in the same scene
offset=28
def cafe(k,x,y,z):return place(k,x+offset,y,z)
begin('diningRoom')
box(0,.045,0,9.6,.11,10,'ad8360')
box(0,1.54,-4.91,9.6,3,.14,cream)
for s in [-1,1]:
 box(s*4.72,1.54,0,.14,3,10,cream)
 box(s*4.63,.59,0,.06,.96,10,blue)
box(0,3.05,0,9.6,.16,10,teak)
box(0,3.23,4.99,9.68,1.06,.23,blue)
for y in [2.83,3.65]:box(0,y,5.12,9.7,.04,.04,gold)
finish()
cafe('diningRoom',0,0,0)
for x in [-3.2,0,3.2]:
 cafe('portal',x,0,5)
 cafe('lamp',x,2.44,3.68)
 cafe('cookline' if x!=3.2 else 'kitchen',x,0,-5 if x!=3.2 else -4.53)
 cafe('pass' if x!=3.2 else 'galleyDoor',x,0,-2.4)
for x in [-3.55,3.55]:
 for z in [-.14,2.96]:
  cafe('table',x,0,z)
  cafe('fan',x,2.53,z)

label=ob.copy();label.data=font.copy();label.data.body='C A L I C U T    C H E F';label.location=(offset,-5.15,3.26);scene.collection.objects.link(label)
for x in [-3,0,3]:
 bpy.ops.object.light_add(type='POINT',location=(offset+x,-3.61,2.27));bpy.context.object.data.energy=108;bpy.context.object.data.color=(1,.72,.42)
 bpy.ops.object.light_add(type='POINT',location=(offset+x,3.25,2.67));bpy.context.object.data.energy=135;bpy.context.object.data.color=(1,.78,.52)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.path.join(out,'dining.blend')))

scene.render.resolution_x=1152;scene.render.resolution_y=648
for name,pos,look,lens in [('Kitchen',(29.92,2.79,1.72),(27.02,4.44,1.49),20),('Dining-Room',(29.17,-3.58,1.65),(27.95,2.61,1.46),19)]:
 cam.location=pos;cam.rotation_euler=(Vector(look)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=lens
 scene.render.filepath=os.path.abspath(os.path.join(out,name+'.png'))
 bpy.ops.render.render(write_still=True)
