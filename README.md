# Horizon-X: NASA Space Apps Engineering Simulation

Horizon-X is an interactive, multi-role 3D engineering simulation and educational platform developed for the NASA Space Apps Challenge. The application guides players through authentic aerospace systems engineering, component-level integration, verification protocols, and orbital launch telemetry for the Hubble Space Telescope (STS-31).

## Live Deployments
- Production (Vercel): https://nasagame.vercel.app
- Alternative (Firebase): https://na-game-sa.web.app

## Documentation
All technical specifications, phase instructions, engineering standards, and reference PDFs are organized in the `docs/` directory:
- Master Index: `docs/README.md`
- Official NASA Resources: `docs/Resorses.md`
- Implemented Resources & Verification: `docs/Implemented_Resorses.md`
- NASA Resources and Citations: `docs/NASA_RESOURCES.md`
- System Specifications: `docs/nasa_space_design_game.pdf`
- Technical References: `docs/nasa_resources.pdf`
- Phase Worksheets: `docs/phases/`
  - Phase 02: `docs/phases/Phase_02_instructions.md`
  - Phase 03: `docs/phases/Phase_03_Worksheet_Instructions.md`
  - Phase 04: `docs/phases/Phase_04_Launch_Simulation_Instructions.md`
  - Phase 05: `docs/phases/Phase_05_Telescope_Targets_Instructions.md`

## Architecture and Department Breakdown
- Mechanical Department (Desk 01): RSU-02 Gyroscopic Canister, SADM Solar Array Drive Mechanism
- Electronic Department (Desk 02): DF-224 Flight Computer PCB, Fine Guidance Sensor (FGS)
- Network Department (Desk 03): High-Gain Antenna (HGA) Microwave Dish, Optical Fiber Splicer Module
- Cleanroom Metrology & Assembly: 3D Hubble Assembly facility with Ground Support Equipment platform
- Orbital Launch Simulation: Space Shuttle Discovery STS-31 trajectory with NASA GMAT R2026a telemetry HUD
- Flight Audit and Debriefing: Six GSFC Engineering Directives (ENG-M01 through ENG-N02)

## Local Development
Run a local static server:
```bash
npx serve .
# or
python -m http.server 8080
```
Open http://localhost:8080 in a modern WebGL-supported browser.

## Test Verification
Run the automated end-to-end flight certification suite:
```bash
node tests/e2e_runner.js
```
All 242 test cases across 14 test suites verify DOM, Three.js 3D viewports, marketplace logistics, keycard security, multiplayer relays, and engineering decision mechanics.
