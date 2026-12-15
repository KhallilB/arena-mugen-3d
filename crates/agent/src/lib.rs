use serde::Serialize;
use telemetry::TraceSink;

/// Summary returned by `arena health` for agent self-checks and CI smoke tests.
#[derive(Debug, Serialize)]
pub struct EngineHealth {
    pub status: &'static str,
    pub tick_hz: u32,
    pub canonical_bones: usize,
    pub sample_hash: u64,
    pub trace_events: usize,
}

pub fn check_health() -> EngineHealth {
    let mut sink = TraceSink::new();
    let sample_hash = sim::run_headless_ticks(60, 1, &mut sink);
    EngineHealth {
        status: "ok",
        tick_hz: sim::TICK_HZ,
        canonical_bones: rig::CANONICAL_BONES.len(),
        sample_hash,
        trace_events: sink.events().len(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn engine_health_reports_canonical_defaults() {
        let h = check_health();
        assert_eq!(h.status, "ok");
        assert_eq!(h.tick_hz, 60);
        assert_eq!(h.canonical_bones, 16);
        assert_eq!(h.trace_events, 1);
    }
}
