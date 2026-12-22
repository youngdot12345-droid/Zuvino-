using UnityEngine;

/// <summary>
/// Input state shared by keyboard/gamepad and on-screen mobile controls.
/// Mobile UI buttons can call the public methods below using EventTrigger
/// or pointer down/up events.
/// </summary>
public sealed class VehicleInput : MonoBehaviour
{
    [Range(-1f, 1f)] public float steering;
    [Range(0f, 1f)] public float throttle;
    [Range(0f, 1f)] public float brake;

    [Header("Keyboard")]
    [SerializeField] private bool enableKeyboard = true;

    private void Update()
    {
        if (!enableKeyboard) return;

        float horizontal = Input.GetAxisRaw("Horizontal");
        float vertical = Input.GetAxisRaw("Vertical");

        steering = Mathf.Abs(horizontal) > 0.01f ? horizontal : steering;
        if (Mathf.Abs(horizontal) > 0.01f) steering = horizontal;
        else steering = Mathf.MoveTowards(steering, 0f, Time.deltaTime * 2.5f);

        throttle = Mathf.Clamp01(vertical);
        brake = vertical < -0.01f ? Mathf.Abs(vertical) : 0f;
    }

    public void SetSteering(float value) => steering = Mathf.Clamp(value, -1f, 1f);
    public void SetThrottle(float value) => throttle = Mathf.Clamp01(value);
    public void SetBrake(float value) => brake = Mathf.Clamp01(value);

    public void ClearThrottle() => throttle = 0f;
    public void ClearBrake() => brake = 0f;
    public void CenterSteering() => steering = 0f;
}
