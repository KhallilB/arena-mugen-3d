use serde::{Deserialize, Serialize};

/// Persistent fighter memory entry recorded after each match in the league ledger.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct MemoryEvent {
    pub fighter_id: String,
    pub opponent_id: String,
    pub won: bool,
    pub note: String,
}

/// Append-only in-memory league ledger (backed by SQLite in Wave 3).
#[derive(Debug, Default)]
pub struct WorldLedger {
    events: Vec<MemoryEvent>,
}

impl WorldLedger {
    pub fn record(&mut self, event: MemoryEvent) {
        self.events.push(event);
    }

    pub fn history_for(&self, fighter_id: &str) -> Vec<&MemoryEvent> {
        self.events
            .iter()
            .filter(|e| e.fighter_id == fighter_id)
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tracks_fighter_rivalry_history() {
        let mut ledger = WorldLedger::default();
        ledger.record(MemoryEvent {
            fighter_id: "iron_striker".into(),
            opponent_id: "stone_warden".into(),
            won: true,
            note: "ko_round_2".into(),
        });
        assert_eq!(ledger.history_for("iron_striker").len(), 1);
    }
}
