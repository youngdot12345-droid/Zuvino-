using UnityEngine;

/// <summary>
/// WheelCollider-based vehicle foundation. Requires four WheelColliders
/// and matching wheel mesh transforms to be assigned in the Inspector.
/// Tune torque, steering and suspension per vehicle prefab.
/// </summary>
[RequireComponent(typeof(Rigidbody))]
public sealed class VehicleController : MonoBehaviour
{
    [Header("Input")]
    [SerializeField] private VehicleInput input;

    [Header("Wheel colliders")]
    [SerializeField] private WheelCollider frontLeft;
    [SerializeField] private WheelCollider frontRight;
    [SerializeField] private WheelCollider rearLeft;
    [SerializeField] private WheelCollider rearRight;

    [Header("Wheel meshes")]
    [SerializeField] private Transform frontLeftMesh;
    [SerializeField] private Transform frontRightMesh;
    [SerializeField] private Transform rearLeftMesh;
    [SerializeField] private Transform rearRightMesh;

    [Header("Driving")]
    [SerializeField, Min(0f)] private float motorTorque = 1500f;
    [SerializeField, Min(0f)] private float brakeTorque = 3000f;
    [SerializeField, Min(0f)] private float maxSteerAngle = 30f;
    [SerializeField, Min(1f)] private float maxSpeedKph = 150f;
    [SerializeField, Range(0f, 1f)] private float steeringAtSpeed = 0.45f;

    [Header("Stability")]
    [SerializeField, Min(0f)] private float downforce = 35f;
    [SerializeField] private Vector3 centerOfMassOffset = new Vector3(0f, -0.35f, 0f);

    private Rigidbody body;

    private void Awake()
    {
        body = GetComponent<Rigidbody>();
        body.centerOfMass += centerOfMassOffset;
        body.interpolation = RigidbodyInterpolation.Interpolate;
    }

    private void FixedUpdate()
    {
        if (!HasRequiredWheels()) return;

        float steer = input != null ? input.steering : 0f;
        float throttle = input != null ? input.throttle : 0f;
        float brake = input != null ? input.brake : 0f;

        float speedKph = body.velocity.magnitude * 3.6f;
        float speedFactor = Mathf.InverseLerp(0f, maxSpeedKph, speedKph);
        float steerLimit = Mathf.Lerp(1f, steeringAtSpeed, speedFactor);

        frontLeft.steerAngle = steer * maxSteerAngle * steerLimit;
        frontRight.steerAngle = steer * maxSteerAngle * steerLimit;

        float speedLimitFactor = speedKph >= maxSpeedKph ? 0f : 1f;
        float torque = throttle * motorTorque * speedLimitFactor;
        rearLeft.motorTorque = torque;
        rearRight.motorTorque = torque;

        float appliedBrake = brake * brakeTorque;
        frontLeft.brakeTorque = appliedBrake;
        frontRight.brakeTorque = appliedBrake;
        rearLeft.brakeTorque = appliedBrake;
        rearRight.brakeTorque = appliedBrake;

        body.AddForce(-transform.up * downforce * body.velocity.magnitude,
            ForceMode.Force);
    }

    private void LateUpdate()
    {
        UpdateWheelPose(frontLeft, frontLeftMesh);
        UpdateWheelPose(frontRight, frontRightMesh);
        UpdateWheelPose(rearLeft, rearLeftMesh);
        UpdateWheelPose(rearRight, rearRightMesh);
    }

    private bool HasRequiredWheels()
    {
        return frontLeft != null && frontRight != null &&
               rearLeft != null && rearRight != null;
    }

    private static void UpdateWheelPose(WheelCollider collider, Transform wheelMesh)
    {
        if (collider == null || wheelMesh == null) return;

        collider.GetWorldPose(out Vector3 position, out Quaternion rotation);
        wheelMesh.SetPositionAndRotation(position, rotation);
    }
}
