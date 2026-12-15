#!/usr/bin/env node
// This project's binding of the portable backlog architecture: load
// `backlog-architecture.config.json`, bind the generator to it, and expose the
// CLI the push gate runs.
//
// Nothing project-shaped belongs here. The vocabulary lives in the config, the
// rules live in ./backlog-architecture.mjs, and this file is the seam between
// them — which is what lets a second project take both files unchanged.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  CONFIG_FILE,
  createArchitecture,
  DEFAULT_CONFIG,
  formatSummary,
  loadConfig,
} from "./backlog-architecture.mjs";

// The config sits at the project root, not beside the caller's cwd: the gate
// must read the same vocabulary whichever directory it is invoked from.
//
// Found by walking up rather than assuming one directory above this file. A
// project may install the generator at `tools/backlog/`, and guessing there
// would load no config at all — which fails silently as an empty vocabulary
// rather than loudly as a missing file.
function findProjectRoot(start) {
  let dir = start;
  for (;;) {
    // Both landmarks are checked at each level, nearest first. Looking for a
    // config all the way up before considering a corpus walked straight past a
    // nested default-config project into whichever ancestor had a config.
    if (
      fs.existsSync(path.join(dir, CONFIG_FILE)) ||
      [DEFAULT_CONFIG.paths.tasks, DEFAULT_CONFIG.paths.docs].some((relative) =>
        fs.existsSync(path.join(dir, ...relative.split("/"))),
      )
    ) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      // Neither landmark anywhere above: fall back to where a single-level
      // `scripts/` install would have put the root.
      return path.resolve(start, "..");
    }
    dir = parent;
  }
}

// From the invoked path when this file IS the command, so a project that installs
// the generator as a symlink to a shared copy is rooted at the project rather
// than beside the shared files. Imported as a library, the module's own location
// is the only thing to go on.
function entryDirectory() {
  const entry = process.argv[1];
  if (entry && fs.existsSync(entry)) {
    const real = fs.realpathSync(entry);
    if (real === fileURLToPath(import.meta.url)) {
      return path.dirname(path.resolve(entry));
    }
  }
  return path.dirname(fileURLToPath(import.meta.url));
}

const PROJECT_ROOT = findProjectRoot(entryDirectory());

const architecture = createArchitecture(loadConfig(PROJECT_ROOT));


// Re-exported so every reader — the gate, the packet generator, the flow report,
// the tests — reads one bound architecture. Two readers disagreeing about what a
// label means is the defect this whole index exists to prevent.
export const {
  config,
  INDEX_PATH,
  VERTICALS,
  INTERNAL_VERTICALS,
  EVIDENCE_POINTER,
  RELEASE_BEING_CUT,
  RELEASE_CUT_NEXT,
  compareReleases,
  parseFrontmatter,
  parseTicketFile,
  parseDocFile,
  readCorpus,
  readTestCorpus,
  readCommandCorpus,
  resolvesToProof,
  validateConfig,
  declaredAreas,
  evidencePointers,
  axis,
  ticketAxis,
  collectOrphans,
  deriveSliceStatus,
  deriveJourneyStatus,
  deriveVerticalStatus,
  deriveHorizon,
  deriveStatuses,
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
} = architecture;
export { formatSummary };

// Written beside the target and renamed over it, so a destination that is a hard
// link keeps its other names. The staging name is unique per call and removed on
// failure: a fixed one left behind by an interrupted run would block every later
// regeneration until someone deleted it by hand.
// Configured paths are checked here as well as at scaffold time: the config is a
// file a project edits, and a `..` in it would otherwise take every output out of
// the project. Ancestors are inspected before any directory is created, because
// mkdir through a symlink mutates the external tree before a later check can
// refuse the write.
function containedTarget(target) {
  const resolved = path.resolve(target);
  if (
    resolved !== PROJECT_ROOT &&
    !resolved.startsWith(`${PROJECT_ROOT}${path.sep}`)
  ) {
    throw new Error(
      `${resolved} is outside ${PROJECT_ROOT} — refusing to write there`,
    );
  }
  for (
    let dir = resolved;
    dir !== PROJECT_ROOT && dir.startsWith(PROJECT_ROOT);
    dir = path.dirname(dir)
  ) {
    try {
      if (fs.lstatSync(dir).isSymbolicLink()) {
        throw new Error(
          `${path.relative(PROJECT_ROOT, dir)} is a symlink — refusing to write through it`,
        );
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }
  }
  return resolved;
}

function replace(target, contents) {
  containedTarget(target);

  const staging = `${target}.${process.pid}.${counter++}.tmp`;
  const handle = fs.openSync(staging, "wx");
  try {
    fs.writeFileSync(handle, contents);
    fs.closeSync(handle);
    fs.renameSync(staging, target);
  } catch (error) {
    try {
      fs.rmSync(staging, { force: true });
    } catch {}
    throw error;
  }
}

let counter = 0;

function main() {
  // The project root, not the caller's cwd. The config is already found by
  // walking up from this file, so reading the corpus from wherever the command
  // happened to be typed would have the gate check one project with another
  // project's vocabulary — or, from an unrelated directory, fail on ENOENT.
  const repoRoot = PROJECT_ROOT;
  const corpus = architecture.readCorpus(repoRoot);

  if (process.argv.includes("--emit-graph")) {
    const file = architecture.GRAPH_PATH;
    // Contained BEFORE the mkdir: creating the parent through a symlinked
    // ancestor already mutates the external tree.
    containedTarget(path.join(repoRoot, file));
    fs.mkdirSync(path.dirname(path.join(repoRoot, file)), { recursive: true });
    const graph = architecture.emitGraph(corpus);
    // Staged and renamed: writing the graph in place would truncate every other
    // name for that inode if the destination is a hard link.
    replace(path.join(repoRoot, file), `${JSON.stringify(graph, null, 2)}\n`);
    const nodes = Object.values(graph.nodes).reduce(
      (n, list) => n + list.length,
      0,
    );
    const links = Object.values(graph.edges).reduce(
      (n, list) => n + list.length,
      0,
    );
    process.stdout.write(`wrote ${file} — ${nodes} nodes, ${links} edges\n`);
    return 0;
  }

  if (process.argv.includes("--check")) {
    const violations = architecture.runChecks(corpus, repoRoot);
    const detail = violations.map(
      (v) => `  ${v.rule}: ${v.file}: ${v.message}`,
    );
    // One write — a truncating reader (`| head`) must not blow up the run with EPIPE.
    process.stdout.write([formatSummary(violations), ...detail, ""].join("\n"));
    return violations.length === 0 ? 0 : 1;
  }

  const indexFile = containedTarget(
    path.join(repoRoot, architecture.INDEX_PATH),
  );
  // The graph path already did this; the index did not, so configuring an index
  // under a directory that does not exist yet died on ENOENT.
  fs.mkdirSync(path.dirname(indexFile), { recursive: true });
  replace(indexFile, architecture.renderIndex(corpus));
  process.stdout.write(
    `wrote ${architecture.INDEX_PATH} — ${corpus.tickets.size} tickets, ${corpus.docs.size} docs\n`,
  );
  return 0;
}

// Compared as real paths: a project reached through a symlinked directory —
// every macOS temp directory, for one — gives an argv[1] that never equals this
// module's own resolved URL, and the CLI would exit 0 having done nothing.
function invokedDirectly() {
  const entry = process.argv[1];
  if (!entry || !fs.existsSync(entry)) {
    return false;
  }
  return fs.realpathSync(entry) === fileURLToPath(import.meta.url);
}

if (invokedDirectly()) {
  process.exitCode = main();
}
