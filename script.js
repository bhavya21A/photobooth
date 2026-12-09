const video=document.getElementById("video"),placeholder=document.getElementById("camera-placeholder"),captureBtn=document.getElementById("capture"),countdownEl=document.getElementById("countdown"),filterSelect=document.getElementById("filter"),snapSound=document.getElementById("snapSound"),stripContainer=document.getElementById("strip-container"),cameraMessage=document.getElementById("camera-message"),stageCounter=document.getElementById("stage-counter"),shotCount=document.getElementById("shot-count"),stripActions=document.getElementById("strip-actions"),resultPanel=document.getElementById("result-panel"),printedStrip=document.getElementById("printed-strip"),downloadBtn=document.getElementById("download"),workCanvas=document.getElementById("work-canvas"),workCtx=workCanvas.getContext("2d");
const welcome=document.getElementById("welcome-screen"),app=document.getElementById("booth-app"),enterBtn=document.getElementById("enter-booth"),tabs=[...document.querySelectorAll(".tab")],duoTools=document.getElementById("duo-tools");
let stream=null,ready=false,mode="solo",myPhotos=[],buddyPhotos=[],timer=null,finalUrl=null;
const labels=["First pose","Second pose","One more!"];
async function startCamera(){enterBtn.disabled=true;enterBtn.textContent="Opening your booth…";try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false});video.srcObject=stream;await video.play();ready=true;placeholder.classList.add("hidden");app.inert=false;welcome.classList.add("leaving");setTimeout(()=>welcome.remove(),560);cameraMessage.textContent="You're in! Choose a filter and take your first snap."}catch(e){console.error(e);enterBtn.disabled=false;enterBtn.textContent="Try opening again ↗";welcome.querySelector("small").textContent="CAMERA ACCESS WASN'T AVAILABLE — CHECK PERMISSIONS AND TRY AGAIN."}}
enterBtn.addEventListener("click",startCamera);
document.getElementById("back-home").addEventListener("click",()=>{if(stream)stream.getTracks().forEach(t=>t.stop());location.reload()});
const shotCountSelect=document.getElementById("shot-count-select");
const targetShots=()=>Number(shotCountSelect.value)||3;
function currentPhotos(){return mode==="solo"?myPhotos:buddyPhotos}
function update(){
 const active=currentPhotos(),partnerPhotos=buddyPhotos.length===targetShots()?buddyPhotos:(window.liveBuddyPhotos&&window.liveBuddyPhotos.length===targetShots()?window.liveBuddyPhotos:buddyPhotos),duoReady=myPhotos.length===targetShots()&&partnerPhotos.length===targetShots();
 shotCount.textContent=active.length+" / "+targetShots();
 stageCounter.textContent="TAKE "+String(Math.min(active.length+1,targetShots())).padStart(2,"0")+" / "+String(targetShots()).padStart(2,"0");
 stripContainer.innerHTML="";
 const groups=mode==="duo"?[{photos:myPhotos,title:document.getElementById("strip-name-one").value.trim()||"YOU"},{photos:partnerPhotos,title:document.getElementById("strip-name-two").value.trim()||"YOUR PERSON"}]:[{photos:myPhotos,title:document.getElementById("strip-name-one").value.trim()||"YOU"}];
 groups.forEach(group=>{group.photos.forEach((photo,i)=>{const slot=document.createElement("div");slot.className="photo-slot";const n=document.createElement("span");n.textContent=group.title+" · 0"+(i+1);const img=document.createElement("img");img.src=photo;img.alt=group.title+" photo "+(i+1);slot.append(n,img);stripContainer.append(slot)})});
 const placeholders=mode==="duo"?partnerPhotos.length:myPhotos.length;
 labels.concat(labels,labels).slice(0,targetShots()-placeholders).forEach((label,index)=>{const i=placeholders+index,slot=document.createElement("div");slot.className="photo-slot";const n=document.createElement("span");n.textContent=(mode==="duo"?(document.getElementById("strip-name-two").value.trim()||"THEIR PERSON"):(document.getElementById("strip-name-one").value.trim()||"YOU"))+" · 0"+(i+1);const b=document.createElement("b"),star=document.createElement("i");b.textContent=label;star.textContent="✳";slot.append(n,b,star);stripContainer.append(slot)});
 stripActions.hidden=mode==="solo"?myPhotos.length!==targetShots():!duoReady;
 resultPanel.hidden=true;
}
window.refreshPhotoBooth=()=>{update();updateRoomDownload();refreshStripPreview();};
function setMode(next){
 if(next==="duo"&&myPhotos.length!==targetShots()){cameraMessage.textContent="Your turn first! Take all three photos, then pass the camera to your person.";return}
 mode=next;tabs.forEach(t=>t.classList.toggle("active",t.dataset.mode===mode));duoTools.hidden=mode!=="duo";
 document.getElementById("camera-heading").textContent=mode==="duo"?"YOUR PERSON’S TURN":"YOUR TURN";
 document.getElementById("strip-heading").innerHTML=mode==="duo"?"BOTH OF YOU.<br><em>SIX LITTLE MOMENTS.</em>":"YOUR LITTLE<br><em>PHOTO STRIP.</em>";
 document.getElementById("buddy-status").textContent=buddyPhotos.length===3?"Both sets are in. Ready to post!":"Pass the camera over. Three more countdown shots!";
 cameraMessage.textContent=mode==="duo"?"Pass the camera over. Your person gets their own three countdown shots.":"Take your three photos first. Then switch to Me + You.";
 update();refreshStripPreview();
}
tabs.forEach(t=>t.addEventListener("click",()=>setMode(t.dataset.mode)));
filterSelect.addEventListener("change",()=>video.style.filter=filterSelect.value);
function countdown(){const photos=currentPhotos();if(!ready){cameraMessage.textContent="Open the booth first so the camera can see you.";return}if(photos.length>=targetShots()){cameraMessage.textContent=mode==="solo"?"Your three are done! Switch to Me + You for the next turn.":"That’s all six! Post your photo strip.";return}if(timer)return;let s=3;countdownEl.textContent=s;captureBtn.disabled=true;timer=setInterval(()=>{s--;if(s>0)countdownEl.textContent=s;else{clearInterval(timer);timer=null;countdownEl.textContent="✳";snapSound.currentTime=0;snapSound.play().catch(()=>{});setTimeout(()=>{takePhoto();countdownEl.textContent="";captureBtn.disabled=false},220)}},850)}
function takePhoto(){if(!video.videoWidth)return;workCanvas.width=640;workCanvas.height=480;workCtx.save();workCtx.filter=filterSelect.value;workCtx.translate(640,0);workCtx.scale(-1,1);workCtx.drawImage(video,0,0,640,480);workCtx.restore();const photo=workCanvas.toDataURL("image/jpeg",.9),target=currentPhotos();target.push(photo);if(mode==="solo"&&window.roomUploadPhoto)window.roomUploadPhoto(target.length-1,photo);update();updateRoomDownload();refreshStripPreview();if(target.length<targetShots())cameraMessage.textContent="Lovely. "+(3-target.length)+" more pose"+(target.length===2?"":"s")+" to go!";else if(mode==="solo"){cameraMessage.textContent="Your three are done! Switch to ME + YOU and pass the camera over.";document.getElementById("buddy-status").textContent="Your turn is complete. Your person can take their three now."}else{cameraMessage.textContent="Six photos, two turns. Your shared strip is ready to post!";document.getElementById("buddy-status").textContent="Their three are in! Ready to post your strip."}}
captureBtn.addEventListener("click",countdown);
function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin="anonymous";img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("A photo could not be loaded for the duo strip. Refresh the room and try again."));img.src=src})}
const stripPreview=document.getElementById("strip-preview");
async function renderStrip(forceDuo=false,preview=false){
 const duo=forceDuo||mode==="duo";
 const own=window.liveRoomOwnPhotos?.length===targetShots()?window.liveRoomOwnPhotos:myPhotos;
 const buddy=window.liveBuddyPhotos?.length===targetShots()?window.liveBuddyPhotos:buddyPhotos;
 const sources=duo?[...Array(n)].flatMap((_,i)=>[own[i],buddy[i]]):myPhotos.slice(0,n);
 const n=targetShots(),count=duo?n*2:n;
 const style=document.getElementById("frame-style")?.value||"classic";
 const nameOne=document.getElementById("strip-name-one")?.value.trim()||"YOU",nameTwo=document.getElementById("strip-name-two")?.value.trim()||"YOUR PERSON";
 const caption=(document.getElementById("strip-caption-input")?.value||"").trim().slice(0,42);
 const stickers=[...document.querySelectorAll("#sticker-picker button[aria-pressed=true]")].map(b=>b.dataset.sticker);
 const themes={classic:{bg:"#fffaf2",ink:"#28223a",accent:"#5548ff",photo:"#eee9f1"},film:{bg:"#202020",ink:"#f5f0df",accent:"#e4ff70",photo:"#393939"},polaroid:{bg:"#e9e4dc",ink:"#29243a",accent:"#ff684d",photo:"#d9d4ce"},contact:{bg:"#f7f1e6",ink:"#25213a",accent:"#5548ff",photo:"#e7e1d7"},scrapbook:{bg:"#f5e8d8",ink:"#49372f",accent:"#ff8fab",photo:"#e6d4c1"}};
 const t=themes[style]||themes.classic,canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
 const W=style==="film"?760:style==="polaroid"?760:style==="contact"?760:760,H=style==="film"?240:style==="polaroid"?340:style==="contact"?300:style==="scrapbook"?330:280;
 canvas.width=W;canvas.height=H;ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);
 const drawText=(txt,x,y,size=24,color=t.ink,font="bold sans-serif",align="left")=>{ctx.fillStyle=color;ctx.font=(font.includes("bold")?"bold ":"normal ")+size+"px "+(font.includes("mono")?"monospace":"sans-serif");ctx.textAlign=align;ctx.fillText(txt,x,y);};
 const emoji=()=>{ctx.font="42px 'Apple Color Emoji','Segoe UI Emoji',sans-serif";stickers.forEach((v,i)=>ctx.fillText(v,34+(i%7)*86,style==="film"?80:86+Math.floor(i/7)*48));};
 const imgs=await Promise.all(sources.map(async src=>{if(!src)return null;try{return await loadImage(src)}catch(e){return null}}));
 const photo=(img,x,y,w,h,index)=>{ctx.fillStyle=t.photo;ctx.fillRect(x,y,w,h);if(img){const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale,sx=(img.width-sw)/2,sy=(img.height-sh)/2;ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h)}else{ctx.fillStyle=t.ink;ctx.globalAlpha=.45;ctx.textAlign="center";ctx.font="16px monospace";ctx.fillText(preview?"YOUR PHOTO":"PHOTO",x+w/2,y+h/2);ctx.globalAlpha=1;}};
 const rows=duo?2:1,cols=n,margin=26,gap=10,photoW=(W-margin*2-gap*(cols-1))/cols,photoH=rows===2?190:220,top=duo?65:35;
 if(style==="film"){
   ctx.fillStyle="#111";ctx.fillRect(0,0,W,H);ctx.fillStyle="#f3edda";ctx.fillRect(45,0,W-90,H);
   for(let x=8;x<W;x+=42){ctx.fillStyle="#f3edda";ctx.fillRect(x,12,22,20);ctx.fillRect(x,H-32,22,20);}
 }
 for(let row=0;row<rows;row++){
   const y=top+row*(photoH+gap+30);
   const personName=row===0?nameOne:nameTwo;
   if(duo)drawText(personName.toUpperCase(),W/2,y-10,13,style==="film"?"#e4ff70":t.ink,"bold mono","center");
   for(let col=0;col<n;col++){
     const idx=duo?col*2+row:col,x=margin+col*(photoW+gap);
     if(style==="polaroid"){ctx.fillStyle="#fff";ctx.fillRect(x,y,photoW,photoH+27);photo(imgs[idx],x+5,y+5,photoW-10,photoH-5,idx);}
     else if(style==="scrapbook"){ctx.fillStyle="#fffdf7";ctx.fillRect(x-3,y-3,photoW+6,photoH+6);photo(imgs[idx],x,y,photoW,photoH,idx);ctx.fillStyle=t.accent;ctx.fillRect(x+photoW*.35,y-7,photoW*.3,12);}
     else {photo(imgs[idx],x,y,photoW,photoH,idx);if(style==="film"){ctx.strokeStyle="#e4ff70";ctx.lineWidth=2;ctx.strokeRect(x,y,photoW,photoH);}}
   }
 }
 const stickerPositions=stickers.map(v=>({v,x:18+Math.random()*(W-55),y:35+Math.random()*(H-70)}));
 ctx.font="30px 'Apple Color Emoji','Segoe UI Emoji',sans-serif";stickerPositions.forEach(o=>ctx.fillText(o.v,o.x,o.y));
 if(caption)drawText(caption,W/2,H-18,16,t.ink,"bold sans-serif","center");
 if(style==="film"){drawText("35MM  •  SNAP!BOOTH",W/2,H-42,11,"#f3edda","bold mono","center");}
 return canvas.toDataURL("image/png");
}
async function buildStrip(forceDuo=false){return renderStrip(forceDuo,false)}
let previewTimer=null;
function refreshStripPreview(){clearTimeout(previewTimer);previewTimer=setTimeout(async()=>{try{const data=await renderStrip(mode==="duo"||!!window.liveRoomOwnPhotos,true);const img=new Image();img.onload=()=>{stripPreview.width=img.naturalWidth;stripPreview.height=img.naturalHeight;stripPreview.getContext("2d").drawImage(img,0,0)};img.src=data;}catch(e){console.warn("Preview unavailable",e)}},80);}
document.getElementById("frame-style").addEventListener("change",refreshStripPreview);
shotCountSelect.addEventListener("change",()=>{if(myPhotos.length||buddyPhotos.length){cameraMessage.textContent="Changing the photo count starts a fresh set. Retake your photos to match.";myPhotos=[];buddyPhotos=[];window.liveRoomOwnPhotos=[];window.liveBuddyPhotos=[];}update();refreshStripPreview();});
["strip-name-one","strip-name-two"].forEach(id=>document.getElementById(id).addEventListener("input",()=>{update();refreshStripPreview();}));
document.getElementById("strip-caption-input").addEventListener("input",refreshStripPreview);
document.querySelectorAll("#sticker-picker button").forEach(button=>button.addEventListener("click",()=>{const active=button.getAttribute("aria-pressed")==="true";button.setAttribute("aria-pressed",String(!active));refreshStripPreview();}));
const roomDownloadBtn=document.getElementById("download-duo-strip"),roomReadyText=document.getElementById("room-duo-ready");
window.setLiveRoomPhotos=(ownUrls,buddyUrls)=>{if(ownUrls.length===targetShots()){window.liveRoomOwnPhotos=ownUrls;myPhotos=ownUrls;}if(buddyUrls.length===targetShots()){buddyPhotos=buddyUrls;window.liveBuddyPhotos=buddyUrls;}update();updateRoomDownload();refreshStripPreview();if(ownUrls.length===targetShots()&&buddyUrls.length===targetShots()){document.getElementById("buddy-status").textContent="Both sets are in. Ready to download your shared strip!";}};
function updateRoomDownload(){const own=window.liveRoomOwnPhotos&&window.liveRoomOwnPhotos.length===3?window.liveRoomOwnPhotos:myPhotos;const remote=window.liveBuddyPhotos&&window.liveBuddyPhotos.length===3;const ready=own.length===3&&remote;roomDownloadBtn.hidden=!ready;roomReadyText.textContent=ready?"BOTH SETS READY · SIX PHOTOS · ONE SHARED STRIP ♡":"Your shared strip will appear here when both sets of three photos are ready.";}
roomDownloadBtn.addEventListener("click",async()=>{roomDownloadBtn.disabled=true;roomDownloadBtn.textContent="DEVELOPING YOUR STRIP…";try{const url=await buildStrip(true);const link=document.createElement("a");link.href=url;link.download="snapbooth-duo-strip.png";document.body.appendChild(link);link.click();link.remove();roomDownloadBtn.textContent="DOWNLOAD AGAIN ↓";}catch(error){console.error(error);roomReadyText.textContent=error?.message||"Couldn't develop the strip. Refresh the room and try again.";roomDownloadBtn.textContent="TRY AGAIN ↓";}finally{roomDownloadBtn.disabled=false;}});refreshStripPreview();
document.getElementById("make-strip").addEventListener("click",async()=>{const btn=document.getElementById("make-strip");btn.disabled=true;btn.textContent="Posting…";try{finalUrl=await buildStrip();printedStrip.innerHTML="";const img=document.createElement("img");img.src=finalUrl;img.alt="Your finished photo strip";printedStrip.append(img);const cap=document.createElement("div");cap.className="print-caption";cap.textContent=mode==="duo"?"SAME FRAME, TWO TURNS ♡":"A LITTLE MOMENT TO KEEP";printedStrip.append(cap);resultPanel.hidden=false;resultPanel.classList.remove("printed");resultPanel.classList.add("printing");downloadBtn.href=finalUrl;setTimeout(()=>{resultPanel.classList.remove("printing");resultPanel.classList.add("printed");btn.disabled=false;btn.innerHTML="POST AGAIN ↗"},2300)}catch(e){console.error(e);cameraMessage.textContent="Couldn't make the strip. Check that both turns have three photos.";btn.disabled=false;btn.textContent="Post our strip ↗"}});
document.getElementById("share-strip").addEventListener("click",async()=>{if(!finalUrl)return;const blob=await(await fetch(finalUrl)).blob(),file=new File([blob],"snapbooth-strip.png",{type:"image/png"});if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:"Our SnapBooth photo strip",text:"A little memory, made together ♡"});else if(navigator.share)await navigator.share({title:"Our SnapBooth photo strip",text:"A little memory, made together ♡",url:location.href});else cameraMessage.textContent="Download the strip, then send the image to your friend."});
document.getElementById("reset").addEventListener("click",()=>{myPhotos=[];buddyPhotos=[];finalUrl=null;resultPanel.hidden=true;resultPanel.classList.remove("printing","printed");mode="solo";tabs.forEach(t=>t.classList.toggle("active",t.dataset.mode==="solo"));duoTools.hidden=true;document.getElementById("buddy-status").textContent="Finish your first three photos, then pass the camera over.";document.getElementById("camera-heading").textContent="YOUR TURN";document.getElementById("strip-heading").innerHTML="YOUR LITTLE<br><em>PHOTO STRIP.</em>";document.getElementById("make-strip").textContent="POST OUR STRIP ↗";update();updateRoomDownload();cameraMessage.textContent="Fresh start! Take your three, then switch to Me + You for the second turn."});
update();refreshStripPreview();