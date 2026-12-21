const grid=document.getElementById("grid");
const movesLabel=document.getElementById("moves");
const pairsLabel=document.getElementById("pairs");
const timeLabel=document.getElementById("time");
const message=document.getElementById("message");
const restart=document.getElementById("restart");
const symbols=["🚀","🎲","🎧","⭐","🎯","🧩"];
let deck=[],first=null,second=null,locked=false,moves=0,pairs=0,seconds=0,tick=null,started=false;
function shuffle(items){for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}
function clock(){const m=Math.floor(seconds/60),s=seconds%60;timeLabel.textContent=m+":"+String(s).padStart(2,"0");}
function startClock(){if(tick)return;tick=setInterval(()=>{seconds++;clock();},1000);}
function reset(){
 clearInterval(tick);tick=null;deck=shuffle([...symbols,...symbols]);first=null;second=null;locked=false;moves=0;pairs=0;seconds=0;started=false;
 movesLabel.textContent="0";pairsLabel.textContent="0/6";clock();message.textContent="Tap a card to begin.";grid.replaceChildren();
 deck.forEach((symbol,index)=>{const card=document.createElement("button");card.type="button";card.className="memory-card";card.textContent="?";card.setAttribute("aria-label","Hidden card "+(index+1));card.dataset.symbol=symbol;card.addEventListener("click",()=>flip(card));grid.append(card);});
}
function flip(card){
 if(locked||card.disabled||card===first||card.classList.contains("matched"))return;
 if(!started){started=true;startClock();}
 card.classList.add("revealed");card.textContent=card.dataset.symbol;card.setAttribute("aria-label","Revealed "+card.dataset.symbol);
 if(!first){first=card;message.textContent="Choose one more card.";return;}
 second=card;moves++;movesLabel.textContent=String(moves);
 if(first.dataset.symbol===second.dataset.symbol){
  first.classList.add("matched");second.classList.add("matched");first.disabled=true;second.disabled=true;pairs++;pairsLabel.textContent=pairs+"/6";first=null;second=null;
  if(pairs===6){clearInterval(tick);tick=null;message.textContent="You matched every pair in "+moves+" moves and "+timeLabel.textContent+"! Great work.";}
  else message.textContent="It's a match! Find the next pair.";
 }else{
  locked=true;message.textContent="Not a match. Try another pair.";
  setTimeout(()=>{for(const item of [first,second]){item.classList.remove("revealed");item.textContent="?";item.setAttribute("aria-label","Hidden card");}first=null;second=null;locked=false;},750);
 }
}
restart.addEventListener("click",reset);
reset();