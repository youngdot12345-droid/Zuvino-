const canvas=document.getElementById("raceCanvas");
const ctx=canvas.getContext("2d",{alpha:false});
const distanceEl=document.getElementById("distance"),bestEl=document.getElementById("best"),speedEl=document.getElementById("speed");
const overlay=document.getElementById("gameOverlay"),titleEl=document.getElementById("overlayTitle"),textEl=document.getElementById("overlayText");
const startBtn=document.getElementById("startBtn"),pauseBtn=document.getElementById("pauseBtn");
const bestKey="zunivo-street-sprint-best";
let best=Number(localStorage.getItem(bestKey)||0),running=false,paused=false,ended=false,lastTime=0,distance=0,speed=0,spawnTimer=0,roadOffset=0,traffic=[],steer=0,playerX=.5,raf=0;
bestEl.textContent=best+" m";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function resize(){const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
function dimensions(){return {w:canvas.clientWidth,h:canvas.clientHeight};}
function roundedRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function drawCar(x,y,w,h,color,player=false){roundedRect(x-w/2,y-h/2,w,h,Math.max(5,w*.18),color);roundedRect(x-w*.31,y-h*.31,w*.62,h*.24,4,player?"#b9eaff":"#cbd6e5");roundedRect(x-w*.3,y+h*.12,w*.6,h*.2,4,"#182536");ctx.fillStyle="#101827";ctx.fillRect(x-w*.56,y-h*.27,w*.13,h*.23);ctx.fillRect(x+w*.43,y-h*.27,w*.13,h*.23);ctx.fillRect(x-w*.56,y+h*.12,w*.13,h*.23);ctx.fillRect(x+w*.43,y+h*.12,w*.13,h*.23);if(player){ctx.fillStyle="#e8f6ff";ctx.fillRect(x-w*.32,y-h*.47,w*.2,3);ctx.fillRect(x+w*.12,y-h*.47,w*.2,3);}}
function draw(){const {w,h}=dimensions();if(!w||!h)return;ctx.fillStyle="#173a32";ctx.fillRect(0,0,w,h);const roadW=w*.72,left=(w-roadW)/2;ctx.fillStyle="#313b49";ctx.fillRect(left,0,roadW,h);ctx.fillStyle="#e7dcae";ctx.fillRect(left+4,0,3,h);ctx.fillRect(left+roadW-7,0,3,h);const laneW=roadW/3;ctx.strokeStyle="#d5dce455";ctx.lineWidth=3;ctx.setLineDash([22,22]);ctx.lineDashOffset=-roadOffset;for(let i=1;i<3;i++){ctx.beginPath();ctx.moveTo(left+laneW*i,0);ctx.lineTo(left+laneW*i,h);ctx.stroke();}ctx.setLineDash([]);traffic.forEach(car=>drawCar(left+laneW*(car.lane+.5),car.y,Math.min(37,laneW*.43),58,car.color));drawCar(left+laneW*(playerX*2.0+.5),h*.79,Math.min(40,laneW*.47),66,"#9b79ff",true);ctx.fillStyle="#ffffff15";ctx.fillRect(0,0,w,5);}
function reset(){distance=0;speed=0;spawnTimer=0;roadOffset=0;traffic=[];playerX=.5;steer=0;distanceEl.textContent="0 m";speedEl.textContent="0 km/h";draw();}
function start(){cancelAnimationFrame(raf);reset();running=true;paused=false;ended=false;lastTime=performance.now();overlay.classList.add("hidden");pauseBtn.disabled=false;pauseBtn.textContent="Pause";raf=requestAnimationFrame(loop);}
function finish(){running=false;ended=true;cancelAnimationFrame(raf);best=Math.max(best,Math.floor(distance));localStorage.setItem(bestKey,String(best));bestEl.textContent=best+" m";pauseBtn.disabled=true;titleEl.textContent="Race complete!";textEl.textContent="You travelled "+Math.floor(distance)+" metres. Give it another run and beat your record.";startBtn.textContent="Race again";overlay.classList.remove("hidden");}
function loop(now){if(!running||paused)return;const dt=Math.min((now-lastTime)/1000,.035);lastTime=now;speed=Math.min(170,90+distance*.07);distance+=speed*dt/3.6;roadOffset=(roadOffset+speed*dt*1.8)%44;playerX=clamp(playerX+steer*dt*1.8,0,1);spawnTimer-=dt;if(spawnTimer<=0){const lane=Math.floor(Math.random()*3);if(!traffic.some(c=>c.lane===lane&&c.y<105)){traffic.push({lane,y:-70,color:["#ff805f","#5dc9ef","#f4c65e","#e6e9f2"][Math.floor(Math.random()*4)]});}spawnTimer=Math.max(.55,1.15-distance/900);}
const {w,h}=dimensions(),roadLeft=(w-w*.72)/2,laneW=w*.72/3;traffic.forEach(car=>car.y+=speed*dt*1.15);traffic=traffic.filter(car=>car.y<h+90);
const px=roadLeft+laneW*(playerX*2+.5),py=h*.79;for(const car of traffic){const cx=roadLeft+laneW*(car.lane+.5);if(Math.abs(cx-px)<laneW*.38&&Math.abs(car.y-py)<54){finish();return;}}
distanceEl.textContent=Math.floor(distance)+" m";speedEl.textContent=Math.floor(speed)+" km/h";draw();raf=requestAnimationFrame(loop);}
function togglePause(){if(!running)return;if(!paused){paused=true;pauseBtn.textContent="Resume";titleEl.textContent="Race paused";textEl.textContent="Take a breather, then continue your run.";startBtn.textContent="Resume race";overlay.classList.remove("hidden");cancelAnimationFrame(raf);}else{paused=false;overlay.classList.add("hidden");pauseBtn.textContent="Pause";lastTime=performance.now();raf=requestAnimationFrame(loop);}}
startBtn.addEventListener("click",()=>{if(paused){togglePause();return;}start();});pauseBtn.addEventListener("click",togglePause);
function bindSteer(button,direction){const down=e=>{e.preventDefault();steer=direction;};const up=e=>{e.preventDefault();if(steer===direction)steer=0;};button.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(name=>button.addEventListener(name,up));}
bindSteer(document.getElementById("leftBtn"),-1);bindSteer(document.getElementById("rightBtn"),1);
window.addEventListener("keydown",e=>{if(["ArrowLeft","a","A"].includes(e.key)){steer=-1;e.preventDefault();}if(["ArrowRight","d","D"].includes(e.key)){steer=1;e.preventDefault();}if(e.key===" "&&running){togglePause();e.preventDefault();}});
window.addEventListener("keyup",e=>{if(["ArrowLeft","a","A","ArrowRight","d","D"].includes(e.key))steer=0;});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&running&&!paused)togglePause();});
window.addEventListener("resize",resize);resize();
