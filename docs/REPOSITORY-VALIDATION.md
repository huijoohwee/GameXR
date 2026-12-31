---
title: "GameXR validation adoption"
doc_type: "PRD-TAD-ADR-MVP-GTM"
version: "1.0.0"
owner: "GameXR"
date: "2026-09-14"
lang: "en-US"
frontmatter_contract: "required"
load_policy: "on-demand"
continuity_id: "GAMEXR-VALIDATION-ADOPTION-001"
prd_revision: "1.0.0"
tad_revision: "1.0.0"
adr_revision: "1.0.0"
mvp_revision: "1.0.0"
gtm_revision: "1.0.0"
status: "implementation"
---

# GameXR validation adoption

## PRD

`GAMEXR-VALIDATION-ADOPTION-001@1.0.0`: the spatial-runtime maintainer validates
changed inputs through the shared Agentic OS owner. Role/Subject: maintainer.
Action/Verb: validates. Object: exact source and candidate artifacts. Preserve
browser, drone, Apex, native and artifact-round-trip gates while selecting source
checks by their declared dependencies and avoiding duplicate typechecking.

## TAD and ADR

The package and lockfile bind the exact upstream execution revision. Its
`guides/REPOSITORY-VALIDATION.md` owns process bounds, CI event binding and receipts;
`.agentic-os-validation.json` declares GameXR commands only. `npm run check` uses
the shared runner, `check:plan` previews it, and `check:all` requests fresh broad
local validation. `check:source` preserves the original complete command chain.

Candidate generation stays mandatory because the existing CI publishes its
immutable artifact even for documentation changes. `build` already executes
`tsc -b`, so the selected candidate chain preserves type validation once before
release preparation and verification. Behavioral tests run for their declared
inputs; shared or unknown changes select the complete fallback. Installed build
tools and ignored artifact outputs make these groups ineligible for result reuse.

The existing workflow still invokes `npm run check`, which detects CI and verifies
the provider event before fresh execution. All other existing workflow checks and
its required `Integration Gate` stay in place. This first OS profile matches that
observed protection, preserves consumer-owned runtime/release authority, and retains
all cleanup targets. Bootstrap uses an isolated branch before normal lane admission;
it does not create delegated authority or change GitHub protection settings.

Native validation restores the selected iOS Simulator's original boot state as
soon as its tests finish, before visionOS work begins. A previously running device
stays running; a device started by this check stops. Failed restoration retains the
existing final recovery attempt. The visionOS host UI test emits its full Xcode
output so a failed assertion or launch can be diagnosed without another blind run.
This bounded repair changes no test, gate, timeout or native application behavior.

Hosted CI does not run `npm run native:check`; that needs a Mac with matching Xcode
SDKs and stays a local check. The hosted build therefore runs on Linux, so a shortage
of hosted Macs cannot fail a merge. Its browser checks use Playwright's Linux WebKit;
run `npm run test:webkit` on a Mac for Mac-specific browser evidence.

On `main`, the browser and source tests are skipped when Git shows the same tree that the
merged pull request already tested and GitHub records that test as passed within a day. The
release candidate is still built, checked and uploaded for the exact `main` revision, and
the Integration Gate still verifies it. Any difference, error or doubt runs every test.

The spatial browser tests run once per pull request. The full check runs them whenever it
selects `spatial`; before that, their own step reads the same plan and runs them only when it
does not. A failed or unclear plan runs them there. Until 2026-12-31 every broad change ran
all 15 tests twice, which cost 64 to 104 seconds on Linux runners.

The required Integration Gate runs even when candidate generation fails, is
cancelled or is skipped, and requires its dependency's explicit success before
artifact verification. A skipped dependency must never appear as a green merge.

The active drone source snapshot refreshes changed package and native-check fingerprints.
The previous snapshot is archived byte-for-byte, and the existing host validation
report explicitly locates it; those earlier results are not attributed to this candidate.
All other source fingerprints and the original specification remain unchanged.

## MVP

Validate the profile against Git origin and existing protection; inspect affected,
broad and unchanged plans; run the existing checks and require exact protected CI.
After integration, install the committed package and run OS setup to establish the
local trust anchor. A profile file or plan is not evidence of completed enrollment.

## GTM

Measure command counts and elapsed time, separating artifact work and hosted waiting
from source tests. The acceptance boundary is validation and enrollment, with zero
new runtime dependencies or always-loaded guidance. Production publication continues
through the existing release owner described in `docs/RELEASE.md`; buyer demand,
revenue and physical-device certification are not established by these checks.
