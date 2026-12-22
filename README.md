# ZUNIVO

ZUNIVO is a mobile-first 3D gaming platform focused on driving and racing, with a visual target inspired by the scale and variety of Payback 2.

## Current development milestone: highway environment foundation

The repository now includes a procedural highway scene builder at `Assets/Scripts/Environment/HighwayEnvironmentBuilder.cs`. It creates:
- A long four-lane asphalt highway with shoulders, broken lane dividers, continuous edge lines, and centre reflectors.
- Roadside guardrails and supports.
- Streetlight poles and heads.
- Grass terrain, roadside trees, and distant building silhouettes.
- Directional sunlight, soft shadows, ambient lighting, and distance fog.

The environment builder is a fast scene-blockout foundation. Its generated roadside props are simple geometry, not final photorealistic art. The next visual pass must replace them with detailed PBR road surfaces, authentic barriers, high-quality trees/buildings, decals, and a suitable sky/lighting setup.

## Vehicle foundation

The first Unity C# vehicle scripts are in `Assets/Scripts/Vehicle/`:
- `VehicleInput.cs` — keyboard input plus public methods for mobile touch controls.
- `VehicleController.cs` — four-wheel WheelCollider driving, steering, braking, and basic stability force.
- `VehicleCameraFollow.cs` — smooth third-person chase camera.

## Assemble the first Unity scene

This repository contains Unity scripts, not a complete Unity-generated project or playable scene yet.

1. Create a Unity 3D (URP) project in Unity Hub.
2. Copy this repository's `Assets/Scripts` folder into the Unity project's `Assets` folder.
3. Create an empty GameObject named `HighwayEnvironment`, add `HighwayEnvironmentBuilder`, and leave `Build On Start` enabled.
4. Press Play to generate the highway environment. For an edit-time build, use the component's context menu: **Build ZUNIVO Highway**.
5. Add the vehicle root with a Rigidbody, VehicleController, four WheelColliders, visible wheel meshes, and VehicleInput.
6. Add a camera with VehicleCameraFollow and assign the vehicle as its target.
7. Connect mobile UI controls to VehicleInput's SetSteering, SetThrottle, and SetBrake methods; reset values when touch is released.

## Next stages

1. Replace the blockout road and scenery with detailed, realistic art assets and road markings.
2. Add a high-quality car model, wheel setup, materials, and vehicle audio.
3. Tune handling and profile performance on real Android devices.
4. Expand to trucks, motorcycles, more routes, and online game modes.

## Quality goals

Prioritise clear visuals, responsive controls, stable frame rates, and reliable behaviour on supported Android hardware. Scale effects and scenery detail to device capability. The scripts still require Unity scene assembly, compilation, tuning, and Android device testing before the game can be called playable or production-ready.
