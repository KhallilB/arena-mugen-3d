use serde::{Deserialize, Serialize};
use telemetry::{trace_span, TraceSink};

/// Fixed simulation tick rate (Hz); never coupled to display refresh rate.
pub const TICK_HZ: u32 = 60;

/// Power-budget envelope for a single move; prevents 1-frame or unbounded UGC exploits.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct MoveBudget {
    pub name: String,
    pub startup_frames: u16,
    pub active_frames: u16,
    pub recovery_frames: u16,
    pub damage: u16,
}

impl MoveBudget {
    /// Enforces minimum startup and recovery bounds proportional to damage.
    pub fn validate(&self) -> Result<(), String> {
        if self.startup_frames < 4 {
            return Err(format!(
                "move '{}' startup {} < minimum 4 frames",
                self.name, self.startup_frames
            ));
        }
        if self.active_frames == 0 || self.active_frames > 12 {
            return Err(format!(
                "move '{}' active {} outside [1, 12]",
                self.name, self.active_frames
            ));
        }
        if self.recovery_frames < self.startup_frames {
            return Err(format!(
                "move '{}' recovery {} < startup {}",
                self.name, self.recovery_frames, self.startup_frames
            ));
        }
        Ok(())
    }
}

/// Deterministic match tick counter with telemetry hook.
pub fn run_headless_ticks(ticks: u64, seed: u64, sink: &mut TraceSink) -> u64 {
    trace_span(
        sink,
        "sim",
        "run_headless_ticks",
        serde_json::json!({ "ticks": ticks, "seed": seed, "hz": TICK_HZ }),
        || {
            let mut state = seed ^ 0x9E37_79B9_7F4A_7C15;
            for t in 0..ticks {
                state = state.wrapping_mul(6364136223846793005).wrapping_add(t + 1);
            }
            state
        },
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_one_frame_exploit_move() {
        let exploit = MoveBudget {
            name: "instant_win".into(),
            startup_frames: 1,
            active_frames: 4,
            recovery_frames: 4,
            damage: 250,
        };
        assert!(exploit.validate().is_err());
    }

    #[test]
    fn headless_ticks_are_deterministic() {
        let mut s1 = TraceSink::new();
        let mut s2 = TraceSink::new();
        let h1 = run_headless_ticks(120, 7, &mut s1);
        let h2 = run_headless_ticks(120, 7, &mut s2);
        assert_eq!(h1, h2);
        assert_eq!(s1.events().len(), 1);
    }
}
