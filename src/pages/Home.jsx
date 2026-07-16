import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import ForecastStrip from '../components/ForecastStrip'
import 'leaflet/dist/leaflet.css'

const WEATHER_LABELS = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 61: 'Light rain', 63: 'Moderate rain', 65: 'Heavy rain',
  95: 'Thunderstorm',
}

function Home() {
  const [coords, setCoords] = useState(null)
  const [locStatus, setLocStatus] = useState('locating')
  const [current, setCurrent] = useState(null)
  const [hourly, setHourly] = useState(null)
  const [daily, setDaily] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!navigator.geolocation) {
      setCoords({ lat: 13.7563, lon: 100.5018 })
      setLocStatus('denied')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude })
        setLocStatus('granted')
      },
      () => {
        setCoords({ lat: 13.7563, lon: 100.5018 })
        setLocStatus('denied')
      }
    )
  }, [])

  useEffect(() => {
    if (!coords) return

    async function fetchWeather() {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
        `&current=temperature_2m,precipitation,wind_speed_10m,wind_direction_10m,weather_code` +
        `&hourly=temperature_2m,precipitation,weathercode` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode` +
        `&timezone=auto`

      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const response = await fetch(url)
          if (!response.ok) throw new Error(`Status ${response.status}`)
          const data = await response.json()

          setCurrent(data.current)

          const nowIndex = data.hourly.time.findIndex(
            (t) => t === data.current.time.slice(0, 13) + ':00'
          )
          const startIndex = nowIndex >= 0 ? nowIndex : 0
          const next24 = data.hourly.time.slice(startIndex, startIndex + 24).map((time, i) => ({
            hour: time.slice(11, 16),
            temp: data.hourly.temperature_2m[startIndex + i],
            rain: data.hourly.precipitation[startIndex + i],
            code: data.hourly.weathercode[startIndex + i],
          }))
          setHourly(next24)

          const chartData = data.daily.time.map((date, i) => ({
            date: date.slice(5),
            max: data.daily.temperature_2m_max[i],
            min: data.daily.temperature_2m_min[i],
            rain: data.daily.precipitation_sum[i],
            code: data.daily.weathercode[i],
          }))
          setDaily(chartData)
          setLoading(false)
          return
        } catch (err) {
          if (attempt === 3) {
            setError(err.message)
            setLoading(false)
          } else {
            await new Promise((r) => setTimeout(r, 1000))
          }
        }
      }
    }
    fetchWeather()
  }, [coords])

  if (!coords || loading) return <p className="status">Locating you & loading weather...</p>
  if (error) return <p className="status error">Error: {error}</p>

  const condition = WEATHER_LABELS[current.weather_code] || 'Unknown'

  return (
    <div className="home-dashboard">
      {locStatus === 'denied' && (
        <p className="loc-note">📍 Location access denied — showing Bangkok instead</p>
      )}

      <div className="home-grid">
        <div className="stat-card main-card">
          <p className="condition">{condition}</p>
          <div className="temp-display">{current.temperature_2m}°</div>
          <div className="details">
            <div className="detail-item">
              <span className="label">Wind</span>
              <span className="value">{current.wind_speed_10m} km/h</span>
            </div>
            <div className="detail-item">
              <span className="label">Direction</span>
              <span className="value">{current.wind_direction_10m}°</span>
            </div>
            <div className="detail-item">
              <span className="label">Rain now</span>
              <span className="value">{current.precipitation} mm</span>
            </div>
          </div>
          <p className="timestamp">Updated {current.time.replace('T', ' ')}</p>
        </div>

        <div className="stat-card map-card">
          <MapContainer
            center={[coords.lat, coords.lon]}
            zoom={11}
            scrollWheelZoom={true}
            style={{ height: '100%', width: '100%', borderRadius: '16px' }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap &copy; CARTO'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            />
            <CircleMarker
              center={[coords.lat, coords.lon]}
              radius={12}
              pathOptions={{ color: '#0284c7', fillColor: '#0284c7', fillOpacity: 0.8 }}
            >
              <Popup>You are here</Popup>
            </CircleMarker>
          </MapContainer>
        </div>

        <div className="stat-card chart-card">
          <h3>Next 24 Hours</h3>

          <ForecastStrip
            items={hourly
              .filter((_, i) => i % 3 === 0)
              .map((h) => ({
                label: h.hour,
                code: h.code,
                high: h.temp,
                low: h.temp,
              }))}
          />

          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={hourly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="hour" fontSize={11} interval={2} />
              <YAxis yAxisId="temp" fontSize={12} unit="°" />
              <YAxis yAxisId="rain" orientation="right" fontSize={12} unit="mm" />
              <ChartTooltip />
              <Legend />
              <Bar yAxisId="rain" dataKey="rain" fill="#93c5fd" name="Rain (mm)" barSize={12} />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp"
                stroke="#dc2626"
                name="Temp °C"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="stat-card chart-card">
          <h3>7-Day Forecast</h3>

          <ForecastStrip
            items={daily.map((d) => ({
              label: d.date,
              code: d.code,
              high: d.max,
              low: d.min,
            }))}
          />

          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" fontSize={12} />
              <YAxis yAxisId="temp" fontSize={12} unit="°" />
              <YAxis yAxisId="rain" orientation="right" fontSize={12} unit="mm" />
              <ChartTooltip />
              <Legend />
              <Bar yAxisId="rain" dataKey="rain" fill="#93c5fd" name="Rain (mm)" barSize={20} />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="max"
                stroke="#dc2626"
                name="Max °C"
                strokeWidth={2}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="min"
                stroke="#0284c7"
                name="Min °C"
                strokeWidth={2}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default Home