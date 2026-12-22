using UnityEngine;

/// <summary>
/// Smooth chase camera for the first vehicle test scene.
/// Place this component on the camera and assign the vehicle target.
/// </summary>
public sealed class VehicleCameraFollow : MonoBehaviour
{
    [SerializeField] private Transform target;
    [SerializeField] private Vector3 offset = new Vector3(0f, 4.5f, -8f);
    [SerializeField, Min(0.01f)] private float positionSmoothTime = 0.18f;
    [SerializeField, Min(0f)] private float lookHeight = 1.2f;
    [SerializeField, Min(0.01f)] private float rotationSpeed = 8f;

    private Vector3 velocity;

    private void LateUpdate()
    {
        if (target == null) return;

        Vector3 desiredPosition = target.TransformPoint(offset);
        transform.position = Vector3.SmoothDamp(
            transform.position, desiredPosition, ref velocity, positionSmoothTime);

        Vector3 lookPoint = target.position + target.up * lookHeight;
        Vector3 direction = lookPoint - transform.position;
        if (direction.sqrMagnitude < 0.001f) return;

        Quaternion desiredRotation = Quaternion.LookRotation(direction, Vector3.up);
        transform.rotation = Quaternion.Slerp(
            transform.rotation, desiredRotation, rotationSpeed * Time.deltaTime);
    }
}
