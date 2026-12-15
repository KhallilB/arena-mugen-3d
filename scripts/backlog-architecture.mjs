#!/usr/bin/env node
// Portable core of the backlog architecture: corpus reader, referential gate,
// index renderer and graph emitter. Nothing here names this repo, and nothing
// here decides a project's vocabulary — doc root, areas, label enumerations and
// index prose arrive as config, so a second project adopts this file
// byte-for-byte and edits its config instead. What it does carry is structure:
// the axis names, the rule set, default vocabularies a project overrides, and
// the sample strings used to ask a configured grammar what it admits.
//
// Axis NAMES are the schema and stay in code — release, evidence, kind,
// maturity, horizon, vertical. Their VOCABULARIES are config, which is the line
// that matters: adding a vertical is a config edit, adding an axis is a design
// change and an ADR.
//
// No network. Frontmatter and namespaced labels are the only carriers it trusts.
import fs from "node:fs";
import path from "node:path";

export const CONFIG_FILE = "backlog-architecture.config.json";

// Structural defaults — the parts of the architecture that are the architecture,
// not the project. A project config overrides what is genuinely its own: where
// the corpus lives, which areas and verticals exist, and the index prose that
// cites its own decision records.
export const DEFAULT_CONFIG = {
  paths: {
    tasks: "backlog/tasks",
    docs: "backlog/docs",
    // Defaults to `<docs>/traceability.md` when the docs root moves.
    index: null,
    graph: ".infigraph/backlog-spine.json",
  },
  // Subdirectory names inside the docs root. The generator reads `adrs` and
  // `verticals`; the scaffolder writes all of them.
  layout: {
    areas: "areas",
    adrs: "adrs",
    slices: "slices",
    journeys: "journeys",
    verticals: "verticals",
    glossary: "glossary.md",
    // A feature spec is `<areas>/<area>/<specs>/<slug>/spec.md`, and its
    // verification map is the sidecar beside it. Named here rather than
    // hardcoded: a project that calls them `features/` and `verify.yaml` should
    // not have to fork the generator to say so.
    specs: "specs",
    verify: "verify.yml",
  },
  // Declared for the scaffolder and for readers. The gate derives the live area
  // vocabulary from the charters themselves — a second declaration the gate
  // trusted would be a second thing to drift.
  areas: [],
  // Insertion order is reading order. Anything rendering verticals in sequence
  // spreads this list rather than declaring its own and drifting from it.
  verticals: [],
  // Not player-facing, and named rather than hidden.
  internalVerticals: [],
  ticketIdPrefix: "TASK",
  // ADR bodies may carry no frontmatter; the filename is the id.
  adrIdPattern: "^(ADR-\\d{4})",
  idPrefixes: {
    charter: "CAP-",
    contract: "CONTRACT-",
    spec: "SPEC-",
    slice: "SLICE-",
    guide: "GUIDE-",
    adr: "ADR-",
    vertical: "VERTICAL-",
    journey: "JOURNEY-",
  },
  // Indexes and the glossary are repo-wide, not owned by one area. Verticals and
  // journeys are too, and deliberately: every outcome worth naming crosses the
  // code-ownership boundaries `area:` draws.
  arealessKinds: ["index", "glossary", "adr", "vertical", "journey"],
  // Tickets exempt from the slice axis — the escape hatch for work that serves
  // no user-visible journey.
  slicelessKinds: ["spike", "chore", "parent"],
  // Label patterns a migration retired. Scoped to labels deliberately: prose
  // mentions of a retired scheme are true history, and ids that embed the old
  // string stay legitimate.
  retiredLabels: [],
  // Headings are the search index — doc search returns `file > Heading`, so the
  // section is the retrieval unit.
  requiredHeadings: {
    contract: [
      "Purpose",
      "Scope",
      "Definitions",
      "Rules",
      "Invariants",
      "Failure Modes",
      "Provenance",
      "Related",
    ],
    slice: [
      "Why",
      "Promise",
      "Preconditions",
      "Steps",
      "Expected Result",
      "Failure Paths",
      "Evidence",
      "Owning Tickets",
      "Status",
    ],
    charter: [
      "Owns",
      "Does Not Own",
      "Contracts",
      "Specs",
      "Key Packages",
      "Related Areas",
    ],
    vertical: [
      "North Star",
      "Why It Exists",
      "Journeys",
      "Not This Vertical",
      "Status",
    ],
    journey: ["Outcome", "Who", "Path", "Signals", "Slices", "Status"],
  },
  axes: {
    // Validated by SHAPE, not membership, so adding a version is a labelling act
    // rather than a schema change plus a test change.
    release: {
      shape: "^v\\d+(\\.\\d+)?$",
      beingCut: "v1",
      cutNext: "v1.1",
    },
    // Each class names how its claim can be FALSIFIED, which is what keeps them
    // from collapsing into "has tests". `release` is the odd one — an aggregate
    // of the others for a version, not a peer claim type.
    evidence: {
      classes: [
        "correctness",
        "determinism",
        "distribution",
        "performance",
        "provenance",
        "security",
        "usability",
        "release",
      ],
      // The target is identifier-shaped deliberately: ticket CLIs comma-split
      // label values, so a free-text test name cannot survive a round trip.
      // `:` admits the `<runner>:<name>` command form — `mage:lintProbes` — which
      // is why a command is named rather than written as the shell line that runs
      // it. `mage lintProbes` carries a space and would not survive the same trip.
      pointer: "^([a-z]+)(?:@([A-Za-z_][A-Za-z0-9_.:/-]*))?$",
    },
    kind: { values: ["slice", "spike", "chore", "parent"] },
    // One axis, one question. `maturity` says how proven a release is; `horizon`
    // says whether the work is scoped at all.
    maturity: { values: ["playable", "credible", "calibrated"] },
    // The values are a vocabulary a project may rename; the ROLES are what the
    // gate reasons about. Without them a project renaming `now` to `current`
    // keeps a startable-check that fires on a value nothing carries.
    horizon: {
      values: ["now", "next", "later", "outside"],
      startable: "now",
      queued: "next",
      beyond: "later",
    },
  },
  // A decision's status is the one thing about it a reader must not have to
  // interpret, so it is a closed vocabulary rather than free text. `open` is
  // the ROLE the gate reasons about; a project may rename the values.
  adr: {
    statuses: ["Proposed", "Accepted", "Superseded", "Rejected"],
    open: "Proposed",
  },
  // The other half of the proof corpus: a proof that runs in the gate but is not
  // a test function. `mage lintProbes` drives the depguard probes and
  // `bun run traceability` drives the referential gate — both fail a push, and
  // neither is addressable as a test name, so the tickets they prove read as
  // unproven. Resolved against a manifest rather than by running anything: the
  // gate is pre-push, and a check that shells out is a check that gets skipped.
  //
  // Each entry declares `prefix` and `manifest`, plus one extractor —
  // `json` names an object whose KEYS are the commands, `pattern` a regex whose
  // first capture is the name. A project with neither runner declares nothing
  // and loses no rule.
  commands: [],
  // Evidence pointers resolve against the filesystem only — the gate runs on
  // pre-push and must not depend on a daemon or an index.
  tests: {
    unwalked: [
      "node_modules",
      ".git",
      ".infigraph",
      ".turbo",
      "dist",
      "build",
      "backlog",
    ],
    files: ["_test\\.go$", "\\.test\\.(?:ts|tsx|mts|mjs|js|jsx)$"],
    functions: [
      { files: "_test\\.go$", pattern: "^func\\s+(Test[A-Za-z0-9_]*)\\s*\\(" },
    ],
  },
  // Prose the index cannot derive: what regenerates it, and the project's own
  // citations. Empty notes render as no paragraph at all.
  index: {
    generator: "scripts/traceability.mjs",
    command: "node ./scripts/traceability.mjs",
    notes: { verticals: "", evidence: "", unprovenDone: "" },
  },
};

// The same failure as the horizon roles, one axis over: changing the version
// shape without changing which versions are being cut leaves `deriveHorizon`
// looking for a `v1` that the project's own shape can never produce, so every
// ticket reads as beyond the roadmap.
function releaseOf(release) {
  const shape = new RegExp(release.shape);
  // Distinct for the same reason the horizon roles are: with one version as
  // both cuts, `deriveHorizon` always takes the current-cut branch and nothing
  // can ever represent the next one.
  if (release.beingCut === release.cutNext) {
    throw new Error(
      `axes.release.beingCut and cutNext are both ${JSON.stringify(release.beingCut)} — the cut being made and the one after it are different versions`,
    );
  }
  for (const role of ["beingCut", "cutNext"]) {
    if (!shape.test(release[role])) {
      throw new Error(
        `axes.release.${role} is ${JSON.stringify(release[role])}, which its own shape ${release.shape} rejects — set the cut versions with the shape`,
      );
    }
  }
  return release;
}

// Renaming the horizon vocabulary without renaming the roles leaves the gate
// reasoning about values nothing carries: `horizon:current` would enumerate
// fine while the startable check watched for `now`. Caught here, loudly, rather
// than surfacing later as a rule that silently never fires.
function horizonOf(horizon) {
  const roles = ["startable", "queued", "beyond"];
  // Distinct as well as present: two roles sharing a value make a state the gate
  // can reach and never describe — a blocked ticket derives `queued` while the
  // startable rule rejects the same label.
  if (new Set(roles.map((role) => horizon[role])).size !== roles.length) {
    throw new Error(
      `axes.horizon roles must name three different values, got ${roles.map((role) => horizon[role]).join(", ")}`,
    );
  }
  for (const role of roles) {
    if (!horizon.values.includes(horizon[role])) {
      throw new Error(
        `axes.horizon.${role} is ${JSON.stringify(horizon[role])}, which is not one of its values (${horizon.values.join(", ")}) — rename the roles with the vocabulary`,
      );
    }
  }
  return horizon;
}

// An absent key means "keep the default". Spreading the override wholesale would
// let a caller that omitted a field erase it with `undefined`.
function merge(base, override) {
  const merged = { ...base };
  for (const [key, value] of Object.entries(override ?? {})) {
    if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged;
}

// One level of section merge, then values replace wholesale. A half-merged list
// of verticals would be worse than either list.
// Ticket ids are canonicalised to uppercase when parsed, so a prefix that is not
// already uppercase can never match the ids it produces: `work-1` is extracted
// from a slice's Owning Tickets and then looked up as `WORK-1`, which is not
// there. Rejected at config time rather than silently failing every citation.
// The citation matcher recognises ADRs by the configured prefix, so a pattern
// naming a different one indexes ids no proof can cite.
// Reads the literal run a pattern opens with — `^(ADR-\\d{4})` and `^ADR\\+\\d+`
// both start with a literal, `\\+` meaning the character and `\\d` ending the run.
function literalPrefixOf(pattern) {
  let source = pattern.replace(/^\^/, "");
  // A capture anywhere but the very start truncates the id: `^ADR-(\d+)` yields
  // `123` for `ADR-123`, and parseDocFile prefers capture 1.
  let capturesFromTheStart = true;
  // A leading capture the pattern can skip is worse than one that starts late:
  // `^(ADR-)?\d+` opens at position zero, so it passes the check above, but the
  // group matches only `ADR-` and parseDocFile prefers capture 1 — every ADR
  // then indexes as the bare prefix, colliding on one id, while `ADR-123`
  // citations resolve to nothing.
  let leadingCaptureIsOptional = false;
  const body = pattern.replace(/^\^/, "");
  for (let i = 0; i < body.length; i += 1) {
    if (body[i] === "\\") {
      i += 1;
      continue;
    }
    if (opensACapture(body, i)) {
      capturesFromTheStart = i === 0;
      if (capturesFromTheStart) {
        const close = closingIndexOf(body, i);
        leadingCaptureIsOptional =
          body[close + 1] === "?" ||
          body[close + 1] === "*" ||
          body.startsWith("{0", close + 1);
      }
      break;
    }
  }
  // Same distinction as above: open a leading group, step over a leading
  // assertion (literalRunOf does that).
  if (source.startsWith("(") && !/^\(\?[=!]|^\(\?<[=!]/.test(source)) {
    source = source.replace(/^\((\?:|\?<[A-Za-z_][A-Za-z0-9_]*>)?/, "");
  }
  // One reader for both: literalRunOf steps over leading assertions and drops a
  // character a quantifier makes optional.
  const literal = literalRunOf(source);

  // Each top-level alternative's own opening run, so a pattern offering several
  // id shapes is checked branch by branch.
  const alternatives = splitTop(pattern.replace(/^\^/, ""));

  return {
    literal,
    capturesFromTheStart,
    leadingCaptureIsOptional,
    // Each branch may itself open with a group: `(ADR-\d+)` and `ADR-\d+` name
    // the same prefix.
    // A branch may itself be a group whose contents alternate — `^(ADR-\d+|X-\d+)`
    // hides its second shape one level down, so a leading group is opened and
    // split again. Deeper groups are suffixes, not id openings, and are left be.
    alternatives: alternatives.flatMap((each) =>
      // A leading GROUP is opened and split; a leading zero-width ASSERTION is
      // left for literalRunOf, which knows to step over it.
      each.startsWith("(") && !/^\(\?[=!]|^\(\?<[=!]/.test(each)
        ? splitTop(
            each.replace(/^\((\?:|\?<[A-Za-z_][A-Za-z0-9_]*>)?/, ""),
          ).map(literalRunOf)
        : [literalRunOf(each)],
    ),
  };
}

// Splits on alternation at the top level of the source it is given, respecting
// escapes and nesting.
// Index of the `)` closing the group opened at `open`, or the end of the source
// if the pattern is unbalanced — a malformed pattern is rejected elsewhere and
// this must not loop past the end reporting nonsense in the meantime.
function closingIndexOf(source, open) {
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "\\") {
      i += 1;
      continue;
    }
    if (source[i] === "(") depth += 1;
    else if (source[i] === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return source.length;
}

function splitTop(source) {
  const branches = [];
  let depth = 0;
  let inClass = false;
  let branch = "";
  for (let i = 0; i < source.length; i += 1) {
    const character = source[i];
    if (character === "\\") {
      branch += character + (source[i + 1] ?? "");
      i += 1;
      continue;
    }
    // A pipe inside `[...]` is a literal character, not an alternative.
    if (character === "[") {
      inClass = true;
    } else if (character === "]") {
      inClass = false;
    } else if (!inClass && character === "(") {
      depth += 1;
    } else if (!inClass && character === ")") {
      depth = Math.max(0, depth - 1);
    }
    if (character === "|" && depth === 0 && !inClass) {
      branches.push(branch);
      branch = "";
      continue;
    }
    branch += character;
  }
  branches.push(branch);
  return branches;
}

// The literal characters a branch opens with, escapes resolved. A leading
// zero-width assertion consumes nothing, so the literal is whatever follows it.
function literalRunOf(source) {
  let rest = source;
  for (;;) {
    const assertion = rest.match(/^\(\?[=!]|^\(\?<[=!]/);
    if (!assertion) {
      break;
    }
    let depth = 0;
    let i = 0;
    for (; i < rest.length; i += 1) {
      if (rest[i] === "\\") {
        i += 1;
        continue;
      }
      if (rest[i] === "(") {
        depth += 1;
      } else if (rest[i] === ")") {
        depth -= 1;
        if (depth === 0) {
          break;
        }
      }
    }
    rest = rest.slice(i + 1);
  }
  const source_ = rest;
  let run = "";
  for (let i = 0; i < source_.length; i += 1) {
    const character = source_[i];
    if (character === "\\") {
      const next = source_[i + 1];
      if (next === undefined || /[A-Za-z0-9]/.test(next)) {
        break;
      }
      run += next;
      i += 1;
      continue;
    }
    // `?`, `*` and `{n,m}` quantify the character BEFORE them, so that character
    // is not guaranteed: `ADR-?` opens with `ADR`, not `ADR-`, and a pattern
    // built on it matches ids no citation would recognise.
    if (character === "?" || character === "*") {
      run = run.slice(0, -1);
      break;
    }
    if (character === "{") {
      // `{0,2}` makes the character before it optional; `{2}` and `{1,4}` do
      // not, and dropping it there would reject a pattern that always matches.
      const end = source_.indexOf("}", i);
      const bounds = source_.slice(i + 1, end === -1 ? undefined : end);
      if (/^0\b/.test(bounds) || bounds.startsWith("0,")) {
        run = run.slice(0, -1);
      }
      break;
    }
    if ("([+|.$".includes(character)) {
      break;
    }
    run += character;
  }
  return run;
}

// The suffix grammar is the project's business; the prefix and the capture
// layout are the architecture's. Checking a synthesized id imposed a digit
// shape nobody agreed to, so only these two things are checked.
function adrPatternOf(pattern, prefix) {
  const { literal, capturesFromTheStart, leadingCaptureIsOptional, alternatives } =
    literalPrefixOf(pattern);
  // Every branch, not just the first: `^(ADR-\d+|DECISION-\d+)` would index ids
  // under a prefix no citation matcher knows.
  // A quantifier can make part of the prefix optional without adding a branch:
  // `^(ADR-?\d+)` opens with the literal `ADR-` and still matches `ADR123`.
  for (const branch of alternatives) {
    if (!branch.startsWith(prefix)) {
      throw new Error(
        `adrIdPattern ${JSON.stringify(pattern)} has an alternative opening ${JSON.stringify(branch)} rather than idPrefixes.adr ${JSON.stringify(prefix)} — citations are matched by the prefix`,
      );
    }
  }
  if (!literal.startsWith(prefix)) {
    throw new Error(
      `adrIdPattern ${JSON.stringify(pattern)} does not open with idPrefixes.adr ${JSON.stringify(prefix)} — citations are matched by the prefix`,
    );
  }
  if (!capturesFromTheStart) {
    throw new Error(
      `adrIdPattern ${JSON.stringify(pattern)} captures past its prefix — the id must be the whole prefixed identifier`,
    );
  }
  if (leadingCaptureIsOptional) {
    throw new Error(
      `adrIdPattern ${JSON.stringify(pattern)} opens with an optional capture — it can match the prefix alone, so every ADR would index as that prefix and collide`,
    );
  }
  return pattern;
}

// An empty prefix makes the citation matcher a zero-width lookbehind, so any
// word in an Evidence section reads as a doc id and "TBD" satisfies the rule
// that exists to reject it.
function idPrefixesOf(prefixes) {
  for (const [kind, prefix] of Object.entries(prefixes)) {
    if (prefix === "") {
      throw new Error(
        `idPrefixes.${kind} is empty — ids are recognised by their prefix, and an empty one matches everything`,
      );
    }
    // Ids appear in prose, tables and filenames; a prefix carrying whitespace
    // or a line break cannot be found in any of them.
    if (/\s/.test(prefix)) {
      throw new Error(
        `idPrefixes.${kind} ${JSON.stringify(prefix)} contains whitespace`,
      );
    }
  }
  return prefixes;
}

function ticketPrefixOf(prefix) {
  if (prefix === "" || /\s/.test(prefix)) {
    throw new Error(
      `ticketIdPrefix ${JSON.stringify(prefix)} must be a non-empty prefix without whitespace — an empty one turns every "-1" in prose into a ticket id`,
    );
  }
  // The separator is the generator's, not the prefix's: `WORK-` would build a
  // pattern for `WORK--1` and fail every citation of the real `WORK-1`.
  if (prefix.endsWith("-")) {
    throw new Error(
      `ticketIdPrefix ${JSON.stringify(prefix)} must not end in "-" — the separator is added when ids are matched`,
    );
  }
  if (prefix !== prefix.toUpperCase()) {
    throw new Error(
      `ticketIdPrefix ${JSON.stringify(prefix)} must be uppercase — ticket ids are read case-insensitively and stored uppercase`,
    );
  }
  return prefix;
}

// A command source is checked at config load, not at first use. A malformed
// entry that only surfaced when some ticket happened to point at that runner
// would read as "this pointer is wrong" for as long as nobody used it.
function commandSourcesOf(sources) {
  if (!Array.isArray(sources)) {
    throw new Error(
      `commands must be an array of {prefix, manifest, json|pattern} — got ${JSON.stringify(sources)}`,
    );
  }
  const seen = new Set();
  return sources.map((source) => {
    const { prefix, manifest, json, pattern, caseInsensitive } = source ?? {};
    // Slug-shaped because the prefix is interpolated into the target the pointer
    // grammar has to admit; `my runner` would be unmatchable by the very
    // pointer it is supposed to be reachable through.
    if (typeof prefix !== "string" || !/^[a-z][a-z0-9-]*$/.test(prefix)) {
      throw new Error(
        `commands[].prefix must be a lowercase slug — got ${JSON.stringify(prefix)}`,
      );
    }
    if (seen.has(prefix)) {
      throw new Error(
        `commands[].prefix ${JSON.stringify(prefix)} is declared twice — one runner, one manifest`,
      );
    }
    seen.add(prefix);
    // Same containment rule the paths take: a manifest is read from the project
    // root, and `../` would read a file the project does not own.
    if (
      typeof manifest !== "string" ||
      manifest === "" ||
      path.isAbsolute(manifest) ||
      manifest.split(/[\\/]/).includes("..")
    ) {
      throw new Error(
        `commands[].manifest must be a relative path inside the project — got ${JSON.stringify(manifest)}`,
      );
    }
    // Exactly one, because two extractors would leave which one wins undefined
    // and none leaves the manifest unread while the prefix still looks declared.
    // An empty string is none: `json: ""` reads no key and falls through to the
    // pattern branch with nothing in it, and an empty pattern is zero-width, so
    // either way the runner indexed the bare command `<prefix>:` and a pointer
    // naming that resolved as proof.
    const declared = [json, pattern].filter(
      (each) => typeof each === "string" && each !== "",
    );
    if (declared.length !== 1) {
      throw new Error(
        `commands[] entry ${JSON.stringify(prefix)} needs exactly one of json or pattern`,
      );
    }
    if (pattern !== undefined) {
      // Compiled here so a bad regex names its runner. Deferred, it would throw
      // from inside a corpus read with nothing pointing at the config.
      new RegExp(pattern);
    }
    // Whether the runner resolves target names case-insensitively. Declared per
    // runner because it is a fact about the runner, not about pointers: mage
    // folds, so `mage:lintProbes` reaches `func LintProbes`, while `bun run`
    // does not, and folding there made `run:LOWER` resolve against a manifest
    // declaring `lower` even though that command exits "Script not found".
    if (
      caseInsensitive !== undefined &&
      typeof caseInsensitive !== "boolean"
    ) {
      throw new Error(
        `commands[] entry ${JSON.stringify(prefix)} caseInsensitive must be a boolean — got ${JSON.stringify(caseInsensitive)}`,
      );
    }
    return {
      prefix,
      manifest,
      json,
      pattern,
      caseInsensitive: caseInsensitive === true,
    };
  });
}

// Asks the grammar what it accepts: the class-only form is subtracted from a
// pointed match, and whatever the pointer admits as a target must be what its
// second group returns. Nothing here names a target convention.
function admittedTarget(pointer, value, testFiles = [], testFunctions = []) {
  const candidates = [
    // Derived from the project's own test-file conventions, so a pointer
    // restricted to whatever those index is recognised as valid.
    ...testFiles.flatMap((pattern) => {
      const sample = sampleOf(pattern);
      // Both spellings: a pattern naming an exact file (`^verify\.ts$`) admits
      // that name, one naming a suffix admits something before it.
      return [sample, `foo${sample}`];
    }),
    // Function extractors too: a project naming its proofs `proof_case` is
    // describing its target vocabulary just as much as its file suffixes are.
    // The CAPTURED name, not the surrounding syntax: `^func\s+(Test[A-Za-z0-9_]*)`
    // indexes `TestThing`, and sampling the whole pattern offered `funcTest`.
    ...testFunctions.map((entry) => sampleOf(capturedPartOf(entry.pattern))),
    "TestProof",
    "foo.test.ts",
    "foo.spec.ts",
    "server/sim/shot_test.go",
    "a",
    "a-b",
    "a_b",
    "a/b.c",
  ];
  return candidates.some((target) => {
    const match = new RegExp(pointer).exec(`${value}@${target}`);
    return match && match[1] === value && match[2] === target;
  });
}

// A crude sample of what a test-file pattern matches: escapes resolved, anchors
// and quantified classes dropped. Enough to ask the pointer whether it admits
// the convention this project actually indexes.
// The contents of the first capturing group, which is what an extractor indexes.
// `(?<name>` captures; `(?:`, `(?=`, `(?!`, `(?<=` and `(?<!` do not. The
// lookbehinds are the easy ones to miss, because they share their `(?<` prefix
// with a named capture: an extractor written as `(?<=fn )(proof_[a-z]+)` had
// its assertion sampled instead of the name it exists to find, so a pointer
// restricted to `proof_*` was rejected against a corpus that indexed it.
// Both classification sites read this rather than repeating the list, which is
// how they came to disagree in the first place.
function opensACapture(pattern, index) {
  return (
    pattern.startsWith("(", index) &&
    !pattern.startsWith("(?:", index) &&
    !pattern.startsWith("(?=", index) &&
    !pattern.startsWith("(?!", index) &&
    !pattern.startsWith("(?<=", index) &&
    !pattern.startsWith("(?<!", index)
  );
}

function capturedPartOf(pattern) {
  let depth = 0;
  let start = -1;
  // The depth the first capture opened at: a capture wrapped in a non-capturing
  // group closes while the wrapper is still open, and waiting for depth 0 swept
  // the wrapper's suffix into the sampled name.
  let capturedDepth = 0;
  for (let i = 0; i < pattern.length; i += 1) {
    const character = pattern[i];
    if (character === "\\") {
      i += 1;
      continue;
    }
    if (character === "(") {
      const capturing = opensACapture(pattern, i);
      depth += 1;
      if (capturing && start === -1) {
        capturedDepth = depth - 1;
        start =
          i +
          (pattern.startsWith("(?<", i) ? pattern.indexOf(">", i) - i + 1 : 1);
      }
      continue;
    }
    if (character === ")") {
      depth -= 1;
      if (start !== -1 && depth === capturedDepth) {
        return pattern.slice(start, i);
      }
    }
  }
  return pattern;
}

function sampleOf(pattern) {
  let sample = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const character = pattern[i];
    if (character === "\\") {
      const next = pattern[i + 1];
      i += 1;
      if (next === undefined || /[A-Za-z]/.test(next)) {
        sample += "a";
        continue;
      }
      sample += next;
      continue;
    }
    if ("^$".includes(character)) {
      continue;
    }
    if (character === "(") {
      // Take the group's first alternative rather than standing in for it, so
      // `\.verify\.(?:ts|tsx)$` samples as `.verify.ts`.
      const end = pattern.indexOf(")", i);
      const inner = pattern.slice(i + 1, end === -1 ? undefined : end);
      i = end === -1 ? pattern.length : end;
      sample += sampleOf(
        splitTop(inner.replace(/^\?(:|<[A-Za-z_][A-Za-z0-9_]*>)/, ""))[0],
      );
      continue;
    }
    if ("[{".includes(character)) {
      const closing = character === "[" ? "]" : "}";
      const end = pattern.indexOf(closing, i);
      i = end === -1 ? pattern.length : end;
      sample += character === "[" ? "a" : "";
      continue;
    }
    if ("*+?|.".includes(character)) {
      continue;
    }
    sample += character;
  }
  return sample;
}

export function resolveConfig(raw = {}) {
  const paths = merge(DEFAULT_CONFIG.paths, raw.paths);
  const axes = merge(DEFAULT_CONFIG.axes, raw.axes);
  const merged = merge(DEFAULT_CONFIG, raw);
  const evidence = merge(DEFAULT_CONFIG.axes.evidence, axes.evidence);
  const commands = commandSourcesOf(raw.commands ?? DEFAULT_CONFIG.commands);
  // The same check the classes get, one vocabulary over. A project that declares
  // a runner but keeps a pointer grammar with no `:` gets a config where every
  // command pointer fails to resolve and nothing says why — the failure would
  // read as "this ticket names a command that does not exist" on every ticket
  // that adopted the feature. Checked per prefix, because a grammar can admit
  // one runner's spelling and not another's.
  for (const { prefix } of commands) {
    const target = `${prefix}:name`;
    const match = new RegExp(evidence.pointer).exec(
      `${evidence.classes[0]}@${target}`,
    );
    if (!match || match[2] !== target) {
      throw new Error(
        `commands declares ${JSON.stringify(prefix)} but axes.evidence.pointer ${JSON.stringify(evidence.pointer)} admits no target of the form ${JSON.stringify(target)} — widen the target character class to include ":"`,
      );
    }
  }
  // A class the pointer grammar cannot express is a class no ticket can carry:
  // `integration-test` would be configured, then rejected by the enumeration.
  for (const value of evidence.classes) {
    const match = new RegExp(evidence.pointer).exec(value);
    // Capture 1 is the class and capture 2 the target: a pattern that matches
    // but captures nothing resolves every class to undefined, so the whole axis
    // silently stops working.
    if (match && match[1] !== value) {
      throw new Error(
        `axes.evidence.pointer must capture the class as its first group — ${JSON.stringify(evidence.pointer)} returns ${JSON.stringify(match[1])} for ${JSON.stringify(value)}`,
      );
    }
    // And the target: a grammar that admits `class@target` without capturing the
    // target lets a pointer to a nonexistent test pass every check, because
    // evidencePointers drops it before the resolver ever sees it.
    // Structural, not by example: the contract is that the grammar has two
    // capture groups — the class and the target — and every earlier attempt to
    // check it with a sample target smuggled in a vocabulary the project is
    // entitled to choose (test names, .test.ts, .spec.ts, anything its
    // tests.files patterns index).
    const groups = new RegExp(`${evidence.pointer}|`).exec("").length - 1;
    if (groups < 2) {
      throw new Error(
        `axes.evidence.pointer must capture the class and the target — ${JSON.stringify(evidence.pointer)} has ${groups} capture group${groups === 1 ? "" : "s"}`,
      );
    }
    // Two groups is not the same as the SECOND one holding the target. The
    // vocabulary is still the project's: any target the grammar itself admits
    // counts, discovered by asking the grammar rather than by naming shapes.
    const admits = admittedTarget(
      evidence.pointer,
      value,
      merge(DEFAULT_CONFIG.tests, raw.tests).files,
      merge(DEFAULT_CONFIG.tests, raw.tests).functions,
    );
    if (!admits) {
      throw new Error(
        `axes.evidence.pointer admits no pointed value whose second capture is the target — ${JSON.stringify(evidence.pointer)}`,
      );
    }
    if (!match) {
      throw new Error(
        `axes.evidence class ${JSON.stringify(value)} does not match the pointer pattern ${evidence.pointer} — no ticket could carry it`,
      );
    }
  }
  return {
    ...merged,
    idPrefixes: idPrefixesOf(merge(DEFAULT_CONFIG.idPrefixes, raw.idPrefixes)),
    ticketIdPrefix: ticketPrefixOf(merged.ticketIdPrefix),
    adrIdPattern: adrPatternOf(
      merged.adrIdPattern,
      merge(DEFAULT_CONFIG.idPrefixes, raw.idPrefixes).adr,
    ),
    paths: {
      ...paths,
      index: paths.index ?? `${paths.docs}/traceability.md`,
    },
    layout: merge(DEFAULT_CONFIG.layout, raw.layout),
    requiredHeadings: merge(
      DEFAULT_CONFIG.requiredHeadings,
      raw.requiredHeadings,
    ),
    axes: {
      release: releaseOf(merge(DEFAULT_CONFIG.axes.release, axes.release)),
      evidence,
      kind: merge(DEFAULT_CONFIG.axes.kind, axes.kind),
      maturity: merge(DEFAULT_CONFIG.axes.maturity, axes.maturity),
      horizon: horizonOf(merge(DEFAULT_CONFIG.axes.horizon, axes.horizon)),
    },
    tests: merge(DEFAULT_CONFIG.tests, raw.tests),
    // Replaced wholesale rather than merged: a list of runners is a vocabulary,
    // and merging would leave a project unable to drop one the default declares.
    commands,
    index: {
      ...merge(DEFAULT_CONFIG.index, raw.index),
      notes: merge(DEFAULT_CONFIG.index.notes, raw.index?.notes),
    },
  };
}

// Absent config is not an error: the defaults describe a project that has not
// declared its areas or verticals yet, and the gate says exactly that.
export function loadConfig(root) {
  const file = path.join(root, CONFIG_FILE);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
}

// Reading is the question every caller here actually has, so reading is what
// gets asked. `existsSync` answers "is there something at this path", and a
// stat only adds "and it is a regular file" — neither says this process can
// open it. A directory throws EISDIR and a mode-000 file throws EACCES, and
// either escaping into the corpus build takes the gate down before any rule can
// name the config line responsible.
function readIfPossible(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

// Colons round-trip single-quoted through ticket CLIs ('area:simulation'),
// so every scalar is stripped before it is matched.
function stripYamlScalar(value) {
  const quoted = String(value).match(/^(['"])([\s\S]*)\1$/);
  return quoted ? quoted[2] : String(value).trim();
}

// Split on commas that are not inside a quoted scalar. A naive split cuts
// `['a note, with a comma']` in half, which turns one entry into two and both
// into nonsense — and free-text list entries are exactly where a comma lives.
function splitFlowItems(inner) {
  const items = [];
  let current = "";
  let quote = null;
  for (const character of inner) {
    if (quote) {
      current += character;
      if (character === quote) {
        quote = null;
      }
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      current += character;
      continue;
    }
    if (character === ",") {
      items.push(current);
      current = "";
      continue;
    }
    current += character;
  }
  items.push(current);
  return items;
}

function parseInlineList(value) {
  const inner = value.slice(1, -1).trim();
  if (inner === "") {
    return [];
  }
  return splitFlowItems(inner).map((item) => stripYamlScalar(item.trim()));
}

export function parseFrontmatter(text) {
  const metadata = {};
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const pair = lines[i].match(/^([A-Za-z_][A-Za-z0-9_]*):[ \t]*(.*)$/);
    if (!pair) {
      continue;
    }

    const [, key, rawValue] = pair;
    const value = rawValue.trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      metadata[key] = parseInlineList(value);
      continue;
    }
    // The CLI folds any long scalar as `key: >-` with the value indented beneath,
    // the same way it folds long list entries. Without this, 20 tickets reported
    // their title as the literal ">-" — visible the moment the changelog printed them.
    if (/^[>|][-+]?$/.test(value)) {
      const folded = [];
      while (i + 1 < lines.length && /^[ \t]{2,}\S/.test(lines[i + 1])) {
        folded.push(lines[i + 1].trim());
        i += 1;
      }
      metadata[key] = folded.join(" ");
      continue;
    }
    if (value === "") {
      const values = [];
      while (i + 1 < lines.length) {
        const item = lines[i + 1].match(/^[ \t]*-[ \t]+(.+)$/);
        if (!item) {
          break;
        }
        i += 1;
        // The CLI wraps long list entries as `- >-` with the value indented beneath.
        if (/^[>|][-+]?$/.test(item[1].trim())) {
          const folded = [];
          while (i + 1 < lines.length && /^[ \t]{3,}\S/.test(lines[i + 1])) {
            folded.push(lines[i + 1].trim());
            i += 1;
          }
          values.push(folded.join(" "));
          continue;
        }
        values.push(stripYamlScalar(item[1].trim()));
      }
      metadata[key] = values;
      continue;
    }
    metadata[key] = stripYamlScalar(value);
  }
  return metadata;
}

function ticketFrontmatterFaults(text) {
  const faults = [];
  const keys = new Set();
  const lines = text.split(/\r?\n/);

  for (const [index, line] of lines.entries()) {
    if (/^[ \t]*(?:<<<<<<<|=======|>>>>>>>)(?:\s|$)/.test(line)) {
      faults.push({ line: index + 1, message: "unresolved conflict marker" });
      continue;
    }

    const pair = line.match(/^([A-Za-z_][A-Za-z0-9_]*):/);
    if (pair && keys.has(pair[1])) {
      faults.push({ line: index + 1, message: `duplicate key ${pair[1]}` });
      continue;
    }
    if (pair) {
      keys.add(pair[1]);
    }
  }

  return faults;
}

function splitFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  return match
    ? {
        frontmatter: parseFrontmatter(match[1]),
        rawFrontmatter: match[1],
        body: raw.slice(match[0].length),
      }
    : null;
}

function asScalar(value) {
  if (value === undefined || Array.isArray(value)) {
    return undefined;
  }
  return String(value);
}

function toArray(value) {
  if (value === undefined) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

// The model is an explicit shape, not "whatever frontmatter happened to carry".
// A rule that reads a field the parser does not name is a rule reading raw YAML.
export function parseTicketFile(raw, filePath = "") {
  const split = splitFrontmatter(raw);
  const frontmatter = split ? split.frontmatter : {};

  return {
    filePath,
    raw,
    body: split ? split.body : raw,
    id: frontmatter.id ? String(frontmatter.id).toUpperCase() : undefined,
    title: asScalar(frontmatter.title),
    status: asScalar(frontmatter.status),
    milestone: asScalar(frontmatter.milestone),
    parent: frontmatter.parent_task_id
      ? String(frontmatter.parent_task_id).toUpperCase()
      : undefined,
    labels: toArray(frontmatter.labels),
    dependencies: toArray(frontmatter.dependencies).map((id) =>
      String(id).toUpperCase(),
    ),
    documentation: toArray(frontmatter.documentation),
    frontmatterFaults: split
      ? ticketFrontmatterFaults(split.rawFrontmatter)
      : [],
  };
}

export function axis(ticket, name) {
  const prefix = `${name}:`;
  return ticket.labels
    .filter((label) => label.startsWith(prefix))
    .map((label) => label.slice(prefix.length));
}

// The verification map is a sidecar, not a document: it carries no frontmatter,
// no id, and no headings, so it is read by its own parser rather than through
// `parseDocFile`. `parseFrontmatter` cannot reach it at all — its key expression
// is anchored at column zero and its charset excludes the `-` in `AC-001`, so
// every acceptance entry would parse as an empty list.
//
// Strict by shape on purpose. A best-effort parse of a file nobody validates is
// how four files came to invent four different vocabularies; here the schema and
// the thing that enforces it are the same code, and an unknown key is a fault
// rather than a silent drop.
const VERIFY_SCALARS = new Set(["feature", "owner_task"]);
const VERIFY_LISTS = new Set(["consumers", "validation_commands", "notes"]);
const VERIFY_AC_LISTS = new Set(["tasks", "contract", "proof", "notes"]);
const AC_ID = /^AC-\d{3}$/;

// A comment runs from an unquoted `#` that follows whitespace to end of line —
// YAML's own rule, and the reason it is not simply `#`: a contract reference is
// `spec.md#anchor`, where the `#` is part of the value. Without this, a trailing
// comment lands inside the scalar and surfaces as a violation blaming the value
// rather than the comment.
// Walked rather than pattern-matched, because quoted regions can appear anywhere
// in the value, not only at its start. Protecting only a value that *opens* with
// a quote truncated the documented flow form `notes: ["free # text"]` at the
// hash — free text worked in a block list and failed in a flow one — and
// protecting nothing put a trailing comment inside the scalar, so the
// feature-matches-directory rule blamed the slug for it.
//
// An unterminated quote runs to end of line and is returned whole; the scalar
// rules are what report that.
// Returns the value with any comment removed, and whether a quote was left open.
// The open quote is reported rather than tolerated: a value running to end of
// line with a dangling `"` is malformed, and letting it through stored the stray
// quote inside the scalar while the file parsed clean.
function scanScalar(value) {
  let quote = null;
  for (let i = 0; i < value.length; i += 1) {
    const character = value[i];
    if (quote) {
      if (character === quote) {
        quote = null;
      }
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      continue;
    }
    // YAML's own rule: a comment opens at a `#` that begins the value or follows
    // whitespace. Anywhere else it is content — `spec.md#anchor` is one value.
    if (character === "#" && (i === 0 || /\s/.test(value[i - 1]))) {
      return { text: value.slice(0, i).trimEnd(), unterminated: false };
    }
  }
  return { text: value.trimEnd(), unterminated: quote !== null };
}

// A flow sequence: `[a, b]`. ADR-0027 writes the whole schema this way, so a
// parser that reads only block lists rejects the shape its own decision record
// documents.
const FLOW_LIST = /^\[[\s\S]*\]$/;

export function parseVerifyFile(raw, filePath = "") {
  const faults = [];
  const fault = (line, message) =>
    faults.push({ line: line + 1, message, filePath });
  const doc = {
    filePath,
    feature: undefined,
    owner_task: undefined,
    acceptance: new Map(),
    consumers: [],
    validation_commands: [],
    notes: [],
    faults,
  };

  const lines = raw.split(/\r?\n/);
  // Where a list's items are collected to, and the indent they must exceed.
  // A rejected key still opens a sink — a discarded one — so its items are
  // swallowed rather than each reporting again. Without that, one unknown key
  // reports once for itself and once per entry beneath it, and a fault count
  // stops being a count of problems.
  let sink = null;
  let sinkIndent = -1;
  let currentAc = null;
  const discard = [];
  // A rejected key swallows everything nested under it, keys as well as items.
  // `happy_paths` carrying a map of three modes is one unknown key, not four
  // problems, and reporting it four times would train people to skim the list.
  let suppressBelow = null;
  // An AC id is only an AC id under `acceptance:`. Without this the indent-2
  // branch registers criteria from anywhere in the file, so a map whose
  // `acceptance:` line was lost in a merge still parses clean and still maps.
  let inAcceptance = false;
  // Top-level keys are declared once. A duplicate AC id is already reported, and
  // a silently-overwritten `owner_task` is the same defect one level up — the
  // file parses clean while whichever line happens to be last decides ownership.
  const declaredTop = new Set();
  // The same, one level down, reset with each AC.
  let declaredAc = new Set();

  // A flow sequence's entries, held to the rule its block form already carries:
  // a dash with nothing after it is a placeholder, and admitting it puts a blank
  // where a name belongs.
  function flowItems(line, value) {
    const entries = parseInlineList(value);
    if (entries.some((entry) => entry === "")) {
      fault(line, "list item is empty");
      return [];
    }
    return entries;
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim() === "" || line.trim().startsWith("#")) {
      continue;
    }

    const item = line.match(/^([ \t]*)-[ \t]+(.+?)[ \t]*$/);
    if (item) {
      if (!sink || item[1].length <= sinkIndent) {
        fault(i, `list item "${item[2]}" belongs to no key`);
        continue;
      }
      const scanned = scanScalar(item[2]);
      if (scanned.unterminated) {
        fault(i, `list item "${item[2]}" has an unterminated quote`);
        continue;
      }
      const entry = stripYamlScalar(scanned.text);
      // A dash carrying nothing but a comment is a placeholder, not a value.
      // Admitting it puts an empty string in the list, and a rule downstream
      // then reports `proof  names no test file` — a violation with a blank
      // where the name should be, which reads as a bug in the gate.
      if (entry === "") {
        fault(i, "list item is empty");
        continue;
      }
      sink.push(entry);
      continue;
    }

    const pair = line.match(/^([ \t]*)([A-Za-z_][A-Za-z0-9_-]*):[ \t]*(.*)$/);
    if (!pair) {
      fault(i, `line is neither a key nor a list item: ${line.trim()}`);
      continue;
    }
    const [, indentText, key, rawValue] = pair;
    const indent = indentText.length;
    const scannedValue = scanScalar(rawValue);
    if (scannedValue.unterminated) {
      fault(i, `${key} has an unterminated quote`);
      continue;
    }
    const value = scannedValue.text.trim();
    // The threshold stays where the rejected key set it. Raising it to the
    // current line would lift suppression one sibling later: the first nested
    // key would be swallowed and the second would report.
    if (suppressBelow !== null && indent > suppressBelow) {
      sink = discard;
      sinkIndent = indent;
      continue;
    }
    suppressBelow = null;
    sink = null;
    sinkIndent = -1;

    if (indent === 0) {
      currentAc = null;
      // Set before the unknown-key branch so a misspelled `acceptence:` closes
      // the map rather than leaving the previous one open beneath it.
      inAcceptance = key === "acceptance";
      if (
        (VERIFY_SCALARS.has(key) ||
          VERIFY_LISTS.has(key) ||
          key === "acceptance") &&
        declaredTop.has(key)
      ) {
        fault(i, `${key} is declared twice`);
      }
      declaredTop.add(key);
      if (VERIFY_SCALARS.has(key)) {
        // Checked after unquoting, not before: `feature: ""` is a non-empty raw
        // value that unquotes to nothing, and because the key counts as declared
        // the required-field sweep below skipped it too — so a map naming no
        // feature and no owner reported no faults at all.
        const scalar = stripYamlScalar(value);
        if (scalar === "") {
          fault(i, `${key} needs a value`);
          continue;
        }
        doc[key] = scalar;
        continue;
      }
      if (VERIFY_LISTS.has(key)) {
        if (FLOW_LIST.test(value)) {
          doc[key].push(...flowItems(i, value));
          continue;
        }
        if (value !== "") {
          fault(i, `${key} is a list, not a scalar`);
          continue;
        }
        sink = doc[key];
        sinkIndent = indent;
        continue;
      }
      if (key === "acceptance") {
        if (value !== "") {
          fault(i, "acceptance is a map of AC ids, not a scalar");
        }
        continue;
      }
      fault(i, `unknown top-level key ${key}`);
      sink = discard;
      sinkIndent = indent;
      suppressBelow = indent;
      continue;
    }

    if (indent === 2) {
      // An AC id is only an AC id inside the map that declares them. Checked
      // before the shape, because a well-formed id in the wrong place is the
      // more misleading of the two — it would otherwise register silently.
      if (!inAcceptance) {
        fault(i, `${key} sits outside acceptance`);
        currentAc = null;
        sink = discard;
        sinkIndent = indent;
        suppressBelow = indent;
        continue;
      }
      // Two spaces is the acceptance map's own level, so anything here that is
      // not an AC id is a key in the wrong place rather than a new vocabulary.
      if (!AC_ID.test(key)) {
        fault(i, `${key} is not an AC id of the form AC-001`);
        currentAc = null;
        sink = discard;
        sinkIndent = indent;
        suppressBelow = indent;
        continue;
      }
      // An AC id carries a map, so anything on the same line is a value the
      // schema has no place for. Ignoring it registered an empty criterion and
      // reported nothing — `AC-001: skipped` read as a criterion mapping
      // nothing at all, which a closed schema must not accept.
      if (value !== "") {
        fault(
          i,
          `${key} is a map of tasks, contract, proof and notes, not a scalar`,
        );
        currentAc = null;
        sink = discard;
        sinkIndent = indent;
        suppressBelow = indent;
        continue;
      }
      if (doc.acceptance.has(key)) {
        fault(i, `${key} is declared twice`);
      }
      currentAc = { tasks: [], contract: [], proof: [], notes: [] };
      declaredAc = new Set();
      doc.acceptance.set(key, currentAc);
      continue;
    }

    if (indent === 4) {
      if (!currentAc) {
        fault(i, `${key} sits under no AC id`);
        sink = discard;
        sinkIndent = indent;
        suppressBelow = indent;
        continue;
      }
      if (!VERIFY_AC_LISTS.has(key)) {
        fault(
          i,
          `unknown key ${key} under an AC — the map carries tasks, contract, proof and notes`,
        );
        sink = discard;
        sinkIndent = indent;
        suppressBelow = indent;
        continue;
      }
      // The third level of the same rule. A duplicate top-level key and a
      // duplicate AC id are both faults; two `tasks:` blocks under one AC used
      // to concatenate, so a closed schema was closed at two levels out of
      // three. Discarded rather than merged: a file naming one owner twice must
      // not read as though it named two.
      if (declaredAc.has(key)) {
        fault(i, `${key} is declared twice`);
        sink = discard;
        sinkIndent = indent;
        continue;
      }
      declaredAc.add(key);
      if (FLOW_LIST.test(value)) {
        currentAc[key].push(...flowItems(i, value));
        continue;
      }
      if (value !== "") {
        fault(i, `${key} is a list, not a scalar`);
        continue;
      }
      sink = currentAc[key];
      sinkIndent = indent;
      continue;
    }

    fault(i, `key ${key} is indented ${indent} spaces, which is no level`);
    sink = discard;
    sinkIndent = indent;
    suppressBelow = indent;
  }

  // Reported here rather than by a rule, because the schema and the parser are
  // the same thing. `feature` was enforced only incidentally — by the rule that
  // compares it to the directory — and `owner_task` was declared required by
  // both the ADR and the standard and enforced by nothing at all, which is the
  // schema-versus-gate divergence this whole file exists to remove.
  // Line 0: the fault is the absence, which has no line of its own. A key that
  // was present but empty is skipped — `needs a value` already named it, and
  // two faults for one defect is the noise the discard sink exists to prevent.
  for (const key of VERIFY_SCALARS) {
    if (doc[key] === undefined && !declaredTop.has(key)) {
      faults.push({ line: 0, message: `${key} is required`, filePath });
    }
  }

  return doc;
}

function listVerify(dir, name) {
  const found = [];
  if (!fs.existsSync(dir)) {
    return found;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...listVerify(full, name));
    } else if (entry.isFile() && entry.name === name) {
      found.push(full);
    }
  }
  return found.sort();
}

function listMarkdown(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...listMarkdown(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      found.push(full);
    }
  }
  return found.sort();
}

// The anchor rule a `path#anchor` reference is written against: lowercase,
// punctuation dropped, spaces to hyphens. Read from the file rather than from a
// parsed doc, because a contract reference may name any markdown in the corpus,
// including one the gate does not index as a document.
const anchorCache = new Map();
function anchors(file) {
  if (!anchorCache.has(file)) {
    anchorCache.set(
      file,
      new Set(
        (fs.readFileSync(file, "utf8").match(/^#{1,6} +(.+?)[ \t]*$/gm) ?? []).map(
          (heading) =>
            heading
              .replace(/^#+ +/, "")
              .toLowerCase()
              .replace(/[^a-z0-9 -]/g, "")
              .trim()
              .replace(/ +/g, "-"),
        ),
      ),
    );
  }
  return anchorCache.get(file);
}

function headings(doc) {
  return new Set(
    (doc.body.match(/^##[ \t]+(.+?)[ \t]*$/gm) || []).map((line) =>
      line.replace(/^##[ \t]+/, ""),
    ),
  );
}

function slugOf(doc) {
  const parts = doc.filePath.split(/[\\/]/);
  const fileName = parts[parts.length - 1];
  // A spec is named by its folder (specs/<slug>/spec.md), everything else by its file.
  return fileName === "spec.md" || fileName === "README.md"
    ? parts[parts.length - 2]
    : fileName.replace(/\.md$/, "");
}

function acceptanceCriteria(ticket) {
  const block = ticket.raw.match(/<!-- AC:BEGIN -->([\s\S]*?)<!-- AC:END -->/);
  return block ? block[1] : "";
}

// A bucket line names a cutline in prose; the labels name it in frontmatter.
// Both anchors are deliberate. The body, because frontmatter is not prose. The
// named line, because ticket prose cites `release:` constantly — dependencies,
// E2E relationships, evidence expectations — and a whole-file scan reports
// every one of them as the ticket's own cutline.
const MVP_BUCKET = /^[ \t]*[*-][ \t]+MVP bucket:[ \t]*(.+)$/gim;
const PROSE_RELEASE = /`release:(v[^`]+)`/g;

// One entry per bucket line that names at least one release. A line naming none
// is a bucket name rather than a cutline, and makes no claim to compare.
function releaseProseClaims(ticket) {
  const claims = [];
  for (const line of ticket.body.matchAll(MVP_BUCKET)) {
    const releases = [...line[1].matchAll(PROSE_RELEASE)].map(
      (match) => match[1],
    );
    if (releases.length > 0) {
      claims.push(releases);
    }
  }
  return claims;
}

function acCount(ticket) {
  const block = ticket.raw.match(/<!-- AC:BEGIN -->([\s\S]*?)<!-- AC:END -->/);
  return block ? (block[1].match(/^[ \t]*-[ \t]+\[[ x]\]/gim) || []).length : 0;
}

function byId(a, b) {
  return String(a.id).localeCompare(String(b.id));
}

function docsOfKind(corpus, kind) {
  return [...corpus.docs.values()]
    .filter((doc) => doc.kind === kind)
    .sort(byId);
}

// An axis is either a closed vocabulary (a Set) or a shape (a predicate).
// Membership axes name every legal value; shape axes cannot, which is the whole
// point of validating `release` by pattern.
function permits(allowed, value) {
  return typeof allowed === "function" ? allowed(value) : allowed.has(value);
}

// Stops at the next `##` or at the true end of the document. An earlier form
// ended its lookahead with a literal `Z`, which happened to work only for
// sections that had a heading after them — a section at the end of the file
// silently read as empty.
function section(doc, name) {
  const match = doc.body.match(
    new RegExp(
      `^##[ \\t]+${name}[ \\t]*$([\\s\\S]*?)(?=^##[ \\t]|$(?![\\s\\S]))`,
      "m",
    ),
  );
  return match ? match[1].trim() : "";
}

function adrStatusDeclarations(body) {
  const declarations = [];
  let pending = false;
  let fence = null;
  for (const line of body.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (
        marker &&
        marker[1][0] === fence[0] &&
        marker[1].length >= fence.length &&
        !marker[2].trim()
      ) {
        fence = null;
      }
      continue;
    }
    if (marker && (marker[1][0] !== "`" || !marker[2].includes("`"))) {
      fence = marker[1];
      continue;
    }
    if (/^ {0,3}#{1,6}[ \t]+/.test(line)) {
      pending = /^ {0,3}##[ \t]+Status(?:[ \t]+#+)?[ \t]*$/.test(line);
      if (pending) declarations.push(null);
    } else if (pending && line.trim()) {
      declarations[declarations.length - 1] = line.trim().split(/\s+/)[0];
      pending = false;
    }
  }
  return declarations;
}

function row(cells) {
  return `| ${cells.join(" | ")} |`;
}

function table(headers, rows) {
  if (rows.length === 0) {
    return "_None._\n";
  }
  return (
    [row(headers), row(headers.map(() => "---")), ...rows.map(row)].join("\n") +
    "\n"
  );
}

function list(ids) {
  return ids.length === 0
    ? "_None._\n"
    : ids.map((id) => `- \`${id}\``).join("\n") + "\n";
}

// A note the project supplied renders as its own paragraph; a note it did not
// renders as nothing at all, rather than as a blank line nobody can explain.
function note(text) {
  return text ? `${text}\n\n` : "";
}

function fromSegments(value) {
  return path.join(...value.split("/"));
}

// Everything below closes over one resolved config. Two projects can hold two
// architectures in one process without either reaching for module state.
export function createArchitecture(raw = {}) {
  const config = resolveConfig(raw);
  const TASKS_DIR = fromSegments(config.paths.tasks);
  const DOCS_DIR = fromSegments(config.paths.docs);
  const INDEX_PATH = fromSegments(config.paths.index);
  const GRAPH_PATH = fromSegments(config.paths.graph);
  const ADR_ID_RE = new RegExp(config.adrIdPattern);
  const ID_PREFIX = config.idPrefixes;
  const REQUIRED_HEADINGS = config.requiredHeadings;
  const AREALESS_KINDS = new Set(config.arealessKinds);
  const SLICELESS_KINDS = new Set(config.slicelessKinds);
  const VERTICALS = new Set(config.verticals);
  const INTERNAL_VERTICALS = new Set(config.internalVerticals);
  const RELEASE_SHAPE = new RegExp(config.axes.release.shape);
  const EVIDENCE_CLASSES = new Set(config.axes.evidence.classes);
  const EVIDENCE_POINTER = new RegExp(config.axes.evidence.pointer);
  const HORIZON_STARTABLE = config.axes.horizon.startable;
  const HORIZON_QUEUED = config.axes.horizon.queued;
  const HORIZON_BEYOND = config.axes.horizon.beyond;
  const RELEASE_BEING_CUT = config.axes.release.beingCut;
  const RELEASE_CUT_NEXT = config.axes.release.cutNext;
  const SLICE_PREFIX = ID_PREFIX.slice;
  const ADR_STATUSES = config.adr.statuses;
  const ADR_OPEN = config.adr.open;

  // Insertion order is the rule-report order, so it is written out rather than
  // derived from an object literal somebody may reorder by accident.
  const ENUMERATED = {
    release: (value) => RELEASE_SHAPE.test(value),
    evidence: (value) => {
      const pointer = EVIDENCE_POINTER.exec(value);
      // The WHOLE value: an unanchored grammar would find `correctness` inside
      // `evilcorrectness` and enumerate a class the project never declared.
      return (
        pointer !== null &&
        pointer[0] === value &&
        EVIDENCE_CLASSES.has(pointer[1])
      );
    },
    kind: new Set(config.axes.kind.values),
    maturity: new Set(config.axes.maturity.values),
    horizon: new Set(config.axes.horizon.values),
    // Closed, unlike `release:`, and deliberately so: an open vocabulary here
    // would grow one vertical per feature and mean nothing within a year.
    vertical: VERTICALS,
  };

  // Scoped to durable statements: doc bodies and ticket acceptance criteria. A
  // ticket's working prose is deliberately out of scope, because a ticket that
  // accurately records a retired label is true history and a rule that fails
  // true history is a bad rule. ADRs are exempt for the same reason.
  const PROSE_AXIS = new RegExp(
    `\`(area|${Object.keys(ENUMERATED).join("|")}):([^\`\\s]+)\``,
    "g",
  );

  // Configured prefixes are literals, not patterns: a prefix carrying a regex
  // metacharacter would otherwise match something else entirely, and the ids it
  // was supposed to find would read as missing citations.
  const literal = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // `\b` is a boundary between a word and a non-word character, so prepending it
  // to a prefix that starts with punctuation can never match after whitespace.
  // `\b` only works when the prefix starts with a word character. For one that
  // starts with punctuation the boundary has to be stated explicitly, or
  // `X+STORY-x` would yield the id `+STORY-x` out of the middle of a typo.
  const bounded = (prefix) =>
    `${/^\w/.test(prefix) ? "\\b" : "(?<![A-Za-z0-9_])"}${literal(prefix)}`;
  const TICKET_ID = new RegExp(
    `${bounded(config.ticketIdPrefix)}-\\d+(?:\\.\\d+)*\\b`,
    "g",
  );
  const SLICE_ID = new RegExp(`${bounded(SLICE_PREFIX)}[a-z0-9-]+\\b`, "g");
  const JOURNEY_ID = new RegExp(
    `${bounded(ID_PREFIX.journey)}[a-z0-9-]+\\b`,
    "g",
  );

  // A proof is something you can go and look at: a link, a ticket, a doc id, or
  // a backticked path/identifier. "To be decided" is not evidence. A backticked
  // token counts only when it carries a path separator, an underscore, or a
  // Test-shaped name, which is what distinguishes an artifact from emphasis.
  const CITATION_RE = new RegExp(
    [
      /\[[^\]]+\]\([^)]+\)/.source, // markdown link
      `${bounded(config.ticketIdPrefix)}-\\d`, // owning ticket
      `(?:${Object.values(ID_PREFIX).map(bounded).join("|")})`, // doc id
      /`[^`]*[/_][^`]*`/.source, // backticked path or snake_case identifier
      /`Test[A-Za-z0-9_]+`/.source, // backticked Go test name
    ].join("|"),
  );

  const TEST_FILE_RES = config.tests.files.map((source) => new RegExp(source));
  const TEST_FUNC_RES = config.tests.functions.map((entry) => ({
    files: new RegExp(entry.files),
    pattern: entry.pattern,
  }));
  const UNWALKED = new Set(config.tests.unwalked);

  function parseDocFile(raw, filePath = "") {
    const split = splitFrontmatter(raw);
    const frontmatter = split ? split.frontmatter : {};
    const isAdr = filePath.split(/[\\/]/).includes(config.layout.adrs);
    const adrId = path.basename(filePath).match(ADR_ID_RE);

    return {
      filePath,
      body: split ? split.body : raw,
      // ADR bodies may carry no frontmatter; the filename is the id.
      // `adrId[1] ?? adrId[0]`: a configured pattern without a capture group is
      // a normal matching expression, and the whole match is the id.
      id:
        asScalar(frontmatter.id) ??
        (isAdr && adrId ? (adrId[1] ?? adrId[0]) : undefined),
      kind: asScalar(frontmatter.kind) ?? (isAdr ? "adr" : undefined),
      area: asScalar(frontmatter.area),
      status: asScalar(frontmatter.status),
      release: asScalar(frontmatter.release),
      sliceOf: asScalar(frontmatter.slice_of),
      source: asScalar(frontmatter.source),
      // An open decision names the ticket that will settle it. On the ADR
      // rather than the ticket, because plenty of tickets cite an ADR they
      // merely consume and nothing distinguishes those from the one that
      // resolves it — the decision knows which is which; a citation does not.
      resolver: asScalar(frontmatter.resolver),
      related: toArray(frontmatter.related),
      // A slice names the journey it satisfies and the vertical it serves; a
      // journey names its vertical. The reverse direction lives in the parent's
      // body and is checked against these, so neither can drift alone.
      vertical: asScalar(frontmatter.vertical),
      journey: asScalar(frontmatter.journey),
      // A journey's Signals section made executable. Optional, because a journey
      // with none is a real state the derivation reports rather than a defect.
      signal_test: asScalar(frontmatter.signal_test),
    };
  }

  function readCorpus(repoRoot) {
    const tickets = new Map();
    const ticketsWithoutId = [];
    for (const file of listMarkdown(path.join(repoRoot, TASKS_DIR))) {
      const relative = path.relative(repoRoot, file);
      // The generated index is output, not input, wherever it is configured to
      // sit — including under the ticket root, where it was being read as a
      // ticket and failing every ticket rule.
      if (relative === INDEX_PATH) {
        continue;
      }
      const ticket = parseTicketFile(fs.readFileSync(file, "utf8"), relative);
      if (ticket.id) {
        tickets.set(ticket.id, ticket);
      } else {
        ticketsWithoutId.push(ticket.filePath);
      }
    }

    const docs = new Map();
    const docsWithoutId = [];
    const duplicateIds = [];
    for (const file of listMarkdown(path.join(repoRoot, DOCS_DIR))) {
      const relative = path.relative(repoRoot, file);
      // The generated index is output, not input. Indexing it would make the first
      // run after any corpus change disagree with the second.
      if (relative === INDEX_PATH) {
        continue;
      }
      const doc = parseDocFile(fs.readFileSync(file, "utf8"), relative);
      if (!doc.id) {
        docsWithoutId.push(doc.filePath);
      } else if (docs.has(doc.id)) {
        // A Map would swallow the second one; the gate has to see it.
        duplicateIds.push({ id: doc.id, filePath: doc.filePath });
      } else {
        docs.set(doc.id, doc);
      }
    }

    // Keyed by the directory the map sits in, which is the feature slug — the
    // same value `slugOf` derives for the `spec.md` beside it, so the two halves
    // of a feature match without either having to name the other.
    //
    // Scoped to `<specs>/<slug>/<verify>`, the layout ADR-0027 declares. Taking
    // every file of that name anywhere under the docs root made `layout.specs`
    // decorative — a project could rename its specs directory and change
    // nothing — and indexed an unrelated `verify.yml` elsewhere in the tree as
    // a feature map.
    const specs = new Map();
    for (const file of listVerify(
      path.join(repoRoot, DOCS_DIR),
      config.layout.verify,
    )) {
      // The whole configured layout, not just the nearest ancestor. Checking
      // only the immediate `specs` parent accepted any directory that happened
      // to be named like it — `<docs>/archive/specs/example/verify.yml` entered
      // the corpus as a feature map — and left `layout.areas` as unused as
      // `layout.specs` had been.
      const parts = path
        .relative(path.join(repoRoot, DOCS_DIR), file)
        .split(path.sep);
      if (
        parts.length !== 5 ||
        parts[0] !== config.layout.areas ||
        parts[2] !== config.layout.specs
      ) {
        continue;
      }
      const relative = path.relative(repoRoot, file);
      specs.set(
        parts[3],
        parseVerifyFile(fs.readFileSync(file, "utf8"), relative),
      );
    }

    return {
      tickets,
      docs,
      specs,
      ticketsWithoutId,
      docsWithoutId,
      duplicateIds,
      repoRoot,
    };
  }

  // An area must clear both bars: it is in the configured vocabulary, and some
  // charter declares it. Charters alone make a typo self-declaring — `area: aip`
  // in a project configured for `api` invents `aip` and every ticket repeating
  // the typo passes. Configuration alone drops the charter requirement, so
  // `area:api` would validate against a charter nobody wrote and the index would
  // render no row for it. A project that has declared no vocabulary yet still
  // falls back to what the charters say.
  function declaredAreas(corpus) {
    // `undefined` filtered out: a charter with no `area` would otherwise declare
    // absence itself, so the malformed charter passed its own rule and the index
    // rendered a row called `undefined`.
    const chartered = new Set(
      docsOfKind(corpus, "charter")
        .map((doc) => doc.area)
        .filter(Boolean),
    );
    if (config.areas.length === 0) {
      return chartered;
    }
    return new Set(config.areas.filter((area) => chartered.has(area)));
  }

  const AREA_REQUIREMENT =
    config.areas.length === 0
      ? "is not declared by any charter"
      : "is not both in the configured vocabulary and declared by a charter";

  function proseAxisFaults(text, areas) {
    const faults = [];
    for (const [, name, value] of text.matchAll(PROSE_AXIS)) {
      // Prose may name an axis without picking a value on it: `release:*` is the
      // label family, `evidence:<class>` is the form a value takes. Neither is a
      // claim, so neither is checkable against the vocabulary.
      if (value === "*" || value.startsWith("<")) {
        continue;
      }
      const allowed = name === "area" ? areas : ENUMERATED[name];
      if (!permits(allowed, value)) {
        faults.push(`${name}:${value}`);
      }
    }
    return faults;
  }

  function validateDocs(corpus) {
    const violations = [];
    const areas = declaredAreas(corpus);
    const fail = (rule, doc, message) =>
      violations.push({ rule, file: doc.filePath, message });

    // A doc with no id never enters the map, so it would pass every other rule by absence.
    for (const filePath of corpus.docsWithoutId ?? []) {
      violations.push({
        rule: "doc-frontmatter-complete",
        file: filePath,
        message: "frontmatter needs id, kind and status",
      });
    }

    for (const { id, filePath } of corpus.duplicateIds ?? []) {
      violations.push({
        rule: "doc-id-unique",
        file: filePath,
        message: `id ${id} is already taken`,
      });
    }

    for (const doc of [...corpus.docs.values()].sort(byId)) {
      if (doc.kind === "adr") {
        // ADRs are frozen once accepted and exempt from the rest, but an id is
        // how a proof cites one — a declared id under another prefix is a doc
        // nothing can reference.
        if (!doc.id.startsWith(ID_PREFIX.adr)) {
          fail(
            "doc-id-prefix",
            doc,
            `kind adr requires an id starting with ${ID_PREFIX.adr}`,
          );
        }
        // A decision nobody can query is a decision nobody applies. Status in
        // frontmatter is what makes "what is still open" answerable without
        // reading twenty-one documents.
        if (!doc.status) {
          fail("adr-status-declared", doc, "frontmatter needs a status");
        } else if (!ADR_STATUSES.includes(doc.status)) {
          fail(
            "adr-status-enumerated",
            doc,
            `status ${doc.status} is not one of ${ADR_STATUSES.join(", ")}`,
          );
        }
        // Compare real declarations; spacing and fenced examples carry no authority.
        const declarations = adrStatusDeclarations(doc.body);
        const disagreement = declarations.findIndex(
          (value) => value !== doc.status,
        );
        if (doc.status && disagreement !== -1) {
          fail(
            "adr-status-agrees",
            doc,
            `frontmatter says ${doc.status}, Status section ${disagreement + 1} says ${declarations[disagreement] ?? "(empty)"}`,
          );
        }
        // A citing ticket may consume a decision; resolver names who settles it.
        if (doc.status === ADR_OPEN) {
          if (!doc.resolver) {
            fail(
              "adr-open-has-resolver",
              doc,
              `status ${ADR_OPEN} requires a resolver naming the ticket that will settle it`,
            );
          } else {
            const ticket = corpus.tickets.get(doc.resolver);
            if (!ticket) {
              fail(
                "adr-resolver-resolves",
                doc,
                `resolver ${doc.resolver} is not a ticket in the corpus`,
              );
            } else if (ticket.status === "Done") {
              // A closed resolver leaving the decision open is the exact state
              // this rule exists to surface: the work finished and nobody
              // recorded what was decided.
              fail(
                "adr-resolver-open",
                doc,
                `resolver ${doc.resolver} is Done while this decision is still ${ADR_OPEN}`,
              );
            }
          }
        }
        continue;
      }

      if (!doc.kind || !doc.status) {
        fail(
          "doc-frontmatter-complete",
          doc,
          "frontmatter needs id, kind and status",
        );
        continue;
      }

      const prefix = ID_PREFIX[doc.kind];
      if (prefix && !doc.id.startsWith(prefix)) {
        fail(
          "doc-id-prefix",
          doc,
          `kind ${doc.kind} requires an id starting with ${prefix}`,
        );
      }
      // Contracts and slices carry the prefix in the filename; specs and guides do not.
      const slug = slugOf(doc);
      if (
        prefix &&
        doc.id.startsWith(prefix) &&
        slug !== doc.id &&
        slug !== doc.id.slice(prefix.length)
      ) {
        fail(
          "doc-id-matches-path",
          doc,
          `id ${doc.id} does not match the slug ${slug}`,
        );
      }
      if (!AREALESS_KINDS.has(doc.kind) && !areas.has(doc.area)) {
        fail(
          "doc-area-declared",
          doc,
          `area ${doc.area ?? "(none)"} ${AREA_REQUIREMENT}`,
        );
      }
      for (const related of doc.related) {
        if (!corpus.docs.has(related)) {
          fail(
            "doc-related-resolves",
            doc,
            `related id ${related} resolves to no doc`,
          );
        }
      }
      for (const heading of REQUIRED_HEADINGS[doc.kind] ?? []) {
        if (!headings(doc).has(heading)) {
          fail(
            "doc-required-headings",
            doc,
            `${doc.kind} is missing the ## ${heading} section`,
          );
        }
      }
      for (const fault of proseAxisFaults(doc.body, areas)) {
        fail(
          "doc-axis-vocabulary",
          doc,
          `${fault} names no value on that axis`,
        );
      }
      // Contracts are transcriptions by definition, so provenance is checkable for them.
      // No other kind can be told apart from an original without a migrated flag.
      if (doc.kind === "contract" && !doc.source) {
        fail(
          "doc-source-present",
          doc,
          "a transcribed contract must record its source",
        );
      }
    }

    return violations;
  }

  function readTestCorpus(repoRoot) {
    const functions = new Set();
    const files = new Set();

    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (!UNWALKED.has(entry.name)) {
            walk(path.join(dir, entry.name));
          }
          continue;
        }
        const isTestFile = TEST_FILE_RES.some((pattern) =>
          pattern.test(entry.name),
        );
        // A file an extractor names is scanned for functions even when it is not
        // a test FILE target: a project may extract Rust proofs while its file
        // targets stay Go and TypeScript.
        const isExtracted = TEST_FUNC_RES.some((extractor) =>
          extractor.files.test(entry.name),
        );
        if (!isTestFile && !isExtracted) {
          continue;
        }
        const full = path.join(dir, entry.name);
        if (isTestFile) {
          files.add(path.relative(repoRoot, full).split(path.sep).join("/"));
        }
        for (const extractor of TEST_FUNC_RES) {
          if (!extractor.files.test(entry.name)) {
            continue;
          }
          const source = fs.readFileSync(full, "utf8");
          for (const match of source.matchAll(
            new RegExp(extractor.pattern, "gm"),
          )) {
            // `match[1] ?? match[0]`, like the ADR pattern: an extractor without
            // a capture group is a plain matching expression.
            functions.add(match[1] ?? match[0]);
          }
        }
      }
    };
    walk(repoRoot);

    return { functions, files };
  }

  // Indexed under the spelling that runner would actually accept. Folding is the
  // runner's property, not the pointer's: mage resolves targets
  // case-insensitively, so `func LintProbes` has to be reachable as
  // `mage:lintProbes`, while `bun run` is exact and folding there admitted
  // `run:LOWER` against a manifest declaring `lower`.
  function commandKey(source, name) {
    const key = `${source.prefix}:${name}`;
    return source.caseInsensitive ? key.toLowerCase() : key;
  }

  // The same normalisation applied to a pointer, so both sides agree per runner.
  // A target naming no declared runner is returned unchanged and simply misses.
  function commandLookup(target) {
    const split = target.indexOf(":");
    if (split === -1) {
      return target;
    }
    const prefix = target.slice(0, split);
    const source = config.commands.find((each) => each.prefix === prefix);
    return source ? commandKey(source, target.slice(split + 1)) : target;
  }

  // A command is proved to exist by its manifest declaring it, never by running
  // it.
  function readCommandCorpus(repoRoot) {
    const commands = new Set();
    for (const source of config.commands) {
      const file = path.join(repoRoot, ...source.manifest.split("/"));
      // A manifest a project cannot read declares no commands, so every pointer
      // at that runner fails to resolve. Fail-closed on purpose: the alternative
      // is a typo'd manifest path silently admitting everything.
      //
      const raw = readIfPossible(file);
      if (raw === null) {
        continue;
      }
      let names = [];
      if (source.json) {
        try {
          names = Object.keys(JSON.parse(raw)[source.json] ?? {});
        } catch {
          // A manifest that does not parse declares nothing. The project has a
          // broken package.json and will hear about it from its own tooling.
          names = [];
        }
      } else {
        names = [...raw.matchAll(new RegExp(source.pattern, "gm"))].map(
          // Same shape as the ADR pattern and the test extractors: a pattern
          // with no capture group is a plain matching expression.
          (match) => match[1] ?? match[0],
        );
      }
      for (const name of names) {
        commands.add(commandKey(source, name));
      }
    }
    return commands;
  }

  // Built at most once per run, and only when a pointer actually exists — the
  // walk is wasted work until the corpus adopts pointers.
  const proofCorpora = new Map();
  function proofCorpusOf(repoRoot) {
    if (!proofCorpora.has(repoRoot)) {
      proofCorpora.set(repoRoot, {
        ...readTestCorpus(repoRoot),
        commands: readCommandCorpus(repoRoot),
      });
    }
    return proofCorpora.get(repoRoot);
  }

  // The class says how a claim could be falsified; the optional pointer says by
  // what — `evidence:determinism@TestReplayResumeIdentity` names the test that
  // would go red. Without it the class is an adjective.
  function evidencePointers(ticket) {
    return (
      axis(ticket, "evidence")
        .map((value) => EVIDENCE_POINTER.exec(value))
        // Partial matches are not pointers: a truncated target resolves to
        // nothing, or worse, to something else.
        .filter((pointer) => pointer?.[2] && pointer[0] === pointer.input)
        .map((pointer) => ({ evidenceClass: pointer[1], target: pointer[2] }))
    );
  }

  function resolvesToProof(proofs, target) {
    return (
      proofs.functions.has(target) ||
      proofs.files.has(target) ||
      // Normalised per runner, so a pointer is compared the way that runner
      // would resolve it. Safe against collision with a test name — a bare
      // target carries no `:`, so it can never match a `<runner>:<name>` entry.
      (proofs.commands?.has(commandLookup(target)) ?? false)
    );
  }

  function signalTestResolves(repoRoot, target) {
    return Boolean(
      repoRoot && target && proofCorpusOf(repoRoot).files.has(String(target)),
    );
  }

  // Both spellings name the same doc: a project may backfill `slice:SLICE-x`
  // over a design that wrote `slice:x`.
  function sliceIds(ticket) {
    return axis(ticket, "slice").map((value) =>
      value.startsWith(SLICE_PREFIX) ? value : `${SLICE_PREFIX}${value}`,
    );
  }

  function isSliceExempt(ticket) {
    return axis(ticket, "kind").some((kind) => SLICELESS_KINDS.has(kind));
  }

  // The rule states the honest thing: a ticket that names a release names a
  // slice. Work with no release is not scoped to a version yet, so there is no
  // cutline it could owe a slice to.
  // Release labels are version-shaped by the gate. An absent label means the
  // work is not scoped to any cut, so it sorts after every declared release.
  // Lives here rather than in the binding layer because the gate itself now
  // orders releases, and two comparators would be the disagreement this index
  // exists to prevent.
  function compareReleases(left, right) {
    if (left === right) {
      return 0;
    }
    if (left === null || left === undefined) {
      return 1;
    }
    if (right === null || right === undefined) {
      return -1;
    }

    const parse = (release) =>
      release
        .slice(1)
        .split(".")
        .map((part) => Number(part));
    const leftParts = parse(left);
    const rightParts = parse(right);
    const length = Math.max(leftParts.length, rightParts.length);
    for (let index = 0; index < length; index += 1) {
      const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
      if (difference !== 0) {
        return difference;
      }
    }
    return 0;
  }

  // The earliest release a ticket names, or null when it names none. Sorted
  // because a ticket may carry more than one release label and the earliest is
  // the one that binds.
  function firstRelease(ticket) {
    return axis(ticket, "release").sort(compareReleases)[0] ?? null;
  }

  function namesRelease(ticket) {
    return axis(ticket, "release").length > 0;
  }

  // Work that already shipped is not blocked by anything, whatever its dependency
  // list says. Without this a Done ticket whose dependency is still open reads as
  // `next`, which would describe finished work as queued.
  function isBlocked(ticket, corpus) {
    // A dependency naming no ticket is a different defect with its own rule.
    // Counting it as blocking would report one typo twice, under two names.
    return (
      ticket.status !== "Done" &&
      ticket.dependencies.some((id) => {
        const blocker = corpus.tickets.get(id);
        return blocker !== undefined && blocker.status !== "Done";
      })
    );
  }

  function validateTickets(corpus, repoRoot) {
    const violations = [];
    const areas = declaredAreas(corpus);
    const fail = (rule, ticket, message) =>
      violations.push({ rule, file: ticket.filePath, message });

    // Built once: the parent-release rule below needs the edge read backwards,
    // and rebuilding it per ticket is quadratic on a corpus this size.
    const childrenOf = new Map();
    for (const ticket of corpus.tickets.values()) {
      if (!ticket.parent) {
        continue;
      }
      childrenOf.set(ticket.parent, [
        ...(childrenOf.get(ticket.parent) ?? []),
        ticket,
      ]);
    }

    for (const ticket of [...corpus.tickets.values()].sort(byId)) {
      for (const fault of ticket.frontmatterFaults) {
        fail(
          "ticket-frontmatter-valid",
          ticket,
          `line ${fault.line}: ${fault.message}`,
        );
      }

      const declared = axis(ticket, "area");
      if (declared.length !== 1) {
        fail(
          "ticket-area-single",
          ticket,
          `expected exactly one area: label, found ${declared.length}`,
        );
      } else if (!areas.has(declared[0])) {
        fail(
          "ticket-area-declared",
          ticket,
          `area ${declared[0]} ${AREA_REQUIREMENT}`,
        );
      }

      // The citation matcher only ever looks for the configured prefix, so an id
      // under another scheme is a ticket no slice can cite and no reader can
      // resolve — while dependencies still point at it.
      // Compared as a string: the prefix is a literal, and building a regex out
      // of one carrying a metacharacter either rejects valid ids or throws.
      // The whole shape: `TASK-` followed by dotted numbers is what the citation
      // matcher looks for, so `TASK-oops` is an id no slice could ever cite.
      const shaped = new RegExp(
        `^${config.ticketIdPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-\\d+(?:\\.\\d+)*$`,
      );
      if (!shaped.test(ticket.id)) {
        fail(
          "ticket-id-prefix",
          ticket,
          `id ${ticket.id} is not ${config.ticketIdPrefix}- followed by dotted numbers`,
        );
      }

      for (const [name, allowed] of Object.entries(ENUMERATED)) {
        for (const value of axis(ticket, name)) {
          if (!permits(allowed, value)) {
            fail(
              `ticket-${name}-enumerated`,
              ticket,
              `${name}:${value} is not an enumerated value`,
            );
          }
        }
      }

      // Required on every ticket, including the ones exempt from a slice — that
      // exemption is exactly what leaves infrastructure work ungroupable.
      const verticals = axis(ticket, "vertical");
      if (verticals.length !== 1) {
        fail(
          "ticket-vertical-single",
          ticket,
          `expected exactly one vertical: label, found ${verticals.length}`,
        );
      }

      // A ticket delivering slices must sit in one of their verticals. Not *the*
      // vertical: a ticket delivering slices across two is a real signal that the
      // ticket is doing two things and is reported as such in the index rather
      // than failed here. What this catches is a vertical unrelated to any slice
      // the ticket claims — a label picked by hand and wrong.
      const served = new Set(
        sliceIds(ticket)
          .map((id) => corpus.docs.get(id)?.vertical)
          .filter(Boolean),
      );
      if (
        verticals.length === 1 &&
        served.size > 0 &&
        !served.has(verticals[0])
      ) {
        fail(
          "ticket-vertical-matches-slice",
          ticket,
          `vertical:${verticals[0]} but its slices serve ${[...served].join(", ")}`,
        );
      }

      const horizons = axis(ticket, "horizon");
      if (namesRelease(ticket) && horizons.length === 0) {
        fail(
          "ticket-horizon-present",
          ticket,
          "names a release but carries no horizon: label",
        );
      }
      if (horizons.includes(HORIZON_STARTABLE) && isBlocked(ticket, corpus)) {
        const blockers = ticket.dependencies.filter(
          (id) => corpus.tickets.get(id)?.status !== "Done",
        );
        fail(
          "ticket-horizon-now-startable",
          ticket,
          `horizon:${HORIZON_STARTABLE} but blocked by ${blockers.join(", ")}`,
        );
      }

      for (const label of ticket.labels) {
        for (const retired of config.retiredLabels ?? []) {
          if (new RegExp(retired).test(label)) {
            fail("ticket-no-retired-label", ticket, `retired label ${label}`);
          }
        }
      }

      // Bound to work that has left `To Do`, not to the whole corpus. The class
      // names how a claim would be falsified, which is an editorial judgement —
      // mass-assigning it across unstarted tickets would trade a visible gap for
      // a hidden falsehood. Bound here, the gate says the thing worth saying: you
      // cannot finish a ticket without stating what proves it.
      if (
        acCount(ticket) > 0 &&
        axis(ticket, "evidence").length === 0 &&
        ticket.status !== "To Do"
      ) {
        fail(
          "ticket-evidence-present",
          ticket,
          `${ticket.status} with acceptance criteria and no evidence: class`,
        );
      }

      for (const fault of proseAxisFaults(acceptanceCriteria(ticket), areas)) {
        fail(
          "ticket-axis-vocabulary",
          ticket,
          `${fault} names no value on that axis`,
        );
      }

      // A pointer naming a test nobody wrote is worse than no pointer, because it
      // reads as proof. The same holds for a command nobody can run, which is why
      // `<runner>:<name>` resolves against the runner's manifest rather than
      // being taken on trust.
      for (const { target } of evidencePointers(ticket)) {
        if (!resolvesToProof(proofCorpusOf(repoRoot), target)) {
          fail(
            "ticket-evidence-target-resolves",
            ticket,
            `evidence target ${target} names no test file, test function or declared command`,
          );
        }
      }

      for (const relative of ticket.documentation) {
        if (!fs.existsSync(path.join(repoRoot, relative))) {
          fail(
            "ticket-documentation-exists",
            ticket,
            `documentation path ${relative} does not exist`,
          );
        }
      }

      for (const dependency of ticket.dependencies) {
        if (!corpus.tickets.has(dependency)) {
          fail(
            "ticket-dependencies-resolve",
            ticket,
            `dependency ${dependency} resolves to no ticket`,
          );
        }
      }

      // A release order is only real if each release can be built inside its own
      // bounds, so no ticket may depend on work scheduled after it. Measured at
      // 77 open violations before the sweep that cleared them; this keeps the
      // count at zero rather than rediscovering it a cut later.
      //
      // `kind:parent` participates. The epic-to-epic edge that raised the
      // question is gone, and exempting rollups would let a parent reach across
      // a release while every one of its children was forbidden to.
      //
      // Done on either end is exempt: finished work blocks nothing whatever its
      // label says, which is the same threshold ADR-0026 sets for slices.
      //
      // Only released pairs are compared. A dependency carrying no release is
      // unscheduled rather than late — a triage gap the horizon rules own.
      const ownRelease = firstRelease(ticket);
      if (ownRelease !== null && ticket.status !== "Done") {
        for (const dependency of ticket.dependencies) {
          const dependencyTicket = corpus.tickets.get(dependency);
          if (!dependencyTicket || dependencyTicket.status === "Done") {
            continue;
          }
          const dependencyRelease = firstRelease(dependencyTicket);
          if (dependencyRelease === null) {
            continue;
          }
          if (compareReleases(dependencyRelease, ownRelease) > 0) {
            fail(
              "ticket-cross-release-dependency",
              ticket,
              `depends on ${dependency}, first required by ${dependencyRelease}, after its own ${ownRelease}`,
            );
          }
        }
      }

      // The same rule as above, read through `parent_task_id` instead of
      // `dependencies`. A parent closes when its last child closes, so a parent
      // labelled for a cut earlier than one of its children can never be Done
      // in that cut — and the release packet counts it outstanding regardless,
      // which pins a verdict below the work rather than on it. Two such rollups
      // held PACKET-v0.5 at *Not shippable* with nothing left to build.
      //
      // Reported on the parent: the child is doing real work in the cut it
      // names, and the rollup is what cannot close.
      //
      // Only the child end is exempt, on the grounds the dependency rule states
      // — a finished child blocks nothing, and a child carrying no release is
      // untriaged rather than late. A Done parent is not exempt: closing the
      // rollup is what books the earlier cut as complete while the child is
      // still open in a later one, which is the premature cut, not a reason to
      // stop looking.
      if (ownRelease !== null) {
        for (const child of childrenOf.get(ticket.id) ?? []) {
          if (child.status === "Done") {
            continue;
          }
          const childRelease = firstRelease(child);
          if (childRelease === null) {
            continue;
          }
          if (compareReleases(childRelease, ownRelease) > 0) {
            fail(
              "ticket-parent-release-covers-children",
              ticket,
              `child ${child.id} ships at ${childRelease}, after its own ${ownRelease}`,
            );
          }
        }
      }

      // Prose and label are two statements of one cutline, and only the label is
      // machine-read. The renumbering v1/v1.1 -> v0.5/v0.6/v0.7 moved the labels
      // and left 98 bucket lines naming the old cut, because nothing compared
      // them — the class escaped precisely by being prose.
      //
      // Only the ticket's own release must appear. A rollup naming its
      // children's earlier cut alongside its own is the shape parents are
      // written in, so extra releases on the line are permitted.
      //
      // Bounded to lines that name a release. `platform-support` and
      // `mvp-ladder` are bucket names from a different vocabulary; 24 released
      // tickets carry one, and demanding a cutline there would rewrite them
      // rather than check them.
      if (ownRelease !== null) {
        for (const releases of releaseProseClaims(ticket)) {
          if (!releases.includes(ownRelease)) {
            fail(
              "ticket-release-prose-matches-label",
              ticket,
              `MVP bucket names ${releases.join(", ")} but the labels carry ${ownRelease}`,
            );
          }
        }
      }

      if (ticket.parent && !corpus.tickets.has(ticket.parent)) {
        fail(
          "ticket-parent-resolves",
          ticket,
          `parent ${ticket.parent} resolves to no ticket`,
        );
      }
    }

    return violations;
  }

  // A contract is load-bearing when a ticket points at it — either through the
  // `documentation:` field or by naming its id in the body. Both are exact matches.
  function citingTickets(corpus, doc) {
    return [...corpus.tickets.values()]
      .filter(
        (ticket) =>
          ticket.documentation.includes(doc.filePath) ||
          ticket.raw.includes(String(doc.id)),
      )
      .map((ticket) => ticket.id)
      .sort();
  }

  function collectOrphans(corpus) {
    const owned = new Set();
    const sliceless = [];
    const unscoped = [];
    const acsWithoutEvidence = [];
    const unprovenDone = [];
    for (const ticket of [...corpus.tickets.values()].sort(byId)) {
      const slices = sliceIds(ticket);
      for (const id of slices) {
        owned.add(id);
      }
      if (slices.length === 0 && !isSliceExempt(ticket)) {
        (namesRelease(ticket) ? sliceless : unscoped).push(ticket.id);
      }
      if (acCount(ticket) > 0 && axis(ticket, "evidence").length === 0) {
        acsWithoutEvidence.push(ticket.id);
      }
      // Per value, not per ticket: two classes are two independent falsifiers,
      // so one of them naming a test does not discharge the other. Counting
      // tickets with zero pointers would report the half-pointed ones as proven.
      if (ticket.status === "Done") {
        const unpointed = axis(ticket, "evidence").filter((value) => {
          const pointer = EVIDENCE_POINTER.exec(value);
          return !pointer?.[2] || pointer[0] !== pointer.input;
        });
        unprovenDone.push(...unpointed.map(() => ticket.id));
      }
    }

    return {
      sliceless,
      unscoped,
      acsWithoutEvidence,
      unprovenDone,
      uncitedContracts: docsOfKind(corpus, "contract")
        .filter((doc) => citingTickets(corpus, doc).length === 0)
        .map((doc) => doc.id),
      unownedSlices: docsOfKind(corpus, "slice")
        .filter((doc) => !owned.has(doc.id))
        .map((doc) => doc.id),
      // Reported, never gated. Half the spec directories carry a verification
      // map; demanding one would fail the other half on arrival and teach people
      // to write an empty file to clear a gate.
      unmappedSpecs: docsOfKind(corpus, "spec")
        // Paired by directory, the same way `validateSpecs` pairs them. Asking
        // only whether the slug is present let a map in one area report a spec
        // in another as mapped, so the index under-reported the very gap this
        // list exists to show.
        //
        // The `?? new Map()` is the guard `unprovenAcceptance` carries below: a
        // hand-built corpus predating the optional `specs` field has every spec
        // unmapped, which is the true answer, and reaching into `undefined` made
        // it a TypeError that took `renderIndex` with it.
        .filter((doc) => {
          const map = (corpus.specs ?? new Map()).get(slugOf(doc));
          return (
            !map || path.dirname(map.filePath) !== path.dirname(doc.filePath)
          );
        })
        .map((doc) => doc.id),
      // An AC whose map names a contract but no proof. The honest state for a
      // docs-only slice, and the queue for everything else — which is why it is
      // a list rather than a rule.
      unprovenAcceptance: [...(corpus.specs ?? new Map())].flatMap(
        ([slug, doc]) =>
          [...doc.acceptance]
            .filter(([, body]) => body.proof.length === 0)
            .map(([id]) => `${slug} ${id}`),
      ),
    };
  }

  // Cross-references live in a named section, in whatever shape reads best there —
  // a table for Owning Tickets, a list for Slices. The id is the contract; the
  // layout around it is not.
  function listedIds(doc, name, pattern) {
    const body = section(doc, name);
    return [...new Set(body.match(pattern) || [])];
  }

  function owningTickets(doc) {
    return listedIds(doc, "Owning Tickets", TICKET_ID);
  }

  // Status was a hand-typed sentence maintained against live ticket status by
  // memory, and it drifted. Four states, because "all the work landed" and "the
  // work is proven" are different claims and collapsing them is how a slice comes
  // to read as finished when nothing would catch it breaking.
  function deriveSliceStatus(owners) {
    if (owners.length === 0) {
      return "Not yet demonstrable";
    }
    const done = owners.filter((ticket) => ticket.status === "Done");
    if (done.length === 0) {
      return "Not yet demonstrable";
    }
    if (done.length < owners.length) {
      return "Partially demonstrable";
    }
    // `every`, not `some`. Under `some`, one pointer on one ticket certified the
    // whole slice: a four-ticket slice where three named no proof still read
    // `Demonstrable`, and the journey above it still read `Walkable`. That made
    // the strongest word in the corpus reachable by paperwork, which is the
    // failure the four states were introduced to prevent one level down.
    return owners.every((ticket) => evidencePointers(ticket).length > 0)
      ? "Demonstrable"
      : "Built but unproven";
  }

  // A journey is the unit between "one slice is demonstrable" and "the release
  // ships". "Built but unproven" survives the level change intact — every slice
  // landed and nothing would catch any of them breaking is a real state, and
  // collapsing it into Walkable is how a journey reads as finished when it is not.
  // `signalTest` is the journey's own Signals section made executable. Without
  // it every level of this derivation reads ticket status and evidence *names* —
  // paperwork all the way up — so `Walkable` could be reached without the path
  // ever having been walked end to end. Slices prove their parts in isolation;
  // only the signal test proves the parts compose.
  function deriveJourneyStatus(
    sliceStatuses,
    signalTest,
    signalTestResolves = Boolean(signalTest),
  ) {
    if (sliceStatuses.length === 0) {
      return "Not yet walkable";
    }
    const demonstrable = sliceStatuses.filter(
      (status) => status === "Demonstrable",
    ).length;
    const landed = sliceStatuses.filter(
      (status) => status === "Demonstrable" || status === "Built but unproven",
    ).length;
    if (landed === 0) {
      return "Not yet walkable";
    }
    if (landed < sliceStatuses.length) {
      return "Partially walkable";
    }
    if (demonstrable < sliceStatuses.length) {
      return "Built but unproven";
    }
    // Every slice proven and no signal test is the state this field exists to
    // name: the parts are each proven and nothing checks that they compose.
    return signalTest && signalTestResolves
      ? "Walkable"
      : "Built but unproven";
  }

  // A vertical is a count, not a state. Its north star is a sentence the count is
  // evidence for, and no arrangement of journey statuses makes a north star true —
  // so the honest rendering is arithmetic rather than a verdict.
  function deriveVerticalStatus(journeyStatuses) {
    const walkable = journeyStatuses.filter(
      (status) => status === "Walkable",
    ).length;
    return `${walkable} of ${journeyStatuses.length} journeys walkable`;
  }

  // `horizon` is `release` observed from today: which version is being cut, and
  // whether this work is startable inside it. That is information `release`
  // cannot carry, because the version being cut changes while a ticket's does not.
  function deriveHorizon(ticket, corpus) {
    const releases = axis(ticket, "release");
    if (releases.length === 0) {
      return null;
    }
    if (releases.includes(RELEASE_BEING_CUT)) {
      return isBlocked(ticket, corpus) ? HORIZON_QUEUED : HORIZON_STARTABLE;
    }
    return releases.includes(RELEASE_CUT_NEXT)
      ? HORIZON_QUEUED
      : HORIZON_BEYOND;
  }

  function ownersBySlice(corpus) {
    const claimedBy = new Map();
    for (const ticket of [...corpus.tickets.values()].sort(byId)) {
      for (const id of sliceIds(ticket)) {
        claimedBy.set(id, [...(claimedBy.get(id) ?? []), ticket.id]);
      }
    }
    return claimedBy;
  }

  // One derivation, read by the gate, the index and the graph. Three readers
  // disagreeing about what "demonstrable" means is the defect this file exists to
  // prevent, so the ladder is computed once and passed around.
  function deriveStatuses(corpus) {
    const claimedBy = ownersBySlice(corpus);
    const slice = new Map();
    for (const doc of docsOfKind(corpus, "slice")) {
      const owners = (claimedBy.get(doc.id) ?? [])
        .map((id) => corpus.tickets.get(id))
        .filter(Boolean);
      slice.set(doc.id, deriveSliceStatus(owners));
    }

    const journey = new Map();
    for (const doc of docsOfKind(corpus, "journey")) {
      const mine = docsOfKind(corpus, "slice").filter(
        (candidate) => candidate.journey === doc.id,
      );
      journey.set(
        doc.id,
        deriveJourneyStatus(
          mine.map((candidate) => slice.get(candidate.id)),
          doc.signal_test,
          signalTestResolves(corpus.repoRoot, doc.signal_test),
        ),
      );
    }

    const vertical = new Map();
    for (const doc of docsOfKind(corpus, "vertical")) {
      const mine = docsOfKind(corpus, "journey").filter(
        (candidate) => candidate.vertical === doc.vertical,
      );
      vertical.set(
        doc.id,
        deriveVerticalStatus(
          mine.map((candidate) => journey.get(candidate.id)),
        ),
      );
    }

    return { slice, journey, vertical, claimedBy };
  }

  function validateSlices(corpus) {
    const violations = [];
    const fail = (rule, file, message) =>
      violations.push({ rule, file, message });
    const claimedBy = new Map();

    for (const ticket of [...corpus.tickets.values()].sort(byId)) {
      const claimed = sliceIds(ticket);
      for (const id of claimed) {
        claimedBy.set(id, [...(claimedBy.get(id) ?? []), ticket.id]);
      }

      if (claimed.length === 0) {
        if (!isSliceExempt(ticket) && namesRelease(ticket)) {
          fail(
            "ticket-slice-present",
            ticket.filePath,
            `${ticket.id} names a release but carries no slice: label`,
          );
        }
        continue;
      }

      for (const id of claimed) {
        const doc = corpus.docs.get(id);
        if (!doc || doc.kind !== "slice") {
          fail(
            "ticket-slice-resolves",
            ticket.filePath,
            `slice ${id} resolves to no slice doc`,
          );
          continue;
        }
        if (!owningTickets(doc).includes(ticket.id)) {
          fail(
            "slice-citation-bidirectional",
            ticket.filePath,
            `${ticket.id} claims ${id} but ${id} does not list it under Owning Tickets`,
          );
        }
      }
    }

    for (const doc of docsOfKind(corpus, "slice")) {
      const owners = (claimedBy.get(doc.id) ?? [])
        .map((id) => corpus.tickets.get(id))
        .filter(Boolean);
      const derived = deriveSliceStatus(owners);
      if (!section(doc, "Status").startsWith(derived)) {
        fail(
          "slice-status-derived",
          doc.filePath,
          `Status must open with "${derived}" — ${owners.filter((t) => t.status === "Done").length}/${owners.length} owning tickets are Done`,
        );
      }

      const evidence = section(doc, "Evidence");
      if (!/^[ \t]*-[ \t]+\S/m.test(evidence) || !CITATION_RE.test(evidence)) {
        fail(
          "slice-evidence-cites-a-proof",
          doc.filePath,
          "Evidence names no harness, test or citable proof",
        );
      }

      // The heading itself is checked by `doc-required-headings`; this rule is
      // about the paragraph under it. A one-word Why is a heading someone added
      // to pass a gate, which is worse than the gap it was meant to close.
      if (section(doc, "Why").length < 80) {
        fail(
          "slice-why-states-an-outcome",
          doc.filePath,
          "Why must name who benefits and what changes for them, in at least a sentence",
        );
      }

      if (!doc.vertical || !VERTICALS.has(doc.vertical)) {
        fail(
          "slice-vertical-declared",
          doc.filePath,
          `vertical ${doc.vertical ?? "(none)"} is not in the declared vocabulary`,
        );
      }
      if (!doc.journey) {
        fail(
          "slice-journey-declared",
          doc.filePath,
          "carries no journey: every slice satisfies exactly one",
        );
      } else {
        const journey = corpus.docs.get(doc.journey);
        if (!journey || journey.kind !== "journey") {
          fail(
            "slice-journey-resolves",
            doc.filePath,
            `journey ${doc.journey} resolves to no journey doc`,
          );
        } else if (!listedIds(journey, "Slices", SLICE_ID).includes(doc.id)) {
          fail(
            "journey-citation-bidirectional",
            doc.filePath,
            `${doc.id} claims ${doc.journey} but ${doc.journey} does not list it under Slices`,
          );
        }
      }

      for (const id of owningTickets(doc)) {
        if (!corpus.tickets.has(id)) {
          fail(
            "slice-owning-tickets-exist",
            doc.filePath,
            `${id} resolves to no ticket`,
          );
        } else if (!(claimedBy.get(doc.id) ?? []).includes(id)) {
          fail(
            "slice-citation-bidirectional",
            doc.filePath,
            `${doc.id} lists ${id} but ${id} carries no slice:${doc.id} label`,
          );
        }
      }
    }

    return violations;
  }

  // The attribution chain is ticket → slice → journey → vertical, and every link
  // is checked from both ends. A one-way link is a link that rots on the side
  // nobody is looking at.
  function validateJourneys(corpus, repoRoot) {
    const violations = [];
    const fail = (rule, file, message) =>
      violations.push({ rule, file, message });
    const derived = deriveStatuses(corpus);

    for (const doc of docsOfKind(corpus, "journey")) {
      // Optional, and deliberately so: a journey with no signal test is a real
      // state the derivation already reports as `Built but unproven`, so this
      // rule is about a named test that is not there. Reported rather than
      // demanded, the same way an unnamed proof is under R-13 -- a missing
      // field is a gap in a record, a wrong path is a claim nothing supports.
      if (doc.signal_test && repoRoot) {
        const target = String(doc.signal_test);
        if (!signalTestResolves(repoRoot, target)) {
          fail(
            "journey-signal-test-resolves",
            doc.filePath,
            `signal_test ${target} resolves to no configured test file`,
          );
        }
      }

      if (!doc.vertical || !VERTICALS.has(doc.vertical)) {
        fail(
          "journey-vertical-declared",
          doc.filePath,
          `vertical ${doc.vertical ?? "(none)"} is not in the declared vocabulary`,
        );
      }

      const listed = listedIds(doc, "Slices", SLICE_ID);
      if (listed.length === 0) {
        fail(
          "journey-owns-a-slice",
          doc.filePath,
          "lists no slice: a journey nothing satisfies cannot advance",
        );
      }
      for (const id of listed) {
        const slice = corpus.docs.get(id);
        if (!slice || slice.kind !== "slice") {
          fail(
            "journey-slices-exist",
            doc.filePath,
            `${id} resolves to no slice doc`,
          );
        } else if (slice.journey !== doc.id) {
          fail(
            "journey-citation-bidirectional",
            doc.filePath,
            `${doc.id} lists ${id} but ${id} carries journey: ${slice.journey ?? "(none)"}`,
          );
        }
      }

      const expected = derived.journey.get(doc.id);
      if (!section(doc, "Status").startsWith(expected)) {
        fail(
          "journey-status-derived",
          doc.filePath,
          `Status must open with "${expected}"`,
        );
      }
    }

    return violations;
  }

  // The verification map is checked where it exists and never demanded. Half the
  // spec directories carry one, and requiring the file would fail four of eight
  // on arrival — the same line R-13 draws for evidence pointers: a missing record
  // is a gap to report, a wrong one is a claim to reject.
  function validateSpecs(corpus, repoRoot) {
    const violations = [];
    const fail = (rule, file, message) =>
      violations.push({ rule, file, message });
    const specs = docsOfKind(corpus, "spec");

    // Guarded like `collectOrphans` beside it. `runChecks` is a public export of
    // a generator meant to be adopted byte-for-byte, and a hand-built corpus is
    // an established pattern in this repo's own suite — without this it throws
    // `corpus.specs is not iterable` instead of returning violations.
    for (const [slug, doc] of corpus.specs ?? new Map()) {
      for (const fault of doc.faults) {
        fail(
          "spec-verify-schema",
          doc.filePath,
          `line ${fault.line}: ${fault.message}`,
        );
      }

      // The directory is the feature's name everywhere else — it is what
      // `slugOf` derives for the spec beside it — so a `feature:` that disagrees
      // makes the file describe something that is not there.
      if (doc.feature !== slug) {
        fail(
          "spec-verify-feature-matches-path",
          doc.filePath,
          `feature ${doc.feature ?? "(none)"} does not match its directory ${slug}`,
        );
      }

      for (const id of [
        doc.owner_task,
        ...doc.consumers,
        ...[...doc.acceptance.values()].flatMap((body) => body.tasks),
      ]) {
        if (id !== undefined && !corpus.tickets.has(id)) {
          fail(
            "spec-verify-tasks-resolve",
            doc.filePath,
            `${id} is not a ticket in the corpus`,
          );
        }
      }

      // Both directions, like every other citation here. A spec declaring an
      // AC the map omits is unmapped work; a map naming one the spec dropped is
      // a criterion nothing states.
      // Paired by directory, not by name. `slugOf` is a basename, so two areas
      // carrying the same feature slug matched each other — the map in one was
      // checked against the spec in the other, and every rule below it then
      // agreed with the wrong document.
      const spec = specs.find(
        (candidate) =>
          path.dirname(candidate.filePath) === path.dirname(doc.filePath),
      );
      if (spec) {
        // Scoped to the section that declares them, not the whole body. Scanning
        // everything counts a prose mention as a declaration — "this section
        // governs AC-004", or a cross-reference to another feature's AC-007 —
        // and the rule then demands a mapping for a criterion the spec does not
        // define. Tickets delimit theirs with `AC:BEGIN` markers; a spec has this
        // heading, and using it is the same discipline.
        //
        // A spec without the heading is named as such rather than read as
        // declaring nothing. `doc-required-headings` carries no entry for the
        // spec kind, so the heading is convention — and treating its absence as
        // an empty set reports every mapped criterion as undeclared, blaming the
        // map for the spec's formatting.
        //
        // Within the section, only the declaration position counts: a list item
        // opening with the id. A criterion's own description may name another —
        // "AC-001: stays compatible with AC-002 of replay-proof" — and counting
        // that demanded a mapping for a criterion this spec does not declare.
        // The trailing boundary matters as much: without it `AC-0010` matches
        // as `AC-001`, so a typo'd id read as a valid one and the map looked
        // complete while the intended criterion went unmapped.
        const criteria = section(spec, "Acceptance Criteria");
        const declared = new Set(
          [...criteria.matchAll(/^[ \t]*-[ \t]+(AC-\d{3})\b/gm)].map(
            (match) => match[1],
          ),
        );
        if (criteria === "") {
          fail(
            "spec-verify-ac-matches-spec",
            spec.filePath,
            `${spec.id} has no Acceptance Criteria section, so the map has nothing to agree with`,
          );
        }
        // Only when there is a section to disagree with. Otherwise the missing
        // heading reported above would repeat once per mapped criterion, naming
        // the map for a defect that is the spec's.
        for (const id of criteria === "" ? [] : doc.acceptance.keys()) {
          if (!declared.has(id)) {
            fail(
              "spec-verify-ac-matches-spec",
              doc.filePath,
              `${id} is not an acceptance criterion of ${spec.id}`,
            );
          }
        }
        for (const id of declared) {
          if (!doc.acceptance.has(id)) {
            fail(
              "spec-verify-ac-matches-spec",
              spec.filePath,
              `${id} is declared here and absent from the verification map`,
            );
          }
        }
      } else {
        // Skipping the bidirectional check when no spec resolves left the map
        // unchecked in the direction that matters most: discovery accepts any
        // `<specs>/<slug>/verify.yml`, so a directory carrying a map and no
        // spec.md passed every rule as long as its tickets and proofs resolved,
        // and then emitted PROVES edges for criteria no feature spec declares.
        // A map is one half of a feature; alone it asserts acceptance nothing
        // agreed to.
        fail(
          "spec-verify-spec-exists",
          doc.filePath,
          `no spec document resolves to ${slug}, so this map's criteria are stated by nothing`,
        );
      }

      for (const [id, body] of doc.acceptance) {
        for (const reference of body.contract) {
          const parts = reference.split("#");
          const [relative, fragment] = parts;
          // `path#anchor` carries one separator. Destructuring dropped anything
          // after the second, so `README.md#layout#bogus` passed whenever
          // `#layout` existed even though the reference as written names no
          // heading at all.
          if (parts.length > 2) {
            fail(
              "spec-verify-contract-resolves",
              doc.filePath,
              `${id} contract ${reference} carries more than one #, so it names no single heading`,
            );
            continue;
          }
          const full = path.join(repoRoot, ...relative.split("/"));
          // A directory is not a document, and neither is a file this process
          // cannot open. Accepting either resolved a reference to nothing
          // readable, and with a fragment `anchors()` then read it and took the
          // gate down.
          if (readIfPossible(full) === null) {
            fail(
              "spec-verify-contract-resolves",
              doc.filePath,
              `${id} contract ${reference} names no file`,
            );
            continue;
          }
          // The anchor matters as much as the path. A section rename leaves the
          // file resolving and the reference pointing at nothing in particular.
          if (fragment !== undefined && !anchors(full).has(fragment)) {
            fail(
              "spec-verify-contract-resolves",
              doc.filePath,
              `${id} contract ${reference} names no heading in that file`,
            );
          }
        }

        for (const target of body.proof) {
          if (!resolvesToProof(proofCorpusOf(repoRoot), target)) {
            fail(
              "spec-verify-proof-resolves",
              doc.filePath,
              `${id} proof ${target} names no test file, test function or declared command`,
            );
          }
        }
      }
    }

    return violations;
  }

  function validateVerticals(corpus) {
    const violations = [];
    const fail = (rule, file, message) =>
      violations.push({ rule, file, message });
    const derived = deriveStatuses(corpus);
    const seen = new Set();

    for (const doc of docsOfKind(corpus, "vertical")) {
      if (!doc.vertical || !VERTICALS.has(doc.vertical)) {
        fail(
          "vertical-slug-declared",
          doc.filePath,
          `vertical ${doc.vertical ?? "(none)"} is not in the declared vocabulary`,
        );
        continue;
      }
      seen.add(doc.vertical);

      const listed = listedIds(doc, "Journeys", JOURNEY_ID);
      for (const id of listed) {
        const journey = corpus.docs.get(id);
        if (!journey || journey.kind !== "journey") {
          fail(
            "vertical-journeys-exist",
            doc.filePath,
            `${id} resolves to no journey doc`,
          );
        } else if (journey.vertical !== doc.vertical) {
          fail(
            "vertical-citation-bidirectional",
            doc.filePath,
            `${doc.id} lists ${id} but ${id} serves vertical:${journey.vertical ?? "(none)"}`,
          );
        }
      }
      for (const journey of docsOfKind(corpus, "journey")) {
        if (journey.vertical === doc.vertical && !listed.includes(journey.id)) {
          fail(
            "vertical-citation-bidirectional",
            doc.filePath,
            `${journey.id} serves this vertical but is not listed under Journeys`,
          );
        }
      }

      const expected = derived.vertical.get(doc.id);
      if (!section(doc, "Status").startsWith(expected)) {
        fail(
          "vertical-status-derived",
          doc.filePath,
          `Status must open with "${expected}"`,
        );
      }
    }

    // A vocabulary value with no document behind it is a label an author can pick
    // and nobody can read. The vocabulary is closed precisely so this is checkable.
    for (const slug of VERTICALS) {
      if (!seen.has(slug)) {
        violations.push({
          rule: "vertical-doc-exists",
          file: path.join(DOCS_DIR, config.layout.verticals),
          message: `vertical:${slug} is in the vocabulary with no ${ID_PREFIX.vertical} doc`,
        });
      }
    }

    return violations;
  }

  function renderIndex(corpus) {
    // The same set the gate validates against, rather than a second derivation
    // that disagreed with it — that is how an `undefined` area got a table row.
    const areas = [...declaredAreas(corpus)].sort();
    const ticketsBySlice = new Map();
    for (const ticket of [...corpus.tickets.values()].sort(byId)) {
      for (const id of sliceIds(ticket)) {
        ticketsBySlice.set(id, [...(ticketsBySlice.get(id) ?? []), ticket]);
      }
    }

    const areaRows = areas.map((area) => {
      const of = (kind) =>
        docsOfKind(corpus, kind).filter((doc) => doc.area === area);
      const slices = docsOfKind(corpus, "slice").filter(
        (doc) => doc.area === area,
      );
      const charter = docsOfKind(corpus, "charter").find(
        (doc) => doc.area === area,
      );
      return [
        `\`${area}\``,
        charter ? `\`${charter.id}\`` : "—",
        of("contract")
          .map((doc) => `\`${doc.id}\``)
          .join("<br>") || "—",
        of("spec")
          .map((doc) => `\`${doc.id}\``)
          .join("<br>") || "—",
        String(slices.length),
      ];
    });

    const sliceRows = docsOfKind(corpus, "slice").map((doc) => {
      const owners = ticketsBySlice.get(doc.id) ?? [];
      const evidence = [
        ...new Set(owners.flatMap((ticket) => axis(ticket, "evidence"))),
      ].sort();
      return [
        `\`${doc.id}\``,
        doc.release ? `\`${doc.release}\`` : "—",
        String(owners.length),
        String(owners.reduce((total, ticket) => total + acCount(ticket), 0)),
        evidence.map((value) => `\`${value}\``).join(" ") || "—",
      ];
    });

    const contractRows = docsOfKind(corpus, "contract").map((doc) => {
      const citing = citingTickets(corpus, doc);
      return [
        `\`${doc.id}\``,
        `\`${doc.area}\``,
        String(citing.length),
        citing.slice(0, 8).join(", ") || "—",
      ];
    });

    const derived = deriveStatuses(corpus);
    const ticketsByVertical = new Map();
    for (const ticket of corpus.tickets.values()) {
      for (const slug of axis(ticket, "vertical")) {
        ticketsByVertical.set(slug, (ticketsByVertical.get(slug) ?? 0) + 1);
      }
    }

    const verticalRows = docsOfKind(corpus, "vertical").map((doc) => {
      const journeys = docsOfKind(corpus, "journey").filter(
        (candidate) => candidate.vertical === doc.vertical,
      );
      const slices = docsOfKind(corpus, "slice").filter(
        (candidate) => candidate.vertical === doc.vertical,
      );
      return [
        `\`${doc.vertical}\``,
        String(journeys.length),
        String(slices.length),
        String(ticketsByVertical.get(doc.vertical) ?? 0),
        derived.vertical.get(doc.id) ?? "—",
      ];
    });

    const journeyRows = docsOfKind(corpus, "journey").map((doc) => {
      const slices = docsOfKind(corpus, "slice").filter(
        (candidate) => candidate.journey === doc.id,
      );
      const demonstrable = slices.filter(
        (candidate) => derived.slice.get(candidate.id) === "Demonstrable",
      ).length;
      return [
        `\`${doc.id}\``,
        `\`${doc.vertical}\``,
        `${demonstrable}/${slices.length}`,
        derived.journey.get(doc.id) ?? "—",
      ];
    });

    // The roadmap axis reports its own distribution so an axis that stops being
    // maintained is a visible number rather than a silent staleness.
    const horizonRows = config.axes.horizon.values.map((value) => [
      `\`horizon:${value}\``,
      String(
        [...corpus.tickets.values()].filter((ticket) =>
          axis(ticket, "horizon").includes(value),
        ).length,
      ),
    ]);
    const promotable = [...corpus.tickets.values()]
      .filter(
        (ticket) =>
          ticket.status !== "Done" &&
          axis(ticket, "horizon").includes(HORIZON_QUEUED) &&
          axis(ticket, "release").includes(RELEASE_BEING_CUT) &&
          deriveHorizon(ticket, corpus) === HORIZON_STARTABLE,
      )
      .map((ticket) => ticket.id);

    const orphans = collectOrphans(corpus);
    const everyTicket = [...corpus.tickets.values()];
    const claimed = everyTicket.filter(
      (ticket) => axis(ticket, "evidence").length > 0,
    ).length;
    const pointed = everyTicket.filter(
      (ticket) => evidencePointers(ticket).length > 0,
    ).length;

    // A count of tickets naming a release, read alone, says the release axis is
    // incomplete — every audit has read it that way. The tickets that name no
    // release answer `horizon:` instead, and rendering that split is what
    // separates "deliberately unscoped" from "somebody forgot".
    const releaseless = everyTicket.filter(
      (ticket) => !namesRelease(ticket),
    );
    const triage = config.axes.horizon.values
      .map((value) => ({
        value,
        count: releaseless.filter((ticket) =>
          axis(ticket, "horizon").includes(value),
        ).length,
      }))
      .filter((row) => row.count > 0);
    const untriaged = releaseless.filter(
      (ticket) => axis(ticket, "horizon").length === 0,
    ).length;
    // Counted from the tickets that actually carry a horizon, not from every
    // release-less ticket. Using the whole population announces a horizon for
    // tickets that carry none, so the headline contradicts the breakdown
    // immediately after it — and the untriaged ones are the single thing this
    // line exists to make visible.
    const triaged = releaseless.length - untriaged;
    // Noun phrases throughout: the counts are variable and a verb after one of
    // them reads as a typo at n=1.
    const releaseAxis =
      releaseless.length === 0
        ? "Release axis: every ticket carries a `release:`."
        : `Release axis: ${everyTicket.length - releaseless.length} of ${everyTicket.length} tickets with a \`release:\`, ${triaged} with a \`horizon:\` instead — ${triage.map((row) => `${row.count} \`horizon:${row.value}\``).join(", ")}${untriaged === 0 ? ", and none with neither" : `, and ${untriaged} with neither, the only untriaged population here`}.`;

    // Which decisions are still open is the one question a reader asks of an
    // ADR set, and answering it by opening every file is how six of them stayed
    // Proposed for months without anyone noticing.
    const adrs = docsOfKind(corpus, "adr");
    const open = adrs.filter((doc) => doc.status === ADR_OPEN);
    const decisionAxis =
      adrs.length === 0
        ? ""
        : `\n\nDecisions: ${adrs.length} ADRs, ${open.length === 0 ? `none still \`${ADR_OPEN}\`` : `${open.length} still \`${ADR_OPEN}\`, each with the ticket that will settle it — ${open.map((doc) => `\`${doc.id}\` (${doc.resolver ?? "unowned"})`).join(", ")}`}.`;

    return `---
id: TRACEABILITY
kind: index
status: active
---

<!-- generated by \`${config.index.generator}\` — do not edit by hand; run \`${config.index.command}\` -->

# Traceability

Referential map of the spine: which verticals own which journeys, which slices satisfy them, which tickets deliver each slice, which contracts are load-bearing, and what is unattached.

Counts are measured, not asserted. ${corpus.tickets.size} tickets, ${corpus.docs.size} docs. ${claimed} tickets carry an evidence class, ${pointed} of which name the test that would falsify it — and the gate fails on a name that resolves to nothing, so naming one means it exists. ${orphans.unprovenDone.length === 0 ? "Every `Done` ticket names its proof." : `${orphans.unprovenDone.length} are \`Done\` with a class still unpointed, listed under Orphans — counted per class, not per ticket, so a ticket that names a test for one claim and not another is in both of the numbers above.`}

${releaseAxis}${decisionAxis}

## Verticals

${note(config.index.notes.verticals)}${table(["Vertical", "Journeys", "Slices", "Tickets", "Status"], verticalRows)}
## Journeys

${table(["Journey", "Vertical", "Slices demonstrable", "Status"], journeyRows)}
## Roadmap

\`horizon:\` is \`release:\` observed from today — \`${HORIZON_STARTABLE}\` is the version being cut (\`${RELEASE_BEING_CUT}\`) and startable, \`${HORIZON_QUEUED}\` is blocked inside it or in \`${RELEASE_CUT_NEXT}\`.

${table(["Horizon", "Tickets"], horizonRows)}
${promotable.length === 0 ? `Nothing is promotable: no \`${HORIZON_QUEUED}\` ticket in the current cut has become unblocked.\n` : `Promotable to \`${HORIZON_STARTABLE}\` — in the current cut, open, and no longer blocked:\n\n${list(promotable)}`}
## Areas

${table(["Area", "Charter", "Contracts", "Specs", "Slices"], areaRows)}
## Slices

${table(["Slice", "Release", "Owning tickets", "Acceptance criteria", "Evidence"], sliceRows)}
## Contracts

${table(["Contract", "Area", "Citing tickets", "Cited by"], contractRows)}
## Orphans

### Tickets with no slice

Names a release but points at no slice. Excludes ${[...SLICELESS_KINDS].map((kind) => `\`kind:${kind}\``).join(", ")}.

${list(orphans.sliceless)}
### Not scoped to a release

Carries no \`release:\` and no \`slice:\`, so no cutline requires a slice of it yet. These are roadmap, not orphans — the release-axis line above says where they sit on \`horizon:\` instead.

${list(orphans.unscoped)}
### Contracts no ticket cites

${list(orphans.uncitedContracts)}
### Slices no ticket owns

${list(orphans.unownedSlices)}
### Tickets with acceptance criteria and no evidence class

${note(config.index.notes.evidence)}${list(orphans.acsWithoutEvidence)}
### Done tickets whose proof is unnamed

Closed carrying an evidence class with no pointer, so the claim is recorded and the check that would falsify it is not. Reported rather than gated: a proof may legitimately be a manual verification or a recorded command output, and blocking the close would only move the omission into the prose.

${note(config.index.notes.unprovenDone)}${list(orphans.unprovenDone)}
### Feature specs with no verification map

A \`spec.md\` with no \`${config.layout.verify}\` beside it, so its acceptance criteria map to no owner and no proof. Reported rather than gated — see [ADR-0027](adrs/ADR-0027-the-verification-map-is-a-gated-schema.md). Where a map exists it is checked in full; demanding one everywhere would reward an empty file.

${list(orphans.unmappedSpecs)}
### Acceptance criteria with no proof

Mapped to a contract but to nothing that would go red. The honest state for a documentation-only slice, and the queue for every other kind.

${list(orphans.unprovenAcceptance)}`;
  }

  // The corpus model this file already builds IS a graph — it is just rendered to
  // markdown and then discarded at process exit. Emitting it lets a graph store
  // answer questions the index can only display: which tickets deliver a slice,
  // which tests prove a ticket, what a contract change would reach.
  //
  // PROVES is the edge that matters. An evidence pointer is the doc-to-code edge
  // a code graph cannot see, already validated to resolve.
  function emitGraph(corpus) {
    const tickets = [...corpus.tickets.values()].sort(byId);
    const docs = [...corpus.docs.values()].sort(byId);
    const docsOf = (kind) => docs.filter((doc) => doc.kind === kind);
    const one = (ticket, name) => axis(ticket, name)[0] ?? null;

    const releases = new Set();
    for (const ticket of tickets) {
      for (const value of axis(ticket, "release")) {
        releases.add(value);
      }
    }

    const edges = {
      DELIVERS: [],
      SATISFIES: [],
      SERVES: [],
      IN_VERTICAL: [],
      SHIPS_IN: [],
      PROVES: [],
      CITES: [],
      OWNS: [],
      DEPENDS_ON: [],
      PARENT_OF: [],
    };

    for (const ticket of tickets) {
      for (const id of sliceIds(ticket)) {
        edges.DELIVERS.push({ from: ticket.id, to: id });
      }
      for (const value of axis(ticket, "release")) {
        edges.SHIPS_IN.push({ from: ticket.id, to: value });
      }
      for (const { evidenceClass, target } of evidencePointers(ticket)) {
        edges.PROVES.push({ from: target, to: ticket.id, evidenceClass });
      }
      for (const dependency of ticket.dependencies) {
        edges.DEPENDS_ON.push({ from: ticket.id, to: dependency });
      }
      if (ticket.parent) {
        edges.PARENT_OF.push({ from: ticket.parent, to: ticket.id });
      }
      for (const doc of docsOf("contract")) {
        if (
          ticket.documentation.includes(doc.filePath) ||
          ticket.raw.includes(String(doc.id))
        ) {
          edges.CITES.push({ from: ticket.id, to: doc.id });
        }
      }
    }

    // The same edge from the other end of the corpus, and it must land on a
    // TICKET. The spine's only consumer denormalizes PROVES with `reverse: true`
    // and looks `link.to` up in the ticket table, dropping anything it cannot
    // find — so an earlier version pointing at `<slug>#AC-001` emitted fifteen
    // edges that were all silently discarded on ingest.
    //
    // The criterion is not lost: it rides along as `criterion`, so a consumer
    // that wants "which test proves which criterion" still has it while the
    // edge itself stays the shape the graph already understands. The owning
    // ticket is the AC's own `tasks:` where it has them, and the file's
    // `owner_task` where it does not — the same fallback the schema declares.
    for (const [slug, doc] of corpus.specs ?? new Map()) {
      for (const [id, body] of doc.acceptance) {
        const owners = body.tasks.length
          ? body.tasks
          : doc.owner_task
            ? [doc.owner_task]
            : [];
        for (const target of body.proof) {
          for (const owner of owners) {
            edges.PROVES.push({
              from: target,
              to: owner,
              criterion: `${slug}#${id}`,
            });
          }
        }
      }
    }

    for (const ticket of tickets) {
      for (const slug of axis(ticket, "vertical")) {
        edges.IN_VERTICAL.push({ from: ticket.id, to: slug });
      }
    }

    for (const doc of docs) {
      if (doc.area) {
        edges.OWNS.push({ from: doc.area, to: doc.id });
      }
      // Without these two edge types a graph query can reach from a test to a
      // ticket to a slice and then stop, one hop short of the outcome anyone
      // actually asked about.
      if (doc.kind === "slice" && doc.journey) {
        edges.SATISFIES.push({ from: doc.id, to: doc.journey });
      }
      if (doc.kind === "journey" && doc.vertical) {
        edges.SERVES.push({ from: doc.id, to: doc.vertical });
      }
    }

    const derived = deriveStatuses(corpus);

    return {
      nodes: {
        Area: [...declaredAreas(corpus)].sort().map((area) => ({ id: area })),
        Release: [...releases].sort().map((id) => ({ id })),
        Vertical: docsOf("vertical").map((doc) => ({
          id: doc.vertical,
          doc: doc.id,
          status: derived.vertical.get(doc.id) ?? null,
          path: doc.filePath,
        })),
        Journey: docsOf("journey").map((doc) => ({
          id: doc.id,
          vertical: doc.vertical ?? null,
          status: derived.journey.get(doc.id) ?? null,
          path: doc.filePath,
        })),
        Slice: docsOf("slice").map((doc) => ({
          id: doc.id,
          area: doc.area ?? null,
          release: doc.release ?? null,
          sliceOf: doc.sliceOf ?? null,
          vertical: doc.vertical ?? null,
          journey: doc.journey ?? null,
          status: derived.slice.get(doc.id) ?? null,
          path: doc.filePath,
        })),
        Contract: docsOf("contract").map((doc) => ({
          id: doc.id,
          area: doc.area ?? null,
          source: doc.source ?? null,
          path: doc.filePath,
        })),
        Adr: docsOf("adr").map((doc) => ({ id: doc.id, path: doc.filePath })),
        Ticket: tickets.map((ticket) => ({
          id: ticket.id,
          title: ticket.title ?? null,
          status: ticket.status ?? null,
          milestone: ticket.milestone ?? null,
          area: one(ticket, "area"),
          kind: one(ticket, "kind"),
          vertical: one(ticket, "vertical"),
          release: one(ticket, "release"),
          horizon: one(ticket, "horizon"),
          maturity: one(ticket, "maturity"),
          criteria: acCount(ticket),
          path: ticket.filePath,
        })),
      },
      edges,
    };
  }

  // An index nobody regenerates is the stale-index failure this whole structure
  // exists to end.
  function validateIndex(corpus, repoRoot) {
    const file = path.join(repoRoot, INDEX_PATH);
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    return current === renderIndex(corpus)
      ? []
      : [
          {
            rule: "index-up-to-date",
            file: INDEX_PATH,
            message: `out of date with the corpus — run \`${config.index.command}\``,
          },
        ];
  }

  // A declared manifest the reader cannot read indexes no commands, so every
  // pointer at that runner fails to resolve — and the violation lands on the
  // tickets, reading as "this ticket names a command that does not exist" across
  // the whole corpus. The cause is one line of config, so the config is what gets
  // named. `readCommandCorpus` stays silent for the same reason: with this rule
  // reporting the real fault, failing closed there is correct rather than
  // mysterious.
  //
  // `readable`, not `exists`: a directory at that path exists and still cannot be
  // read as a manifest. Asking the narrower question here is what keeps the two
  // in step — `readCommandCorpus` skips exactly what this rule reports, so the
  // gate names the config line instead of dying on EISDIR.
  function validateConfig(repoRoot) {
    const violations = [];
    for (const source of config.commands) {
      const file = path.join(repoRoot, ...source.manifest.split("/"));
      if (readIfPossible(file) === null) {
        violations.push({
          rule: "config-command-manifest-readable",
          file: CONFIG_FILE,
          message: `commands[${JSON.stringify(source.prefix)}].manifest ${source.manifest} is not a readable file, so every ${source.prefix}: pointer resolves to nothing`,
        });
      }
    }
    return violations;
  }

  function runChecks(corpus, repoRoot) {
    return [
      ...validateConfig(repoRoot),
      ...validateDocs(corpus),
      ...validateTickets(corpus, repoRoot),
      ...validateSlices(corpus),
      ...validateSpecs(corpus, repoRoot),
      ...validateJourneys(corpus, repoRoot),
      ...validateVerticals(corpus),
      ...validateIndex(corpus, repoRoot),
    ];
  }

  return {
    config,
    INDEX_PATH,
    GRAPH_PATH,
    TASKS_DIR,
    DOCS_DIR,
    VERTICALS,
    INTERNAL_VERTICALS,
    EVIDENCE_POINTER,
    RELEASE_BEING_CUT,
    RELEASE_CUT_NEXT,
    compareReleases,
    parseFrontmatter,
    parseTicketFile,
    parseDocFile,
    parseVerifyFile,
    readCorpus,
    readTestCorpus,
    readCommandCorpus,
    // Exported so the packet resolves a pointer the way the gate does. Two
    // readers with their own idea of what a target means is how five valid
    // `mage:` pointers came to be printed as unresolved evidence by one reader
    // and accepted by the other.
    resolvesToProof,
    declaredAreas,
    evidencePointers,
    axis,
    ticketAxis: axis,
    collectOrphans,
    deriveSliceStatus,
    deriveJourneyStatus,
    deriveVerticalStatus,
    deriveHorizon,
    deriveStatuses,
    validateConfig,
    validateDocs,
    validateTickets,
    validateSlices,
    validateSpecs,
    validateJourneys,
    validateVerticals,
    validateIndex,
    renderIndex,
    emitGraph,
    runChecks,
  };
}

// Every rule reports its own count. A gate that stops at the first failure
// cannot tell you whether you fixed one thing or everything.
export function formatSummary(violations) {
  const counts = new Map();
  for (const violation of violations) {
    counts.set(violation.rule, (counts.get(violation.rule) ?? 0) + 1);
  }
  const lines = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([rule, count]) => `${String(count).padStart(4)}  ${rule}`);
  return [...lines, `${violations.length} violations`].join("\n");
}
