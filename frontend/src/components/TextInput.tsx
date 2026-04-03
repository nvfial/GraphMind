interface TextInputProps {
  value: string
  onChange: (value: string) => void
  onExtract: () => void
}

export default function TextInput({ value, onChange, onExtract }: TextInputProps) {
  return (
    <div>
      <textarea
        className="text-input"
        placeholder="输入需要分析的文本...
例如：爱因斯坦出生于德国，他提出了相对论。"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="extract-btn-container">
        <button className="btn btn-primary" onClick={onExtract}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          开始抽取
        </button>
      </div>
    </div>
  )
}