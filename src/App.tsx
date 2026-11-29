import { MotionConfig } from 'framer-motion';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { About } from './pages/About';
import { Alerts } from './pages/Alerts';
import { Assistant } from './pages/Assistant';
import { Dashboard } from './pages/Dashboard';
import { Indoor } from './pages/Indoor';
import { Insights } from './pages/Insights';
import { Landing } from './pages/Landing';
import { Planner } from './pages/Planner';
import { Profile } from './pages/Profile';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Layout>
        <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/indoor" element={<Indoor />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </MotionConfig>
  );
}
