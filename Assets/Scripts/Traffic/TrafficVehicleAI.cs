using UnityEngine;

namespace ZUNIVO.Traffic
{
    /// <summary>
    /// Lightweight waypoint-following traffic brain.
    /// The vehicle prefab should have a non-kinematic Rigidbody and colliders.
    /// Use a low-poly traffic model and simple colliders for mobile performance.
    /// </summary>
    [RequireComponent(typeof(Rigidbody))]
    public sealed class TrafficVehicleAI : MonoBehaviour
    {
        [Header("Route")]
        [SerializeField] private TrafficRoute route;
        [SerializeField] private int startingWaypoint = 0;
        [SerializeField] private float waypointReachDistance = 7f;

        [Header("Driving")]
        [SerializeField] private float cruiseSpeed = 18f;
        [SerializeField] private float acceleration = 7f;
        [SerializeField] private float brakingAcceleration = 12f;
        [SerializeField] private float turnRate = 75f;
        [SerializeField] private float speedTurnReduction = 0.35f;

        [Header("Obstacle Awareness")]
        [SerializeField] private LayerMask obstacleMask = ~0;
        [SerializeField] private float detectionDistance = 13f;
        [SerializeField] private float detectionRadius = 0.8f;
        [SerializeField] private float obstacleSpeed = 3f;
        [SerializeField] private float sensorHeight = 0.8f;

        private Rigidbody body;
        private int waypointIndex;
        private bool routeFinished;

        private void Awake()
        {
            body = GetComponent<Rigidbody>();
            body.interpolation = RigidbodyInterpolation.Interpolate;
            waypointIndex = Mathf.Max(0, startingWaypoint);
        }

        public void SetRoute(TrafficRoute newRoute, int firstWaypoint = 0)
        {
            route = newRoute;
            waypointIndex = Mathf.Max(0, firstWaypoint);
            routeFinished = false;
        }

        private void FixedUpdate()
        {
            if (route == null || route.Count == 0 || routeFinished)
                return;

            Transform target = route.GetWaypoint(waypointIndex);
            if (target == null)
            {
                AdvanceWaypoint();
                return;
            }

            Vector3 toTarget = target.position - body.position;
            toTarget.y = 0f;

            if (toTarget.sqrMagnitude <= waypointReachDistance * waypointReachDistance)
            {
                AdvanceWaypoint();
                return;
            }

            SteerTowards(toTarget.normalized);
            Drive();
        }

        private void SteerTowards(Vector3 direction)
        {
            if (direction.sqrMagnitude < 0.001f)
                return;

            Quaternion desired = Quaternion.LookRotation(direction, Vector3.up);
            float speedFactor = Mathf.Clamp01(body.velocity.magnitude / Mathf.Max(1f, cruiseSpeed));
            float rate = turnRate * Mathf.Lerp(1f, speedTurnReduction, speedFactor);

            body.MoveRotation(Quaternion.RotateTowards(body.rotation, desired, rate * Time.fixedDeltaTime));
        }

        private void Drive()
        {
            Vector3 origin = body.position + Vector3.up * sensorHeight;
            bool blocked = Physics.SphereCast(
                origin,
                detectionRadius,
                body.transform.forward,
                out RaycastHit hit,
                detectionDistance,
                obstacleMask,
                QueryTriggerInteraction.Ignore);

            // Ignore colliders belonging to this vehicle.
            if (blocked && hit.rigidbody == body)
                blocked = false;

            float targetSpeed = blocked ? obstacleSpeed : cruiseSpeed;
            float currentForwardSpeed = Vector3.Dot(body.velocity, body.transform.forward);

            if (currentForwardSpeed < targetSpeed)
            {
                body.AddForce(body.transform.forward * acceleration, ForceMode.Acceleration);
            }
            else if (currentForwardSpeed > targetSpeed)
            {
                body.AddForce(-body.transform.forward * brakingAcceleration, ForceMode.Acceleration);
            }

            if (blocked && currentForwardSpeed > targetSpeed + 1f)
            {
                Vector3 braking = -body.velocity.normalized * brakingAcceleration;
                body.AddForce(braking, ForceMode.Acceleration);
            }
        }

        private void AdvanceWaypoint()
        {
            waypointIndex++;

            if (waypointIndex >= route.Count)
            {
                if (route.Loop)
                    waypointIndex = 0;
                else
                    routeFinished = true;
            }
        }
    }
}