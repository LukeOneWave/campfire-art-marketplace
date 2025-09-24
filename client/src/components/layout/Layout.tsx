import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import TabBar from './TabBar'

const Layout = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="pb-20 pt-16">
        <Outlet />
      </main>
      <TabBar />
    </div>
  )
}

export default Layout