import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet'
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
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const GEOJSON_URL =
  'https://raw.githubusercontent.com/cvibhagool/thailand-map/master/thailand-provinces.geojson'

function tempColor(temp) {
  if (temp == null) return '#cbd5e1'
  if (temp < 25) return '#3b82f6'
  if (temp < 30) return '#f59e0b'
  return '#dc2626'
}

function Provinces() {
  const [geoData, setGeoData] = useState(null)
  const [weatherByProvince, setWeatherByProvince] = useState({})
  const [centerByProvince, setCenterByProvince] = useState({})
  const [loading, setLoading] = useState(true)

  const [selected, setSelected] = useState(null) // { name, lat, lon }
  const [forecast, setForecast] = useState(null)
  const [forecastLoading, setForecastLoading] = useState(false)

  // โหลดขอบเขตจังหวัด + อากาศปัจจุบันของทุกจังหวัด
  useEffect(() => {
    async function loadAll() {
      const geoRes = await fetch(GEOJSON_URL)
      const geoJson = await geoRes.json()
      setGeoData(geoJson)

      const centers = {}
      const results = await Promise.all(
        geoJson.features.map(async (feature) => {
          const name = feature.properties.NAME_1?.trim()
          if (!name) return [null, null]

          const center = L.geoJSON(feature).getBounds().getCenter()
          centers[name] = { lat: center.lat, lon: center.lng }

          const url = `https://api.open-meteo.com/v1/forecast?latitude=${center.lat}&longitude=${center.lng}&current=temperature_2m,precipitation`
          try {
            const res = await fetch(url)
            const data = await res.json()
            return [
              name,
              {
                temp: data.current.temperature_2m,
                rain: data.current.precipitation,
              },
            ]
          } catch {
            return [name, null]
          }
        })
      )

      setCenterByProvince(centers)
      setWeatherByProvince(Object.fromEntries(results.filter(([name]) => name)))
      setLoading(false)
    }
    loadAll()
  }, [])

  // ดึงพยากรณ์ 7 วัน ทุกครั้งที่เลือกจังหวัดใหม่
  useEffect(() => {
    if (!selected) return

    async function fetchForecast() {
      setForecastLoading(true)
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${selected.lat}&longitude=${selected.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia/Bangkok`
      try {
        const res = await fetch(url)
        const data = await res.json()
        const chartData = data.daily.time.map((date, i) => ({
          date: date.slice(5), // ตัดปีออก เหลือแค่ MM-DD
          max: data.daily.temperature_2m_max[i],
          min: data.daily.temperature_2m_min[i],
          rain: data.daily.precipitation_sum[i],
        }))
        setForecast(chartData)
      } catch {
        setForecast(null)
      }
      setForecastLoading(false)
    }
    fetchForecast()
  }, [selected])

  if (loading || !geoData) {
    return <p className="status">Loading province boundaries...</p>
  }

  function styleFeature(feature) {
    const name = feature.properties.NAME_1?.trim()
    const weatherData = weatherByProvince[name]
    const temp = weatherData?.temp
    const isSelected = selected && selected.name === name
    return {
      color: isSelected ? '#0284c7' : '#1e293b',
      weight: isSelected ? 3 : 1,
      fillColor: tempColor(temp),
      fillOpacity: 0.55,
    }
  }

  function onEachFeature(feature, layer) {
    const name = feature.properties.NAME_1?.trim() || 'Unknown'
    const weatherData = weatherByProvince[name]
    const temp = weatherData?.temp

    layer.bindTooltip(
      `<strong>${name}</strong><br/>${
        temp != null ? `${temp}°C, ${weatherData.rain}mm rain` : 'No data'
      }`,
      { sticky: true }
    )

    layer.on({
      mouseover: (e) => {
        if (!(selected && selected.name === name)) {
          e.target.setStyle({ weight: 3, color: '#0f172a', fillOpacity: 0.8 })
          e.target.bringToFront()
        }
      },
      mouseout: (e) => {
        e.target.setStyle(styleFeature(feature))
      },
      click: () => {
        const center = centerByProvince[name]
        if (center) setSelected({ name, lat: center.lat, lon: center.lon })
      },
    })
  }

  return (
    <div className="provinces-layout">
      <div className="map-wrapper">
        <MapContainer
          center={[13.5, 101]}
          zoom={5.3}
          scrollWheelZoom={true}
          style={{ height: '520px', width: '100%', borderRadius: '16px' }}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap &copy; CARTO'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          <GeoJSON data={geoData} style={styleFeature} onEachFeature={onEachFeature} />
        </MapContainer>
        <p className="map-hint">
          Hover for temperature & rain · Click a province for 7-day forecast
        </p>
      </div>

      <div className="forecast-panel">
        {!selected && (
          <p className="status">Click a province on the map to see its forecast</p>
        )}

        {selected && (
          <>
            <h3>{selected.name} — 7-Day Forecast</h3>
            {forecastLoading && <p className="status">Loading forecast...</p>}
            {!forecastLoading && forecast && (
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={forecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis yAxisId="temp" fontSize={12} unit="°" />
                  <YAxis yAxisId="rain" orientation="right" fontSize={12} unit="mm" />
                  <ChartTooltip />
                  <Legend />
                  <Bar
                    yAxisId="rain"
                    dataKey="rain"
                    fill="#93c5fd"
                    name="Rain (mm)"
                    barSize={20}
                  />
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
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Provinces