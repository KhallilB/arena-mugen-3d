use serde::{Deserialize, Serialize};

/// Configuration for deterministic headless turntable captures used by agents and visual tests.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CaptureConfig {
    pub width: u32,
    pub height: u32,
    pub views: u32,
}

impl Default for CaptureConfig {
    fn default() -> Self {
        Self {
            width: 512,
            height: 512,
            views: 4,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_capture_has_four_orthographic_views() {
        let cfg = CaptureConfig::default();
        assert_eq!(cfg.views, 4);
        assert_eq!(cfg.width, 512);
    }
}
