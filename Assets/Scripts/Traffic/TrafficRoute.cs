using UnityEngine;

namespace ZUNIVO.Traffic
{
    /// <summary>
    /// Ordered waypoint path for ambient highway traffic.
    /// Assign waypoint transforms in travel order in the Inspector.
    /// </summary>
    public sealed class TrafficRoute : MonoBehaviour
    {
        [SerializeField] private Transform[] waypoints;
        [SerializeField] private bool loop = true;

        public int Count => waypoints == null ? 0 : waypoints.Length;
        public bool Loop => loop;

        public Transform GetWaypoint(int index)
        {
            if (waypoints == null || index < 0 || index >= waypoints.Length)
                return null;

            return waypoints[index];
        }

        private void OnDrawGizmos()
        {
            if (waypoints == null || waypoints.Length < 2)
                return;

            Gizmos.color = new Color(1f, 0.72f, 0.12f, 1f);

            for (int i = 0; i < waypoints.Length; i++)
            {
                if (waypoints[i] == null)
                    continue;

                Gizmos.DrawSphere(waypoints[i].position, 0.45f);

                int next = i + 1;
                if (next < waypoints.Length && waypoints[next] != null)
                    Gizmos.DrawLine(waypoints[i].position, waypoints[next].position);
                else if (loop && waypoints[0] != null)
                    Gizmos.DrawLine(waypoints[i].position, waypoints[0].position);
            }
        }
    }
}