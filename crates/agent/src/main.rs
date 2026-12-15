fn main() {
    let args: Vec<String> = std::env::args().collect();
    match args.get(1).map(String::as_str) {
        Some("health") | None => {
            let health = agent::check_health();
            println!(
                "{}",
                serde_json::to_string_pretty(&health).expect("serialize health")
            );
        }
        Some(cmd) => {
            eprintln!("unknown command: {cmd}\nusage: arena [health]");
            std::process::exit(2);
        }
    }
}
