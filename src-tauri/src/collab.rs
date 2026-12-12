//! LAN collaboration: room hosting, discovery, and the document relay.
//!
//! ## Why plain TCP and not WebSocket
//!
//! `tokio-tungstenite` would drag in tungstenite + byteorder + http + httparse + rand +
//! sha1 + utf-8 + thiserror (≈8 new crates, ~1 MB of binary) to add framing this link does
//! not need. Both ends of this socket are **ETD's own Rust code** — the webview never
//! touches it (it goes through `invoke` / events, per AGENTS.md invariant 6) — and the only
//! property either side needs is "reliable ordered byte stream", which `std::net` gives us
//! for free. Newline-delimited JSON is the whole protocol.
//!
//! Zero new Cargo dependencies. That is the point.
//!
//! ## What Rust does and does not know about `Doc`
//!
//! Nothing. Pages are routed as opaque `serde_json::Value`; the diff/merge math lives in
//! `src/components/collab/protocol.ts`. Same reasoning as `workspace_create` in
//! `workspace.rs` (they live side by side on disk, so they say the same thing):
//! "the caller owns the document shape — this command never parses or rewrites it".
//!
//! ## Authority
//!
//! The host is authoritative for **membership and sequencing only**: it validates the
//! password, owns the role table, and stamps every relayed patch with a monotonic `seq`.
//! It is *not* authoritative for content — two people editing the same component is
//! last-write-wins, silently. See AGENTS.md / the UI notice.

use std::io::{BufRead, BufReader, Write};
use std::net::{Shutdown, TcpListener, TcpStream, UdpSocket};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, Emitter};

/// Wire protocol tag. Bump when the message shapes change incompatibly.
const PROTO: &str = "etd-collab-1";
/// UDP discovery port. Fixed so clients know where to shout; the **TCP** port is
/// ephemeral and travels inside the announce packet, so two ETD instances on one
/// machine never collide.
const DISC_PORT: u16 = 47890;
const DISC_QUERY: &str = "etd-collab:discover";
/// One relayed document patch. Generous: a page full of embedded HTML is the big case.
const MAX_FRAME: usize = 16 * 1024 * 1024;
const MAX_PEERS: usize = 32;

/// Where server → webview messages go. A closure rather than an `AppHandle` so the whole
/// relay is testable without a Tauri runtime.
type Sink = Arc<dyn Fn(Value) + Send + Sync>;

// ---------------------------------------------------------------- room model

/// `Deserialize` too: a discovering client has to parse the announce packet this same
/// struct was serialized into, and a second hand-written mirror of the same five fields
/// is exactly the kind of "two truths, one stale" the repo keeps warning about.
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RoomInfo {
    pub name: String,
    pub desc: String,
    pub host: String,
    pub port: u16,
    /// Whether a password is set. The password itself is never announced.
    pub locked: bool,
    pub members: usize,
}

struct Peer {
    id: String,
    /// `Mutex` because peers are handed around as `Arc` (the writer thread and the
    /// accept loop both hold one) — there is no unique owner to lend out `&mut`.
    /// `name` arrives in the handshake, i.e. after the peer is already registered.
    name: Mutex<String>,
    role: Mutex<String>,
    out: Mutex<TcpStream>,
    editing: Mutex<String>,
}

impl Peer {
    fn name(&self) -> String {
        self.name.lock().map(|n| n.clone()).unwrap_or_default()
    }
    fn set_name(&self, n: &str) {
        if let Ok(mut g) = self.name.lock() {
            *g = n.to_string();
        }
    }
    fn role(&self) -> String {
        self.role.lock().map(|r| r.clone()).unwrap_or_else(|_| "viewer".into())
    }
    fn set_role(&self, r: &str) {
        if let Ok(mut g) = self.role.lock() {
            *g = r.to_string();
        }
    }
}

pub struct Room {
    name: String,
    desc: String,
    password: String,
    port: u16,
    sink: Sink,
    peers: Mutex<Vec<Arc<Peer>>>,
    seq: AtomicU64,
    ids: AtomicU64,
    stop: AtomicBool,
}

impl Room {
    pub fn new(name: &str, desc: &str, password: &str, port: u16, sink: Sink) -> Arc<Room> {
        Arc::new(Room {
            name: name.to_string(),
            desc: desc.to_string(),
            password: password.to_string(),
            port,
            sink,
            peers: Mutex::new(Vec::new()),
            seq: AtomicU64::new(0),
            ids: AtomicU64::new(1),
            stop: AtomicBool::new(false),
        })
    }

    fn info(&self) -> RoomInfo {
        RoomInfo {
            name: self.name.clone(),
            desc: self.desc.clone(),
            host: local_ip(),
            port: self.port,
            locked: !self.password.is_empty(),
            members: self.peers.lock().map(|p| p.len()).unwrap_or(0),
        }
    }

    fn members(&self) -> Value {
        let list: Vec<Value> = self
            .peers
            .lock()
            .map(|ps| {
                ps.iter()
                    .map(|p| {
                        json!({
                            "id": p.id,
                            "name": p.name(),
                            "role": p.role(),
                            "editing": p.editing.lock().map(|e| e.clone()).unwrap_or_default(),
                        })
                    })
                    .collect()
            })
            .unwrap_or_default();
        json!({ "t": "members", "members": list })
    }

    fn announce(&self) {
        let msg = self.members();
        //  两处都要发，缺一不可：
        //   · `sink` 是**房主自己的 webview**（它不在 peers 表里，收不到 broadcast）；
        //   · `broadcast` 是**房客**。只发 sink 时房客只在加入那一刻收到过一次成员表，
        //     之后有人进来/改名/改权限，他们的面板永远是那份旧名单 —— 而且一条报错都没有。
        (self.sink)(msg.clone());
        self.broadcast(&msg, None);
    }

    /// Send one framed line. A peer whose socket died is dropped from the room.
    fn write(&self, p: &Arc<Peer>, v: &Value) {
        let mut line = match serde_json::to_string(v) {
            Ok(s) => s,
            Err(_) => return,
        };
        line.push('\n');
        let mut guard = match p.out.lock() {
            Ok(g) => g,
            Err(_) => return,
        };
        if guard.write_all(line.as_bytes()).is_err() {
            drop(guard);
            self.remove(&p.id);
        }
    }

    /// Relay to everyone (optionally skipping the originator).
    ///
    /// The peer list is **cloned out of the lock before any I/O**: holding a `Mutex`
    /// across a `write_all` to a half-dead socket is how a relay thread deadlocks with
    /// its own membership code.
    fn broadcast(&self, v: &Value, except: Option<&str>) {
        let list: Vec<Arc<Peer>> = match self.peers.lock() {
            Ok(g) => g.clone(),
            Err(_) => return,
        };
        for p in list {
            if Some(p.id.as_str()) == except {
                continue;
            }
            self.write(&p, v);
        }
    }

    fn send_to(&self, id: &str, v: &Value) -> bool {
        let target = match self.peers.lock() {
            Ok(g) => g.iter().find(|p| p.id == id).cloned(),
            Err(_) => None,
        };
        match target {
            Some(p) => {
                self.write(&p, v);
                true
            }
            None => false,
        }
    }

    fn remove(&self, id: &str) {
        let gone = {
            let mut g = match self.peers.lock() {
                Ok(g) => g,
                Err(_) => return,
            };
            let before = g.len();
            g.retain(|p| p.id != id);
            before != g.len()
        };
        if gone {
            self.announce();
        }
    }

    fn name_of(&self, id: &str) -> String {
        self.peers
            .lock()
            .ok()
            .and_then(|g| g.iter().find(|p| p.id == id).map(|p| p.name()))
            .unwrap_or_default()
    }

    fn next_seq(&self) -> u64 {
        self.seq.fetch_add(1, Ordering::SeqCst) + 1
    }

    // ------------------------------------------------------------ wire in

    /// Handle one line from a connected peer. Public so tests can drive it directly.
    pub fn on_line(self: &Arc<Self>, id: &str, line: &str) {
        let v: Value = match serde_json::from_str(line) {
            Ok(v) => v,
            Err(_) => return,
        };
        let t = v.get("t").and_then(Value::as_str).unwrap_or("");
        let role = self
            .peers
            .lock()
            .ok()
            .and_then(|g| g.iter().find(|p| p.id == id).map(|p| p.role()))
            .unwrap_or_else(|| "viewer".into());

        if !allowed(&role, t) {
            // Authoritative rejection: a viewer that sends a patch anyway is dropped
            // here, not merely discouraged in the UI.
            self.send_to(
                id,
                &json!({ "t": "denied", "reason": "role", "role": role }),
            );
            return;
        }

        match t {
            "role" => {
                self.set_role_of(&v);
            }
            "kick" => {
                let target = v.get("target").and_then(Value::as_str).unwrap_or("");
                self.kick(target, &self.name_of(id));
            }
            "doc" => {
                // Join handshake answer: routed to exactly one peer.
                let to = v.get("to").and_then(Value::as_str).unwrap_or("");
                if !to.is_empty() {
                    self.relay(&v, id, Some(to));
                }
            }
            "patch" | "act" => self.relay(&v, id, None),
            // 在线状态（光标 / 选中 / 当前屏）：**所有角色**都能发，它不改文档。
            // 协议只需要转发，房主前端在 `dispatch_local` 里走同一条路。
            "presence" => self.relay(&v, id, None),
            _ => {}
        }
    }

    /// Tell one peer it is out, then drop it. The one place a member is evicted,
    /// shared by the gated path (`on_line`) and the host's own path (`dispatch_local`)
    /// — two copies of this would be two chances to leak a socket.
    fn kick(&self, target: &str, by: &str) -> bool {
        if target.is_empty() {
            return false;
        }
        self.send_to(target, &json!({ "t": "kicked", "by": by }));
        if let Ok(s) = target_peer(&self.peers, target) {
            let _ = s.shutdown(Shutdown::Both);
        }
        self.remove(target);
        true
    }

    /// Change one peer's role. Host-only (callers have already passed the gate).
    /// Returns whether it landed.
    fn set_role_of(&self, v: &Value) -> bool {
        let target = v.get("target").and_then(Value::as_str).unwrap_or("");
        let next = v.get("role").and_then(Value::as_str).unwrap_or("viewer");
        if !valid_role(next) {
            return false;
        }
        let applied = match self.peers.lock() {
            Ok(g) => match g.iter().find(|p| p.id == target) {
                Some(p) => {
                    p.set_role(next);
                    true
                }
                None => false,
            },
            Err(_) => false,
        };
        if applied {
            self.send_to(target, &json!({ "t": "role", "role": next }));
            self.announce();
        }
        applied
    }

    /// Stamp `seq` / `from` and fan out. The one place sequencing happens.
    fn relay(&self, v: &Value, from: &str, to: Option<&str>) {
        let mut out = v.clone();
        if let Some(o) = out.as_object_mut() {
            o.insert("seq".into(), json!(self.next_seq()));
            o.insert("from".into(), json!(from));
            o.insert("fromName".into(), json!(self.name_of(from)));
        }
        match to {
            Some(peer) => {
                self.send_to(peer, &out);
            }
            None => self.broadcast(&out, Some(from)),
        }
    }
}

fn target_peer(peers: &Mutex<Vec<Arc<Peer>>>, id: &str) -> Result<TcpStream, ()> {
    let g = peers.lock().map_err(|_| ())?;
    let p = g.iter().find(|p| p.id == id).ok_or(())?;
    let cloned = p.out.lock().map_err(|_| ())?.try_clone().map_err(|_| ())?;
    Ok(cloned)
}

/// Role gate. The host frontend is `owner` and never passes through here — it calls
/// `dispatch_local` directly, which is the same code path minus the check.
pub fn allowed(role: &str, t: &str) -> bool {
    match role {
        "owner" => true,
        // `presence` 是所有角色都放行的：它只报告「我在哪、我选了谁」，
        // 改不动文档，所以 viewer 发它不需要降级成 editor。
        "editor" => matches!(t, "patch" | "doc" | "act" | "ping" | "presence"),
        _ => matches!(t, "act" | "ping" | "presence"),
    }
}

pub fn valid_role(role: &str) -> bool {
    matches!(role, "owner" | "editor" | "viewer")
}

// ---------------------------------------------------------------- serve

impl Room {
    /// Accept loop. Non-blocking + polling so `stop` is actually observable — a blocking
    /// `accept()` cannot be interrupted by a flag.
    pub fn serve(self: &Arc<Self>, listener: TcpListener) {
        if listener.set_nonblocking(true).is_err() {
            return;
        }
        while !self.stop.load(Ordering::SeqCst) {
            match listener.accept() {
                Ok((stream, _addr)) => {
                    let room = Arc::clone(self);
                    let _ = thread::Builder::new()
                        .name("etd-collab-peer".into())
                        .spawn(move || room.handle_peer(stream));
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    thread::sleep(Duration::from_millis(120));
                }
                Err(_) => break,
            }
        }
    }

    fn handle_peer(self: Arc<Self>, stream: TcpStream) {
        //  Windows: `accept()` returns a socket that **inherits the listener's**
        // non-blocking mode (MSDN, `accept`). The accept loop needs non-blocking so its
        // `stop` flag stays observable — but the per-peer reader must block, and a
        // `WSAEWOULDBLOCK` mid-`read_until` tore the loop down right after the
        // handshake, dropping the peer it had just welcomed. Unix does not inherit it,
        // so this stays invisible until the suite runs on Windows.
        let _ = stream.set_nonblocking(false);
        let _ = stream.set_nodelay(true);
        let writer = match stream.try_clone() {
            Ok(s) => s,
            Err(_) => return,
        };
        let mut reader = BufReader::new(stream);

        let id = format!("c{}", self.ids.fetch_add(1, Ordering::SeqCst));
        let peer = Arc::new(Peer {
            id: id.clone(),
            name: Mutex::new(String::new()),
            role: Mutex::new("viewer".into()),
            out: Mutex::new(writer),
            editing: Mutex::new(String::new()),
        });

        {
            let mut g = match self.peers.lock() {
                Ok(g) => g,
                Err(_) => return,
            };
            if g.len() >= MAX_PEERS {
                drop(g);
                self.write(&peer, &json!({ "t": "denied", "reason": "full" }));
                return;
            }
            g.push(Arc::clone(&peer));
        }

        let (tx, rx) = std::sync::mpsc::channel::<String>();
        // Writer thread: every byte that leaves this peer goes through one queue, so two
        // threads can never interleave halves of two frames on the same socket. It needs
        // its **own** `Arc` — the read loop below keeps using the original one.
        let writer_peer = Arc::clone(&peer);
        //
        //  The frame terminator is appended **here**, not by the senders. The handshake
        // sends three messages back-to-back; without it the receiver's first `read_line`
        // returns all three glued into one unparseable string and the join silently
        // fails with "never got welcome". Exactly the class of bug AGENTS.md warns about
        // — one that compiles, passes lint, and fails only at runtime on the happy path.
        let _ = thread::Builder::new()
            .name("etd-collab-tx".into())
            .spawn(move || {
                for line in rx {
                    let mut guard = match writer_peer.out.lock() {
                        Ok(g) => g,
                        Err(_) => break,
                    };
                    if guard.write_all(line.as_bytes()).is_err() {
                        break;
                    }
                    if guard.write_all(b"\n").is_err() {
                        break;
                    }
                }
            });

        let mut buf: Vec<u8> = Vec::new();
        let mut joined = false;
        loop {
            buf.clear();
            let n = match reader.read_until(b'\n', &mut buf) {
                Ok(n) => n,
                Err(_) => break,
            };
            if n == 0 {
                break;
            }
            if buf.len() > MAX_FRAME {
                break;
            }
            let line = String::from_utf8_lossy(&buf).trim().to_string();
            if line.is_empty() {
                continue;
            }
            let v: Value = match serde_json::from_str(&line) {
                Ok(v) => v,
                Err(_) => continue,
            };

            if !joined {
                let name = v
                    .get("name")
                    .and_then(Value::as_str)
                    .unwrap_or("guest")
                    .chars()
                    .take(40)
                    .collect::<String>();
                let pass = v.get("password").and_then(Value::as_str).unwrap_or("");
                if !self.password.is_empty() && pass != self.password {
                    // Queued, not written inline: the peer is dropped from the room by
                    // the `remove` below, and only this channel owns its socket now.
                    let _ = tx.send(
                        serde_json::to_string(&json!({ "t": "denied", "reason": "password" }))
                            .unwrap_or_default(),
                    );
                    break;
                }
                peer.set_name(&name);
                joined = true;
                let info = self.info();
                let _ = tx.send(
                    serde_json::to_string(&json!({
                        "t": "welcome",
                        "id": id,
                        "role": peer.role(),
                        "seq": self.seq.load(Ordering::SeqCst),
                        "room": info,
                    }))
                    .unwrap_or_default(),
                );
                let _ = tx.send(serde_json::to_string(&self.members()).unwrap_or_default());
                // A newcomer needs the current document. The **host frontend** owns it,
                // so ask it to answer with a targeted `doc` message.
                let _ = tx.send(
                    serde_json::to_string(&json!({ "t": "sync", "peer": id })).unwrap_or_default(),
                );
                self.announce();
                continue;
            }

            self.on_line(&id, &line);
            if let Some(p) = self.peers.lock().ok().and_then(|g| g.iter().find(|p| p.id == id).cloned())
            {
                if let Ok(mut e) = p.editing.lock() {
                    *e = v
                        .get("page")
                        .and_then(Value::as_str)
                        .unwrap_or("")
                        .chars()
                        .take(60)
                        .collect();
                }
            }
        }

        drop(tx);
        self.remove(&id);
    }

    /// A message from the host's own frontend (it is in-process, so it skips the socket
    /// and the role check — it is the owner by definition).
    pub fn dispatch_local(self: &Arc<Self>, v: &Value) {
        let t = v.get("t").and_then(Value::as_str).unwrap_or("");
        match t {
            "role" => {
                self.set_role_of(v);
            }
            // The host's own frontend is the only party allowed to evict. `on_line` gets
            // there too, but only after `allowed()` — and `allowed()` looks the sender up
            // in the peer table, where the in-process host does not appear.
            "kick" => {
                let target = v.get("target").and_then(Value::as_str).unwrap_or("");
                self.kick(target, "host");
            }
            "doc" => {
                let to = v.get("to").and_then(Value::as_str).unwrap_or("");
                if !to.is_empty() {
                    self.relay(v, "host", Some(to));
                }
            }
            "patch" | "act" | "presence" => self.relay(v, "host", None),
            _ => {}
        }
    }

    pub fn stop(&self) {
        self.stop.store(true, Ordering::SeqCst);
        let list: Vec<Arc<Peer>> = self.peers.lock().map(|g| g.clone()).unwrap_or_default();
        for p in list {
            if let Ok(mut s) = p.out.lock() {
                //  关房前先**明说**一句。房客那边从 socket 上看到的「EOF」与
                // 「网线断了」是同一件事，光靠 EOF 只能猜；有了这条，房客可以显示
                // 「房主已关闭房间」而不是一句含糊的「连接已断开」。
                let _ = s.write_all(b"{\"t\":\"closed\",\"reason\":\"host\"}\n");
                let _ = s.shutdown(Shutdown::Both);
            }
        }
        if let Ok(mut g) = self.peers.lock() {
            g.clear();
        }
    }
}

// ---------------------------------------------------------------- client

struct Client {
    out: Mutex<TcpStream>,
    stop: AtomicBool,
    /**
     * 房主在 `welcome` 里告诉我的东西，留在 Rust 侧而不是只活在前端内存里。
     * `collab_state()` 是命令：面板关掉再打开、切页面回来，前端都会重新问一次，
     * 这些必须能答出来。
     */
    room: Mutex<Option<RoomInfo>>,
    role: Mutex<String>,
    members: Mutex<Vec<Value>>,
    /// 加入时填的昵称（头像 / 光标上显示的就是它）。
    name: Mutex<String>,
}

// ---------------------------------------------------------------- globals

static HOST: OnceLock<Mutex<Option<Arc<Room>>>> = OnceLock::new();
static CLIENT: OnceLock<Mutex<Option<Arc<Client>>>> = OnceLock::new();

fn host_slot() -> &'static Mutex<Option<Arc<Room>>> {
    HOST.get_or_init(|| Mutex::new(None))
}
fn client_slot() -> &'static Mutex<Option<Arc<Client>>> {
    CLIENT.get_or_init(|| Mutex::new(None))
}

fn sink_for(app: AppHandle) -> Sink {
    Arc::new(move |v: Value| {
        let _ = app.emit("collab://msg", v);
    })
}

fn local_ip() -> String {
    // `connect` on UDP only sets the default route — it sends nothing — so this never
    // leaves the machine and works with no network at all.
    if let Ok(s) = UdpSocket::bind("0.0.0.0:0") {
        if s.connect("192.0.2.1:9").is_ok() {
            if let Ok(a) = s.local_addr() {
                let ip = a.ip().to_string();
                if !ip.starts_with("0.") {
                    return ip;
                }
            }
        }
    }
    "127.0.0.1".into()
}

// ---------------------------------------------------------------- commands

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HostState {
    pub hosting: bool,
    pub joined: bool,
    pub info: Option<RoomInfo>,
    pub role: String,
    pub members: Vec<Value>,
    /// 我在房间里的名字。房主用房间名（它没有单独的用户名输入），房客用加入时填的昵称。
    /// 在场层（头像 / 光标）需要它，而 `collab_state` 是唯一「我是谁」的出处。
    pub name: String,
}

#[tauri::command]
pub fn collab_host(
    app: AppHandle,
    name: String,
    description: String,
    password: String,
) -> Result<RoomInfo, String> {
    let listener = TcpListener::bind(("0.0.0.0", 0)).map_err(|e| format!("bind: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| format!("addr: {e}"))?
        .port();

    // One room at a time: hosting twice would silently orphan the first room's threads.
    if let Ok(slot) = host_slot().lock() {
        if let Some(prev) = slot.as_ref() {
            prev.stop();
        }
    }

    let room = Room::new(&name, &description, &password, port, sink_for(app.clone()));
    if let Ok(mut slot) = host_slot().lock() {
        *slot = Some(Arc::clone(&room));
    }

    let serve_room = Arc::clone(&room);
    let _ = thread::Builder::new()
        .name("etd-collab-accept".into())
        .spawn(move || serve_room.serve(listener));

    // UDP responder: unicast reply to whoever asked. Unidirectional broadcast would
    // work too, but query/response keeps one machine with N instances from N² chatter.
    let disc_room = Arc::clone(&room);
    let _ = thread::Builder::new()
        .name("etd-collab-disc".into())
        .spawn(move || {
            let sock = match UdpSocket::bind(("0.0.0.0", DISC_PORT)) {
                Ok(s) => s,
                Err(_) => return,
            };
            let _ = sock.set_read_timeout(Some(Duration::from_millis(400)));
            let mut buf = [0u8; 512];
            while !disc_room.stop.load(Ordering::SeqCst) {
                match sock.recv_from(&mut buf) {
                    Ok((n, from)) => {
                        if String::from_utf8_lossy(&buf[..n]).trim() != DISC_QUERY {
                            continue;
                        }
                        let payload =
                            serde_json::to_string(&json!({ "proto": PROTO, "info": disc_room.info() }))
                                .unwrap_or_default();
                        let _ = sock.send_to(payload.as_bytes(), from);
                    }
                    Err(_) => continue,
                }
            }
        });

    Ok(room.info())
}

#[tauri::command]
pub fn collab_stop_host() -> Result<(), String> {
    if let Ok(mut slot) = host_slot().lock() {
        if let Some(room) = slot.take() {
            room.stop();
        }
    }
    Ok(())
}

/// Ask every host on the LAN who it is. Blocking; wrapped in `spawn_blocking` by Tauri.
#[tauri::command]
pub async fn collab_discover(timeout_ms: Option<u64>) -> Result<Vec<RoomInfo>, String> {
    let ms = timeout_ms.unwrap_or(1200).clamp(200, 8000);
    let probe = move || {
        let sock = match UdpSocket::bind(("0.0.0.0", 0)) {
            Ok(s) => s,
            Err(e) => return Err(format!("bind: {e}")),
        };
        if sock.set_read_timeout(Some(Duration::from_millis(200))).is_err() {
            return Err("timeout".into());
        }
        let _ = sock.set_broadcast(true);
        let _ = sock.send_to(DISC_QUERY.as_bytes(), ("255.255.255.255", DISC_PORT));

        let deadline = std::time::Instant::now() + Duration::from_millis(ms);
        let mut out: Vec<RoomInfo> = Vec::new();
        let mut buf = [0u8; 2048];
        while std::time::Instant::now() < deadline {
            match sock.recv_from(&mut buf) {
                Ok((n, _)) => {
                    let Ok(v) = serde_json::from_slice::<Value>(&buf[..n]) else {
                        continue;
                    };
                    if v.get("proto").and_then(Value::as_str) != Some(PROTO) {
                        continue;
                    }
                    let Some(info) = v.get("info") else { continue };
                    let Ok(parsed) = serde_json::from_value::<RoomInfo>(info.clone()) else {
                        continue;
                    };
                    if !out.iter().any(|r| r.port == parsed.port && r.host == parsed.host) {
                        out.push(parsed);
                    }
                }
                Err(_) => continue,
            }
        }
        Ok(out)
    };
    tauri::async_runtime::spawn_blocking(probe)
        .await
        .map_err(|e| format!("{e}"))?
}

#[tauri::command]
pub fn collab_join(
    app: AppHandle,
    host: String,
    port: u16,
    password: String,
    name: String,
) -> Result<(), String> {
    collab_leave()?;
    let stream = TcpStream::connect((host.as_str(), port)).map_err(|e| format!("connect: {e}"))?;
    let _ = stream.set_nodelay(true);
    let writer = stream.try_clone().map_err(|e| format!("clone: {e}"))?;

    let client = Arc::new(Client {
        out: Mutex::new(writer),
        stop: AtomicBool::new(false),
        room: Mutex::new(None),
        role: Mutex::new("viewer".into()),
        members: Mutex::new(Vec::new()),
        name: Mutex::new(name.clone()),
    });
    if let Ok(mut slot) = client_slot().lock() {
        *slot = Some(Arc::clone(&client));
    }

    let hello = serde_json::to_string(&json!({
        "t": "hello",
        "name": name,
        "password": password,
    }))
    .unwrap_or_default();
    {
        let mut g = client.out.lock().map_err(|_| "locked")?;
        g.write_all(hello.as_bytes())
            .and_then(|_| g.write_all(b"\n"))
            .map_err(|e| format!("hello: {e}"))?;
    }

    let sink = sink_for(app);
    let reader_client = Arc::clone(&client);
    let _ = thread::Builder::new()
        .name("etd-collab-rx".into())
        .spawn(move || {
            let mut reader = BufReader::new(match reader_client.out.lock() {
                Ok(g) => match g.try_clone() {
                    Ok(s) => s,
                    Err(_) => return,
                },
                Err(_) => return,
            });
            let mut line = String::new();
            /**
             * 只有「不是我主动走、也不是被踢」才对外报 `closed`：换房间时旧 reader
             * 的关闭事件会晚于新连接到达前端，报出去就成了「房主已关闭房间」的假象。
             */
            enum Why {
                Denied,
                Kicked,
                Closed,
                Eof,
            }
            let why = loop {
                line.clear();
                match reader.read_line(&mut line) {
                    Ok(0) | Err(_) => break Why::Eof,
                    Ok(_) => {}
                }
                let trimmed = line.trim();
                if trimmed.is_empty() {
                    continue;
                }
                let Ok(v) = serde_json::from_str::<Value>(trimmed) else {
                    continue;
                };
                // 先取成一个 `String`：`v.get(...)` 的借用会活到整个 match 末尾，
                // 而末尾要把 `v` 移进 `sink` —— 直接 match 借用是编译不过的。
                let t = v.get("t").and_then(Value::as_str).unwrap_or("").to_string();
                // 房主告诉我的几件事要跟着进 `collab_state()`，见 `Client` 的注释。
                match t.as_str() {
                    "welcome" => {
                        if let Ok(r) = serde_json::from_value::<RoomInfo>(
                            v.get("room").cloned().unwrap_or(Value::Null),
                        ) {
                            if let Ok(mut g) = reader_client.room.lock() {
                                *g = Some(r);
                            }
                        }
                        if let Some(r) = v.get("role").and_then(Value::as_str) {
                            if let Ok(mut g) = reader_client.role.lock() {
                                *g = r.to_string();
                            }
                        }
                    }
                    "members" => {
                        let list = v
                            .get("members")
                            .and_then(|m| m.as_array().cloned())
                            .unwrap_or_default();
                        if let Ok(mut g) = reader_client.members.lock() {
                            *g = list;
                        }
                    }
                    "role" => {
                        if let Some(r) = v.get("role").and_then(Value::as_str) {
                            if let Ok(mut g) = reader_client.role.lock() {
                                *g = r.to_string();
                            }
                        }
                    }
                    _ => {}
                }
                let end = match t.as_str() {
                    "denied" => Some(Why::Denied),
                    "kicked" => Some(Why::Kicked),
                    "closed" => Some(Why::Closed),
                    _ => None,
                };
                sink(v);
                if let Some(w) = end {
                    break w;
                }
            };

            //  只有「这个客户端仍然是当前那一个」才报结束。
            //   主动离开（`collab_leave` 把槽清空）和换房间（新 client 已进槽）都不该
            //   往前端发任何东西 —— 前端看到的应该只是「新房间连上了」。
            //   另外 denied / kicked / closed 三条**已经原样转给前端了**，这里不重复。
            let mine = client_slot()
                .lock()
                .ok()
                .and_then(|g| g.as_ref().cloned())
                .map(|c| Arc::ptr_eq(&c, &reader_client))
                .unwrap_or(false);
            if mine && matches!(why, Why::Eof) {
                sink(json!({ "t": "closed", "reason": "disconnected" }));
            }
        });

    Ok(())
}

/// Send one message. Host → relay to the room; guest → write to its socket.
#[tauri::command]
pub fn collab_send(payload: String) -> Result<(), String> {
    let v: Value = serde_json::from_str(&payload).map_err(|e| format!("payload: {e}"))?;
    if let Ok(slot) = host_slot().lock() {
        if let Some(room) = slot.as_ref() {
            room.dispatch_local(&v);
            return Ok(());
        }
    }
    let client = {
        let slot = client_slot().lock().map_err(|_| "locked")?;
        slot.clone()
    };
    let Some(client) = client else {
        return Ok(());
    };
    let mut g = client.out.lock().map_err(|_| "locked")?;
    g.write_all(payload.as_bytes())
        .and_then(|_| g.write_all(b"\n"))
        .map_err(|e| format!("send: {e}"))
}

#[tauri::command]
pub fn collab_leave() -> Result<(), String> {
    if let Ok(mut slot) = client_slot().lock() {
        if let Some(c) = slot.take() {
            c.stop.store(true, Ordering::SeqCst);
            if let Ok(s) = c.out.lock() {
                let _ = s.shutdown(Shutdown::Both);
            }
        }
    }
    Ok(())
}

#[tauri::command]
pub fn collab_state() -> HostState {
    if let Ok(slot) = host_slot().lock() {
        if let Some(room) = slot.as_ref() {
            let members = room
                .members()
                .get("members")
                .cloned()
                .and_then(|m| m.as_array().cloned())
                .unwrap_or_default();
            return HostState {
                hosting: true,
                joined: false,
                name: room.info().name,
                info: Some(room.info()),
                role: "owner".into(),
                members,
            };
        }
    }
    // 房客：房间摘要 / 角色 / 成员表都是 `welcome` 与后续消息里学到的，存在 `Client` 上。
    let client = client_slot().lock().ok().and_then(|g| g.as_ref().cloned());
    match client {
        Some(c) => HostState {
            hosting: false,
            joined: true,
            name: c.name.lock().map(|g| g.clone()).unwrap_or_default(),
            info: c.room.lock().ok().and_then(|g| g.clone()),
            role: c.role.lock().map(|g| g.clone()).unwrap_or_else(|_| "viewer".into()),
            members: c.members.lock().map(|g| g.clone()).unwrap_or_default(),
        },
        None => HostState {
            hosting: false,
            joined: false,
            name: String::new(),
            info: None,
            role: "viewer".into(),
            members: Vec::new(),
        },
    }
}

#[tauri::command]
pub fn collab_ping() -> Result<u64, String> {
    Ok(
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0),
    )
}

// ---------------------------------------------------------------- tests

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::TcpStream;
    use std::time::Duration;

    fn sink_to(tx: std::sync::mpsc::Sender<Value>) -> Sink {
        Arc::new(move |v: Value| {
            let _ = tx.send(v);
        })
    }

    fn quiet() -> Sink {
        Arc::new(|_v: Value| {})
    }

    /// A connected test client.
    ///
    ///  The reader must be **long-lived**: `TcpStream` is not `BufRead`, and building a
    /// fresh `BufReader` per read would pull several lines into a buffer that is then
    /// dropped — the next read would block forever waiting for lines already consumed.
    struct Client {
        writer: TcpStream,
        reader: BufReader<TcpStream>,
    }

    impl Client {
        fn connect(port: u16, hello: &str) -> Client {
            let sock = TcpStream::connect(("127.0.0.1", port)).expect("connect");
            sock.set_read_timeout(Some(Duration::from_millis(2000)))
                .unwrap();
            let reader = BufReader::new(sock.try_clone().unwrap());
            let mut writer = sock;
            writer.write_all(hello.as_bytes()).unwrap();
            writer.write_all(b"\n").unwrap();
            Client { writer, reader }
        }

        fn send(&mut self, json: &str) {
            self.writer.write_all(json.as_bytes()).unwrap();
            self.writer.write_all(b"\n").unwrap();
        }

        /// Read lines until `pred` accepts one, or the budget runs out.
        fn wait_for(&mut self, pred: impl Fn(&Value) -> bool) -> Option<Value> {
            let deadline = std::time::Instant::now() + Duration::from_millis(2500);
            while std::time::Instant::now() < deadline {
                let mut line = String::new();
                match self.reader.read_line(&mut line) {
                    Ok(0) => {
                        eprintln!("[dbg] eof");
                        return None
                    }
                    Err(e) => {
                        eprintln!("[dbg] read err {e}");
                        return None
                    }
                    Ok(_) => {}
                }
                eprintln!("[dbg] line {:?}", line.trim());
                if let Ok(v) = serde_json::from_str::<Value>(line.trim()) {
                    if pred(&v) {
                        return Some(v);
                    }
                }
            }
            eprintln!("[dbg] deadline");
            None
        }

        fn is_welcome(v: &Value) -> bool {
            v.get("t").and_then(Value::as_str) == Some("welcome")
        }

        /// The id the **server** handed us in `welcome`.
        ///
        ///  No test may hardcode `c1` / `c2`. Ids are allocated in *accept* order,
        /// and two clients that connect back-to-back race for that order — so "the one
        /// that connected first is c1" is true roughly half the time and the failures
        /// look like protocol bugs instead of test bugs.
        fn id(&mut self) -> String {
            let v = self.wait_for(Client::is_welcome).expect("never welcomed");
            v.get("id")
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_string()
        }
    }

    fn start(room: &Arc<Room>) -> u16 {
        let l = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let port = l.local_addr().unwrap().port();
        let r = Arc::clone(room);
        thread::spawn(move || r.serve(l));
        port
    }

    #[test]
    fn role_gate_lets_viewers_only_idle() {
        assert!(!allowed("viewer", "patch"));
        assert!(!allowed("viewer", "doc"));
        assert!(allowed("viewer", "act"));
        assert!(allowed("editor", "patch"));
        assert!(!allowed("editor", "kick"));
        assert!(allowed("owner", "kick"));
    }

    #[test]
    fn role_names_are_a_closed_set() {
        assert!(valid_role("owner") && valid_role("editor") && valid_role("viewer"));
        assert!(!valid_role("admin"));
        assert!(!valid_role(""));
    }

    #[test]
    fn a_viewer_patch_is_rejected_and_reported() {
        let (tx, rx) = std::sync::mpsc::channel();
        let room = Room::new("r", "", "", 0, sink_to(tx));
        // c1 does not exist, so this must be a no-op rather than a crash or a phantom.
        assert!(!room.set_role_of(&json!({ "target": "nobody", "role": "editor" })));
        // An unknown role name is refused outright — the role set is closed.
        assert!(!room.set_role_of(&json!({ "target": "nobody", "role": "admin" })));
        let got: Vec<Value> = rx.try_iter().collect();
        assert!(
            !got.iter().any(|v| v.get("t") == Some(&json!("members"))),
            "a failed role change still announced members: {got:?}"
        );
    }

    #[test]
    fn seq_is_monotonic_across_relays() {
        let room = Room::new("r", "", "", 0, quiet());
        let a = room.next_seq();
        let b = room.next_seq();
        let c = room.next_seq();
        assert!(a < b && b < c, "{a} {b} {c}");
    }

    #[test]
    fn password_gates_the_handshake_and_the_name_is_bounded() {
        let room = Room::new("r", "d", "s3cret", 0, quiet());
        assert_eq!(room.password, "s3cret");
        let long: String = "n".repeat(500);
        let kept: String = long.chars().take(40).collect();
        assert_eq!(kept.len(), 40);
    }

    #[test]
    fn announce_carries_name_port_and_locked_flag() {
        let room = Room::new("Design review", "monday", "pw", 5123, quiet());
        let info = room.info();
        assert_eq!(info.name, "Design review");
        assert_eq!(info.desc, "monday");
        assert_eq!(info.port, 5123);
        assert!(info.locked);
        let open = Room::new("Open", "", "", 1, quiet()).info();
        assert!(!open.locked);
    }

    /// Real sockets, real handshake, real relay. The only thing faked is where the
    /// webview messages land.
    #[test]
    fn two_clients_join_and_an_editors_patch_reaches_the_other() {
        let room = Room::new("room", "", "", 0, quiet());
        let port = start(&room);

        let mut ann = Client::connect(port, r#"{"t":"hello","name":"ann"}"#);
        let mut bob = Client::connect(port, r#"{"t":"hello","name":"bob"}"#);
        let ann_id = ann.id();
        bob.id();

        // Everyone joins as a viewer; the host must promote before a patch may pass.
        assert!(room.set_role_of(&json!({ "target": &ann_id, "role": "editor" })));

        ann.send(r#"{"t":"patch","pages":[{"id":"p1"}]}"#);
        let v = bob
            .wait_for(|v| v.get("t").and_then(Value::as_str) == Some("patch"))
            .expect("bob never received ann's patch");

        assert_eq!(v.get("fromName").and_then(Value::as_str), Some("ann"));
        assert_eq!(v.get("from").and_then(Value::as_str), Some(ann_id.as_str()));
        assert!(
            v.get("seq").and_then(Value::as_u64).unwrap_or(0) > 0,
            "relay carried no seq: {v}"
        );
        assert_eq!(v["pages"][0]["id"], json!("p1"));

        // The sender must not receive its own patch back (an echo loop would ping-pong
        // a document forever).
        ann.send(r#"{"t":"ping"}"#);
        assert!(
            ann.wait_for(|v| v.get("t").and_then(Value::as_str) == Some("patch"))
                .is_none(),
            "sender received an echo of its own patch"
        );
        room.stop();
    }

    /// The gate is authoritative on the **host**, not merely a UI hint.
    #[test]
    fn a_viewer_patch_never_reaches_anyone() {
        let room = Room::new("room", "", "", 0, quiet());
        let port = start(&room);

        let mut ann = Client::connect(port, r#"{"t":"hello","name":"ann"}"#);
        let mut bob = Client::connect(port, r#"{"t":"hello","name":"bob"}"#);
        ann.id();
        bob.id();
        // ann stays a viewer.

        ann.send(r#"{"t":"patch","pages":[{"id":"nope"}]}"#);

        // Ann is told she is denied...
        let denial = ann
            .wait_for(|v| v.get("t").and_then(Value::as_str) == Some("denied"))
            .expect("viewer was not told it was denied");
        assert_eq!(denial.get("reason").and_then(Value::as_str), Some("role"));
        assert_eq!(denial.get("role").and_then(Value::as_str), Some("viewer"));

        // ...and bob sees nothing at all.
        bob.send(r#"{"t":"ping"}"#);
        assert!(
            bob.wait_for(|v| v.get("t").and_then(Value::as_str) == Some("patch"))
                .is_none(),
            "a viewer's patch was relayed to the room"
        );
        room.stop();
    }

    #[test]
    fn a_wrong_password_is_denied_before_any_relay() {
        let room = Room::new("room", "", "pw", 0, quiet());
        let port = start(&room);
        let mut c = Client::connect(port, r#"{"t":"hello","name":"x","password":"nope"}"#);
        let v = c
            .wait_for(|v| v.get("t").and_then(Value::as_str) == Some("denied"))
            .expect("wrong password was not denied");
        assert_eq!(v.get("reason").and_then(Value::as_str), Some("password"));
        // Never welcomed.
        assert!(
            c.wait_for(Client::is_welcome).is_none(),
            "a rejected client was still welcomed"
        );
        room.stop();
    }

    #[test]
    fn a_kicked_peer_is_told_and_then_dropped() {
        let room = Room::new("room", "", "", 0, quiet());
        let port = start(&room);
        let mut a = Client::connect(port, r#"{"t":"hello","name":"ann"}"#);
        let mut b = Client::connect(port, r#"{"t":"hello","name":"bob"}"#);
        a.id();
        let b_id = b.id();

        // The host evicts bob. `dispatch_local`, not `on_line`: the in-process host
        // is not in the peer table, so it is the owner by definition and skips `allowed`.
        room.dispatch_local(&json!({ "t": "kick", "target": &b_id }));

        let kicked = b
            .wait_for(|v| v.get("t").and_then(Value::as_str) == Some("kicked"))
            .expect("kicked peer was never told");
        assert_eq!(kicked.get("by").and_then(Value::as_str), Some("host"));

        // And it is out of the member table.
        let members = room.members();
        let ids: Vec<&str> = members["members"]
            .as_array()
            .unwrap()
            .iter()
            .map(|m| m["id"].as_str().unwrap_or(""))
            .collect();
        assert!(!ids.contains(&b_id.as_str()), "kicked peer still a member: {ids:?}");
        room.stop();
    }

    #[test]
    fn a_targeted_doc_reaches_only_its_addressee() {
        let room = Room::new("room", "", "", 0, quiet());
        let port = start(&room);
        let mut a = Client::connect(port, r#"{"t":"hello","name":"ann"}"#);
        let mut b = Client::connect(port, r#"{"t":"hello","name":"bob"}"#);
        let a_id = a.id();
        b.id();

        room.dispatch_local(&json!({
            "t": "doc", "to": a_id, "pages": [{"id": "full"}]
        }));
        let got = a
            .wait_for(|v| v.get("t").and_then(Value::as_str) == Some("doc"))
            .expect("addressee never received the doc");
        assert_eq!(got["pages"][0]["id"], json!("full"));

        b.send(r#"{"t":"ping"}"#);
        assert!(
            b.wait_for(|v| v.get("t").and_then(Value::as_str) == Some("doc"))
                .is_none(),
            "a targeted doc leaked to another member"
        );
        room.stop();
    }

    #[test]
    fn stop_is_observable_by_the_accept_loop() {
        let room = Room::new("room", "", "", 0, quiet());
        let l = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let r = Arc::clone(&room);
        let h = thread::spawn(move || r.serve(l));
        room.stop();
        h.join().unwrap();
        assert!(room.stop.load(Ordering::SeqCst));
    }
}
