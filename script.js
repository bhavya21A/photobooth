const video=document.getElementById("video"),placeholder=document.getElementById("camera-placeholder"),captureBtn=document.getElementById("capture"),countdownEl=document.getElementById("countdown"),filterSelect=document.getElementById("filter"),snapSound=document.getElementById("snapSound"),stripContainer=document.getElementById("strip-container"),cameraMessage=document.getElementById("camera-message"),stageCounter=document.getElementById("stage-counter"),shotCount=document.getElementById("shot-count"),stripActions=document.getElementById("strip-actions"),resultPanel=document.getElementById("result-panel"),printedStrip=document.getElementById("printed-strip"),downloadBtn=document.getElementById("download"),workCanvas=document.getElementById("work-canvas"),workCtx=workCanvas.getContext("2d");
const welcome=document.getElementById("welcome-screen"),app=document.getElementById("booth-app"),enterBtn=document.getElementById("enter-booth"),tabs=[...document.querySelectorAll(".tab")],duoTools=document.getElementById("duo-tools");
let stream=null,ready=false,mode="solo",myPhotos=[],buddyPhotos=[],timer=null,finalUrl=null;
const labels=["First pose","Second pose","One more!"];
async function startCamera(){enterBtn.disabled=true;enterBtn.textContent="Opening your booth…";try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false});video.srcObject=stream;await video.play();ready=true;placeholder.classList.add("hidden");app.inert=false;welcome.classList.add("leaving");setTimeout(()=>welcome.remove(),560);cameraMessage.textContent="You're in! Choose a filter and take your first snap."}catch(e){console.error(e);enterBtn.disabled=false;enterBtn.textContent="Try opening again ↗";welcome.querySelector("small").textContent="CAMERA ACCESS WASN'T AVAILABLE — CHECK PERMISSIONS AND TRY AGAIN."}}
enterBtn.addEventListener("click",startCamera);
document.getElementById("back-home").addEventListener("click",()=>{if(stream)stream.getTracks().forEach(t=>t.stop());location.reload()});
function currentPhotos(){return mode==="solo"?myPhotos:buddyPhotos}
function update(){
 const active=currentPhotos(),partnerPhotos=buddyPhotos.length===3?buddyPhotos:(window.liveBuddyPhotos&&window.liveBuddyPhotos.length===3?window.liveBuddyPhotos:buddyPhotos),duoReady=myPhotos.length===3&&partnerPhotos.length===3;
 shotCount.textContent=active.length+" / 3";
 stageCounter.textContent="TAKE "+String(Math.min(active.length+1,3)).padStart(2,"0")+" / 03";
 stripContainer.innerHTML="";
 const groups=mode==="duo"?[{photos:myPhotos,title:"YOU"},{photos:partnerPhotos,title:"YOUR PERSON"}]:[{photos:myPhotos,title:"YOU"}];
 groups.forEach(group=>{group.photos.forEach((photo,i)=>{const slot=document.createElement("div");slot.className="photo-slot";const n=document.createElement("span");n.textContent=group.title+" · 0"+(i+1);const img=document.createElement("img");img.src=photo;img.alt=group.title+" photo "+(i+1);slot.append(n,img);stripContainer.append(slot)})});
 const placeholders=mode==="duo"?partnerPhotos.length:myPhotos.length;
 labels.slice(placeholders).forEach((label,index)=>{const i=placeholders+index,slot=document.createElement("div");slot.className="photo-slot";const n=document.createElement("span");n.textContent=(mode==="duo"?"YOUR PERSON":"YOU")+" · 0"+(i+1);const b=document.createElement("b"),star=document.createElement("i");b.textContent=label;star.textContent="✳";slot.append(n,b,star);stripContainer.append(slot)});
 stripActions.hidden=mode==="solo"?myPhotos.length!==3:!duoReady;
 resultPanel.hidden=true;
}
window.refreshPhotoBooth=()=>{update();updateRoomDownload();refreshStripPreview();};
function setMode(next){
 if(next==="duo"&&myPhotos.length!==3){cameraMessage.textContent="Your turn first! Take all three photos, then pass the camera to your person.";return}
 mode=next;tabs.forEach(t=>t.classList.toggle("active",t.dataset.mode===mode));duoTools.hidden=mode!=="duo";
 document.getElementById("camera-heading").textContent=mode==="duo"?"YOUR PERSON’S TURN":"YOUR TURN";
 document.getElementById("strip-heading").innerHTML=mode==="duo"?"BOTH OF YOU.<br><em>SIX LITTLE MOMENTS.</em>":"YOUR LITTLE<br><em>PHOTO STRIP.</em>";
 document.getElementById("buddy-status").textContent=buddyPhotos.length===3?"Both sets are in. Ready to post!":"Pass the camera over. Three more countdown shots!";
 cameraMessage.textContent=mode==="duo"?"Pass the camera over. Your person gets their own three countdown shots.":"Take your three photos first. Then switch to Me + You.";
 update();
}
tabs.forEach(t=>t.addEventListener("click",()=>setMode(t.dataset.mode)));
filterSelect.addEventListener("change",()=>video.style.filter=filterSelect.value);
function countdown(){const photos=currentPhotos();if(!ready){cameraMessage.textContent="Open the booth first so the camera can see you.";return}if(photos.length>=3){cameraMessage.textContent=mode==="solo"?"Your three are done! Switch to Me + You for the next turn.":"That’s all six! Post your photo strip.";return}if(timer)return;let s=3;countdownEl.textContent=s;captureBtn.disabled=true;timer=setInterval(()=>{s--;if(s>0)countdownEl.textContent=s;else{clearInterval(timer);timer=null;countdownEl.textContent="✳";snapSound.currentTime=0;snapSound.play().catch(()=>{});setTimeout(()=>{takePhoto();countdownEl.textContent="";captureBtn.disabled=false},220)}},850)}
function takePhoto(){if(!video.videoWidth)return;workCanvas.width=640;workCanvas.height=480;workCtx.save();workCtx.filter=filterSelect.value;workCtx.translate(640,0);workCtx.scale(-1,1);workCtx.drawImage(video,0,0,640,480);workCtx.restore();const photo=workCanvas.toDataURL("image/jpeg",.9),target=currentPhotos();target.push(photo);if(mode==="solo"&&window.roomUploadPhoto)window.roomUploadPhoto(target.length-1,photo);update();updateRoomDownload();refreshStripPreview();if(target.length<3)cameraMessage.textContent="Lovely. "+(3-target.length)+" more pose"+(target.length===2?"":"s")+" to go!";else if(mode==="solo"){cameraMessage.textContent="Your three are done! Switch to ME + YOU and pass the camera over.";document.getElementById("buddy-status").textContent="Your turn is complete. Your person can take their three now."}else{cameraMessage.textContent="Six photos, two turns. Your shared strip is ready to post!";document.getElementById("buddy-status").textContent="Their three are in! Ready to post your strip."}}
captureBtn.addEventListener("click",countdown);
function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin="anonymous";img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("A photo could not be loaded for the duo strip. Refresh the room and try again."));img.src=src})}
const stripPreview=document.getElementById("strip-preview");
async function renderStrip(forceDuo=false,preview=false){
 const duo=forceDuo||mode==="duo";
 const own=window.liveRoomOwnPhotos?.length===3?window.liveRoomOwnPhotos:myPhotos;
 const buddy=window.liveBuddyPhotos?.length===3?window.liveBuddyPhotos:buddyPhotos;
 const sources=duo?[...Array(3)].flatMap((_,i)=>[own[i],buddy[i]]):myPhotos;\n const count=duo?6:3;
 const style=document.getElementById("frame-style")?.value||"classic";
 const caption=(document.getElementById("strip-caption-input")?.value||"").trim().slice(0,42);
 const stickers=[...document.querySelectorAll("#sticker-picker button[aria-pressed=true]")].map(b=>b.dataset.sticker);
 const themes={classic:{bg:"#fffaf2",ink:"#28223a",accent:"#5548ff",photo:"#eee9f1"},film:{bg:"#202020",ink:"#f5f0df",accent:"#e4ff70",photo:"#393939"},polaroid:{bg:"#e9e4dc",ink:"#29243a",accent:"#ff684d",photo:"#d9d4ce"},contact:{bg:"#f7f1e6",ink:"#25213a",accent:"#5548ff",photo:"#e7e1d7"},scrapbook:{bg:"#f5e8d8",ink:"#49372f",accent:"#ff8fab",photo:"#e6d4c1"}};
 const t=themes[style]||themes.classic,canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
 const W=660,H=style==="film"?count*210+160:style==="polaroid"?Math.ceil(count/2)*325+70:style==="contact"?Math.ceil(count/3)*290+130:Math.ceil(count/2)*285+130;
 canvas.width=W;canvas.height=H;ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);
 const drawText=(txt,x,y,size=24,color=t.ink,font="bold sans-serif",align="left")=>{ctx.fillStyle=color;ctx.font=(font.includes("bold")?"bold ":"normal ")+size+"px "+(font.includes("mono")?"monospace":"sans-serif");ctx.textAlign=align;ctx.fillText(txt,x,y);};
 const emoji=()=>{ctx.font="42px 'Apple Color Emoji','Segoe UI Emoji',sans-serif";stickers.forEach((v,i)=>ctx.fillText(v,34+(i%7)*86,style==="film"?80:86+Math.floor(i/7)*48));};
 const imgs=await Promise.all(sources.map(async src=>{if(!src)return null;try{return await loadImage(src)}catch(e){return null}}));
 const photo=(img,x,y,w,h,index)=>{ctx.fillStyle=t.photo;ctx.fillRect(x,y,w,h);if(img){const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale,sx=(img.width-sw)/2,sy=(img.height-sh)/2;ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h)}else{ctx.fillStyle=t.ink;ctx.globalAlpha=.45;ctx.textAlign="center";ctx.font="16px monospace";ctx.fillText(preview?"YOUR PHOTO":"PHOTO",x+w/2,y+h/2);ctx.globalAlpha=1;}};
 if(style==="film"){
   ctx.fillStyle="#111";ctx.fillRect(0,0,W,H);ctx.fillStyle="#f3edda";ctx.fillRect(56,0,548,H);
   for(let y=18;y<H;y+=42){ctx.fillStyle="#f3edda";ctx.fillRect(12,y,28,22);ctx.fillRect(620,y,28,22)}
   drawText("KODAK 400  •  SNAP!BOOTH",330,58,22,"#111","bold mono","center");
   const top=105,cellH=190,gap=20;for(let i=0;i<count;i++){const y=top+i*(cellH+gap);photo(imgs[i],91,y,478,cellH,i);drawText(String(i+1).padStart(2,"0"),72,y+24,14,"#e4ff70","bold mono");}
   drawText(caption||"A MOMENT WORTH KEEPING",330,H-35,18,"#111","bold mono","center");emoji();
 }else if(style==="polaroid"){
   ctx.fillStyle="#ded6c9";ctx.fillRect(0,0,W,H);
   for(let i=0;i<count;i++){const col=i%2,row=Math.floor(i/2),x=35+col*300,y=35+row*325;ctx.save();ctx.translate(x+130,y+135);ctx.rotate((i%2?2:-2)*Math.PI/180);ctx.fillStyle="#fffdf8";ctx.fillRect(-126,-132,252,290);photo(imgs[i],-111,-117,222,205,i);ctx.fillStyle="#332b36";ctx.font="bold 13px sans-serif";ctx.textAlign="center";ctx.fillText(["YOU","YOUR PERSON"][i%2]+" · 0"+(Math.floor(i/2)+1),0,111);ctx.restore();}
   drawText(caption||"OUR LITTLE MOMENTS",330,H-25,19,t.ink,"bold sans-serif","center");emoji();
 }else if(style==="contact"){
   ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);drawText("CONTACT SHEET / 001",32,50,20,t.ink,"bold mono");
   for(let i=0;i<count;i++){const col=i%3,row=Math.floor(i/3),x=30+col*205,y=90+row*290;photo(imgs[i],x,y,185,230,i);drawText("FRAME 0"+(i+1),x,y+252,12,t.ink,"bold mono");}
   drawText(caption||"THE GOOD TIMES",330,H-25,19,t.ink,"bold sans-serif","center");emoji();
 }else if(style==="scrapbook"){
   ctx.fillStyle="#f4e6d8";ctx.fillRect(0,0,W,H);drawText("LITTLE THINGS, BIG MEMORIES",32,48,21,t.ink,"bold sans-serif");
   for(let i=0;i<count;i++){const col=i%2,row=Math.floor(i/2),x=35+col*300,y=82+row*285;ctx.fillStyle="#fffdf7";ctx.fillRect(x-8,y-8,264,245);photo(imgs[i],x,y,248,210,i);ctx.fillStyle=t.accent;ctx.fillRect(x+84,y-14,80,18);drawText(["♡","✦","♥"][i%3],x+220,y+232,19,t.ink,"bold sans-serif");}
   drawText(caption||"US, LATELY ♡",330,H-25,19,t.ink,"bold sans-serif","center");emoji();
 }else{
   ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);ctx.fillStyle=t.ink;ctx.fillRect(0,0,W,94);drawText("SNAP!BOOTH  /  PHOTO STRIP",28,36,17,"#fff","bold mono");drawText("YOU + YOUR PERSON",28,72,30,"#fff","bold sans-serif");
   for(let i=0;i<count;i++){const col=i%2,row=Math.floor(i/2),x=28+col*306,y=116+row*300;photo(imgs[i],x,y,282,250,i);drawText((i%2?"YOUR PERSON":"YOU")+"  /  0"+(Math.floor(i/2)+1),x,y+270,11,t.ink,"bold mono");}
   drawText(caption||"A MOMENT WORTH KEEPING ♡",330,H-25,18,t.ink,"bold sans-serif","center");emoji();
 }
 return canvas.toDataURL("image/png");
}
async function buildStrip(forceDuo=false){return renderStrip(forceDuo,false)}
let previewTimer=null;
function refreshStripPreview(){clearTimeout(previewTimer);previewTimer=setTimeout(async()=>{try{const data=await renderStrip(mode==="duo"||!!window.liveRoomOwnPhotos,true);const img=new Image();img.onload=()=>{stripPreview.width=img.naturalWidth;stripPreview.height=img.naturalHeight;stripPreview.getContext("2d").drawImage(img,0,0)};img.src=data;}catch(e){console.warn("Preview unavailable",e)}},80);}
document.getElementById("frame-style").addEventListener("change",refreshStripPreview);
document.getElementById("strip-caption-input").addEventListener("input",refreshStripPreview);
document.querySelectorAll("#sticker-picker button[aria-pressed=true]")].map(b=>b.dataset.sticker),themes={classic:{paper:"#fffaf2",ink:"#30243e",accent:"#f5df83",photo:"#eee9f1"},pink:{paper:"#fff0f6",ink:"#572b48",accent:"#ff80b5",photo:"#f8dce9"},blue:{paper:"#eef0ff",ink:"#24205b",accent:"#8dff78",photo:"#dfe2ff"},film:{paper:"#f4edda",ink:"#373126",accent:"#d7b66a",photo:"#e5dcc6"},scrapbook:{paper:"#fff8df",ink:"#514236",accent:"#ff9c75",photo:"#f2e5ce"}},theme=themes[style]||themes.classic,w=duo?660:360,p=22,pw=duo?286:316,ph=214,g=12,head=76,foot=56,h=head+p+ph*3+g*2+foot+p,out=document.createElement("canvas");out.width=w*2;out.height=h*2;const c=out.getContext("2d");c.scale(2,2);c.fillStyle=theme.paper;c.fillRect(0,0,w,h);c.fillStyle=theme.ink;c.fillRect(0,0,w,head);c.fillStyle=theme.accent;c.font="bold 11px monospace";c.fillText(duo?"SNAPBOOTH / THE DUO EDITION":"SNAPBOOTH / THE SOLO EDITION",p,27);c.fillStyle=theme.paper;c.font="bold 22px sans-serif";c.fillText(duo?"YOU + YOUR PERSON":"A LITTLE MOMENT",p,55);for(let i=0;i<3;i++){const y=head+p+i*(ph+g);if(duo){const [a,b]=await Promise.all([loadImage(ownSet[i]),loadImage(secondSet[i])]);c.drawImage(a,p,y,pw,ph);c.drawImage(b,p+pw+18,y,pw,ph);c.fillStyle=theme.ink;c.font="8px monospace";c.fillText("YOU",p,y+ph+9);c.fillText("YOUR PERSON",p+pw+18,y+ph+9)}else{const img=await loadImage(myPhotos[i]);c.drawImage(img,p,y,pw,ph)}}c.fillStyle=theme.ink;c.font="bold 9px sans-serif";c.textAlign="center";c.fillText(caption||"A MOMENT WORTH KEEPING ♡",w/2,h-24);if(stickers.length){c.font="22px sans-serif";stickers.forEach((sticker,i)=>{c.fillStyle=theme.accent;c.fillText(sticker,p+14+(i%5)*28,head-10+Math.floor(i/5)*20);});}return out.toDataURL("image/png")}
document.querySelectorAll("#sticker-picker button").forEach(button=>button.addEventListener("click",()=>{const active=button.getAttribute("aria-pressed")==="true";button.setAttribute("aria-pressed",String(!active));refreshStripPreview();}));
const roomDownloadBtn=document.getElementById("download-duo-strip"),roomReadyText=document.getElementById("room-duo-ready");
window.setLiveRoomPhotos=(ownUrls,buddyUrls)=>{if(ownUrls.length===3){window.liveRoomOwnPhotos=ownUrls;myPhotos=ownUrls;}if(buddyUrls.length===3){buddyPhotos=buddyUrls;window.liveBuddyPhotos=buddyUrls;}update();updateRoomDownload();refreshStripPreview();if(ownUrls.length===3&&buddyUrls.length===3){document.getElementById("buddy-status").textContent="Both sets are in. Ready to download your shared strip!";}};
function updateRoomDownload(){const own=window.liveRoomOwnPhotos&&window.liveRoomOwnPhotos.length===3?window.liveRoomOwnPhotos:myPhotos;const remote=window.liveBuddyPhotos&&window.liveBuddyPhotos.length===3;const ready=own.length===3&&remote;roomDownloadBtn.hidden=!ready;roomReadyText.textContent=ready?"BOTH SETS READY · SIX PHOTOS · ONE SHARED STRIP ♡":"Your shared strip will appear here when both sets of three photos are ready.";}
roomDownloadBtn.addEventListener("click",async()=>{roomDownloadBtn.disabled=true;roomDownloadBtn.textContent="DEVELOPING YOUR STRIP…";try{const url=await buildStrip(true);const link=document.createElement("a");link.href=url;link.download="snapbooth-duo-strip.png";document.body.appendChild(link);link.click();link.remove();roomDownloadBtn.textContent="DOWNLOAD AGAIN ↓";}catch(error){console.error(error);roomReadyText.textContent=error?.message||"Couldn't develop the strip. Refresh the room and try again.";roomDownloadBtn.textContent="TRY AGAIN ↓";}finally{roomDownloadBtn.disabled=false;}});refreshStripPreview();
document.getElementById("make-strip").addEventListener("click",async()=>{const btn=document.getElementById("make-strip");btn.disabled=true;btn.textContent="Posting…";try{finalUrl=await buildStrip();printedStrip.innerHTML="";const img=document.createElement("img");img.src=finalUrl;img.alt="Your finished photo strip";printedStrip.append(img);const cap=document.createElement("div");cap.className="print-caption";cap.textContent=mode==="duo"?"SAME FRAME, TWO TURNS ♡":"A LITTLE MOMENT TO KEEP";printedStrip.append(cap);resultPanel.hidden=false;resultPanel.classList.remove("printed");resultPanel.classList.add("printing");downloadBtn.href=finalUrl;setTimeout(()=>{resultPanel.classList.remove("printing");resultPanel.classList.add("printed");btn.disabled=false;btn.innerHTML="POST AGAIN ↗"},2300)}catch(e){console.error(e);cameraMessage.textContent="Couldn't make the strip. Check that both turns have three photos.";btn.disabled=false;btn.textContent="Post our strip ↗"}});
document.getElementById("share-strip").addEventListener("click",async()=>{if(!finalUrl)return;const blob=await(await fetch(finalUrl)).blob(),file=new File([blob],"snapbooth-strip.png",{type:"image/png"});if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:"Our SnapBooth photo strip",text:"A little memory, made together ♡"});else if(navigator.share)await navigator.share({title:"Our SnapBooth photo strip",text:"A little memory, made together ♡",url:location.href});else cameraMessage.textContent="Download the strip, then send the image to your friend."});
document.getElementById("reset").addEventListener("click",()=>{myPhotos=[];buddyPhotos=[];finalUrl=null;resultPanel.hidden=true;resultPanel.classList.remove("printing","printed");mode="solo";tabs.forEach(t=>t.classList.toggle("active",t.dataset.mode==="solo"));duoTools.hidden=true;document.getElementById("buddy-status").textContent="Finish your first three photos, then pass the camera over.";document.getElementById("camera-heading").textContent="YOUR TURN";document.getElementById("strip-heading").innerHTML="YOUR LITTLE<br><em>PHOTO STRIP.</em>";document.getElementById("make-strip").textContent="POST OUR STRIP ↗";update();updateRoomDownload();cameraMessage.textContent="Fresh start! Take your three, then switch to Me + You for the second turn."});
update();