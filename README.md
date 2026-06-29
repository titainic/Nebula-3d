# Nature 150 3D 共被引网络可视化 — 复刻与复用指南

> 复刻自 Nature 创刊 150 周年项目 **"On the shoulders of giants"**（BarabasiLab / Mauro Martino 设计）。
> 本文档记录如何运行本项目，以及**如何把这个 3D 星云特效抽出来用到其他项目**。

---

## 目录

- [一、运行本项目](#一运行本项目)
- [二、特效本质](#二特效本质)
- [三、需要准备的数据](#三需要准备的数据)
- [四、数据怎么生成](#四数据怎么生成)
- [五、必须修改的硬编码](#五必须修改的硬编码)
- [六、必须注意的 5 个坑](#六必须注意的-5-个坑)
- [七、复用 Checklist](#七复用-checklist)
- [八、项目结构](#八项目结构)

---

## 一、运行本项目

由于数据通过 AJAX (`$.ajax`) 加载，**必须通过 HTTP 访问，不能直接双击 html**（`file://` 协议会被浏览器 CORS 拦截）。

```bash
cd test_005
python3 -m http.server 8000
```

保持终端窗口开启，浏览器访问 **`http://localhost:8000`**。

> ⚠️ 终端关闭 / 按 Ctrl+C 服务器即停止，页面会变成 `chrome-error://chromewebdata/` 错误页。
> 这是「连不上服务器」，不是代码 bug。

---

## 二、特效本质

这个效果**不是真正的 3D 模型**，而是一个**二维布局 + 巧妙的伪 3D 技巧**：

```javascript
// impact-vr.js 关键逻辑
var pX = piece.x,        // 二维投影的 x
    pY = piece.y,        // 二维投影的 y
    pZ = piece.size*20;  // ★ Z 轴用的是"重要性"！越重要越凸出
```

> 💡 **核心技巧**：节点的 Z 坐标 = 节点大小 × 20。重要节点会"凸"出屏幕，形成星云的立体感。
> 不需要真正的 3D 力导向，只需要 **2D 坐标 + 一个重要性指标**。

所以只要给每个节点 **(x, y, 重要性)** 三个数，立体效果就出来了。

---

## 三、需要准备的数据

### 节点表（必需）— 每个点一行

| 字段 | 必需？ | 类型 | 作用 |
|------|--------|------|------|
| `id` | ✅ 必需 | 字符串 | 唯一标识 |
| `x` | ✅ 必需 | 数字 | 2D 布局横坐标 |
| `y` | ✅ 必需 | 数字 | 2D 布局纵坐标 |
| `size` | ✅ 必需 | 数字 | **大小 + 立体感**（Z 轴 = size×20） |
| `category` | ✅ 必需 | 整数 0~N | 决定颜色分组 |
| `label` | 🔶 可选 | 字符串 | 点击/搜索时显示的名字 |
| `meta` | 🔶 可选 | 任意 | 点击展开的附加信息（年份、描述、链接等） |

### 连线表（可选，但建议有）— 每条关系一行

| 字段 | 必需？ | 类型 | 作用 |
|------|--------|------|------|
| `source` | ✅ | id | 起点节点 id |
| `target` | ✅ | id | 终点节点 id |
| `path` | 🔶 可选 | 坐标串 | 连线曲线轨迹点（没有就画直线） |

**节点数量参考**：原版 8.8 万节点 + 24 万连线跑得很流畅。一般项目几百到几千节点效果就很好。

**原版真实数据格式**（参考）：

```
# cociteNodes.csv
x,y,size,PubYear,HierCat,NatureID,Title
-1247,1345,5.3,1900,1,062366b0,Atmospheric Electricity

# cociteEdges2.csv
source,target,path
207249a0,200413a0,-1834;529;66|-1664;556;58|-1490;579;52|...
```

---

## 四、数据怎么生成

### 场景 1：你已有"什么和什么相关"的关系数据
（如：用户-商品、关键词共现、音乐流派、人物关系）

```python
import networkx as nx
G = nx.Graph()
G.add_edge("A","B", weight=5)   # weight = 关联强度

# 力导向布局自动算出 x, y
pos = nx.spring_layout(G, weight="weight", dim=2, seed=42)

# size = 该节点的总连接强度
for n in G: G.nodes[n]["size"] = G.degree(n, weight="weight")
```
→ `pos[n]` 就是 (x,y)，`degree` 就是 size。✅

### 场景 2：你只有一堆"项目/文档/标签"，没有关系
用**语义相似度**自动生成关系：用 embedding（如 sentence-transformers）算两两余弦相似度，相似度 > 阈值就连一条边，再走场景 1。

### 场景 3：纯演示/装饰，不需要真实数据
直接随机生成 N 个聚类中心，每个聚类撒一堆点：

```python
import random
for cluster in range(k):
    cx, cy = random_center()
    for _ in range(points_per_cluster):
        x = cx + gauss(0, spread)
        y = cy + gauss(0, spread)
```

### 场景 4：你已有自己的 2D/3D 坐标
直接用，跳过布局算法。

---

## 五、必须修改的硬编码

代码中所有 **Nature 专属**的写死内容，复用时都要替换：

| 位置 | 硬编码内容 | 改成什么 |
|------|-----------|---------|
| `types[]` | 14 个学科名 | **你的分类名** |
| `groups{}` | 14 个学科→颜色 | **你的分类→颜色**（决定图例和点颜色） |
| `editSelect{}` | 6 篇 Nature 论文 | **你的"重点节点"**（带菱形标记的），或清空 |
| `instructions[]` | Nature 文案 | **你的引导文案** |
| `dat/cociteNodes.csv` | 固定文件名 | 你的数据文件 |
| `nature.com/articles/` | 论文链接 | **你的详情页 URL 规则**，或删掉 |
| 标题/OG 图 | "Nature 150" | 你的项目信息 |

---

## 六、必须注意的 5 个坑

### 坑 1：坐标范围要与相机匹配
相机初始位置 `(2700, 2500, -8000)`、视野 28°。如果你的 x/y 范围是 0~1（归一化的），整个图会小成一点；如果是 0~100000，会撑爆屏幕。
→ **解决**：要么把坐标缩放到 ±2000 左右，要么调相机 `position` 和 `fov`。

### 坑 2：size 不能为 0 或负数
Z 轴 = size×20，size=0 的点会塌在平面上看不见；负数会跑到背面。
→ **解决**：`size = max(1, 你的值)`，并对极端值做对数压缩 `log(value)`。

### 坑 3：连线太多会卡死
原版 24 万条边只画了 50%（`randFloat=0.5`）。直接画全量，几万条就卡。
→ **解决**：设 `randFloat`（采样比例），或只保留 weight 最高的 top N 条边。

### 坑 4：颜色别用纯黑/纯白做分类色
连线规则是"不同类用白色、同类用分类色"。若分类色是白色会冲突。
→ **解决**：分类色用饱和度高的彩色，纯色留给跨类连线。

### 坑 5：必须通过 HTTP 访问
代码用 `$.ajax` 加载 CSV，`file://` 协议会被浏览器 CORS 拦截。
→ **解决**：永远用 `python3 -m http.server` 之类的本地服务器。

---

## 七、复用 Checklist

```
准备数据
□ 节点表：id, x, y, size, category, (label)
□ 连线表：source, target, (path)        ← 可选
□ 定义 categories 列表 + 对应颜色
□ 坐标范围归一化到 ±2000 左右
□ size 做 max(1,·) 和对数压缩
□ 连线数控制在 1万以内（或调采样率）

改代码
□ 替换 types[] 为你的分类
□ 替换 groups{} 为你的颜色
□ 清空/替换 editSelect 重点节点
□ 改数据文件名 和 加载路径
□ 改详情页链接（或删除 nature.com 跳转）
□ 改引导文案 instructions[]

运行
□ 用 http.server 启动，不要双击 html
□ 打开浏览器控制台看 "nodes loaded / particles drawn" 日志
```

---

## 八、项目结构

```
test_005/
├── index.html              # 主页面（含着色器、UI 叠层）
├── style.css               # 暗色主题样式（含本地 Harding 字体）
├── README.md               # 本文档
├── js/
│   ├── impact-vr.js        # 核心 three.js 可视化（粒子+连线+轨道控制）
│   ├── ui.js               # 菜单/搜索/信息面板逻辑
│   ├── makejson.js         # 存根
│   └── vendor/             # three.js r109 + OrbitControls + jQuery
├── dat/                    # 真实数据（88K 节点 + 240K 边）
│   ├── cociteNodes.csv
│   └── cociteEdges2.csv
└── textures/               # 全部纹理/SVG/字体（41 个文件）
```

---

## 附：原始数据规模（实测）

| 指标 | 数值 |
|------|------|
| 论文节点数 | **88,231** |
| 共被引连线数 | **239,621** |
| 连线绘制点数 | 515,975 |
| 学科分类数 | 14 |
| 重点标记论文 | 6（DNA双螺旋、首颗系外行星、克隆蛙等） |
