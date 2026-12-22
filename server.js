const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.static(path.join(__dirname, 'public')));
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
textarea,select,input{width:100%;padding:12px;border-radius:10px;border:1px solid #444;background:#0f0f1e;color:white;font-size:15px}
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
<label>TOKEN YA HUGGING FACE</label>
<input type="password" id="token" placeholder="hf_... weka hapa">
<label>LYRICS ZAKO</label>
<textarea id="lyrics" placeholder="Andika lyrics hapa..."></textarea>
<label>STYLE</label>
<select id="style">
<option value="Afrobeat, upbeat">Afrobeat</option>
<option value="Bongo Flava, smooth">Bongo Flava</option>
<option value="Gospel, choir">Gospel</option>
<option value="R&B, soulful">R&B</option>
</select>
<button id="btn" onclick="generate()">GENERATE SONG</button>
<div id="status"></div>
<audio id="player" controls style="display:none"></audio>
</div>
<script>
async function generate(){
const token=document.getElementById('token').value.trim();
const lyrics=document.getElementById('lyrics').value.trim();
const style=document.getElementById('style').value;
const btn=document.getElementById('btn');
const status=document.getElementById('status');
const player=document.getElementById('player');
if(!token){alert('Weka Token kwanza');return}
if(!lyrics){alert('Andika lyrics kwanza');return}
btn.disabled=true;btn.innerText='Inatengeneza...';
status.innerText='Engine inafanya kazi... subiri 30-60 sec';
try{
const res=await fetch('https://api-inference.huggingface.co/models/facebook/musicgen-small',{method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({inputs:style+', lyrics: '+lyrics})});
if(!res.ok) throw new Error('Error '+res.status+' - Jaribu tena baada ya dakika 1');
const blob=await res.blob();
player.src=URL.createObjectURL(blob);
player.style.display='block';
status.innerText='Wimbo umetengenezwa! Bonyeza Play';
btn.innerText='GENERATE SONG';btn.disabled=false;player.play();
}catch(e){status.innerText=e.message;btn.innerText='GENERATE SONG';btn.disabled=false}
}
</script>
</body>
</html>
`);
});
app.listen(PORT, () => {
console.log('Felix Voice AI inafanya kazi kwenye port ' + PORT);
});
