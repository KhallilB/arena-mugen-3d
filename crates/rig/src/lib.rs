use serde::{Deserialize, Serialize};

/// Canonical 16-bone humanoid hierarchy shared by all procedural fighters and combat animations.
pub const CANONICAL_BONES: [&str; 16] = [
    "hips",
    "spine",
    "chest",
    "neck",
    "head",
    "shoulder_l",
    "upper_arm_l",
    "forearm_l",
    "hand_l",
    "shoulder_r",
    "upper_arm_r",
    "forearm_r",
    "hand_r",
    "thigh_l",
    "shin_l",
    "foot_l",
];

/// Data-only declarative fighter header validated before geometry or animation compilation.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct FighterSpec {
    pub id: String,
    pub display_name: String,
    pub height_m: f32,
}

impl FighterSpec {
    pub fn validate(&self) -> Result<(), String> {
        if self.id.is_empty()
            || !self
                .id
                .chars()
                .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_')
        {
            return Err("fighter id must be non-empty snake_case ASCII".into());
        }
        if !(1.0..=2.6).contains(&self.height_m) {
            return Err(format!(
                "height_m {} out of canonical range [1.0, 2.6]",
                self.height_m
            ));
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_canonical_fighter_spec() {
        let valid = FighterSpec {
            id: "iron_striker".into(),
            display_name: "Iron Striker".into(),
            height_m: 1.82,
        };
        assert!(valid.validate().is_ok());

        let too_tall = FighterSpec {
            height_m: 4.0,
            ..valid
        };
        assert!(too_tall.validate().is_err());
    }
}
