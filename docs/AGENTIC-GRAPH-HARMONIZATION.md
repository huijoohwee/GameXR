# AgenticGraph shared-utility harmonization

AgenticGraph is the backend SSOT for Apple spatial input, deterministic flight, and follow-camera projection. GameXR differs only in frontend visuals, interaction presentation, scene configuration, and local persistence.

## Protected Graph pins — reference implementation

All three archives were built from protected Graph revision `541cc3d9efe53b92097c1984c2f41f6cc31868c7`, using Node 24.15.0 and npm 11.12.1. Two clean builds produced identical bytes.

| Package | Archive SHA-256 |
|---|---|
| `@agentic-graph/apple-spatial-input` | `ed1fe56f0dab852af6077b23e279483fa1463b5af9a82e3f4aa6270df3f60d26` |
| `grph-shared` (Game OS subpaths) | `8958f49f87208e6a0f89c573d7e88d3e96036a0b04a9ae590eff420c38492956` |
| `@agentic-graph/spatial-review` | `ee3847a40c5017f157ae6864c61f819782a42f8658d1a642b86e29828a288b42` |

Graph's packer projects the Game OS entry points and spatial review separately. The original IndexedDB database retains the version 1 wire format across browser rollback. GameXR selects it through the Graph storage adapter. The SwiftPM provider URL remains `https://github.com/huijoohwee/knowgrph.git`. Protected source admission and native qualification govern adoption.

## Ownership boundary

AgenticGraph owns permission-safe Safari sensor lifecycle, calibration/filter math, input normalization, deterministic flight integration, follow-camera target resolution, Swift spatial core, and RealityKit flight integration. GameXR adapters translate its user-configurable scene manifest into those canonical profiles and project results into Three.js, SwiftUI, and RealityView visuals.

GameXR's runtime/WebMCP inspection may report the actual Three.js chase-camera `position`, `quaternion`, `lookTarget`, and `fieldOfViewDegrees`. Those fields observe the frontend projection after AgenticGraph resolves the follow target; they do not duplicate, patch, or supersede AgenticGraph camera behavior.

GameXR contains no duplicate Apple filter, browser sensor lifecycle, flight integrator, follow-camera resolver, RealityKit flight system, or canonical schema source. The build copies the installed package schema into the release output; it does not maintain a downstream fork.

The source-owned visionOS host owns the default `.full` `ImmersiveSpace`, recovery-only `WindowGroup`, scene-role `Info.plist`, canonical-manifest resource bundling, deterministic frontend world projection, and UI-test wiring only. Its backend dependency is local `GameXRNative`, whose workspace resolution retains the same immutable AgenticGraph revision. The immersive root contains one visual world and one AgenticGraph-controlled ship; the host introduces no second manifest, asset resolver, spatial-input implementation, flight model, camera resolver, or RealityKit flight system. The host forwards Pause, Fly, absolute throttle, Brake, and Reset actions to the coordinator.

The versioned cross-runtime fixture verifies the complete default-world placement stream at digest `14237543821781407139` plus ship, four-segment 120-tick AgenticGraph flight, procedural-animation, and engine-audio target contracts in TypeScript and Swift. That evidence preserves AgenticGraph ownership: GameXR supplies frontend projection and test vectors, while the canonical integrator, camera resolver, and RealityKit flight system remain upstream. The native camera adapter continues to map the manifest into that upstream resolver. The fixture proves source-contract parity, not identical Three.js/RealityKit pixels, Web Audio/AVFAudio samples, or browser/deployed-product parity.

## Update procedure

### Drone bench ownership — reference implementation

The separate drone host prototype owns device-facing command admission, absolute
setpoints, bench range/dead-zone policy, transport and receiver-fixture lifecycle.
It reuses the pinned spatial clamp; it adds no sensor filter, flight integrator or
camera algorithm. GameXR game/WebMCP controls have no reference to the drone output
sink. A future aircraft owns its onboard flight dynamics and actuation in a separate
firmware project; the fixture does not change AgenticGraph's shared game ownership.

### Shared dependency update

Admit the protected Graph revision first. Build and pack the Apple workspace. Run Graph's `grph-shared/scripts/pack-spatial-review.mjs` with the output directory for spatial review and again with `--game-os` for the saved-world runtime. Repeat from a second clean extraction. Compare all three archives, update npm and SwiftPM together, regenerate `native/Package.resolved`, then run the browser, Apex and native gates.

## Saved scene review policy — reference implementation

`GAMEXR-SCENE-REVIEW-001@0.1.0` consumes the independent internal package
`@agentic-graph/spatial-review@0.1.0`. Its owner is Graph's
`grph-shared/src/spatial-review/index.ts`; `grph-shared/scripts/pack-spatial-review.mjs`
projects only the compiled module, declaration and manifest. This is the same pure policy that
Graph imports, with no Canvas runtime, renderer, dependency, network request or downstream fork.

The spatial policy manifest binds its exact owner source digest and the common revision above. The archive test checks package membership, identity and lock integrity.
