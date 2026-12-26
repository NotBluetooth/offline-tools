# NOAA ETOPO 2022, DOI 10.25921/fd45-gt74; downsample original OFFLINE data.
import json, gzip, hashlib, base64, pathlib, numpy as np, sys
root=pathlib.Path(__file__).resolve().parents[1]
src=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root
m=json.loads((src/'map-relief-meta.js').read_text().split('window.OFFLINE_RELIEF_META=')[1].strip().rstrip(';'))
parts=[]
for b in m['bands']:
    data=(src/b['file']).read_bytes()
    assert hashlib.sha256(data).hexdigest()==b['compressedSHA256']
    raw=gzip.decompress(data)
    unshuffled=np.frombuffer(raw,dtype=np.uint8).reshape(4,-1).T.copy().tobytes()
    assert hashlib.sha256(unshuffled).hexdigest()==b['sha256']
    parts.append(np.frombuffer(unshuffled,dtype='<f4').reshape(b['rows'],m['width']))
arr=np.concatenate(parts)
assert hashlib.sha256(arr.tobytes()).hexdigest()==m['rawSHA256']
h,w=arr.shape
# 3 arc-minute mean elevation, then quantize sqrt(meters)*4 (0–1 byte).
out=np.clip(np.sqrt(np.maximum(0,arr.reshape(h//3,3,w//3,3).mean(axis=(1,3))))*4,0,255).astype('uint8')
data=base64.b64encode(out.tobytes()).decode()
(root/'starcore-field-relief439.js').write_text('/* NOAA NCEI ETOPO 2022, DOI 10.25921/fd45-gt74; 3 arc-minute game relief. */\nwindow.StarCoreRelief439='+json.dumps(dict(bounds=m['bounds'],width=w//3,height=h//3,step=m['step']*3,data=data),separators=(',',':'))+';\n')
print(out.shape, out.max(), len(data))
