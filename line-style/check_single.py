from pathlib import Path
import json,math
from PIL import Image,ImageChops
base=Path(__file__).parent
c=json.loads((base/'single-center.json').read_text())
img=Image.open(base/'line-single.png').convert('RGB')
control=Image.open(base/'single-control.png').convert('RGB')
bounds=ImageChops.difference(img,control).getbbox()
assert bounds and bounds[0]<=c['x']<=bounds[2] and bounds[1]<=c['y']<=bounds[3]
assert bounds[2]-bounds[0]<=6 and bounds[3]-bounds[1]<=6
print('Isolated sample visible at',c,'with changed pixel bounds',bounds)
