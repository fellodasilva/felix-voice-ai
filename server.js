const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/generate', async (req, res) => {
  try {
    const { lyrics, style } = req.body;
    const prompt = style + ', ' + lyrics;
    let r = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + process.env.REPLICATE_API_TOKEN,
        'Content-Type': 'application/json',
        'Prefer': 'wait'
      },
      body: JSON.stringify({
        version: '671ac645ce5e552cc63a54a2bbff63fcf798043055d2dac5fc9e36a837eedcfb',
        input: {
          prompt: prompt,
          model_version: 'stereo-large',
          duration: 15,
          output_format: 'mp3'
        }
      })
    });
    let data = await r.json();
    if (!r.ok) {
      return res.status(500).send('Engine error: ' + r.status + ' ' + JSON.stringify(data));
    }
    while (data.status === 'starting' || data.status === 'processing') {
      await new Promise(resolve => setTimeout(resolve, 3000));
      const check = await fetch(data.urls.get, {
        headers: { 'Authorization': 'Bearer ' + process.env.REPLICATE_API_TOKEN }
      });
      data = await check.json();
    }
    if (data.status !== 'succeeded') {
      return res.status(500).send('Engine error: ' + (data.error || data.status));
    }
    const audioUrl = Array.isArray(data.output) ? data.output[0] : data.output;
    const audio = await fetch(audioUrl);
    const buffer = Buffer.from(await audio.arrayBuffer());
    res.set('Content-Type', 'audio/mpeg');
    res.send(buffer);
  } catch (e) {
    res.status(500).send('Error: ' + e.message);
  }
});

app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Felix Voice AI</title>
<style>
*{margin:0;padding:0;box-sizing:border-box;font-family:Arial}
body{background:#0a0a12;color:white;text-align:center;padding:20px}
.cover{width:260px;height:260px;margin:15px auto;border:4px solid gold;border-radius:20px;overflow:hidden}
.cover img{width:100%;height:100%;object-fit:cover}
h1{font-size:28px}h1 span{color:gold}
.box{background:#1a1a2e;border:1px solid #333;border-radius:15px;padding:18px;max-width:480px;margin:15px auto;text-align:left}
label{font-size:13px;color:gold;display:block;margin:12px 0 5px}
textarea,select{width:100%;padding:12px;border-radius:10px;border:1px solid #444;background:#0f0f1e;color:white;font-size:15px}
textarea{height:110px}
button{width:100%;padding:15px;margin-top:18px;background:gold;color:black;font-weight:bold;font-size:17px;border:none;border-radius:12px}
#status{text-align:center;margin-top:12px;color:#ffcc00}
audio{width:100%;margin-top:15px}
</style>
</head>
<body>
<div class="cover"><img src="/felix.jpg"></div>
<h1>FELIX <span>VOICE AI</span></h1>
<p>Felix Mulela - Music Generator</p>
<div class="box">
<label>LYRICS ZAKO / WIMBO UNAOTAKA</label>
<textarea id="lyrics" placeholder="Mfano: happy afrobeat song about love in Nairobi, guitar and drums"></textarea>
<label>STYLE</label>
<select id="style">
<option value="Afrobeat, upbeat">Afrobeat</option>
<option value="Bongo Flava, smooth">Bongo Flava</option>
<option value="Gospel, choir">Gospel</option>
<option value="R&B, soulful">R&B</option>
</select>
<button id="btn" onclick="generate()">GENERATE SONG</button>
<div id="status">Engine imeunganishwa</div>
<audio id="player" controls style="display:none"></audio>
</div>
<script>
async function generate(){
const lyrics=document.getElementById('lyrics').value.trim();
const style=document.getElementById('style').value;
const btn=document.getElementById('btn');
const status=document.getElementById('status');
const player=document.getElementById('player');
if(!lyrics){status.textContent='Andika lyrics kwanza';return;}
btn.disabled=true;
status.textContent='Inatengeneza wimbo... subiri dakika 1-2';
try{
const r=await fetch('/api/generate',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({lyrics:lyrics,style:style})
});
if(!r.ok){throw new Error(await r.text());}
const blob=await r.blob();
player.src=URL.createObjectURL(blob);
player.style.display='block';
player.play();
status.textContent='Wimbo uko tayari';
}catch(e){
status.textContent='Error: '+e.message;
}
btn.disabled=false;
}
</script>
</body>
</html>
`);
});

app.listen(PORT, () => {
  console.log('Felix Voice AI running on port ' + PORT);
});
