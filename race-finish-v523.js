/* GLN Classroom Car Race v5.2.3 — accurate finishes and early-stop results.
   Loaded last to preserve existing race modes, podium, and Team Relay. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.GLNRaceFinishV523=api;
  if(typeof document!=='undefined')api.install();
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const count=v=>Math.max(0,Number(v)||0);
  const percent=v=>Math.max(0,Math.min(100,Number(v)||0));
  const eligible=p=>p?.roundEligible!==false;
  const isFinished=p=>count(p?.finishedAt)>0 && !p?.relaySkipped;
  const modeName={speed:'Speed Race',accuracy:'Accuracy Challenge',balanced:'Balanced Race'};
  function elapsedMs(player,room){
    if(!isFinished(player))return null;
    // New v5.2.3 players store active elapsed time AT the finish; unlike the
    // room's startedAt, this never shifts when the teacher pauses later.
    const stored=Number(player.finishDurationMs);
    if(Number.isFinite(stored)&&stored>0)return Math.round(stored);
    const start=Number(room?.startedAt)||0;
    return start?Math.max(0,Number(player.finishedAt)-start):null;
  }
  function formatMs(value){
    if(value===null||!Number.isFinite(Number(value)))return '—';
    const ms=Math.max(0,Number(value)),minutes=Math.floor(ms/60000),seconds=Math.floor(ms%60000/1000),hundredths=Math.floor(ms%1000/10);
    return `${minutes}:${String(seconds).padStart(2,'0')}.${String(hundredths).padStart(2,'0')}`;
  }
  const stoppedReason=room=>room?.endReason==='time-up'?'Time Up':room?.endReason==='teacher'?'Teacher Ended':'Not Finished';
  function status(player,room){
    if(player?.roundEligible===false)return 'Practice Only';
    if(player?.relaySkipped)return 'Turn Skipped';
    if(isFinished(player))return 'Finished';
    if(room?.status==='finished')return stoppedReason(room);
    return 'Racing';
  }
  // The host finalizes the entire round as ONE transaction, so a late progress
  // packet cannot modify scores after a teacher or time-limit stop.
  let pending=null;
  async function finalize(reason='teacher'){
    if(pending)return pending;
    if(typeof raceMode==='undefined'||raceMode!=='host'||!raceCode||!fb||!currentUser)return;
    const normalized=['teacher','time-up','completed'].includes(reason)?reason:'teacher';
    pending=(async()=>{
      const now=raceNow(),result=await fb.runTransaction(roomRef(raceCode),room=>{
        if(!room||room.hostUid!==currentUser.uid||!['racing','paused'].includes(room.status))return;
        if(normalized==='time-up'){
          if(room.status!=='racing'||room.lengthMode!=='time'||!Number(room.startedAt))return;
          if(now < Number(room.startedAt)+Number(room.duration||60)*1000)return;
        }
        if(normalized==='completed'){
          // Only the actual scored roster may trigger automatic completion.
          const relevant=Object.values(room.players||{}).filter(eligible);
          if(!relevant.length||!relevant.every(isFinished))return;
        }
        const stopAt=normalized==='time-up'
          ?Number(room.startedAt)+Number(room.duration||60)*1000
          :room.status==='paused' ?Number(room.pausedAt)||now : now;
        const effectiveEnd=Math.max(Number(room.startedAt)||0,stopAt);
        const activeMs=Math.max(1000,effectiveEnd-(Number(room.startedAt)||effectiveEnd));
        for(const p of Object.values(room.players||{})){
          if(!isFinished(p) && !p.relaySkipped && eligible(p)){
            // Keep frozen WPM meaningful when someone stops typing early.
            const units=count(p.typedGraphemes)||count(p.typedCount);
            p.wpm=Math.round((units/5)/(activeMs/60000));
          }
          p.roundLocked=true;
        }
        room.status='finished';room.endedAt=effectiveEnd;room.endReason=normalized;
        return room;
      },{applyLocally:false});
      return Boolean(result.committed);
    })().finally(()=>{pending=null;});
    return pending;
  }
  function csvField(v){
    let s=String(v??'');
    if(/^[\s\u0000-\u001f]*[=+@-]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  function install(){
    if(!$('raceTrack')||$('raceV523Banner'))return;
    const banner=document.createElement('div');banner.id='raceV523Banner';banner.className='race-v523-banner';banner.hidden=true;
    $('raceResultsTitle').after(banner);
    const studentNote=document.createElement('div');studentNote.id='raceV523StudentNote';studentNote.className='race-v523-student-note';studentNote.hidden=true;
    $('racePrompt').after(studentNote);
    const playerTime=document.createElement('span');playerTime.id='raceV523FinishTime';playerTime.className='race-v523-finish-time';playerTime.hidden=true;
    $('racePlayerHud')?.append(playerTime);
    let renderedKey='';
    const oldResults=renderRaceResults;
    renderRaceResults=players=>{
      oldResults(players);
      const room=raceRoomData||{},final=room.status==='finished';
      if(!final)return;
      const eligiblePlayers=(players||[]).filter(eligible);
      const anyFinished=eligiblePlayers.some(isFinished);
      const outcome=room.endReason==='time-up'?"Time's Up!":room.endReason==='teacher'?'Race Ended by Teacher':anyFinished?'Race Complete':'Race Ended';
      $('raceResultsTitle').textContent=outcome;
      $('raceResults').dataset.endReason=room.endReason||'completed';
      const finishers=eligiblePlayers.filter(isFinished).length;
      banner.hidden=false;
      banner.textContent=`${finishers} of ${eligiblePlayers.length} racers reached the finish line · ${eligiblePlayers.length-finishers} did not finish`;
      const winner=$('raceV3Winner');
      if(winner && !room.relayMode){
        if(eligiblePlayers.length)winner.textContent=isFinished(eligiblePlayers[0])
          ?`🏆 ${eligiblePlayers[0].name} · 1st place · Finished in ${formatMs(elapsedMs(eligiblePlayers[0],room))}`
          :`🏆 ${eligiblePlayers[0].name} leads the final standings`;
        else winner.textContent='No scored racers this round';
      }
      const top=$('racePodium');
      if(top){
        for(const card of top.querySelectorAll('.podium-place')){
          const place=Number(card.querySelector('.podium-block')?.dataset.place)||0,p=eligiblePlayers[place-1];
          if(!p)continue;
          let label=card.querySelector('.race-v523-status');
          if(!label){label=document.createElement('div');label.className='race-v523-status';card.querySelector('.podium-block')?.append(label);}
          label.textContent=isFinished(p)?`🏁 Finish ${formatMs(elapsedMs(p,room))}`:`${status(p,room)} · ${Math.round(percent(p.progress))}% progress`;
        }
      }
      const others=$('raceOtherList');
      if(others){[...others.children].forEach((row,i)=>{
        const p=eligiblePlayers[i+3];if(!p)return;
        let label=row.querySelector('.race-v523-row-status');
        if(!label){label=document.createElement('small');label.className='race-v523-row-status';row.append(label);}
        label.textContent=isFinished(p)?`Finish ${formatMs(elapsedMs(p,room))}`:`${status(p,room)} · ${Math.round(percent(p.progress))}%`;
      });}
    };
    const oldRender=renderRace;
    renderRace=data=>{
      oldRender(data);
      const relay=Boolean(data.relayMode&&data.relayV52);
      const me=data.players?.find(p=>p.id===racePlayerId);
      const ended=data.status==='finished';
      if(ended){
        const sorted=raceRankPlayers(data.players||[]).filter(eligible);
        const signature=JSON.stringify([raceCode,data.roundId,data.endedAt,data.endReason,sorted.map(p=>[p.id,p.progress,p.wpm,p.finishedAt,p.finishDurationMs])]);
        if(signature!==renderedKey){renderedKey=signature;
          if(!relay)renderRaceResults(sorted);
          else{
            const list=$('raceV52Board')?.querySelector('.race-v52-results-list');
            if(list && data.endReason==='teacher'){
              const title=$('raceV52Board').querySelector('.race-v52-results h2');
              if(title)title.textContent='🏁 Relay Ended by Teacher · Final Standings';
            }
          }
        }
        $('raceStatusText').textContent=data.endReason==='time-up'?"Time's up!":data.endReason==='teacher'?'Race ended by teacher':'Race complete';
      }else if(renderedKey)renderedKey='';
      if(raceMode==='player'&&me){
        const finished=isFinished(me),inactive=ended||finished||me.roundLocked;
        if(playerTime){playerTime.hidden=!finished;playerTime.textContent=finished?`🏁 Finish ${formatMs(elapsedMs(me,data))}`:'';}
        studentNote.hidden=!inactive;
        if(inactive){
          studentNote.textContent=finished?`🏁 Finished in ${formatMs(elapsedMs(me,data))} · ${Math.round(me.wpm||0)} WPM · ${Math.round(me.accuracy??100)}% accuracy. ${ended?'Final results are ready.':'Waiting for other racers.'}`
            :`${status(me,data)} · ${Math.round(percent(me.progress))}% completed · ${Math.round(me.wpm||0)} WPM · ${Math.round(me.accuracy??100)}% accuracy.`;
          if(!relay)$('racePrompt').textContent=finished?'You finished! Waiting for other racers.':ended?'Race ended — your progress has been saved.':'Waiting for results';
          $('raceKeyboard').hidden=!relay;
          $('raceKeyInstruction').hidden=!relay;
        }else{
          $('raceKeyboard').hidden=false;
          $('raceKeyInstruction').hidden=false;
        }
      }else{studentNote.hidden=true;if(playerTime)playerTime.hidden=true;}
      // Keep the teacher's scoreboard honest: the word FINISHED means a real
      // crossing, not merely that the timer expired.
      if(!relay){
        const ranked=raceRankPlayers(data.players||[]);
        $('raceTrack').querySelectorAll('.race-lane').forEach(lane=>{
          const p=ranked.find(p=>String(p.id)===lane.dataset.playerId);
          if(p){lane.classList.toggle('race-v523-incomplete',ended&&!isFinished(p));
            let state=lane.querySelector('.race-v523-lane-status');
            if(!state){state=document.createElement('small');state.className='race-v523-lane-status';lane.append(state);}
            state.textContent=isFinished(p)?`FINISHED · ${formatMs(elapsedMs(p,data))}`:ended?status(p,data):'';
          }
        });
      }
    };
    $('raceExportResults').onclick=()=>{
      if(raceMode!=='host'||!raceRoomData)return;
      const room=raceRoomData,players=raceRankPlayers(Object.values(room.players||{})).filter(eligible);
      const scoring=window.GLNRaceScoring;
      const mode=scoring?.normalizeMode(room.scoringMode)||'speed';
      const rows=[['Place','Name','Team','Status','Finish Time','WPM','Accuracy (%)','Progress (%)','Mistakes','Scoring Mode','Performance Score','Race End Reason'],
        ...players.map((p,i)=>[i+1,p.name||'',p.team?`Team ${p.team}`:'',status(p,room),formatMs(elapsedMs(p,room)),Math.round(count(p.wpm)),Math.round(Number(p.accuracy??100)),Math.round(percent(p.progress)),Math.round(count(p.errors)),modeName[mode],scoring?.score(p,mode).toFixed(1)||'',room.endReason||''])];
      const blob=new Blob(['\ufeff'+rows.map(row=>row.map(csvField).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`classroom-race-${raceCode}-results.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
  }
  return {formatMs,elapsedMs,status,isFinished,finalize,install};
});
