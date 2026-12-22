# ZUNIVO

ZUNIVO is a mobile-first 3D gaming platform focused on driving and racing.

## Fresh project direction

The current `main` branch is a clean restart for a driving and racing game. The old social-app implementation is not part of the current working tree.

## Current development milestone: vehicle foundation

The first Unity C# foundation is now in `Assets/Scripts/Vehicle/`:
- `VehicleInput.cs` — keyboard input plus public methods for mobile touch controls.
- `VehicleController.cs` — four-wheel WheelCollider driving, steering, braking, and basic stability force.
- `VehicleCameraFollow.cs` — smooth third-person chase camera.
- `.gitignore` — ignores Unity-generated and local IDE files.

## Unity scene setup

This repository currently contains the starter scripts, not a complete Unity-generated project or playable scene.

To assemble the first test scene in Unity:
1. Create a new Unity 3D (URP) project using Unity Hub.
2. Copy this repository's `Assets/Scripts` folder into the project.
3. Create a simple test car root with a Rigidbody and VehicleController.
4. Add four WheelColliders and assign them, plus the visible wheel meshes, in the Inspector.
5. Add VehicleInput to the car and assign it to VehicleController.
6. Add a Camera with VehicleCameraFollow and assign the car as its target.
7. Add a flat test surface and barriers, then tune suspension, mass, torque, and braking before building for Android.

For mobile UI, connect touch controls to VehicleInput's SetSteering, SetThrottle, and SetBrake methods, and reset the relevant values on pointer release.

## Planned next stages

1. Build and validate the first drivable test scene.
2. Add a detailed vehicle model and a polished road environment.
3. Profile and optimise on real Android hardware.
4. Expand to trucks, motorcycles, additional environments, and online game modes.

## Quality goals

Prioritise stable frame rates, clear visuals, responsive controls, and reliable behaviour on supported Android hardware. High-end visual effects must scale down gracefully on lower-powered phones.

The scripts are a starting foundation and still require Unity scene assembly, tuning, compilation, and device testing before they can be called playable or production-ready.
