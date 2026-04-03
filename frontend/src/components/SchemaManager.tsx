import { useState } from 'react'

interface Schema {
  id: string
  name: string
  entityTypes: string[]
  relationTypes: string[]
}

interface SchemaManagerProps {
  schemas: Schema[]
  activeSchema: string
  onSchemaSelect: (id: string) => void
  onSchemaSave: (schema: Schema) => void
}

export default function SchemaManager({ schemas, activeSchema, onSchemaSelect, onSchemaSave }: SchemaManagerProps) {
  const [showModal, setShowModal] = useState(false)
  const [editingSchema, setEditingSchema] = useState<Schema | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    entityTypes: '',
    relationTypes: ''
  })

  const openCreateModal = () => {
    setEditingSchema(null)
    setFormData({ name: '', entityTypes: '', relationTypes: '' })
    setShowModal(true)
  }

  const openEditModal = (schema: Schema, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingSchema(schema)
    setFormData({
      name: schema.name,
      entityTypes: schema.entityTypes.join(', '),
      relationTypes: schema.relationTypes.join(', ')
    })
    setShowModal(true)
  }

  const handleSave = () => {
    if (!formData.name.trim()) return
    const schema: Schema = {
      id: editingSchema?.id || `schema-${Date.now()}`,
      name: formData.name,
      entityTypes: formData.entityTypes.split(',').map(s => s.trim()).filter(Boolean),
      relationTypes: formData.relationTypes.split(',').map(s => s.trim()).filter(Boolean)
    }
    onSchemaSave(schema)
    setShowModal(false)
  }

  return (
    <div>
      <div className="schema-list">
        {schemas.map(schema => (
          <div 
            key={schema.id}
            className={`schema-item ${activeSchema === schema.id ? 'active' : ''}`}
            onClick={() => onSchemaSelect(schema.id)}
          >
            <div>
              <div className="schema-item-name">{schema.name}</div>
              <div className="schema-type-tags">
                {schema.entityTypes.map((t, i) => (
                  <span key={i} className="type-tag">{t}</span>
                ))}
              </div>
            </div>
            <div className="schema-actions">
              <button className="btn-icon" onClick={(e) => openEditModal(schema, e)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
      <button className="btn btn-secondary schema-add-btn" onClick={openCreateModal}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        创建新 Schema
      </button>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingSchema ? '编辑 Schema' : '创建 Schema'}</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Schema 名称</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="例如：人物知识 Schema"
                />
              </div>
              <div className="form-group">
                <label>实体类型 (逗号分隔)</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={formData.entityTypes}
                  onChange={e => setFormData({ ...formData, entityTypes: e.target.value })}
                  placeholder="人物, 地点, 组织, 概念"
                />
                <div className="form-hint">定义可以抽取的实体类别</div>
              </div>
              <div className="form-group">
                <label>关系类型 (逗号分隔)</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={formData.relationTypes}
                  onChange={e => setFormData({ ...formData, relationTypes: e.target.value })}
                  placeholder="出生于, 提出, 属于, 相关"
                />
                <div className="form-hint">定义实体之间的关系类型</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleSave}>保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}