(() => {
  const cfg=window.SNAPBOOTH_SUPABASE;
  const panel=document.getElementById('live-room-panel');
  const status=document.getElementById('room-status');
  const roomCode=document.getElementById('room-code');
  const createBtn=document.getElementById('create-room');
  const joinBtn=document.getElementById('join-room');
  const nameInput=document.getElementById('room-name');
  const codeInput=document.getElementById('join-code');
  const invite=document.getElementById('room-invite');
  const copyBtn=document.getElementById('copy-invite');
  const wall=document.getElementById('room-photo-wall');
  if(!cfg||!cfg.url||cfg.url.includes('YOUR_PROJECT')||!cfg.anonKey||cfg.anonKey.includes('YOUR_SUPABASE')) {
    status.textContent='Add your Supabase project URL and publishable/anon key in supabase-config.js to enable live rooms.';
    createBtn.disabled=true;joinBtn.disabled=true;return;
  }
  const client=window.supabase.createClient(cfg.url,cfg.anonKey);
  let activeRoom=null,channel=null,ownUser=null,roomPhotos=[];
  const setStatus=t=>status.textContent=t;
  const cleanName=()=>nameInput.value.trim().slice(0,32)||'Guest';
  async function ensureUser(){
    let {data:{session},error}=await client.auth.getSession();
    if(error)throw error;
    if(!session){const result=await client.auth.signInAnonymously();if(result.error)throw result.error;session=result.data.session;}
    ownUser=session.user;return ownUser;
  }
  async function createRoom(){
    createBtn.disabled=true;setStatus('Creating your room…');
    try{await ensureUser();const {data,error}=await client.rpc('create_photo_room',{input_name:cleanName()});if(error)throw error;const room=data[0];await enterRoom(room.id,room.room_code);setStatus('Room created! Send your invite link to your person.');}
    catch(e){setStatus(e.message+' — check Supabase setup and anonymous sign-in.');}
    finally{createBtn.disabled=false;}
  }
  async function joinRoom(){
    joinBtn.disabled=true;setStatus('Joining room…');
    try{await ensureUser();const code=codeInput.value.trim().toUpperCase();if(!code)throw new Error('Enter the room code first.');const {data,error}=await client.rpc('join_room_by_code',{input_code:code,input_name:cleanName()});if(error)throw error;await enterRoom(data,code);setStatus('You’re in! New photos will appear here live.');}
    catch(e){setStatus(e.message);}
    finally{joinBtn.disabled=false;}
  }
  async function enterRoom(id,code){
    activeRoom={id,code};roomCode.textContent=code;invite.value=location.origin+location.pathname+'#room='+code;panel.classList.add('room-active');
    const {data,error}=await client.from('room_photos').select('*').eq('room_id',id).order('shot_number');
    if(error)throw error;roomPhotos=data||[];await refreshWall();
    if(channel)await client.removeChannel(channel);
    channel=client.channel('room-'+id)
      .on('postgres_changes',{event:'*',schema:'public',table:'room_photos',filter:'room_id=eq.'+id},async payload=>{
        const row=payload.new;if(row&&row.user_id!==ownUser.id){const i=roomPhotos.findIndex(p=>p.id===row.id);if(i>=0)roomPhotos[i]=row;else roomPhotos.push(row);await refreshWall();}
      })
      .subscribe(state=>{if(state==='SUBSCRIBED')setStatus('Connected live · share the invite with your person.');});
  }
  async function refreshWall(){
    wall.innerHTML='';
    const own=roomPhotos.filter(p=>p.user_id===ownUser.id).sort((a,b)=>a.shot_number-b.shot_number);
    const others=roomPhotos.filter(p=>p.user_id!==ownUser.id).sort((a,b)=>a.shot_number-b.shot_number);
    const signed=async rows=>Promise.all(rows.map(async p=>{const {data,error}=await client.storage.from('room-photos').createSignedUrl(p.storage_path,3600);if(error){console.error('Could not create photo URL:',error);return null;}return data?.signedUrl||null;}));
    const [ownUrls,otherUrls]=await Promise.all([signed(own),signed(others)]);
    others.forEach((p,i)=>{if(!otherUrls[i])return;const img=document.createElement('img');img.src=otherUrls[i];img.alt='Your buddy’s photo '+p.shot_number;wall.append(img);});
    const target=Number(document.getElementById('shot-count-select')?.value)||3;document.getElementById('buddy-live-count').textContent=others.length+' / '+target+' buddy photos received';
    window.setLiveRoomPhotos?.(ownUrls.filter(Boolean),otherUrls.filter(Boolean));
  }
  window.roomUploadPhoto=async(index,dataUrl)=>{
    if(!activeRoom||!ownUser)return;
    try{
      const blob=await (await fetch(dataUrl)).blob();
      const path=activeRoom.id+'/'+ownUser.id+'/'+(index+1)+'.jpg';
      const {error:uploadError}=await client.storage.from('room-photos').upload(path,blob,{contentType:'image/jpeg',upsert:true});
      if(uploadError)throw uploadError;
      const {error}=await client.from('room_photos').upsert({room_id:activeRoom.id,user_id:ownUser.id,shot_number:index+1,storage_path:path},{onConflict:'room_id,user_id,shot_number'});
      if(error)throw error;setStatus('Photo '+(index+1)+' synced to your room.');
    }catch(e){setStatus('Photo captured locally, but sync failed: '+e.message);}
  };
  createBtn.addEventListener('click',createRoom);joinBtn.addEventListener('click',joinRoom);
  copyBtn.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(invite.value);setStatus('Invite link copied!');}catch(e){setStatus('Copy this invite link: '+invite.value);}});
  const code=new URLSearchParams(location.hash.slice(1)).get('room');if(code){codeInput.value=code;panel.scrollIntoView({behavior:'smooth',block:'center'});}
  window.setLiveBuddyPhotos=urls=>{const target=Number(document.getElementById('shot-count-select')?.value)||3;window.liveBuddyPhotos=urls;document.getElementById('buddy-live-count').textContent=urls.length+' / '+target+' buddy photos received';window.refreshPhotoBooth?.();};
})();
