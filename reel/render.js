const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+process.cwd()+'/reel.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1000);
const T=await p.evaluate(()=>TOTAL);const N=Math.round(T*30);
const A=+(process.argv[2]||0),B=+(process.argv[3]||N);for(let i=A;i<Math.min(N,B);i++){await p.evaluate(t=>render(t),i/30);await p.screenshot({path:`frames/f${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:92});}
console.log('frames',N);await b.close();})();
