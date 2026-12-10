import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { PublicLayout, AppLayout } from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Explore from './pages/Explore'
import Wanted from './pages/Wanted'
import Placeholder from './pages/Placeholder'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/wanted" element={<Wanted />} />
          <Route path="/how-it-works" element={<Placeholder title="How it works" />} />
          <Route path="/about" element={<Placeholder title="About RAVENPORT" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="listings" element={<Placeholder title="My Listings" />} />
          <Route path="listings/new" element={<Placeholder title="Create Listing" />} />
          <Route path="wanted" element={<Placeholder title="My Wanted Requests" />} />
          <Route path="wanted/new" element={<Placeholder title="Post Wanted Request" />} />
          <Route path="transactions" element={<Placeholder title="Transactions" />} />
          <Route path="messages" element={<Placeholder title="Messages" />} />
          <Route path="offers" element={<Placeholder title="Offers" />} />
          <Route path="disputes" element={<Placeholder title="Disputes" />} />
          <Route path="logistics" element={<Placeholder title="Logistics" />} />
          <Route path="wallet" element={<Placeholder title="Wallet & Payments" />} />
          <Route path="analytics" element={<Placeholder title="Analytics" />} />
          <Route path="matches" element={<Placeholder title="Smart Matches" />} />
          <Route path="profile" element={<Placeholder title="Profile & Verification" />} />
          <Route path="settings" element={<Placeholder title="Settings" />} />
          <Route path="international" element={<Placeholder title="International" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
