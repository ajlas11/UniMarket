import { Routes, Route } from 'react-router-dom';
import { Welcome } from './pages/Welcome';
export function App() {
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
    </Routes>
  );
}
