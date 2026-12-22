using UnityEngine;

/// <summary>
/// Builds a mobile-friendly highway environment for the first ZUNIVO driving scene.
/// This is a scene foundation: replace the generated roadside props with authored
/// PBR assets before calling the environment production-ready.
/// </summary>
[DisallowMultipleComponent]
public sealed class HighwayEnvironmentBuilder : MonoBehaviour
{
    [Header("Highway dimensions")]
    [Min(100f)] public float roadLength = 700f;
    [Min(8f)] public float roadWidth = 18f;
    [Min(1f)] public float shoulderWidth = 2.5f;
    [Min(1f)] public float segmentLength = 20f;

    [Header("Roadside environment")]
    [Min(10f)] public float scenerySpacing = 32f;
    [Min(1)] public int sceneryCountPerSide = 18;
    public bool buildStreetLights = true;
    public bool buildRoadsideTrees = true;
    public bool buildDistantBuildings = true;

    [Header("Build")]
    public bool buildOnStart = true;
    public bool clearPreviousBuild = true;

    private Transform generatedRoot;
    private Material asphalt;
    private Material shoulder;
    private Material lanePaint;
    private Material concrete;
    private Material grass;
    private Material foliage;
    private Material trunk;
    private Material glass;
    private Material building;

    private void Start()
    {
        if (buildOnStart) Build();
    }

    [ContextMenu("Build ZUNIVO Highway")]
    public void Build()
    {
        if (clearPreviousBuild)
        {
            Transform old = transform.Find("ZUNIVO_Highway_Generated");
            if (old != null)
            {
                if (Application.isPlaying) Destroy(old.gameObject);
                else DestroyImmediate(old.gameObject);
            }
        }

        generatedRoot = new GameObject("ZUNIVO_Highway_Generated").transform;
        generatedRoot.SetParent(transform, false);

        CreateMaterials();
        BuildGround();
        BuildRoad();
        BuildRoadsideSafety();
        BuildRoadSigns();
        BuildOverheadGantries();
        BuildScenery();
        SetupLightingAndAtmosphere();
    }

    private void CreateMaterials()
    {
        asphalt = MakeMaterial("Road | dark asphalt", new Color(0.105f, 0.115f, 0.12f), 0.12f, 0.05f);
        shoulder = MakeMaterial("Road | concrete shoulder", new Color(0.34f, 0.35f, 0.34f), 0.08f, 0.0f);
        lanePaint = MakeMaterial("Road | reflective lane paint", new Color(0.88f, 0.86f, 0.72f), 0.25f, 0.0f);
        concrete = MakeMaterial("Safety barrier | concrete", new Color(0.48f, 0.49f, 0.47f), 0.12f, 0.0f);
        grass = MakeMaterial("Terrain | natural green", new Color(0.16f, 0.25f, 0.13f), 0.0f, 0.0f);
        foliage = MakeMaterial("Trees | deep green", new Color(0.10f, 0.22f, 0.10f), 0.0f, 0.0f);
        trunk = MakeMaterial("Trees | bark", new Color(0.24f, 0.15f, 0.09f), 0.0f, 0.0f);
        glass = MakeMaterial("Buildings | blue tinted windows", new Color(0.12f, 0.22f, 0.28f), 0.45f, 0.15f);
        building = MakeMaterial("Buildings | warm concrete", new Color(0.48f, 0.45f, 0.39f), 0.08f, 0.0f);
    }

    private Material MakeMaterial(string materialName, Color color, float smoothness, float metallic)
    {
        Shader shader = Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null) shader = Shader.Find("Standard");
        Material material = new Material(shader);
        material.name = materialName;
        material.color = color;
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", smoothness);
        if (material.HasProperty("_Metallic")) material.SetFloat("_Metallic", metallic);
        return material;
    }

    private void BuildGround()
    {
        float totalWidth = roadWidth + shoulderWidth * 2f + 90f;
        CreateCube("Terrain base", new Vector3(0f, -0.65f, roadLength * 0.5f),
            new Vector3(totalWidth, 1f, roadLength + 100f), grass);
        CreateCube("Left concrete shoulder", new Vector3(-(roadWidth + shoulderWidth) * 0.5f, -0.02f, roadLength * 0.5f),
            new Vector3(shoulderWidth, 0.18f, roadLength), shoulder);
        CreateCube("Right concrete shoulder", new Vector3((roadWidth + shoulderWidth) * 0.5f, -0.02f, roadLength * 0.5f),
            new Vector3(shoulderWidth, 0.18f, roadLength), shoulder);
    }

    private void BuildRoad()
    {
        CreateCube("Main asphalt carriageway", new Vector3(0f, 0f, roadLength * 0.5f),
            new Vector3(roadWidth, 0.22f, roadLength), asphalt);

        // Four-lane markings: broken white separators and continuous outer edge lines.
        float laneWidth = roadWidth / 4f;
        for (int lane = 1; lane <= 3; lane++)
        {
            float x = -roadWidth * 0.5f + laneWidth * lane;
            for (float z = 6f; z < roadLength; z += 18f)
                CreateCube("Broken lane marking", new Vector3(x, 0.125f, z),
                    new Vector3(0.13f, 0.025f, 8f), lanePaint);
        }

        CreateCube("Left road edge line", new Vector3(-roadWidth * 0.5f + 0.35f, 0.13f, roadLength * 0.5f),
            new Vector3(0.16f, 0.025f, roadLength), lanePaint);
        CreateCube("Right road edge line", new Vector3(roadWidth * 0.5f - 0.35f, 0.13f, roadLength * 0.5f),
            new Vector3(0.16f, 0.025f, roadLength), lanePaint);

        // Subtle central divider reflectors.
        for (float z = 12f; z < roadLength; z += 28f)
            CreateCube("Centre reflector", new Vector3(0f, 0.15f, z),
                new Vector3(0.22f, 0.035f, 0.55f), lanePaint);
    }

    private void BuildRoadsideSafety()
    {
        for (int side = -1; side <= 1; side += 2)
        {
            float x = side * (roadWidth * 0.5f + shoulderWidth + 0.45f);
            CreateCube("Continuous highway guardrail", new Vector3(x, 0.72f, roadLength * 0.5f),
                new Vector3(0.22f, 0.34f, roadLength), concrete);

            for (float z = 5f; z < roadLength; z += 5f)
                CreateCube("Guardrail support", new Vector3(x, 0.38f, z),
                    new Vector3(0.28f, 0.72f, 0.24f), concrete);

            if (buildStreetLights)
            {
                for (float z = 25f; z < roadLength; z += 55f)
                {
                    float lampX = side * (roadWidth * 0.5f + shoulderWidth + 2.4f);
                    CreateCube("Streetlight pole", new Vector3(lampX, 4.2f, z),
                        new Vector3(0.16f, 8.4f, 0.16f), concrete);
                    CreateCube("Streetlight arm", new Vector3(lampX - side * 0.9f, 8.25f, z),
                        new Vector3(1.9f, 0.13f, 0.16f), concrete);
                    CreateCube("Streetlight head", new Vector3(lampX - side * 1.75f, 8.15f, z),
                        new Vector3(0.55f, 0.16f, 0.35f), lanePaint);
                }
            }
        }
    }

    private void BuildScenery()
    {
        for (int i = 0; i < sceneryCountPerSide; i++)
        {
            float z = 20f + i * scenerySpacing;
            if (z > roadLength - 10f) break;

            for (int side = -1; side <= 1; side += 2)
            {
                float x = side * (roadWidth * 0.5f + shoulderWidth + 13f + (i % 3) * 5f);
                if (buildRoadsideTrees && i % 3 != 1) CreateTree(x, z, 0.85f + (i % 4) * 0.12f);
                if (buildDistantBuildings && i % 5 == 2) CreateBuilding(side * (roadWidth * 0.5f + 35f), z + 12f, 10f + (i % 4) * 3f);
            }
        }
    }

    private void CreateTree(float x, float z, float scale)
    {
        GameObject tree = new GameObject("Roadside tree");
        tree.transform.SetParent(generatedRoot, false);
        tree.transform.position = new Vector3(x, 0f, z);
        tree.transform.localScale = Vector3.one * scale;

        GameObject stem = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        stem.name = "Trunk";
        stem.transform.SetParent(tree.transform, false);
        stem.transform.localPosition = new Vector3(0f, 1.5f, 0f);
        stem.transform.localScale = new Vector3(0.28f, 1.5f, 0.28f);
        stem.GetComponent<Renderer>().sharedMaterial = trunk;

        GameObject crown = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        crown.name = "Foliage";
        crown.transform.SetParent(tree.transform, false);
        crown.transform.localPosition = new Vector3(0f, 3.5f, 0f);
        crown.transform.localScale = new Vector3(2.3f, 2.7f, 2.3f);
        crown.GetComponent<Renderer>().sharedMaterial = foliage;
    }

    private void CreateBuilding(float x, float z, float height)
    {
        CreateCube("Distant roadside building", new Vector3(x, height * 0.5f, z),
            new Vector3(9f, height, 12f), building);
        for (float y = 2f; y < height - 1f; y += 3f)
            CreateCube("Building window band", new Vector3(x, y, z - 6.08f),
                new Vector3(7.2f, 1.1f, 0.08f), glass);
    }

    private void SetupLightingAndAtmosphere()
    {
        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(0.48f, 0.58f, 0.70f);
        RenderSettings.ambientEquatorColor = new Color(0.34f, 0.36f, 0.32f);
        RenderSettings.ambientGroundColor = new Color(0.18f, 0.17f, 0.14f);
        RenderSettings.fog = true;
        RenderSettings.fogColor = new Color(0.66f, 0.72f, 0.77f);
        RenderSettings.fogMode = FogMode.Linear;
        RenderSettings.fogStartDistance = 180f;
        RenderSettings.fogEndDistance = 650f;

        Light sun = RenderSettings.sun;
        if (sun == null)
        {
            GameObject sunObject = new GameObject("ZUNIVO sun");
            sun = sunObject.AddComponent<Light>();
            sun.type = LightType.Directional;
            sunObject.transform.rotation = Quaternion.Euler(42f, -32f, 0f);
            RenderSettings.sun = sun;
        }
        sun.intensity = 1.15f;
        sun.shadows = LightShadows.Soft;
    }


    private void BuildRoadSigns()
    {
        Material signFace = MakeMaterial("Road signs | reflective green", new Color(0.025f, 0.24f, 0.12f), 0.35f, 0.0f);
        Material signWhite = MakeMaterial("Road signs | reflective white", new Color(0.92f, 0.92f, 0.86f), 0.25f, 0.0f);
        Material signBlue = MakeMaterial("Road signs | service blue", new Color(0.04f, 0.18f, 0.42f), 0.25f, 0.0f);

        for (int i = 0; i < 4; i++)
        {
            float z = 95f + i * 145f;
            if (z >= roadLength - 12f) break;
            int side = i % 2 == 0 ? -1 : 1;
            float x = side * (roadWidth * 0.5f + shoulderWidth + 4.2f);
            CreateCube("Highway sign post", new Vector3(x, 3.2f, z),
                new Vector3(0.22f, 6.4f, 0.22f), concrete);
            CreateCube("Highway direction sign", new Vector3(x, 5.2f, z),
                new Vector3(4.8f, 2.1f, 0.18f), signFace);
            CreateCube("Sign reflective header", new Vector3(x, 6.05f, z - 0.105f),
                new Vector3(4.35f, 0.09f, 0.035f), signWhite);
            if (i % 2 == 1)
                CreateCube("Services information panel", new Vector3(x, 2.0f, z + 3f),
                    new Vector3(2.7f, 1.3f, 0.16f), signBlue);
        }
    }

    private void BuildOverheadGantries()
    {
        Material gantryMetal = MakeMaterial("Gantry | coated steel", new Color(0.28f, 0.31f, 0.33f), 0.55f, 0.65f);
        Material gantryPanel = MakeMaterial("Gantry | sign panels", new Color(0.025f, 0.22f, 0.12f), 0.3f, 0.0f);

        for (float z = 175f; z < roadLength - 20f; z += 230f)
        {
            float postX = roadWidth * 0.5f + shoulderWidth + 1.2f;
            CreateCube("Overhead gantry left column", new Vector3(-postX, 5.3f, z),
                new Vector3(0.45f, 10.6f, 0.45f), gantryMetal);
            CreateCube("Overhead gantry right column", new Vector3(postX, 5.3f, z),
                new Vector3(0.45f, 10.6f, 0.45f), gantryMetal);
            CreateCube("Overhead gantry crossbeam", new Vector3(0f, 10.35f, z),
                new Vector3(roadWidth + shoulderWidth * 2f + 3f, 0.5f, 0.5f), gantryMetal);

            for (int lane = 0; lane < 4; lane++)
            {
                float x = -roadWidth * 0.375f + lane * (roadWidth * 0.25f);
                CreateCube("Overhead lane information panel", new Vector3(x, 9.35f, z),
                    new Vector3(3.6f, 1.35f, 0.18f), gantryPanel);
            }
        }
    }

    private void CreateCube(string objectName, Vector3 position, Vector3 size, Material material)
    {
        GameObject item = GameObject.CreatePrimitive(PrimitiveType.Cube);
        item.name = objectName;
        item.transform.SetParent(generatedRoot, false);
        item.transform.localPosition = position;
        item.transform.localScale = size;
        item.GetComponent<Renderer>().sharedMaterial = material;
    }
}
