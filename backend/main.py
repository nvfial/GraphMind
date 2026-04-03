from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import sqlite3
import json
import re
from datetime import datetime

app = FastAPI(title="知识图谱抽取API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ExtractRequest(BaseModel):
    text: str
    schema_id: Optional[str] = "default"

class Schema(BaseModel):
    id: str
    name: str
    entity_types: List[str]
    relation_types: List[str]

class Entity(BaseModel):
    id: str
    name: str
    type: str
    properties: Optional[Dict[str, str]] = {}

class Relation(BaseModel):
    id: str
    source: str
    target: str
    type: str
    properties: Optional[Dict[str, str]] = {}

class GraphData(BaseModel):
    entities: List[Entity]
    relations: List[Relation]

def init_db():
    conn = sqlite3.connect('knowledge_graph.db')
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS schemas
                 (id TEXT PRIMARY KEY, name TEXT, entity_types TEXT, relation_types TEXT)''')
    c.execute('''CREATE TABLE IF NOT EXISTS entities
                 (id TEXT PRIMARY KEY, name TEXT, type TEXT, properties TEXT, created_at TEXT)''')
    c.execute('''CREATE TABLE IF NOT EXISTS relations
                 (id TEXT PRIMARY KEY, source_id TEXT, target_id TEXT, type TEXT, properties TEXT)''')
    
    default_schema = {
        "id": "default",
        "name": "默认 Schema",
        "entity_types": ["人物", "地点", "组织", "概念"],
        "relation_types": ["出生于", "提出", "属于", "相关"]
    }
    c.execute("INSERT OR IGNORE INTO schemas VALUES (?, ?, ?, ?)",
              (default_schema["id"], default_schema["name"],
               json.dumps(default_schema["entity_types"], ensure_ascii=False),
               json.dumps(default_schema["relation_types"], ensure_ascii=False)))
    conn.commit()
    conn.close()

init_db()

entity_patterns = {
    "人物": [r'[A-Z][a-z]+', r'[\u4e00-\u9fa5]{2,4}(?:先生|女士|教授|博士|总统|总理|科学家|作家|艺术家)'],
    "地点": [r'[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*', r'[\u4e00-\u9fa5]+(?:省|市|县|区|国|洲)'],
    "组织": [r'[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*', r'[\u4e00-\u9fa5]+(?:大学|公司|机构|组织|党|政府|研究院)'],
    "概念": [r'[\u4e00-\u9fa5]{2,10}(?:论|理论|定律|原理|法则|主义|思想)']
}

relation_patterns = [
    (r'([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(出生于|出生地是|诞生于|生于)\s+([A-Z][a-z]+|[\\u4e00-\\u9fa5]+)', '出生于'),
    (r'([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(提出|发明|创建|创立|发现)\s+([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,10}(?:论|理论|定律|原理|法则))', '提出'),
    (r'([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(是|为|属于)\s+([A-Z][a-z]+|[\\u4e00-\\u9fa5]+(?:大学|公司|机构|组织))', '属于'),
    (r'([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(与|和|同)\s+([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(?:合作|有关|相关)', '相关'),
    (r'([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(住在|居住在|定居于)\s+([A-Z][a-z]+|[\\u4e00-\\u9fa5]+)', '住在'),
    (r'([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(担任|任职于|工作于)\s+([A-Z][a-z]+|[\\u4e00-\\u9fa5]+(?:大学|公司|机构))', '任职于'),
    (r'([A-Z][a-z]+|[\\u4e00-\\u9fa5]{2,4})(获得|赢得|荣获)\s+([A-Z][a-z]+|[\\u4e00-\\u9fa5]+(?:奖|奖章|荣誉))', '获得'),
]

def extract_entities(text: str, schema: dict) -> List[Entity]:
    entities = []
    entity_types = schema.get("entity_types", ["人物", "地点", "组织", "概念"])
    
    for etype in entity_types:
        patterns = entity_patterns.get(etype, [])
        for pattern in patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                name = match if isinstance(match, str) else match[0] if match else None
                if name and not any(e.name == name for e in entities):
                    entities.append(Entity(
                        id=f"entity_{len(entities)}",
                        name=name,
                        type=etype,
                        properties={}
                    ))
    
    chinese_names = re.findall(r'[\u4e00-\u9fa5]{2,4}', text)
    for name in chinese_names:
        if not any(e.name == name for e in entities) and len(name) >= 2:
            etype = "人物" if any(kw in name for kw in ["先生", "女士", "教授", "博士"]) else \
                    "地点" if any(kw in name for kw in ["省", "市", "县", "国"]) else \
                    "组织" if any(kw in name for kw in ["大学", "公司", "机构"]) else "概念"
            if etype in entity_types:
                entities.append(Entity(
                    id=f"entity_{len(entities)}",
                    name=name,
                    type=etype,
                    properties={}
                ))
    
    return entities

def extract_relations(text: str, entities: List[Entity], schema: dict) -> List[Relation]:
    relations = []
    relation_types = schema.get("relation_types", ["出生于", "提出", "属于", "相关"])
    
    for pattern, rtype in relation_patterns:
        matches = re.findall(pattern, text)
        for match in matches:
            if isinstance(match, tuple) and len(match) >= 3:
                source = match[0].strip()
                target = match[-1].strip()
                
                source_entity = next((e for e in entities if e.name == source), None)
                target_entity = next((e for e in entities if e.name == target), None)
                
                if source_entity and target_entity and not any(
                    r.source == source_entity.id and r.target == target_entity.id for r in relations
                ):
                    relations.append(Relation(
                        id=f"relation_{len(relations)}",
                        source=source_entity.id,
                        target=target_entity.id,
                        type=rtype,
                        properties={}
                    ))
    
    return relations

@app.post("/api/extract")
async def extract_knowledge(request: ExtractRequest):
    conn = sqlite3.connect('knowledge_graph.db')
    c = conn.cursor()
    c.execute("SELECT * FROM schemas WHERE id = ?", (request.schema_id,))
    row = c.fetchone()
    conn.close()
    
    if row:
        schema = {
            "id": row[0],
            "name": row[1],
            "entity_types": json.loads(row[2]),
            "relation_types": json.loads(row[3])
        }
    else:
        schema = {
            "id": "default",
            "name": "默认 Schema",
            "entity_types": ["人物", "地点", "组织", "概念"],
            "relation_types": ["出生于", "提出", "属于", "相关"]
        }
    
    entities = extract_entities(request.text, schema)
    relations = extract_relations(request.text, entities, schema)
    
    return {"entities": [e.model_dump() for e in entities], "relations": [r.model_dump() for r in relations]}

@app.get("/api/schema")
async def get_schemas():
    conn = sqlite3.connect('knowledge_graph.db')
    c = conn.cursor()
    c.execute("SELECT * FROM schemas")
    rows = c.fetchall()
    conn.close()
    
    schemas = []
    for row in rows:
        schemas.append({
            "id": row[0],
            "name": row[1],
            "entity_types": json.loads(row[2]),
            "relation_types": json.loads(row[3])
        })
    return schemas

@app.post("/api/schema")
async def create_schema(schema: Schema):
    conn = sqlite3.connect('knowledge_graph.db')
    c = conn.cursor()
    c.execute("INSERT OR REPLACE INTO schemas VALUES (?, ?, ?, ?)",
              (schema.id, schema.name,
               json.dumps(schema.entity_types, ensure_ascii=False),
               json.dumps(schema.relation_types, ensure_ascii=False)))
    conn.commit()
    conn.close()
    return {"status": "success", "id": schema.id}

@app.get("/api/graph")
async def get_graph():
    conn = sqlite3.connect('knowledge_graph.db')
    c = conn.cursor()
    
    c.execute("SELECT * FROM entities")
    entity_rows = c.fetchall()
    entities = []
    for row in entity_rows:
        entities.append({
            "id": row[0],
            "name": row[1],
            "type": row[2],
            "properties": json.loads(row[3]) if row[3] else {}
        })
    
    c.execute("SELECT * FROM relations")
    relation_rows = c.fetchall()
    relations = []
    for row in relation_rows:
        relations.append({
            "id": row[0],
            "source": row[1],
            "target": row[2],
            "type": row[3],
            "properties": json.loads(row[4]) if row[4] else {}
        })
    
    conn.close()
    return {"entities": entities, "relations": relations}

@app.post("/api/export/rdf")
async def export_rdf(data: GraphData):
    rdf_lines = []
    rdf_lines.append("@prefix kg: <http://knowledge-graph.org/ontology#> .")
    rdf_lines.append("@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .")
    rdf_lines.append("")
    
    for entity in data.entities:
        rdf_lines.append(f"kg:{entity.id} rdf:type kg:{entity.type} .")
        rdf_lines.append(f"kg:{entity.id} kg:name \"{entity.name}\" .")
    
    rdf_lines.append("")
    
    for relation in data.relations:
        rdf_lines.append(f"kg:{relation.source} kg:{relation.type} kg:{relation.target} .")
    
    rdf_content = "\n".join(rdf_lines)
    
    return {"content": rdf_content, "content_type": "application/rdf+xml"}

@app.post("/api/export/triples")
async def export_triples(data: GraphData):
    triples = []
    for relation in data.relations:
        source_entity = next((e for e in data.entities if e.id == relation.source), None)
        target_entity = next((e for e in data.entities if e.id == relation.target), None)
        
        if source_entity and target_entity:
            triples.append(f"{source_entity.name}\t{relation.type}\t{target_entity.name}")
    
    return {"content": "\n".join(triples), "content_type": "text/plain"}

@app.post("/api/export/json")
async def export_json(data: GraphData):
    return {
        "entities": [e.model_dump() for e in data.entities],
        "relations": [r.model_dump() for r in data.relations]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)