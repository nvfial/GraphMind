import { useState } from 'react'
import TextInput from './components/TextInput'
import SchemaManager from './components/SchemaManager'
import GraphVisualization from './components/GraphVisualization'
import ExportMenu from './components/ExportMenu'

interface Entity {
  id: string
  name: string
  type: string
  properties?: Record<string, string>
}

interface Relation {
  id: string
  source: string
  target: string
  type: string
  properties?: Record<string, string>
}

interface Schema {
  id: string
  name: string
  entityTypes: string[]
  relationTypes: string[]
}

function App() {
  const [text, setText] = useState('')
  const [entities, setEntities] = useState<Entity[]>([])
  const [relations, setRelations] = useState<Relation[]>([])
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('3d')
  const [selectedNode, setSelectedNode] = useState<Entity | null>(null)
  const [schemas, setSchemas] = useState<Schema[]>([
    { id: 'default', name: '默认 Schema', entityTypes: ['人物', '地点', '组织', '概念'], relationTypes: ['出生于', '提出', '属于', '相关'] }
  ])
  const [activeSchema, setActiveSchema] = useState<string>('default')

  const handleExtract = async () => {
    if (!text.trim()) return
    
    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, schema_id: activeSchema })
      })
      const data = await response.json()
      setEntities(data.entities || [])
      setRelations(data.relations || [])
    } catch (error) {
      console.error('提取失败:', error)
    }
  }

  const handleNodeClick = (node: Entity) => {
    setSelectedNode(node)
  }

  const handleSchemaSave = (schema: Schema) => {
    const existing = schemas.find(s => s.id === schema.id)
    if (existing) {
      setSchemas(schemas.map(s => s.id === schema.id ? schema : s))
    } else {
      setSchemas([...schemas, schema])
    }
  }

  const handleExport = async (format: 'rdf' | 'triples' | 'json') => {
    try {
      const response = await fetch(`/api/export/${format}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entities, relations })
      })
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `knowledge-graph.${format === 'triples' ? 'txt' : format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('导出失败:', error)
    }
  }

  const getTypeClass = (type: string) => {
    const map: Record<string, string> = {
      '人物': 'node-type-person',
      '地点': 'node-type-location',
      '组织': 'node-type-organization',
      '概念': 'node-type-concept'
    }
    return map[type] || ''
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div>
            <h1>知识图谱抽取与可视化</h1>
            <div className="header-subtitle">Ontology-based Knowledge Graph Extraction</div>
          </div>
          <div className="status-indicator">
            <span className="status-dot"></span>
            <span>系统运行中</span>
          </div>
        </div>
      </header>
      
      <main className="main-content">
        <div className="left-panel">
          <div className="card">
            <div className="card-header">
              <div className="card-header-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                文本输入
              </div>
            </div>
            <div className="card-body">
              <TextInput value={text} onChange={setText} onExtract={handleExtract} />
            </div>
          </div>
          
          <div className="card">
            <div className="card-header">
              <div className="card-header-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
                Ontology Schema
              </div>
            </div>
            <div className="card-body">
              <SchemaManager 
                schemas={schemas}
                activeSchema={activeSchema}
                onSchemaSelect={setActiveSchema}
                onSchemaSave={handleSchemaSave}
              />
            </div>
          </div>
        </div>
        
        <div className="right-panel">
          <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div className="card-header">
              <div className="card-header-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="16" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                </svg>
                知识图谱可视化
              </div>
              <div className="toolbar">
                <div className="view-toggle">
                  <button 
                    className={`view-btn ${viewMode === '2d' ? 'active' : ''}`}
                    onClick={() => setViewMode('2d')}
                  >
                    2D
                  </button>
                  <button 
                    className={`view-btn ${viewMode === '3d' ? 'active' : ''}`}
                    onClick={() => setViewMode('3d')}
                  >
                    3D
                  </button>
                </div>
                <ExportMenu onExport={handleExport} />
              </div>
            </div>
            <div className="visualization-container">
              <GraphVisualization 
                entities={entities}
                relations={relations}
                viewMode={viewMode}
                onNodeClick={handleNodeClick}
              />
              {selectedNode && (
                <div className="node-info">
                  <div className="node-info-header">
                    <h4>{selectedNode.name}</h4>
                    <button className="node-info-close" onClick={() => setSelectedNode(null)}>✕</button>
                  </div>
                  <span className={`node-info-type ${getTypeClass(selectedNode.type)}`}>
                    {selectedNode.type}
                  </span>
                  <div className="node-info-props">
                    {selectedNode.properties && Object.entries(selectedNode.properties).map(([key, value]) => (
                      <p key={key}>{key}: {value}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="stats-bar">
              <div className="stat-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                </svg>
                <span>实体:</span>
                <span className="stat-value">{entities.length}</span>
              </div>
              <div className="stat-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
                <span>关系:</span>
                <span className="stat-value">{relations.length}</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default App