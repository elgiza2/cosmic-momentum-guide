/** render_html_video: HyperFrames-style deterministic HTML→MP4. The page animates with GSAP (window.gsap)
 *  and optionally Three.js (window.THREE); every frame is reached by seeking the paused GSAP timeline
 *  (and window.__seek(t) for custom/Three.js code), screenshotted in headless Chromium and piped to FFmpeg. */
import { z } from "zod";

export const htmlVideoInput = z.object({
  html: z.string().min(1).max(200_000),
  duration: z.number().min(0.5).max(90).default(8),
  fps: z.number().int().min(12).max(60).default(30),
  width: z.number().int().min(240).max(1920).default(1080),
  height: z.number().int().min(240).max(1920).default(1920),
  audio_url: z.string().url().optional(),
  name: z.string().max(80).optional(),
});

export const htmlVideoProperties = {
  html: { type: "string", description: "Full HTML document or body. Build the animation on a GSAP timeline (window.gsap is preloaded; window.THREE for 3D). Do not autoplay with requestAnimationFrame-only logic: either use GSAP, or define window.__seek = (t) => {...} to draw time t (seconds)." },
  duration: { type: "number", description: "seconds, max 90" },
  fps: { type: "integer" },
  width: { type: "integer" },
  height: { type: "integer" },
  audio_url: { type: "string", description: "optional https music/voice track" },
  name: { type: "string", description: "file name ending .mp4" },
};

export function htmlVideoJob(raw: unknown) {
  const input = htmlVideoInput.parse(raw);
  const base = (input.name || "html-video.mp4").replace(/[^\w.\-]+/g, "-").replace(/\.mp4$/i, "") || "html-video";
  const out = `/home/user/outputs/${base}.mp4`;
  const payload = btoa(Array.from(new TextEncoder().encode(JSON.stringify({ ...input, out })), (b) => String.fromCharCode(b)).join(""));
  const script = `cd /home/user/vstack && mkdir -p /home/user/outputs && cat > render.cjs <<'JS'
const fs=require('fs'),{spawn}=require('child_process'),puppeteer=require('puppeteer');
const job=JSON.parse(Buffer.from(process.argv[2],'base64').toString());
const lib=(m,f)=>{try{return fs.readFileSync(require.resolve(m+'/'+f),'utf8')}catch{return ''}};
(async()=>{
  const ff=fs.existsSync('/usr/bin/ffmpeg')?'/usr/bin/ffmpeg':(process.env.HOME+'/.local/bin/ffmpeg');
  const browser=await puppeteer.launch({headless:'shell',args:['--no-sandbox','--disable-gpu','--font-render-hinting=none']});
  const page=await browser.newPage();
  await page.setViewport({width:job.width,height:job.height,deviceScaleFactor:1});
  const doc=/<html/i.test(job.html)?job.html:'<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#000}</style></head><body>'+job.html+'</body></html>';
  await page.evaluateOnNewDocument(lib('gsap','dist/gsap.min.js')+'\\n'+lib('three','build/three.min.js'));
  await page.setContent(doc,{waitUntil:'load',timeout:60000});
  await page.evaluate(()=>document.fonts&&document.fonts.ready);
  await page.evaluate(()=>{ if(window.gsap){ gsap.ticker.lagSmoothing(0); gsap.globalTimeline.pause(); } });
  const args=['-y','-f','image2pipe','-framerate',String(job.fps),'-i','-'];
  if(job.audio_url) args.push('-i',job.audio_url);
  args.push('-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','20','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2');
  if(job.audio_url) args.push('-c:a','aac','-b:a','160k','-shortest');
  args.push('-t',String(job.duration),'-movflags','+faststart',job.out);
  const enc=spawn(ff,args,{stdio:['pipe','ignore','pipe']}); let err=''; enc.stderr.on('data',d=>err=(err+d).slice(-3000));
  const total=Math.round(job.duration*job.fps);
  for(let i=0;i<total;i++){
    const t=i/job.fps;
    await page.evaluate(t=>{ if(window.gsap) gsap.globalTimeline.seek(t,false); if(typeof window.__seek==='function') window.__seek(t); },t);
    const buf=await page.screenshot({type:'jpeg',quality:92});
    if(!enc.stdin.write(buf)) await new Promise(r=>enc.stdin.once('drain',r));
  }
  enc.stdin.end(); await browser.close();
  const code=await new Promise(r=>enc.on('close',r));
  if(code!==0){console.error(err);process.exit(1)}
  console.log('rendered',job.out,total,'frames',job.width+'x'+job.height);
})().catch(e=>{console.error(String(e&&e.stack||e));process.exit(1)});
JS
node render.cjs ${payload}`;
  return { script, out, name: `${base}.mp4` };
}
