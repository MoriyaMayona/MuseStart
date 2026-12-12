"""Launch a separate Blender instance for this project, leaving the existing instance alone."""
import bpy, sys
from pathlib import Path
addons=Path.home()/'AppData/Roaming/Blender Foundation/Blender/5.1/scripts/addons'
sys.path.insert(0,str(addons))
bpy.ops.preferences.addon_enable(module='blender_mcp')
bpy.context.scene.blendermcp_port=9876
bpy.ops.blendermcp.start_server()
print('DIANPAI_BRIDGE_STARTED')

