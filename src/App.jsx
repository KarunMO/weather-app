import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import Home from './pages/Home'
import Provinces from './pages/Provinces'
import './App.css'

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <div className="app-shell">
        <header className="app-header">
          <div className="brand">🌤️ Thailand Weather</div>
          <nav className="nav">
            <NavLink to="/" end className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              หน้าหลัก
            </NavLink>
            <NavLink to="/provinces" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              แผนที่รายจังหวัด
            </NavLink>
          </nav>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/provinces" element={<Provinces />} />
          </Routes>
        </main>

        <footer className="app-footer">
          ข้อมูลจาก Open-Meteo API · อัปเดตแบบ real-time
        </footer>
      </div>
    </BrowserRouter>
  )
}

export default App