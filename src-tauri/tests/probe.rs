// scratch probe
use std::io::{BufRead, BufReader, Write};
use std::net::TcpListener;
use std::time::Duration;

#[test]
fn probe() {
    let l = TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let port = l.local_addr().unwrap().port();
    l.set_nonblocking(true).unwrap();
    let h = std::thread::spawn(move || {
        for _ in 0..50 {
            match l.accept() {
                Ok((s, a)) => {
                    println!("accepted from {a}");
                    let w = s.try_clone().unwrap();
                    std::thread::spawn(move || {
                        let mut r = BufReader::new(s);
                        let mut line = String::new();
                        match r.read_line(&mut line) {
                            Ok(n) => println!("peer got {n} bytes: {:?}", line.trim()),
                            Err(e) => println!("peer read err {e}"),
                        }
                        let mut w = w;
                        let _ = w.write_all(b"{\"t\":\"welcome\"}\n");
                    });
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    std::thread::sleep(Duration::from_millis(120));
                }
                Err(e) => {
                    println!("accept err {e}");
                    break;
                }
            }
        }
    });

    let sock = std::net::TcpStream::connect(("127.0.0.1", port)).unwrap();
    sock.set_read_timeout(Some(Duration::from_millis(2000))).unwrap();
    let mut reader = BufReader::new(sock.try_clone().unwrap());
    let mut w = sock;
    w.write_all(b"{\"t\":\"hello\"}\n").unwrap();
    let mut line = String::new();
    match reader.read_line(&mut line) {
        Ok(n) => println!("client read {n}: {:?}", line.trim()),
        Err(e) => println!("client read err {e}"),
    }
    h.join().unwrap();
}
