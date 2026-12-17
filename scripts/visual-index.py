"""Rank local reference images against creative prompts with quantized CLIP.

Run from repository root with python scripts/visual-index.py MODEL_DIR.
Install numpy, onnxruntime, Pillow and tokenizers==0.21.4. MODEL_DIR contains the
Xenova/clip-vit-base-patch32 tokenizer.json, preprocessor_config.json,
and onnx/{text,vision}_model_quantized.onnx with directories flattened.
The output contains ranked local study IDs, never the model weights.
"""
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageOps
from tokenizers import Tokenizer
import onnxruntime as rt

folder=Path(sys.argv[1])
prompts={
 "Greenhouse":"a botanical illustration of leaves and delicate plant stems",
 "Ledger":"engraved money, detailed repeating geometric patterns and numbers",
 "Open slot":"a grid of neatly aligned squares and rhythmic repetition",
 "Terminal":"a technical drawing of interlocking mechanical parts and machinery",
 "Margin notes":"a printed book page with illustrations, text and annotations",
 "Sunday table":"a still life with food, fruit, dishes and a table",
 "Cadence":"dynamic figures in motion, running or dancing",
 "Dispatch":"a group of people communicating, lines and connections between figures",
 "Contact sheet":"a striking iconic silhouette, a simple black and white graphic symbol",
 "First edition":"a graphic poster with dramatic composition and bold typography",
 "Close study":"a close-up of a single isolated object on a plain background",
 "Sequence":"a composition with a sequence of repeating forms in perspective",
 "Field notes":"an asymmetrical editorial page with an illustration and negative space",
 "night":"a nocturnal landscape with stars and the moon",
 "focus":"a single eye looking at the viewer",
 "signal":"a radial burst of light emanating from one point",
 "growth":"a plant or tree growing upward",
 "craft":"hands at work, making an object",
 "travel":"a distant horizon and a winding road in a landscape",
 "community":"a crowded public space full of people",
 "architecture":"an architectural drawing of buildings, windows and facades",
 "water":"waves, flowing water and reflections",
 "flight":"birds in flight, wings and clouds",
 "texture":"a close up of richly textured material, woven cloth or paper",
}
studies=json.loads(Path('public/studies.json').read_text())
cfg=json.loads((folder/'preprocessor_config.json').read_text())
opts=rt.SessionOptions()
opts.intra_op_num_threads=2
def encode(name,inputs):
    net=rt.InferenceSession(str(folder/(name+'_model_quantized.onnx')),opts,providers=['CPUExecutionProvider'])
    print(name,[v.name for v in net.get_inputs()],[v.name for v in net.get_outputs()],flush=True)
    feats=[]
    for i,batch in enumerate(inputs):
        result=net.run(None,{v.name:batch[v.name] for v in net.get_inputs()})[0]
        feats.append(result)
        if i%20==0:print('batch',i,flush=True)
    data=np.concatenate(feats)
    return data/np.linalg.norm(data,axis=1,keepdims=True)
def images():
    for start in range(0,len(studies),8):
        batch=[]
        for item in studies[start:start+8]:
            with Image.open('public/studies/'+item['id']+'.webp') as im:
                crop=ImageOps.fit(im.convert('RGB'),(224,224),Image.Resampling.BICUBIC)
                batch.append((np.asarray(crop)/255.-cfg['image_mean'])/cfg['image_std'])
        yield {'pixel_values':np.array(batch,dtype=np.float32).transpose(0,3,1,2)}
tok=Tokenizer.from_file(str(folder/'tokenizer.json'))
tok.enable_padding(pad_id=49407,pad_token='<|endoftext|>')
tokens=tok.encode_batch(list(prompts.values()))
text=encode('text',[{'input_ids':np.array([t.ids for t in tokens],dtype=np.int64),
                     'attention_mask':np.array([t.attention_mask for t in tokens],dtype=np.int64)}])
vision=encode('vision',images())
scores=text@vision.T
assert np.isfinite(scores).all() and scores.shape==(len(prompts),len(studies))
ranked={key:[studies[i]['id'] for i in np.argsort(-scores[j])[:75]] for j,key in enumerate(prompts)}
Path('src/projects/visual-index.json').write_text(json.dumps(ranked,indent=2)+'\n')
