import { useCallback, useRef, useEffect, useState } from 'react'
import ForceGraph2D from 'react-force-graph-2d'
import ForceGraph3D from 'react-force-graph-3d'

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

interface GraphVisualizationProps {
  entities: Entity[]
  relations: Relation[]
  viewMode: '2d' | '3d'
  onNodeClick: (node: Entity) => void
}

const nodeColors: Record<string, string> = {
  '人物': '#60a5fa',
  '地点': '#34d399',
  '组织': '#fbbf24',
  '概念': '#a78bfa'
}

export default function GraphVisualization({ entities, relations, viewMode, onNodeClick }: GraphVisualizationProps) {
  const graphRef = useRef<any>()
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 })
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect()
        setDimensions({ width: Math.max(width, 400), height: Math.max(height, 400) })
      }
    }
    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [])

  const graphData = {
    nodes: entities.map(e => ({
      id: e.id,
      name: e.name,
      type: e.type,
      color: nodeColors[e.type] || '#94a3b8'
    })),
    links: relations.map(r => ({
      source: r.source,
      target: r.target,
      type: r.type
    }))
  }

  const handleNodeClick = useCallback((node: any) => {
    const entity = entities.find(e => e.id === node.id)
    if (entity) {
      onNodeClick(entity)
    }
  }, [entities, onNodeClick])

  const nodeCanvasObject = useCallback((node: any, ctx: any, globalScale: number) => {
    const r = 6
    const color = node.color || '#94a3b8'
    
    ctx.beginPath()
    ctx.arc(node.x, node.y, r, 0, 2 * Math.PI)
    ctx.fillStyle = color
    ctx.fill()
    
    ctx.beginPath()
    ctx.arc(node.x, node.y, r + 2, 0, 2 * Math.PI)
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    
    ctx.font = `${10/globalScale}px Inter, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillStyle = '#f1f5f9'
    ctx.fillText(node.name, node.x, node.y + r + 10)
  }, [])

  const linkCanvasObject = useCallback((link: any, ctx: any, globalScale: number) => {
    if (!link.source.x || !link.target.x) return
    
    const startX = link.source.x
    const startY = link.source.y
    const endX = link.target.x
    const endY = link.target.y
    
    ctx.beginPath()
    ctx.moveTo(startX, startY)
    ctx.lineTo(endX, endY)
    ctx.strokeStyle = '#22d3ee'
    ctx.lineWidth = 2
    ctx.stroke()

    const midX = (startX + endX) / 2
    const midY = (startY + endY) / 2
    
    if (link.type) {
      const text = link.type
      const fontSize = 9 / globalScale
      ctx.font = `bold ${fontSize}px Inter, sans-serif`
      const metrics = ctx.measureText(text)
      const padding = 3
      
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(midX - metrics.width/2 - padding, midY - fontSize/2 - padding, metrics.width + padding*2, fontSize + padding*2)
      
      ctx.fillStyle = '#22d3ee'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, midX, midY)
    }
    
    const angle = Math.atan2(endY - startY, endX - startX)
    const arrowLen = 6
    const arrowX = endX - 12 * Math.cos(angle)
    const arrowY = endY - 12 * Math.sin(angle)
    
    ctx.beginPath()
    ctx.moveTo(arrowX, arrowY)
    ctx.lineTo(arrowX - arrowLen * Math.cos(angle - Math.PI/6), arrowY - arrowLen * Math.sin(angle - Math.PI/6))
    ctx.lineTo(arrowX - arrowLen * Math.cos(angle + Math.PI/6), arrowY - arrowLen * Math.sin(angle + Math.PI/6))
    ctx.closePath()
    ctx.fillStyle = '#22d3ee'
    ctx.fill()
  }, [])

  if (entities.length === 0) {
    return (
      <div className="empty-state" ref={containerRef}>
        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
          <circle cx="12" cy="12" r="3" />
          <circle cx="4" cy="6" r="2" />
          <circle cx="20" cy="6" r="2" />
          <circle cx="4" cy="18" r="2" />
          <circle cx="20" cy="18" r="2" />
          <line x1="9.5" y1="10" x2="5.5" y2="7.5" />
          <line x1="14.5" y1="10" x2="18.5" y2="7.5" />
          <line x1="9.5" y1="14" x2="5.5" y2="16.5" />
          <line x1="14.5" y1="14" x2="18.5" y2="16.5" />
        </svg>
        <p>请输入文本并点击"开始抽取"来构建知识图谱</p>
      </div>
    )
  }

  if (viewMode === '3d') {
    return (
      <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
        <ForceGraph3D
          ref={graphRef}
          graphData={graphData}
          width={dimensions.width}
          height={dimensions.height}
          nodeLabel="name"
          nodeColor="color"
          linkColor={() => '#22d3ee'}
          linkWidth={3}
          linkDirectionalArrowLength={8}
          linkDirectionalArrowRelPos={1}
          backgroundColor="#0f172a"
          onNodeClick={handleNodeClick}
        />
      </div>
    )
  }

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <ForceGraph2D
        ref={graphRef}
        graphData={graphData}
        width={dimensions.width}
        height={dimensions.height}
        nodeLabel="name"
        nodeColor="color"
        linkColor={() => '#22d3ee'}
        linkWidth={3}
        linkDirectionalArrowLength={8}
        linkDirectionalArrowRelPos={0.85}
        backgroundColor="#0f172a"
        onNodeClick={handleNodeClick}
        nodeCanvasObject={nodeCanvasObject}
        linkCanvasObject={linkCanvasObject}
      />
    </div>
  )
}