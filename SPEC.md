# 基于Ontology的知识图谱抽取及可视化系统规范

## 1. 项目概述

- **项目名称**: Ontology Knowledge Graph System
- **项目类型**: Web应用（全栈）
- **核心功能**: 从文本中自动抽取实体和关系，构建知识图谱并进行交互式可视化
- **目标用户**: 需要从非结构化文本中提取结构化知识的用户

## 2. 技术栈

- **前端**: React 18 + TypeScript + Vite
- **后端**: FastAPI (Python)
- **数据库**: SQLite
- **可视化**: React-Force-Graph (2D) + React-Three-Fiber (3D)
- **NLP**: spaCy + 正则表达式 + 启发式规则

## 3. 功能模块

### 3.1 文本输入与处理
- 文本输入框（支持多行）
- 文本预处理（分句、分词）

### 3.2 知识抽取
- 实体识别（基于规则+正则表达式）
- 关系抽取（基于依赖句法分析+规则）
- 支持自定义ontology schema

### 3.3 Ontology Schema管理
- 创建自定义实体类型
- 创建自定义关系类型
- Schema持久化存储

### 3.4 可视化
- 3D力导向图（节点拖拽、缩放、旋转）
- 2D力导向图（节点拖拽、缩放、点击）
- 节点信息面板
- 图谱统计信息

### 3.5 导出功能
- RDF格式导出
- 三元组（Subject-Predicate-Object）导出
- JSON格式导出

## 4. 数据模型

### Entity (实体)
- id: 唯一标识
- name: 实体名称
- type: 实体类型
- properties: 属性字典

### Relation (关系)
- id: 唯一标识
- source: 源实体ID
- target: 目标实体ID
- type: 关系类型
- properties: 属性字典

### Ontology Schema
- entity_types: 实体类型列表
- relation_types: 关系类型列表

## 5. API设计

### POST /api/extract
- 输入: text, schema_id (optional)
- 输出: { entities: [], relations: [] }

### GET/POST /api/schema
- 获取或创建ontology schema

### GET /api/graph
- 获取完整图谱数据

### GET /api/export/rdf
- 导出RDF格式

### GET /api/export/triples
- 导出三元组

## 6. 验收标准

1. 用户可以输入文本并提取实体和关系
2. 支持自定义ontology schema
3. 3D/2D可视化正常工作，支持交互
4. 可以导出RDF和三元组
5. 系统稳定运行，无明显错误