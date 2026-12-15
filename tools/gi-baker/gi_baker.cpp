/**
 * ============================================================================
 * STANDALONE REUSABLE C++17 SAH-BVH MULTI-BOUNCE GI & L1 SH PROBE BAKER
 * ============================================================================
 * Zero external dependencies — compiles cleanly with:
 *   g++ -O3 -std=c++17 -pthread gi_baker.cpp -o gi_baker
 *
 * CLI Interface:
 *   ./gi_baker --scene <scene.bin> --lights <lights.json> --out <out_dir> \
 *              --lm-res 1024 --spp 128 --bounces 4 --probes 32x20x64 [--probe-spp 96]
 *
 * Outputs per light group `<name>` in `<out_dir>`:
 *   - `lm_<name>.bin`:     Header(16B) + RGBE 4-byte HDR lightmap (`lmRes x lmRes`)
 *   - `probes_<name>.bin`: Header(32B) + 3D L1 SH Probe Volume (`PX x PY x PZ`,
 *                          4 RGBE-encoded SH vectors: L0, L1x, L1y, L1z per probe)
 */

#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iostream>
#include <limits>
#include <sstream>
#include <string>
#include <thread>
#include <vector>

static constexpr float PI = 3.14159265358979323846f;
static constexpr float INV_PI = 1.0f / PI;

struct Vec3 {
  float x = 0.0f, y = 0.0f, z = 0.0f;
  Vec3() = default;
  Vec3(float a, float b, float c) : x(a), y(b), z(c) {}
  Vec3 operator+(const Vec3& o) const { return {x + o.x, y + o.y, z + o.z}; }
  Vec3 operator-(const Vec3& o) const { return {x - o.x, y - o.y, z - o.z}; }
  Vec3 operator*(float s) const { return {x * s, y * s, z * s}; }
  Vec3 operator*(const Vec3& o) const { return {x * o.x, y * o.y, z * o.z}; }
  Vec3& operator+=(const Vec3& o) { x += o.x; y += o.y; z += o.z; return *this; }
  Vec3& operator*=(const Vec3& o) { x *= o.x; y *= o.y; z *= o.z; return *this; }
  Vec3& operator*=(float s) { x *= s; y *= s; z *= s; return *this; }
  float operator[](int i) const { return i == 0 ? x : (i == 1 ? y : z); }
  float& operator[](int i) { return i == 0 ? x : (i == 1 ? y : z); }
};

inline float dot(const Vec3& a, const Vec3& b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Vec3 cross(const Vec3& a, const Vec3& b) {
  return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
inline float lengthSq(const Vec3& a) { return dot(a, a); }
inline float length(const Vec3& a) { return std::sqrt(lengthSq(a)); }
inline Vec3 normalize(const Vec3& a) {
  float l = length(a);
  return l > 1e-8f ? a * (1.0f / l) : Vec3(0.0f, 1.0f, 0.0f);
}
inline Vec3 minVec(const Vec3& a, const Vec3& b) {
  return {std::min(a.x, b.x), std::min(a.y, b.y), std::min(a.z, b.z)};
}
inline Vec3 maxVec(const Vec3& a, const Vec3& b) {
  return {std::max(a.x, b.x), std::max(a.y, b.y), std::max(a.z, b.z)};
}
inline float clampf(float v, float lo, float hi) { return v < lo ? lo : (v > hi ? hi : v); }
inline float smoothstep(float e0, float e1, float x) {
  float t = clampf((x - e0) / (e1 - e0), 0.0f, 1.0f);
  return t * t * (3.0f - 2.0f * t);
}

// Fast PCG32 PRNG
struct Rng {
  uint64_t state;
  uint64_t inc;
  explicit Rng(uint64_t seed, uint64_t seq = 54u) : state(0u), inc((seq << 1u) | 1u) {
    nextU32();
    state += seed;
    nextU32();
  }
  uint32_t nextU32() {
    uint64_t old = state;
    state = old * 6364136223846793005ULL + inc;
    uint32_t xorshifted = static_cast<uint32_t>(((old >> 18u) ^ old) >> 27u);
    uint32_t rot = static_cast<uint32_t>(old >> 59u);
    return (xorshifted >> rot) | (xorshifted << ((-rot) & 31));
  }
  float nextFloat() { return (nextU32() >> 8) * (1.0f / 16777216.0f); }
};

struct AABB {
  Vec3 bmin{1e30f, 1e30f, 1e30f};
  Vec3 bmax{-1e30f, -1e30f, -1e30f};
  void grow(const Vec3& p) { bmin = minVec(bmin, p); bmax = maxVec(bmax, p); }
  void grow(const AABB& o) { bmin = minVec(bmin, o.bmin); bmax = maxVec(bmax, o.bmax); }
  float area() const {
    Vec3 e = bmax - bmin;
    if (e.x < 0 || e.y < 0 || e.z < 0) return 0.0f;
    return 2.0f * (e.x * e.y + e.y * e.z + e.z * e.x);
  }
};

struct Triangle {
  Vec3 v0, v1, v2;
  Vec3 e1, e2;
  Vec3 n0, n1, n2;
  Vec3 geomN;
  float uv0[2], uv1[2], uv2[2];
  Vec3 albedo;
  uint32_t chartId;
  Vec3 centroid;
  AABB bounds;
};

struct BVHNode {
  Vec3 bmin;
  uint32_t leftFirst; // if count > 0: first tri idx; else: left child node idx (right = left + 1)
  Vec3 bmax;
  uint32_t count;     // 0 = internal node, >0 = leaf tri count
};

struct Ray {
  Vec3 o, d, invD;
  float tMin, tMax;
  Ray(const Vec3& orig, const Vec3& dir, float tmin = 1e-4f, float tmax = 1e30f)
      : o(orig), d(dir),
        invD(1.0f / (std::fabs(dir.x) > 1e-8f ? dir.x : (dir.x < 0 ? -1e-8f : 1e-8f)),
             1.0f / (std::fabs(dir.y) > 1e-8f ? dir.y : (dir.y < 0 ? -1e-8f : 1e-8f)),
             1.0f / (std::fabs(dir.z) > 1e-8f ? dir.z : (dir.z < 0 ? -1e-8f : 1e-8f))),
        tMin(tmin), tMax(tmax) {}
};

struct HitInfo {
  float t = 1e30f;
  int triIdx = -1;
  float u = 0.0f, v = 0.0f;
};

class SAHBVH {
 public:
  std::vector<Triangle> tris;
  std::vector<uint32_t> indices;
  std::vector<BVHNode> nodes;

  void build() {
    const uint32_t n = static_cast<uint32_t>(tris.size());
    indices.resize(n);
    for (uint32_t i = 0; i < n; ++i) {
      indices[i] = i;
      Triangle& t = tris[i];
      t.e1 = t.v1 - t.v0;
      t.e2 = t.v2 - t.v0;
      t.geomN = normalize(cross(t.e1, t.e2));
      t.centroid = (t.v0 + t.v1 + t.v2) * (1.0f / 3.0f);
      t.bounds = AABB();
      t.bounds.grow(t.v0);
      t.bounds.grow(t.v1);
      t.bounds.grow(t.v2);
    }
    nodes.clear();
    nodes.reserve(n * 2);
    nodes.push_back(BVHNode{});
    updateBounds(0, 0, n);
    subdivide(0, 0, n);
  }

  bool intersect(const Ray& r, HitInfo& hit) const {
    if (nodes.empty()) return false;
    uint32_t stack[64];
    int sp = 0;
    uint32_t nodeIdx = 0;
    float bestT = r.tMax;
    bool found = false;

    while (true) {
      const BVHNode& node = nodes[nodeIdx];
      if (node.count > 0) {
        for (uint32_t i = 0; i < node.count; ++i) {
          uint32_t ti = indices[node.leftFirst + i];
          const Triangle& tri = tris[ti];
          Vec3 h = cross(r.d, tri.e2);
          float a = dot(tri.e1, h);
          if (std::fabs(a) < 1e-8f) continue;
          float f = 1.0f / a;
          Vec3 s = r.o - tri.v0;
          float u = f * dot(s, h);
          if (u < 0.0f || u > 1.0f) continue;
          Vec3 q = cross(s, tri.e1);
          float v = f * dot(r.d, q);
          if (v < 0.0f || u + v > 1.0f) continue;
          float t = f * dot(tri.e2, q);
          if (t > r.tMin && t < bestT) {
            bestT = t;
            hit.t = t;
            hit.triIdx = static_cast<int>(ti);
            hit.u = u;
            hit.v = v;
            found = true;
          }
        }
        if (sp == 0) break;
        nodeIdx = stack[--sp];
      } else {
        uint32_t c1 = node.leftFirst;
        uint32_t c2 = c1 + 1;
        float d1 = intersectAABB(r, nodes[c1].bmin, nodes[c1].bmax, bestT);
        float d2 = intersectAABB(r, nodes[c2].bmin, nodes[c2].bmax, bestT);
        if (d1 > d2) {
          std::swap(d1, d2);
          std::swap(c1, c2);
        }
        if (d1 >= 1e29f) {
          if (sp == 0) break;
          nodeIdx = stack[--sp];
        } else {
          nodeIdx = c1;
          if (d2 < 1e29f) stack[sp++] = c2;
        }
      }
    }
    return found;
  }

  bool occluded(const Ray& r) const {
    if (nodes.empty()) return false;
    uint32_t stack[64];
    int sp = 0;
    uint32_t nodeIdx = 0;

    while (true) {
      const BVHNode& node = nodes[nodeIdx];
      if (node.count > 0) {
        for (uint32_t i = 0; i < node.count; ++i) {
          uint32_t ti = indices[node.leftFirst + i];
          const Triangle& tri = tris[ti];
          Vec3 h = cross(r.d, tri.e2);
          float a = dot(tri.e1, h);
          if (std::fabs(a) < 1e-8f) continue;
          float f = 1.0f / a;
          Vec3 s = r.o - tri.v0;
          float u = f * dot(s, h);
          if (u < 0.0f || u > 1.0f) continue;
          Vec3 q = cross(s, tri.e1);
          float v = f * dot(r.d, q);
          if (v < 0.0f || u + v > 1.0f) continue;
          float t = f * dot(tri.e2, q);
          if (t > r.tMin && t < r.tMax) return true;
        }
        if (sp == 0) break;
        nodeIdx = stack[--sp];
      } else {
        uint32_t c1 = node.leftFirst;
        uint32_t c2 = c1 + 1;
        float d1 = intersectAABB(r, nodes[c1].bmin, nodes[c1].bmax, r.tMax);
        float d2 = intersectAABB(r, nodes[c2].bmin, nodes[c2].bmax, r.tMax);
        if (d1 < 1e29f && d2 < 1e29f) {
          nodeIdx = c1;
          stack[sp++] = c2;
        } else if (d1 < 1e29f) {
          nodeIdx = c1;
        } else if (d2 < 1e29f) {
          nodeIdx = c2;
        } else {
          if (sp == 0) break;
          nodeIdx = stack[--sp];
        }
      }
    }
    return false;
  }

 private:
  static inline float intersectAABB(const Ray& r, const Vec3& bmin, const Vec3& bmax, float bestT) {
    float tx1 = (bmin.x - r.o.x) * r.invD.x;
    float tx2 = (bmax.x - r.o.x) * r.invD.x;
    float tmin = std::min(tx1, tx2);
    float tmax = std::max(tx1, tx2);
    float ty1 = (bmin.y - r.o.y) * r.invD.y;
    float ty2 = (bmax.y - r.o.y) * r.invD.y;
    tmin = std::max(tmin, std::min(ty1, ty2));
    tmax = std::min(tmax, std::max(ty1, ty2));
    float tz1 = (bmin.z - r.o.z) * r.invD.z;
    float tz2 = (bmax.z - r.o.z) * r.invD.z;
    tmin = std::max(tmin, std::min(tz1, tz2));
    tmax = std::min(tmax, std::max(tz1, tz2));
    if (tmax >= std::max(0.0f, tmin) && tmin < bestT) return tmin;
    return 1e30f;
  }

  void updateBounds(uint32_t nodeIdx, uint32_t first, uint32_t count) {
    AABB b;
    for (uint32_t i = 0; i < count; ++i) b.grow(tris[indices[first + i]].bounds);
    nodes[nodeIdx].bmin = b.bmin;
    nodes[nodeIdx].bmax = b.bmax;
    nodes[nodeIdx].leftFirst = first;
    nodes[nodeIdx].count = count;
  }

  void subdivide(uint32_t nodeIdx, uint32_t first, uint32_t count) {
    if (count <= 4) return;
    AABB cb;
    for (uint32_t i = 0; i < count; ++i) cb.grow(tris[indices[first + i]].centroid);

    static constexpr int BINS = 12;
    int bestAxis = -1;
    float bestSplit = 0.0f;
    float bestCost = 1e30f;

    AABB parentBox{nodes[nodeIdx].bmin, nodes[nodeIdx].bmax};
    float parentCost = parentBox.area() * static_cast<float>(count);

    for (int axis = 0; axis < 3; ++axis) {
      float bmin = cb.bmin[axis];
      float bmax = cb.bmax[axis];
      if (bmax - bmin < 1e-5f) continue;

      AABB binBox[BINS];
      int binCount[BINS] = {};
      float scale = BINS / (bmax - bmin);
      for (uint32_t i = 0; i < count; ++i) {
        const Triangle& t = tris[indices[first + i]];
        int b = std::min(BINS - 1, std::max(0, static_cast<int>((t.centroid[axis] - bmin) * scale)));
        binCount[b]++;
        binBox[b].grow(t.bounds);
      }

      float leftArea[BINS - 1], rightArea[BINS - 1];
      int leftCnt[BINS - 1], rightCnt[BINS - 1];
      AABB lb, rb;
      int lc = 0, rc = 0;
      for (int i = 0; i < BINS - 1; ++i) {
        lc += binCount[i];
        lb.grow(binBox[i]);
        leftCnt[i] = lc;
        leftArea[i] = lb.area();

        int ri = BINS - 1 - i;
        rc += binCount[ri];
        rb.grow(binBox[ri]);
        rightCnt[BINS - 2 - i] = rc;
        rightArea[BINS - 2 - i] = rb.area();
      }

      float step = (bmax - bmin) / BINS;
      for (int i = 0; i < BINS - 1; ++i) {
        if (leftCnt[i] == 0 || rightCnt[i] == 0) continue;
        float cost = leftCnt[i] * leftArea[i] + rightCnt[i] * rightArea[i];
        if (cost < bestCost) {
          bestCost = cost;
          bestAxis = axis;
          bestSplit = bmin + (i + 1) * step;
        }
      }
    }

    if (bestAxis < 0 || bestCost >= parentCost) return;

    uint32_t i = first;
    uint32_t j = first + count - 1;
    while (i <= j) {
      if (tris[indices[i]].centroid[bestAxis] < bestSplit) {
        ++i;
      } else {
        std::swap(indices[i], indices[j]);
        if (j == 0) break;
        --j;
      }
    }
    uint32_t leftCount = i - first;
    if (leftCount == 0 || leftCount == count) return;

    uint32_t leftChild = static_cast<uint32_t>(nodes.size());
    nodes.push_back(BVHNode{});
    nodes.push_back(BVHNode{});
    nodes[nodeIdx].leftFirst = leftChild;
    nodes[nodeIdx].count = 0;

    updateBounds(leftChild, first, leftCount);
    updateBounds(leftChild + 1, first + leftCount, count - leftCount);
    subdivide(leftChild, first, leftCount);
    subdivide(leftChild + 1, first + leftCount, count - leftCount);
  }
};

// ============================================================================
// LIGHT DEFINITIONS + ZERO-DEPENDENCY JSON PARSER
// ============================================================================
struct AreaLight {
  enum Type { CYLINDER, RECT } type = RECT;
  Vec3 a, b;       // cylinder endpoints
  float radius = 0.032f;
  Vec3 downDir{0.0f, -1.0f, 0.0f}; // fixture reflector baffle axis
  float baffleBias = 0.25f;

  Vec3 center;     // rect center
  Vec3 uAxis;      // rect full width vector
  Vec3 vAxis;      // rect full height vector
  Vec3 normal;     // rect emission normal
  float area = 1.0f;

  Vec3 emission{1.0f, 1.0f, 1.0f};
};

struct LightGroup {
  std::string name;
  std::vector<AreaLight> lights;
};

// Minimal recursive-descent JSON value for reading `lights.json` with zero dependencies
struct JsonVal {
  enum Kind { NUL, NUM, STR, ARR, OBJ } kind = NUL;
  double num = 0.0;
  std::string str;
  std::vector<JsonVal> arr;
  std::vector<std::pair<std::string, JsonVal>> obj;

  const JsonVal* get(const std::string& k) const {
    for (const auto& kv : obj) if (kv.first == k) return &kv.second;
    return nullptr;
  }
  Vec3 asVec3(const Vec3& def = {0, 0, 0}) const {
    if (kind != ARR || arr.size() < 3) return def;
    return {static_cast<float>(arr[0].num), static_cast<float>(arr[1].num), static_cast<float>(arr[2].num)};
  }
};

class JsonParser {
 public:
  explicit JsonParser(std::string s) : src(std::move(s)), pos(0) {}
  JsonVal parse() { skip(); return parseVal(); }
 private:
  std::string src;
  size_t pos;
  void skip() {
    while (pos < src.size() && (src[pos] == ' ' || src[pos] == '\n' || src[pos] == '\r' || src[pos] == '\t')) ++pos;
  }
  JsonVal parseVal() {
    skip();
    if (pos >= src.size()) return {};
    char c = src[pos];
    if (c == '{') return parseObj();
    if (c == '[') return parseArr();
    if (c == '"') { JsonVal v; v.kind = JsonVal::STR; v.str = parseStr(); return v; }
    if (c == '-' || (c >= '0' && c <= '9')) return parseNum();
    while (pos < src.size() && std::isalpha(static_cast<unsigned char>(src[pos]))) ++pos;
    return {};
  }
  std::string parseStr() {
    ++pos; // skip "
    std::string out;
    while (pos < src.size() && src[pos] != '"') {
      if (src[pos] == '\\' && pos + 1 < src.size()) ++pos;
      out.push_back(src[pos++]);
    }
    if (pos < src.size()) ++pos;
    return out;
  }
  JsonVal parseNum() {
    size_t start = pos;
    while (pos < src.size() && (std::isdigit(static_cast<unsigned char>(src[pos])) || src[pos] == '-' ||
                                src[pos] == '+' || src[pos] == '.' || src[pos] == 'e' || src[pos] == 'E')) ++pos;
    JsonVal v;
    v.kind = JsonVal::NUM;
    v.num = std::strtod(src.c_str() + start, nullptr);
    return v;
  }
  JsonVal parseArr() {
    ++pos;
    JsonVal v;
    v.kind = JsonVal::ARR;
    skip();
    if (pos < src.size() && src[pos] == ']') { ++pos; return v; }
    while (pos < src.size()) {
      v.arr.push_back(parseVal());
      skip();
      if (pos < src.size() && src[pos] == ',') { ++pos; continue; }
      if (pos < src.size() && src[pos] == ']') { ++pos; break; }
      break;
    }
    return v;
  }
  JsonVal parseObj() {
    ++pos;
    JsonVal v;
    v.kind = JsonVal::OBJ;
    skip();
    if (pos < src.size() && src[pos] == '}') { ++pos; return v; }
    while (pos < src.size()) {
      skip();
      if (pos >= src.size() || src[pos] != '"') break;
      std::string k = parseStr();
      skip();
      if (pos < src.size() && src[pos] == ':') ++pos;
      v.obj.emplace_back(std::move(k), parseVal());
      skip();
      if (pos < src.size() && src[pos] == ',') { ++pos; continue; }
      if (pos < src.size() && src[pos] == '}') { ++pos; break; }
      break;
    }
    return v;
  }
};

static std::vector<LightGroup> loadLightsJson(const std::string& path) {
  std::ifstream in(path);
  if (!in) {
    std::cerr << "ERROR: cannot open lights file " << path << "\n";
    std::exit(1);
  }
  std::stringstream ss;
  ss << in.rdbuf();
  JsonParser parser(ss.str());
  JsonVal root = parser.parse();

  std::vector<LightGroup> groups;
  const JsonVal* gArr = root.get("groups");
  if (!gArr || gArr->kind != JsonVal::ARR) return groups;

  for (const auto& gObj : gArr->arr) {
    LightGroup lg;
    if (const auto* n = gObj.get("name")) lg.name = n->str;
    const JsonVal* lArr = gObj.get("lights");
    if (lArr && lArr->kind == JsonVal::ARR) {
      for (const auto& lObj : lArr->arr) {
        AreaLight L;
        std::string t = lObj.get("type") ? lObj.get("type")->str : "rect";
        if (const auto* e = lObj.get("emission")) L.emission = e->asVec3({1, 1, 1});
        if (t == "cylinder") {
          L.type = AreaLight::CYLINDER;
          if (const auto* a = lObj.get("a")) L.a = a->asVec3();
          if (const auto* b = lObj.get("b")) L.b = b->asVec3();
          if (const auto* r = lObj.get("radius")) L.radius = static_cast<float>(r->num);
          if (const auto* d = lObj.get("downDir")) L.downDir = normalize(d->asVec3({0, -1, 0}));
          if (const auto* bb = lObj.get("baffleBias")) L.baffleBias = static_cast<float>(bb->num);
          float len = length(L.b - L.a);
          L.area = 2.0f * PI * L.radius * std::max(0.05f, len);
        } else {
          L.type = AreaLight::RECT;
          if (const auto* c = lObj.get("center")) L.center = c->asVec3();
          if (const auto* u = lObj.get("uAxis")) L.uAxis = u->asVec3();
          if (const auto* v = lObj.get("vAxis")) L.vAxis = v->asVec3();
          if (const auto* n = lObj.get("normal")) L.normal = normalize(n->asVec3({0, -1, 0}));
          L.area = std::max(1e-4f, length(cross(L.uAxis, L.vAxis)));
        }
        lg.lights.push_back(L);
      }
    }
    groups.push_back(std::move(lg));
  }
  return groups;
}

// ============================================================================
// ORTHONORMAL BASIS & COSINE HEMISPHERE SAMPLING
// ============================================================================
inline void buildONB(const Vec3& n, Vec3& t, Vec3& b) {
  Vec3 up = std::fabs(n.y) < 0.999f ? Vec3(0.0f, 1.0f, 0.0f) : Vec3(1.0f, 0.0f, 0.0f);
  t = normalize(cross(up, n));
  b = cross(n, t);
}

inline Vec3 sampleCosineHemisphere(const Vec3& n, float u1, float u2) {
  float r = std::sqrt(std::max(0.0f, u1));
  float phi = 2.0f * PI * u2;
  float x = r * std::cos(phi);
  float y = r * std::sin(phi);
  float z = std::sqrt(std::max(0.0f, 1.0f - u1));
  Vec3 t, b;
  buildONB(n, t, b);
  return normalize(t * x + b * y + n * z);
}

// ============================================================================
// NEXT-EVENT ESTIMATION (AREA LIGHTS) + 4-BOUNCE PATH TRACING
// ============================================================================
static std::atomic<uint64_t> gRayCount{0};

inline Vec3 evalDirectNEE(
    const SAHBVH& bvh,
    const LightGroup& group,
    const Vec3& P,
    const Vec3& N,
    Rng& rng) {
  if (group.lights.empty()) return {0.0f, 0.0f, 0.0f};
  const int numL = static_cast<int>(group.lights.size());
  const int lIdx = std::min(numL - 1, static_cast<int>(rng.nextFloat() * numL));
  const AreaLight& L = group.lights[lIdx];

  Vec3 lightPos;
  float geomFactor = 0.0f;

  if (L.type == AreaLight::CYLINDER) {
    float s = rng.nextFloat();
    float phi = rng.nextFloat() * 2.0f * PI;
    Vec3 axis = normalize(L.b - L.a);
    Vec3 t, b;
    buildONB(axis, t, b);
    Vec3 radial = t * std::cos(phi) + b * std::sin(phi);
    lightPos = L.a + (L.b - L.a) * s + radial * L.radius;

    Vec3 toL = lightPos - P;
    float d2 = lengthSq(toL);
    float d = std::sqrt(std::max(d2, 1e-6f));
    Vec3 wi = toL * (1.0f / d);
    float cosS = dot(N, wi);
    if (cosS <= 1e-4f) return {0.0f, 0.0f, 0.0f};

    // Fixture metal reflector baffle directs light strongly downward while allowing soft wrap
    float downAlign = dot(wi * -1.0f, L.downDir);
    float baffle = L.baffleBias + (1.0f - L.baffleBias) * smoothstep(-0.35f, 0.35f, downAlign);
    // Tube emits isotropically around its axis (`sin(angle_to_axis)` projected cross-section)
    float sinAxis = std::sqrt(std::max(0.08f, 1.0f - dot(axis, wi) * dot(axis, wi)));
    geomFactor = (L.area * INV_PI * 0.5f) * cosS * sinAxis * baffle / std::max(d2, 0.14f);

    Ray shadowRay(P + N * 0.006f, wi, 0.004f, std::max(0.01f, d - L.radius - 0.02f));
    gRayCount.fetch_add(1, std::memory_order_relaxed);
    if (bvh.occluded(shadowRay)) return {0.0f, 0.0f, 0.0f};
  } else {
    float ru = rng.nextFloat() - 0.5f;
    float rv = rng.nextFloat() - 0.5f;
    lightPos = L.center + L.uAxis * ru + L.vAxis * rv;

    Vec3 toL = lightPos - P;
    float d2 = lengthSq(toL);
    float d = std::sqrt(std::max(d2, 1e-6f));
    Vec3 wi = toL * (1.0f / d);
    float cosS = dot(N, wi);
    float cosL = dot(L.normal, wi * -1.0f);
    if (cosS <= 1e-4f || cosL <= 1e-4f) return {0.0f, 0.0f, 0.0f};

    geomFactor = (L.area * INV_PI) * cosS * cosL / std::max(d2, 0.12f);

    Ray shadowRay(P + N * 0.006f, wi, 0.004f, std::max(0.01f, d - 0.03f));
    gRayCount.fetch_add(1, std::memory_order_relaxed);
    if (bvh.occluded(shadowRay)) return {0.0f, 0.0f, 0.0f};
  }

  // Clamp firefly spikes near emitter contact while preserving full HDR dynamic range
  float clampedG = std::min(geomFactor, 18.0f);
  return L.emission * (clampedG * static_cast<float>(numL));
}

inline Vec3 traceIrradiancePath(
    const SAHBVH& bvh,
    const LightGroup& group,
    const Vec3& startP,
    const Vec3& startN,
    int maxBounces,
    Rng& rng) {
  // Bounce 0: direct soft area-light irradiance at the texel
  Vec3 accum = evalDirectNEE(bvh, group, startP, startN, rng);

  // Bounces 1..maxBounces: cosine-weighted multi-bounce diffuse transport
  Vec3 throughput(1.0f, 1.0f, 1.0f);
  Vec3 curP = startP;
  Vec3 curN = startN;

  for (int b = 1; b <= maxBounces; ++b) {
    Vec3 wi = sampleCosineHemisphere(curN, rng.nextFloat(), rng.nextFloat());
    Ray ray(curP + curN * 0.006f, wi, 0.004f, 140.0f);
    gRayCount.fetch_add(1, std::memory_order_relaxed);
    HitInfo hit;
    if (!bvh.intersect(ray, hit)) break;

    const Triangle& tri = bvh.tris[hit.triIdx];
    Vec3 hitP = ray.o + ray.d * hit.t;
    Vec3 hitN = tri.geomN;
    if (dot(hitN, ray.d) > 0.0f) hitN = hitN * -1.0f;

    throughput *= tri.albedo;
    // Slightly boost multi-bounce visibility in dark concrete chamber while staying energy-conserving (< 0.85 albedo)
    Vec3 bounceDirect = evalDirectNEE(bvh, group, hitP, hitN, rng);
    accum += throughput * bounceDirect;

    if (b >= 2) {
      float pSurv = clampf(std::max(throughput.x, std::max(throughput.y, throughput.z)) * 1.4f, 0.15f, 0.92f);
      if (rng.nextFloat() > pSurv) break;
      throughput *= (1.0f / pSurv);
    }

    curP = hitP;
    curN = hitN;
  }
  return accum;
}

inline Vec3 traceIncomingRadiance(
    const SAHBVH& bvh,
    const LightGroup& group,
    const Vec3& origin,
    const Vec3& dir,
    int maxBounces,
    Rng& rng,
    bool& hitBackface) {
  Ray ray(origin, dir, 0.004f, 140.0f);
  gRayCount.fetch_add(1, std::memory_order_relaxed);
  HitInfo hit;
  if (!bvh.intersect(ray, hit)) {
    hitBackface = false;
    return {0.0f, 0.0f, 0.0f};
  }
  const Triangle& tri = bvh.tris[hit.triIdx];
  hitBackface = dot(tri.geomN, dir) > 0.0f;
  Vec3 hitN = hitBackface ? (tri.geomN * -1.0f) : tri.geomN;
  Vec3 hitP = ray.o + ray.d * hit.t;

  Vec3 irr = traceIrradiancePath(bvh, group, hitP, hitN, maxBounces, rng);
  return tri.albedo * irr;
}

// ============================================================================
// RADIANCE RGBE ENCODING (4 bytes/pixel HDR, exact 0..10^38 range!)
// ============================================================================
inline void encodeRGBE(const Vec3& rgb, uint8_t out[4]) {
  float r = std::max(0.0f, rgb.x);
  float g = std::max(0.0f, rgb.y);
  float b = std::max(0.0f, rgb.z);
  float v = std::max(r, std::max(g, b));
  if (v < 1e-12f || !std::isfinite(v)) {
    out[0] = out[1] = out[2] = out[3] = 0;
    return;
  }
  int e = 0;
  float m = std::frexp(v, &e);
  float scale = (m * 256.0f) / v;
  out[0] = static_cast<uint8_t>(clampf(r * scale, 0.0f, 255.0f));
  out[1] = static_cast<uint8_t>(clampf(g * scale, 0.0f, 255.0f));
  out[2] = static_cast<uint8_t>(clampf(b * scale, 0.0f, 255.0f));
  out[3] = static_cast<uint8_t>(clampf(static_cast<float>(e + 128), 0.0f, 255.0f));
}

// Signed RGBE (for L1 SH directional terms): encode magnitude + sign in 3 signed bytes + shared exponent!
// Actually simpler & exact: store L1x/L1y/L1z as Float16 (2 bytes * 3) OR signed int8 + shared exponent!
// Even cleaner: store probes directly as IEEE 754 half-floats (40,960 probes * 12 floats * 2B = 983 KB)!
inline uint16_t floatToHalf(float f) {
  if (!std::isfinite(f)) return 0;
  uint32_t x;
  std::memcpy(&x, &f, 4);
  uint32_t sign = (x >> 16) & 0x8000u;
  int exp = static_cast<int>((x >> 23) & 0xffu) - 127 + 15;
  uint32_t mant = x & 0x007fffffu;
  if (exp <= 0) {
    if (exp < -10) return static_cast<uint16_t>(sign);
    mant = (mant | 0x00800000u) >> (1 - exp);
    return static_cast<uint16_t>(sign | ((mant + 0x00001000u) >> 13));
  }
  if (exp >= 31) return static_cast<uint16_t>(sign | 0x7bffu); // clamp finite max 65504
  return static_cast<uint16_t>(sign | (static_cast<uint32_t>(exp) << 10) | ((mant + 0x00001000u) >> 13));
}

// ============================================================================
// LIGHTMAP G-BUFFER RASTERIZATION, 3-PASS A-TROUS DENOISER & 8PX DILATION
// ============================================================================
struct TexelGBuf {
  Vec3 pos;
  Vec3 normal;
  uint32_t chartId = 0;
  uint8_t valid = 0; // 0 = empty, 1 = edge-clamped, 2 = interior
};

static void rasterizeLightmapGBuffer(
    const std::vector<Triangle>& tris,
    uint32_t numBakeTris,
    int res,
    std::vector<TexelGBuf>& gbuf) {
  gbuf.assign(static_cast<size_t>(res) * res, TexelGBuf{});

  auto edgeFn = [](float ax, float ay, float bx, float by, float cx, float cy) {
    return (cx - ax) * (by - ay) - (cy - ay) * (bx - ax);
  };

  for (uint32_t ti = 0; ti < numBakeTris; ++ti) {
    const Triangle& t = tris[ti];
    float x0 = t.uv0[0] * res, y0 = t.uv0[1] * res;
    float x1 = t.uv1[0] * res, y1 = t.uv1[1] * res;
    float x2 = t.uv2[0] * res, y2 = t.uv2[1] * res;

    float area = edgeFn(x0, y0, x1, y1, x2, y2);
    if (std::fabs(area) < 1e-6f) continue;
    float invArea = 1.0f / area;

    int minX = std::max(0, static_cast<int>(std::floor(std::min({x0, x1, x2}))) - 1);
    int maxX = std::min(res - 1, static_cast<int>(std::ceil(std::max({x0, x1, x2}))) + 1);
    int minY = std::max(0, static_cast<int>(std::floor(std::min({y0, y1, y2}))) - 1);
    int maxY = std::min(res - 1, static_cast<int>(std::ceil(std::max({y0, y1, y2}))) + 1);

    for (int py = minY; py <= maxY; ++py) {
      float cy = py + 0.5f;
      for (int px = minX; px <= maxX; ++px) {
        float cx = px + 0.5f;
        float w0 = edgeFn(x1, y1, x2, y2, cx, cy) * invArea;
        float w1 = edgeFn(x2, y2, x0, y0, cx, cy) * invArea;
        float w2 = 1.0f - w0 - w1;

        bool inside = (w0 >= -1e-4f && w1 >= -1e-4f && w2 >= -1e-4f);
        // Conservative 1-pixel border clamp for thin architectural strips so zero gaps occur
        float minW = std::min({w0, w1, w2});
        bool nearEdge = !inside && minW > -0.22f;
        if (!inside && !nearEdge) continue;

        TexelGBuf& cell = gbuf[static_cast<size_t>(py) * res + px];
        if (cell.valid == 2 && !inside) continue;

        float cw0 = std::max(0.0f, w0);
        float cw1 = std::max(0.0f, w1);
        float cw2 = std::max(0.0f, w2);
        float s = cw0 + cw1 + cw2;
        if (s < 1e-6f) continue;
        cw0 /= s; cw1 /= s; cw2 /= s;

        cell.pos = t.v0 * cw0 + t.v1 * cw1 + t.v2 * cw2;
        cell.normal = normalize(t.n0 * cw0 + t.n1 * cw1 + t.n2 * cw2);
        cell.chartId = t.chartId;
        cell.valid = inside ? 2 : 1;
      }
    }

    // Guarantee sub-texel sculpted micro-triangles still seed their centroid texel
    int centX = std::clamp(static_cast<int>(std::floor(((x0 + x1 + x2) / 3.0f))), 0, res - 1);
    int centY = std::clamp(static_cast<int>(std::floor(((y0 + y1 + y2) / 3.0f))), 0, res - 1);
    TexelGBuf& cCell = gbuf[static_cast<size_t>(centY) * res + centX];
    if (cCell.valid == 0) {
      cCell.pos = (t.v0 + t.v1 + t.v2) * (1.0f / 3.0f);
      cCell.normal = normalize(t.n0 + t.n1 + t.n2);
      cCell.chartId = t.chartId;
      cCell.valid = 2;
    }
  }
}

static void denoiseATrous(
    std::vector<Vec3>& img,
    const std::vector<TexelGBuf>& gbuf,
    int res) {
  static constexpr float k5[5] = {1.0f / 16.0f, 4.0f / 16.0f, 6.0f / 16.0f, 4.0f / 16.0f, 1.0f / 16.0f};
  std::vector<Vec3> tmp(img.size());
  const int steps[3] = {1, 2, 4};

  for (int pass = 0; pass < 3; ++pass) {
    int step = steps[pass];
    float sigmaL = 0.45f * (pass == 0 ? 1.0f : (pass == 1 ? 0.72f : 0.52f));

    for (int y = 0; y < res; ++y) {
      for (int x = 0; x < res; ++x) {
        size_t idx = static_cast<size_t>(y) * res + x;
        const TexelGBuf& cG = gbuf[idx];
        if (!cG.valid) {
          tmp[idx] = img[idx];
          continue;
        }
        const Vec3& cCol = img[idx];
        float cLuma = cCol.x * 0.2126f + cCol.y * 0.7152f + cCol.z * 0.0722f;
        Vec3 sum(0, 0, 0);
        float wSum = 0.0f;

        for (int ky = -2; ky <= 2; ++ky) {
          int ny = y + ky * step;
          if (ny < 0 || ny >= res) continue;
          for (int kx = -2; kx <= 2; ++kx) {
            int nx = x + kx * step;
            if (nx < 0 || nx >= res) continue;
            size_t nIdx = static_cast<size_t>(ny) * res + nx;
            const TexelGBuf& nG = gbuf[nIdx];
            if (!nG.valid || nG.chartId != cG.chartId) continue;
            if (dot(cG.normal, nG.normal) < 0.92f) continue;

            const Vec3& nCol = img[nIdx];
            float nLuma = nCol.x * 0.2126f + nCol.y * 0.7152f + nCol.z * 0.0722f;
            float dl = std::fabs(nLuma - cLuma) / (cLuma + 0.08f);
            float wl = std::exp(-(dl * dl) / (2.0f * sigmaL * sigmaL));
            float w = k5[kx + 2] * k5[ky + 2] * wl;
            sum += nCol * w;
            wSum += w;
          }
        }
        tmp[idx] = wSum > 1e-6f ? sum * (1.0f / wSum) : cCol;
      }
    }
    img.swap(tmp);
  }
}

static void dilateGutter(
    std::vector<Vec3>& img,
    std::vector<uint8_t>& validMask,
    int res,
    int iterations) {
  std::vector<Vec3> nextImg = img;
  std::vector<uint8_t> nextMask = validMask;
  const int dx[8] = {-1, 0, 1, -1, 1, -1, 0, 1};
  const int dy[8] = {-1, -1, -1, 0, 0, 1, 1, 1};

  for (int it = 0; it < iterations; ++it) {
    for (int y = 0; y < res; ++y) {
      for (int x = 0; x < res; ++x) {
        size_t idx = static_cast<size_t>(y) * res + x;
        if (validMask[idx]) continue;
        Vec3 sum(0, 0, 0);
        int cnt = 0;
        for (int k = 0; k < 8; ++k) {
          int nx = x + dx[k], ny = y + dy[k];
          if (nx < 0 || nx >= res || ny < 0 || ny >= res) continue;
          size_t nIdx = static_cast<size_t>(ny) * res + nx;
          if (validMask[nIdx]) {
            sum += img[nIdx];
            ++cnt;
          }
        }
        if (cnt > 0) {
          nextImg[idx] = sum * (1.0f / cnt);
          nextMask[idx] = 1;
        }
      }
    }
    img.swap(nextImg);
    validMask.swap(nextMask);
  }
}

// ============================================================================
// MAIN CLI ENTRYPOINT
// ============================================================================
int main(int argc, char** argv) {
  std::string scenePath, lightsPath, outDir;
  int lmRes = 1024;
  int spp = 128;
  int bounces = 4;
  int probeX = 32, probeY = 20, probeZ = 64;
  int probeSpp = 96;
  std::string lmPrefix = "";
  bool skipProbes = false;

  for (int i = 1; i < argc; ++i) {
    std::string arg = argv[i];
    if (arg == "--scene" && i + 1 < argc) scenePath = argv[++i];
    else if (arg == "--lights" && i + 1 < argc) lightsPath = argv[++i];
    else if (arg == "--out" && i + 1 < argc) outDir = argv[++i];
    else if (arg == "--lm-res" && i + 1 < argc) lmRes = std::atoi(argv[++i]);
    else if (arg == "--spp" && i + 1 < argc) spp = std::atoi(argv[++i]);
    else if (arg == "--bounces" && i + 1 < argc) bounces = std::atoi(argv[++i]);
    else if (arg == "--probe-spp" && i + 1 < argc) probeSpp = std::atoi(argv[++i]);
    else if (arg == "--prefix" && i + 1 < argc) lmPrefix = argv[++i];
    else if (arg == "--skip-probes") skipProbes = true;
    else if (arg == "--probes" && i + 1 < argc) {
      std::sscanf(argv[++i], "%dx%dx%d", &probeX, &probeY, &probeZ);
    }
  }

  if (scenePath.empty() || lightsPath.empty() || outDir.empty()) {
    std::cerr << "Usage: ./gi_baker --scene <scene.bin> --lights <lights.json> --out <out_dir> "
                 "[--lm-res 1024] [--spp 128] [--bounces 4] [--probes 32x20x64] [--probe-spp 96] [--prefix throne_] [--skip-probes]\n";
    return 1;
  }

  auto tStart = std::chrono::steady_clock::now();

  // 1. Read binary scene (`NGI1`)
  std::ifstream sIn(scenePath, std::ios::binary);
  if (!sIn) {
    std::cerr << "ERROR: cannot open scene file " << scenePath << "\n";
    return 1;
  }
  char magic[4] = {};
  uint32_t numTris = 0, numBakeTris = 0;
  float probeMin[3] = {}, probeMax[3] = {};
  sIn.read(magic, 4);
  if (std::memcmp(magic, "NGI1", 4) != 0) {
    std::cerr << "ERROR: invalid scene.bin magic\n";
    return 1;
  }
  sIn.read(reinterpret_cast<char*>(&numTris), 4);
  sIn.read(reinterpret_cast<char*>(&numBakeTris), 4);
  sIn.read(reinterpret_cast<char*>(probeMin), 12);
  sIn.read(reinterpret_cast<char*>(probeMax), 12);

  SAHBVH bvh;
  bvh.tris.resize(numTris);
  for (uint32_t i = 0; i < numTris; ++i) {
    Triangle& t = bvh.tris[i];
    float buf[27];
    uint32_t cid = 0;
    sIn.read(reinterpret_cast<char*>(buf), sizeof(buf));
    sIn.read(reinterpret_cast<char*>(&cid), 4);
    t.v0 = {buf[0], buf[1], buf[2]};
    t.v1 = {buf[3], buf[4], buf[5]};
    t.v2 = {buf[6], buf[7], buf[8]};
    t.n0 = {buf[9], buf[10], buf[11]};
    t.n1 = {buf[12], buf[13], buf[14]};
    t.n2 = {buf[15], buf[16], buf[17]};
    t.uv0[0] = buf[18]; t.uv0[1] = buf[19];
    t.uv1[0] = buf[20]; t.uv1[1] = buf[21];
    t.uv2[0] = buf[22]; t.uv2[1] = buf[23];
    t.albedo = {buf[24], buf[25], buf[26]};
    t.chartId = cid;
  }

  bvh.build();
  std::vector<LightGroup> lightGroups = loadLightsJson(lightsPath);

  std::vector<TexelGBuf> gbuf;
  rasterizeLightmapGBuffer(bvh.tris, numBakeTris, lmRes, gbuf);
  uint32_t validTexels = 0;
  for (const auto& c : gbuf) if (c.valid) ++validTexels;

  unsigned int numThreads = std::max(1u, std::thread::hardware_concurrency());
  std::cout << "[GI-BAKER] SAH-BVH built | totalTris=" << numTris
            << " (baked=" << numBakeTris << ", occluders=" << (numTris - numBakeTris) << ")"
            << " | bvhNodes=" << bvh.nodes.size()
            << " | validTexels=" << validTexels << "/" << (lmRes * lmRes)
            << " | threads=" << numThreads
            << " | spp=" << spp << " | bounces=" << bounces << "\n";

  // 2. Bake each light group independently (Lightmap + 3D L1 SH Probe Volume)
  for (const auto& group : lightGroups) {
    auto gStart = std::chrono::steady_clock::now();

    // --- A. 1024x1024 4-Bounce Lightmap Pass ---
    std::vector<Vec3> lmImg(static_cast<size_t>(lmRes) * lmRes, Vec3(0, 0, 0));
    std::atomic<int> nextRow{0};

    auto lmWorker = [&]() {
      while (true) {
        int y = nextRow.fetch_add(1);
        if (y >= lmRes) break;
        for (int x = 0; x < lmRes; ++x) {
          size_t idx = static_cast<size_t>(y) * lmRes + x;
          const TexelGBuf& cell = gbuf[idx];
          if (!cell.valid) continue;

          Rng rng(static_cast<uint64_t>(idx) * 2654435761ULL + 1337ULL, static_cast<uint64_t>(y) * 17ULL + 1ULL);
          Vec3 tracePos = cell.pos + cell.normal * (skipProbes ? 0.015f : 0.002f);
          Vec3 sum(0, 0, 0);
          for (int s = 0; s < spp; ++s) {
            sum += traceIrradiancePath(bvh, group, tracePos, cell.normal, bounces, rng);
          }
          lmImg[idx] = sum * (1.0f / static_cast<float>(spp));
        }
      }
    };

    std::vector<std::thread> threads;
    for (unsigned int t = 0; t < numThreads; ++t) threads.emplace_back(lmWorker);
    for (auto& th : threads) th.join();

    // 3-pass edge-preserving A-Trous denoiser + 8px chart gutter dilation
    denoiseATrous(lmImg, gbuf, lmRes);
    std::vector<uint8_t> validMask(static_cast<size_t>(lmRes) * lmRes);
    for (size_t i = 0; i < gbuf.size(); ++i) validMask[i] = gbuf[i].valid ? 1 : 0;
    dilateGutter(lmImg, validMask, lmRes, 8);

    float peakIrr = 0.0f;
    std::vector<uint8_t> rgbeBytes(static_cast<size_t>(lmRes) * lmRes * 4);
    for (size_t i = 0; i < lmImg.size(); ++i) {
      peakIrr = std::max(peakIrr, std::max({lmImg[i].x, lmImg[i].y, lmImg[i].z}));
      encodeRGBE(lmImg[i], &rgbeBytes[i * 4]);
    }

    std::string lmPath = outDir + "/lm_" + lmPrefix + group.name + ".bin";
    {
      std::ofstream out(lmPath, std::ios::binary);
      const char hMagic[4] = {'N', 'L', 'M', '1'};
      uint32_t w = static_cast<uint32_t>(lmRes), h = static_cast<uint32_t>(lmRes), fmt = 1; // 1 = RGBE
      out.write(hMagic, 4);
      out.write(reinterpret_cast<const char*>(&w), 4);
      out.write(reinterpret_cast<const char*>(&h), 4);
      out.write(reinterpret_cast<const char*>(&fmt), 4);
      out.write(reinterpret_cast<const char*>(rgbeBytes.data()), static_cast<std::streamsize>(rgbeBytes.size()));
    }

    if (skipProbes) {
      double secs = std::chrono::duration<double>(std::chrono::steady_clock::now() - gStart).count();
      std::cout << "[GI-BAKER] Group '" << group.name << "' (lightmap-only prefix='" << lmPrefix
                << "') done in " << secs << "s | peakIrr=" << peakIrr << "\n";
      continue;
    }

    // --- B. 3D L1 Spherical Harmonics Probe Volume (`probeX x probeY x probeZ`) ---
    const size_t totalProbes = static_cast<size_t>(probeX) * probeY * probeZ;
    struct SHProbe {
      Vec3 l0, l1x, l1y, l1z;
      bool valid = true;
    };
    std::vector<SHProbe> probes(totalProbes);
    std::atomic<int> nextSlice{0};

    // Precompute uniform Fibonacci sphere directions for low-variance directional L1 SH integration
    std::vector<Vec3> fibDirs(probeSpp);
    const float goldenAngle = PI * (3.0f - std::sqrt(5.0f));
    for (int s = 0; s < probeSpp; ++s) {
      float fy = 1.0f - (2.0f * (s + 0.5f)) / static_cast<float>(probeSpp);
      float rad = std::sqrt(std::max(0.0f, 1.0f - fy * fy));
      float theta = goldenAngle * s;
      fibDirs[s] = {std::cos(theta) * rad, fy, std::sin(theta) * rad};
    }

    auto probeWorker = [&]() {
      while (true) {
        int iz = nextSlice.fetch_add(1);
        if (iz >= probeZ) break;
        float wz = probeMin[2] + (static_cast<float>(iz) + 0.5f) / probeZ * (probeMax[2] - probeMin[2]);
        for (int iy = 0; iy < probeY; ++iy) {
          float wy = probeMin[1] + (static_cast<float>(iy) + 0.5f) / probeY * (probeMax[1] - probeMin[1]);
          for (int ix = 0; ix < probeX; ++ix) {
            float wx = probeMin[0] + (static_cast<float>(ix) + 0.5f) / probeX * (probeMax[0] - probeMin[0]);
            size_t pIdx = (static_cast<size_t>(iz) * probeY + iy) * probeX + ix;
            Rng rng(pIdx * 747796405ULL + 2891336453ULL, static_cast<uint64_t>(iz) * 31ULL + 7ULL);

            Vec3 origin(wx, wy, wz);
            Vec3 l0(0, 0, 0), l1x(0, 0, 0), l1y(0, 0, 0), l1z(0, 0, 0);
            int backfaceHits = 0;

            // Random azimuth twist per probe to eliminate coherent grid aliasing
            float twist = rng.nextFloat() * 2.0f * PI;
            float ct = std::cos(twist), st = std::sin(twist);

            // Also add direct area-light contribution seen from probe position in open air!
            Vec3 directL0(0, 0, 0), directL1x(0, 0, 0), directL1y(0, 0, 0), directL1z(0, 0, 0);
            const int directSamples = std::min(16, static_cast<int>(group.lights.size()) * 4);
            for (int ds = 0; ds < directSamples; ++ds) {
              int numL = static_cast<int>(group.lights.size());
              int li = std::min(numL - 1, static_cast<int>(rng.nextFloat() * numL));
              const AreaLight& L = group.lights[li];
              Vec3 lp;
              float weight = 0.0f;
              if (L.type == AreaLight::CYLINDER) {
                float s = rng.nextFloat();
                lp = L.a + (L.b - L.a) * s;
                Vec3 toL = lp - origin;
                float d2 = lengthSq(toL);
                float d = std::sqrt(std::max(d2, 1e-5f));
                Vec3 wi = toL * (1.0f / d);
                Vec3 axis = normalize(L.b - L.a);
                float downAlign = dot(wi * -1.0f, L.downDir);
                float baffle = L.baffleBias + (1.0f - L.baffleBias) * smoothstep(-0.35f, 0.35f, downAlign);
                float sinAxis = std::sqrt(std::max(0.08f, 1.0f - dot(axis, wi) * dot(axis, wi)));
                Ray sRay(origin, wi, 0.02f, std::max(0.03f, d - L.radius - 0.03f));
                gRayCount.fetch_add(1, std::memory_order_relaxed);
                if (!bvh.occluded(sRay)) {
                  weight = std::min(12.0f, (L.area * INV_PI * 0.5f) * sinAxis * baffle / std::max(d2, 0.18f));
                  Vec3 rad = L.emission * (weight * numL * 0.25f);
                  directL0 += rad;
                  directL1x += rad * (wi.x * 1.65f);
                  directL1y += rad * (wi.y * 1.65f);
                  directL1z += rad * (wi.z * 1.65f);
                }
              } else {
                lp = L.center + L.uAxis * (rng.nextFloat() - 0.5f) + L.vAxis * (rng.nextFloat() - 0.5f);
                Vec3 toL = lp - origin;
                float d2 = lengthSq(toL);
                float d = std::sqrt(std::max(d2, 1e-5f));
                Vec3 wi = toL * (1.0f / d);
                float cosL = dot(L.normal, wi * -1.0f);
                if (cosL > 1e-4f) {
                  Ray sRay(origin, wi, 0.02f, std::max(0.03f, d - 0.04f));
                  gRayCount.fetch_add(1, std::memory_order_relaxed);
                  if (!bvh.occluded(sRay)) {
                    weight = std::min(12.0f, (L.area * INV_PI) * cosL / std::max(d2, 0.16f));
                    Vec3 rad = L.emission * (weight * numL * 0.25f);
                    directL0 += rad;
                    directL1x += rad * (wi.x * 1.65f);
                    directL1y += rad * (wi.y * 1.65f);
                    directL1z += rad * (wi.z * 1.65f);
                  }
                }
              }
            }
            if (directSamples > 0) {
              float invDS = 1.0f / static_cast<float>(directSamples);
              l0 += directL0 * invDS;
              l1x += directL1x * invDS;
              l1y += directL1y * invDS;
              l1z += directL1z * invDS;
            }

            // Multi-bounce spherical gather around probe (projects bounced wall/floor/pillar light into L1 SH!)
            Vec3 bL0(0, 0, 0), bL1x(0, 0, 0), bL1y(0, 0, 0), bL1z(0, 0, 0);
            for (int s = 0; s < probeSpp; ++s) {
              Vec3 baseD = fibDirs[s];
              Vec3 d(baseD.x * ct - baseD.z * st, baseD.y, baseD.x * st + baseD.z * ct);
              bool bf = false;
              Vec3 rad = traceIncomingRadiance(bvh, group, origin, d, std::max(1, bounces - 1), rng, bf);
              if (bf) ++backfaceHits;
              bL0 += rad;
              bL1x += rad * (d.x * 1.65f);
              bL1y += rad * (d.y * 1.65f);
              bL1z += rad * (d.z * 1.65f);
            }
            float invS = 1.0f / static_cast<float>(probeSpp);
            probes[pIdx].l0 = l0 + bL0 * invS;
            probes[pIdx].l1x = l1x + bL1x * invS;
            probes[pIdx].l1y = l1y + bL1y * invS;
            probes[pIdx].l1z = l1z + bL1z * invS;
            probes[pIdx].valid = (backfaceHits * 100 < probeSpp * 55);
          }
        }
      }
    };

    threads.clear();
    for (unsigned int t = 0; t < numThreads; ++t) threads.emplace_back(probeWorker);
    for (auto& th : threads) th.join();

    // Extrapolate invalid (inside-pillar/wall) probes from valid neighbors (2 passes) so pillar surfaces NEVER go black!
    for (int pass = 0; pass < 2; ++pass) {
      std::vector<SHProbe> nextP = probes;
      const int off[6][3] = {{-1,0,0},{1,0,0},{0,-1,0},{0,1,0},{0,0,-1},{0,0,1}};
      for (int iz = 0; iz < probeZ; ++iz) {
        for (int iy = 0; iy < probeY; ++iy) {
          for (int ix = 0; ix < probeX; ++ix) {
            size_t idx = (static_cast<size_t>(iz) * probeY + iy) * probeX + ix;
            if (probes[idx].valid) continue;
            Vec3 s0(0,0,0), sx(0,0,0), sy(0,0,0), sz(0,0,0);
            int cnt = 0;
            for (int k = 0; k < 6; ++k) {
              int nx = ix + off[k][0], ny = iy + off[k][1], nz = iz + off[k][2];
              if (nx < 0 || nx >= probeX || ny < 0 || ny >= probeY || nz < 0 || nz >= probeZ) continue;
              size_t nIdx = (static_cast<size_t>(nz) * probeY + ny) * probeX + nx;
              if (probes[nIdx].valid) {
                s0 += probes[nIdx].l0;
                sx += probes[nIdx].l1x;
                sy += probes[nIdx].l1y;
                sz += probes[nIdx].l1z;
                ++cnt;
              }
            }
            if (cnt > 0) {
              float inv = 1.0f / cnt;
              nextP[idx].l0 = s0 * inv;
              nextP[idx].l1x = sx * inv;
              nextP[idx].l1y = sy * inv;
              nextP[idx].l1z = sz * inv;
              nextP[idx].valid = true;
            }
          }
        }
      }
      probes.swap(nextP);
    }

    // Write `probes_<name>.bin` as compact IEEE-754 Float16 (`12 half-floats per probe` -> 983 KB!)
    std::vector<uint16_t> probeHalfs(totalProbes * 12);
    for (size_t i = 0; i < totalProbes; ++i) {
      const SHProbe& p = probes[i];
      size_t o = i * 12;
      probeHalfs[o + 0] = floatToHalf(p.l0.x);
      probeHalfs[o + 1] = floatToHalf(p.l0.y);
      probeHalfs[o + 2] = floatToHalf(p.l0.z);
      probeHalfs[o + 3] = floatToHalf(p.l1x.x);
      probeHalfs[o + 4] = floatToHalf(p.l1x.y);
      probeHalfs[o + 5] = floatToHalf(p.l1x.z);
      probeHalfs[o + 6] = floatToHalf(p.l1y.x);
      probeHalfs[o + 7] = floatToHalf(p.l1y.y);
      probeHalfs[o + 8] = floatToHalf(p.l1y.z);
      probeHalfs[o + 9] = floatToHalf(p.l1z.x);
      probeHalfs[o + 10] = floatToHalf(p.l1z.y);
      probeHalfs[o + 11] = floatToHalf(p.l1z.z);
    }

    std::string pPath = outDir + "/probes_" + group.name + ".bin";
    {
      std::ofstream out(pPath, std::ios::binary);
      const char hMagic[4] = {'N', 'P', 'R', '1'};
      uint32_t dims[3] = {static_cast<uint32_t>(probeX), static_cast<uint32_t>(probeY), static_cast<uint32_t>(probeZ)};
      out.write(hMagic, 4);
      out.write(reinterpret_cast<const char*>(dims), 12);
      out.write(reinterpret_cast<const char*>(probeMin), 12);
      out.write(reinterpret_cast<const char*>(probeMax), 12);
      out.write(reinterpret_cast<const char*>(probeHalfs.data()), static_cast<std::streamsize>(probeHalfs.size() * 2));
    }

    auto gEnd = std::chrono::steady_clock::now();
    double gSec = std::chrono::duration<double>(gEnd - gStart).count();
    std::cout << "[GI-BAKER] Group '" << group.name << "' baked in " << gSec << "s"
              << " | peakIrr=" << peakIrr
              << " | lm=" << lmPath << " | probes=" << pPath << "\n";
  }

  auto tEnd = std::chrono::steady_clock::now();
  double totalSec = std::chrono::duration<double>(tEnd - tStart).count();
  uint64_t totalRays = gRayCount.load();
  double mraysPerSec = (static_cast<double>(totalRays) / 1e6) / std::max(1e-4, totalSec);
  std::cout << "[GI-BAKER] COMPLETE | totalTime=" << totalSec << "s"
            << " | totalRays=" << (static_cast<double>(totalRays) / 1e6) << "M"
            << " | throughput=" << mraysPerSec << " Mrays/sec\n";
  return 0;
}
