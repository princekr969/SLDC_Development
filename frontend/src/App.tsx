import './App.css';
import Footer from './components/Footer.tsx';
import Navbar from './components/Navbar.tsx';
import { Outlet } from 'react-router-dom';

export default function App() {
  return (
    <div className={'min-h-screen p-0 m-0 flex flex-col'}>
      <Navbar />
      <Outlet />
      <Footer />
    </div>
  );
}
