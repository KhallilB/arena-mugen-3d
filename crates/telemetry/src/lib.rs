use serde::{Deserialize, Serialize};
use std::time::Instant;

/// Structured telemetry event emitted by every engine subsystem for dogfooding and E2E traces.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TraceEvent {
    pub area: String,
    pub name: String,
    pub duration_us: u64,
    pub ok: bool,
    pub metrics: serde_json::Value,
}

/// In-memory trace sink that exports deterministic JSONL lines for CLI and test assertions.
#[derive(Debug, Default)]
pub struct TraceSink {
    events: Vec<TraceEvent>,
}

impl TraceSink {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn record(&mut self, event: TraceEvent) {
        self.events.push(event);
    }

    pub fn events(&self) -> &[TraceEvent] {
        &self.events
    }

    pub fn to_jsonl(&self) -> Result<String, serde_json::Error> {
        let mut out = String::new();
        for ev in &self.events {
            out.push_str(&serde_json::to_string(ev)?);
            out.push('\n');
        }
        Ok(out)
    }
}

/// Measures a closure and records a structured span into the sink.
pub fn trace_span<T, F>(
    sink: &mut TraceSink,
    area: &str,
    name: &str,
    metrics: serde_json::Value,
    f: F,
) -> T
where
    F: FnOnce() -> T,
{
    let start = Instant::now();
    let result = f();
    sink.record(TraceEvent {
        area: area.to_string(),
        name: name.to_string(),
        duration_us: start.elapsed().as_micros() as u64,
        ok: true,
        metrics,
    });
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn records_span_and_serializes_jsonl() {
        let mut sink = TraceSink::new();
        let val = trace_span(&mut sink, "sim", "step_tick", json!({"tick": 1}), || 42);
        assert_eq!(val, 42);
        assert_eq!(sink.events().len(), 1);
        let jsonl = sink.to_jsonl().expect("jsonl serialization");
        assert!(jsonl.contains("\"area\":\"sim\""));
        assert!(jsonl.contains("\"tick\":1"));
    }
}
