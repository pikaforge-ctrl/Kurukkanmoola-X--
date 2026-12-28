import {raceDesk} from './pf-server.mjs'
const pfDesk=raceDesk()
import {relay} from './voice.mjs';
import {economy} from './economy.mjs'
import {openBank} from './storage.mjs'
import {accounts} from './accounts.mjs'
const path=process.env.KX_DATABASE || new URL('../Kurukkanmoola-X.sqlite',import.meta.url)
const bank=await openBank(()=>economy(path))
const handleAccount=await accounts(path)
import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg'
};

// Keep only wardrobe fields that the character renderer supports.
function sanitizeOutfit(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const look = {};
  const choices = {
    top: ['Shirt', 'T-shirt', 'Jacket'],
    bottom: ['Pants', 'Mundu'],
    border: ['Gold', 'Green'],
    hair: ['Short', 'Waves', 'Bun', 'Ponytail']
  };
  for (const [key, values] of Object.entries(choices)) {
    if (values.includes(raw[key])) look[key] = raw[key];
  }
  for (const key of ['color', 'trousers']) {
    if (typeof raw[key] === 'string' && /^#[0-9a-f]{6}$/i.test(raw[key])) look[key] = raw[key];
  }
  for (const key of ['pack', 'watch', 'shades', 'earrings']) {
    if (typeof raw[key] === 'boolean') look[key] = raw[key];
  }
  return look;
}

const players = new Map();
const messages = new Map();
const bills=new Map();

const allowedVehicles = new Set(['kart',
  'hatch',
  'highrange',
  'taxi',
  'suv',
  'jeep',
  'auto',
  'bus',
  'swift',
  'private',
  'van',
  'truck',
  'mini',
  'load',
  'tractor',
  'tanker',
  'garbage',
  'bike',
  'sport',
  'scooter',
  'moped',
  'bicycle',
  'goodsauto',
  'plane'
]);

function json(res, code, data) {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });

  res.end(JSON.stringify(data));
}

async function body(req) {
  let s = '';

  for await (const c of req) {
    s += c;
  }

  try {
    return JSON.parse(s || '{}');
  } catch {
    return {};
  }
}

function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function sanitizeVehicle(vehicle) {
  if (!vehicle || typeof vehicle !== 'object') {
    return null;
  }

  const kind = String(vehicle.kind || '').toLowerCase();

  if (kind === 'boat') {
    return {kind, id: Math.max(0, Math.min(31, Math.trunc(safeNumber(vehicle.id)))), x: safeNumber(vehicle.x), y: safeNumber(vehicle.y), z: safeNumber(vehicle.z), yaw: safeNumber(vehicle.yaw)};
  }

  if (!allowedVehicles.has(kind)) {
    return null;
  }

  return {
    kind,
    x: safeNumber(vehicle.x),
    y: safeNumber(vehicle.y),
    z: safeNumber(vehicle.z),
    yaw: safeNumber(vehicle.yaw),
    ...((kind==='highrange'||kind==='bus')?{steer:Math.max(-.48,Math.min(.48,safeNumber(vehicle.steer)))}:{})
  };
}

function removeInactivePlayers() {
  const now = Date.now();

  for (const [id, player] of players) {
    if (now - player.last > 15000) {
      players.delete(id);
      messages.delete(id);
    }
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type'
      }).end();

      return;
    }

    const route=url.pathname.match(/^\/api\/(economy|register|login|logout|session)$/)?.[1]
    if(route && req.method==='POST'){
      if(!(Number(req.headers['content-length'])<=(route==='economy'?65536:2048)))return json(res,413,{})
      try { return await handleAccount(req,res,route,await body(req)||{},bank,json) }
      catch { return json(res,503,{error:'Account storage unavailable. Retry shortly.'}) }
    }
    if(url.pathname==='/api/voice' && req.method==='POST'){
      if(!(Number(req.headers['content-length'])<=4096))return json(res,413,{})
      const packets=relay(players,(await body(req))||{})
      return json(res,packets?200:400,packets||{})
    }

    if(url.pathname==='/api/billing' && req.method==='POST'){
      if(!(Number(req.headers['content-length'])<=2048))return json(res,413,{})
      const {id,store,action,cart,key}=await body(req)||{}
      const user=players.get(id)
      if(!user||!Number.isInteger(store)||Math.hypot(user.x+5400-store*50-4,user.z+3794.5)>4||Math.abs(user.y-2600)>3)return json(res,403,{})
      for(const [k,b] of bills)if(Date.now()-b.time>33000)bills.delete(k)
      if(action==='send'&&Array.isArray(cart)&&cart.length===16&&cart.every(q=>Number.isInteger(q)&&q>=0&&q<=99)){
        for(const [k,b] of bills)if(b.id===id)bills.delete(k)
        const ticket=crypto.randomUUID()
        bills.set(ticket,{id,store,cart,time:Date.now(),key:ticket})
        return json(res,200,{key:ticket})
      }
      if(action==='next')return json(res,200,[...bills.values()].find(b=>b.store===store&&!b.done&&b.id!==id)||{})
      const b=bills.get(key)
      if(b&&b.store===store){
        if(action==='bill'&&id!==b.id&&!b.done)b.done=true
        else if(action!=='status'||id!==b.id)return json(res,400,{})
        return json(res,200,{done:!!b.done})
      }
      return json(res,200,{})
    }
    // Health check
    if (url.pathname === '/api/metro-clock') {
      return json(res, 200, { time: Date.now() / 1000 });
    }

    if (url.pathname === '/health') {
      return json(res, 200, {
        status: 'ok'
      });
    }

    if(url.pathname==='/api/pf-rental'&&req.method==='POST'){
      const q=await body(req)
      return json(res,200,pfDesk.request(q,players.get(String(q.id))))
    }
    // Register or update player
    if (url.pathname === '/api/player' && req.method === 'POST') {
      const p = await body(req);

      if (!p.id || !p.name) {
        return json(res, 400, {
          error: 'name required'
        });
      }

      const motorsport=typeof p.vehicle?.kind==='string'&&p.vehicle.kind.startsWith('kmx')
      const vehicle = motorsport?pfDesk.packet(p.id,p.vehicle):sanitizeVehicle(p.vehicle)
      if(motorsport&&!vehicle)return json(res,403,{error:'Unverified rental'})

      players.set(String(p.id), {
        id: String(p.id),
        name: String(p.name).slice(0, 18),
        gender: p.gender || 'other',
        kmx:p.kmx&&Number.isInteger(p.kmx.id)&&Number.isSafeInteger(p.kmx.slot)&&Number.isFinite(p.kmx.progress)?{id:p.kmx.id,slot:p.kmx.slot,progress:Math.max(0,Math.min(1,p.kmx.progress))}:null,
        riding:p.riding===true,
        traveller: ['male','female'].includes(p.traveller) ? p.traveller : null,
        outfit: sanitizeOutfit(p.outfit),

        x: safeNumber(p.x),
        y: safeNumber(p.y),
        z: safeNumber(p.z),

        score: safeNumber(p.score),

        // Multiplayer vehicle synchronisation
        vehicle,

        last: Date.now()
      });

      return json(res, 200, {
        ok: true
      });
    }

    // Multiplayer state
    if (url.pathname === '/api/state' && req.method === 'GET') {
      const self = url.searchParams.get('self');

      removeInactivePlayers();

      return json(res, 200, {
        players: [...players.values()]
          .filter(p => p.id !== self),

        serverTime: Date.now(),messages: messages.get(self) || []
      });
    }

    // Other players
    if (url.pathname === '/api/players' && req.method === 'GET') {
      const self = url.searchParams.get('self');

      removeInactivePlayers();

      return json(res, 200, {
        players: [...players.values()]
          .filter(p => p.id !== self)
          .map(({ id, name, gender }) => ({
            id,
            name,
            gender
          }))
      });
    }

    // Private messages
    if (url.pathname === '/api/message' && req.method === 'POST') {
      const m = await body(req);

      if (
        !players.has(m.from) ||
        !players.has(m.to) ||
        m.from === m.to
      ) {
        return json(res, 404, {
          ok: false
        });
      }

      const signal=['ring','end'].includes(m.signal)&&/^[0-9a-f]{32}$/.test(m.team)?m.signal:null
      if(!signal&&!String(m.text||'').trim())return json(res,400,{ok:false})
      const arr = messages.get(m.to) || [];

      arr.push({
        from: m.from,
        ...(signal?{signal,team:m.team}:{text:String(m.text).slice(0,160)}),
        fromName: players.get(m.from)?.name || 'Player',
        time: Date.now()
      });

      messages.set(m.to, arr.slice(-50));

      return json(res, 200, {
        ok: true
      });
    }

    // Leaderboard
    if (url.pathname === '/api/leaderboard' && req.method === 'GET') {
      removeInactivePlayers();

      const ranked = [...players.values()]
        .sort((a, b) => (b.score || 0) - (a.score || 0))
        .slice(0, 50);

      return json(res, 200, {
        players: ranked
      });
    }

    if(url.pathname.startsWith('/api/'))return json(res,404,{})
    // Serve game files
    const requestedPath = decodeURIComponent(url.pathname);

    const filePath = resolve(
      root,
      '.' + requestedPath
    );

    // Prevent directory traversal
    if (
      filePath !== root.slice(0, -1) &&
      !filePath.startsWith(root.endsWith(sep) ? root : root + sep)
    ) {
      res.writeHead(403).end();
      return;
    }

    if(filePath.slice(root.length).split(sep).some(part=>part.startsWith('.')||part==='node_modules') || /\.(db|sqlite3?)(-.*)?$/i.test(filePath))return res.writeHead(403).end()
    const fileInfo = await stat(filePath);

    const finalPath = fileInfo.isDirectory()
      ? resolve(filePath, 'index.html')
      : filePath;

    const data = await readFile(finalPath);

    res.writeHead(200, {
      'Content-Type':
        mime[extname(finalPath)] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });

    res.end(data);

  } catch (error) {
    console.error('Request error:', error);

    res.writeHead(404).end('Not found');
  }
});

const preferred=Number(process.env.PORT||8080);
async function listenOn(port){
  return await new Promise((resolvePromise,reject)=>{
    const onError=(err)=>{server.off('listening',onListening);reject(err)};
    const onListening=async()=>{server.off('error',onError);if (!process.env.PORT) await writeFile(new URL('./.kurukkanmoola-port',import.meta.url),String(port));console.log(`Kurukkanmoola X server is listening on 0.0.0.0:${port}`);resolvePromise(port)};
    server.once('error',onError);server.once('listening',onListening);server.listen(port,'0.0.0.0');
  });
}
async function start(){
  const ports=process.env.PORT?[preferred]:[preferred,...Array.from({length:10},(_,i)=>preferred+1+i)];
  for(const port of ports){try{await listenOn(port);return}catch(e){if(e.code!=='EADDRINUSE')throw e;}}
  console.error('No free port found. Tried:',ports.join(', '));process.exit(1);
}
start().catch(e=>{console.error(e);process.exit(1)});
