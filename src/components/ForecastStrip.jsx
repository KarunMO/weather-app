const ICONS = {
  0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
  45: '🌫️', 48: '🌫️',
  51: '🌦️', 53: '🌦️', 55: '🌧️',
  61: '🌦️', 63: '🌧️', 65: '🌧️',
  80: '🌦️', 81: '🌧️', 82: '🌧️',
  95: '⛈️', 96: '⛈️', 99: '⛈️',
}

function getIcon(code) {
  return ICONS[code] || '☁️'
}

function ForecastStrip({ items }) {
  return (
    <div className="forecast-strip">
      {items.map((item, i) => (
        <div className="strip-item" key={i}>
          <span className="strip-label">{item.label}</span>
          <span className="strip-icon">{getIcon(item.code)}</span>
          <span className="strip-temp">
            <strong>{Math.round(item.high)}°</strong>{' '}
            <span className="strip-low">{Math.round(item.low)}°</span>
          </span>
        </div>
      ))}
    </div>
  )
}

export default ForecastStrip