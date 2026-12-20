// أونلاين بكود غرفة — WebRTC عن طريق PeerJS. الهوست بيوصّل الرسايل بين الكل.
const PREFIX='deebwar-v2-';
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'turn:eu-0.turn.peerjs.com:3478',username:'peerjs',credential:'peerjsp'},{urls:'turn:us-0.turn.peerjs.com:3478',username:'peerjs',credential:'peerjsp'}]};
const waitPeer=()=>new Promise((res,rej)=>{let n=0;const t=setInterval(()=>{if(window.Peer){clearInterval(t);res()}if(++n>100){clearInterval(t);rej(new Error('peerjs'))}},100)});
const code5=()=>{const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=a[Math.random()*a.length|0];return s};

export class Net{
  constructor(onMsg,onPeers){this.onMsg=onMsg;this.onPeers=onPeers;this.conns={};this.players=[];this.isHost=false;this.id=null;this.peer=null;this.hostConn=null}
  async host(name){
    await waitPeer();
    for(let tries=0;tries<4;tries++){
      const code=code5();
      try{await this._open(PREFIX+code);this.code=code;break}catch(e){if(tries===3)throw e}
    }
    this.isHost=true;this.id=this.peer.id;this.players=[{id:this.id,name,host:true}];
    this.peer.on('connection',c=>{
      c.on('open',()=>{this.conns[c.peer]=c});
      c.on('data',m=>{
        if(m.t==='hello'){this.players=this.players.filter(p=>p.id!==c.peer);this.players.push({id:c.peer,name:String(m.name||'لاعب').slice(0,14)});this.onPeers('join',c.peer);return}
        this.onMsg(m,c.peer);
        // توصيل للباقي
        for(const id in this.conns)if(id!==c.peer)this._send(this.conns[id],{...m,_f:c.peer});
      });
      const drop=()=>{if(!this.conns[c.peer])return;delete this.conns[c.peer];this.players=this.players.filter(p=>p.id!==c.peer);this.onPeers('leave',c.peer);for(const id in this.conns)this._send(this.conns[id],{t:'_leave',id:c.peer})};
      c.on('close',drop);c.on('error',drop);
    });
    return this.code;
  }
  async join(code,name){
    await waitPeer();await this._open(undefined);this.id=this.peer.id;this.code=code;
    await new Promise((res,rej)=>{
      const c=this.peer.connect(PREFIX+code,{reliable:true,serialization:'json'});this.hostConn=c;
      const to=setTimeout(()=>rej(new Error('timeout')),12000);
      c.on('open',()=>{clearTimeout(to);this._send(c,{t:'hello',name});res()});
      c.on('data',m=>{if(m.t==='_leave'){this.onPeers('leave',m.id);return}const from=m._f||c.peer;delete m._f;if(m.t==='lobby')this.players=m.pl;if(m.t==='start')this.players=m.players;this.onMsg(m,from)});
      c.on('close',()=>this.onPeers('hostlost'));c.on('error',()=>{clearTimeout(to);rej(new Error('conn'))});
      this.peer.on('error',e=>{clearTimeout(to);rej(e)});
    });
  }
  _open(id){return new Promise((res,rej)=>{const o=Object.assign({config:ICE,debug:0},window.__peerOpts||{});const p=id?new Peer(id,o):new Peer(o);this.peer=p;p.on('open',()=>res());p.on('error',e=>rej(e))})}
  _send(c,m){try{if(c.open)c.send(m)}catch(e){}}
  send(m){if(this.isHost){for(const id in this.conns)this._send(this.conns[id],m)}else if(this.hostConn)this._send(this.hostConn,m)}
  close(){try{for(const id in this.conns)this.conns[id].close();this.hostConn?.close();this.peer?.destroy()}catch(e){}this.conns={};this.players=[]}
}
