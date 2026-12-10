import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

export function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  )
}

export function AppLayout() {
  return (
    <>
      <Navbar />
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', minHeight: 'calc(100vh - 68px)' }}>
        <Sidebar />
        <main style={{ padding: '32px 36px 60px', overflowX: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </>
  )
}
