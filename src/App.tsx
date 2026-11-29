import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, ToastProvider, useAuth } from './lib/store';
import { Shell } from './components/Shell';
import { LogoMark } from './components/Logo';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Courses } from './pages/Courses';
import { CourseDetail } from './pages/CourseDetail';
import { LessonReader } from './pages/LessonReader';
import { Roadmap } from './pages/Roadmap';
import { NoteReader } from './pages/NoteReader';
import { Labs } from './pages/Labs';
import { LabPlayer } from './pages/LabPlayer';
import { Hunt } from './pages/Hunt';
import { HuntDetail } from './pages/HuntDetail';
import { Bank } from './pages/Bank';
import { Exam } from './pages/Exam';
import { Mission } from './pages/Mission';
import { Career } from './pages/Career';
import { CasePlayer } from './pages/CasePlayer';
import { Profile } from './pages/Profile';
import { Letter } from './pages/Letter';

function Boot() {
  return (
    <div className="boot">
      <LogoMark size={40} />
      <span className="mono-label">载入训练档案</span>
      <div className="boot-bar">
        <span />
      </div>
    </div>
  );
}

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Boot />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <Protected>
                  <Shell />
                </Protected>
              }
            >
              <Route path="/" element={<Dashboard />} />
              <Route path="/courses" element={<Courses />} />
              <Route path="/courses/:courseId" element={<CourseDetail />} />
              <Route path="/courses/:courseId/lessons/:lessonId" element={<LessonReader />} />
              <Route path="/roadmap" element={<Roadmap />} />
              <Route path="/roadmap/note/:id" element={<NoteReader />} />
              <Route path="/labs" element={<Labs />} />
              <Route path="/labs/:id" element={<LabPlayer />} />
              <Route path="/hunt" element={<Hunt />} />
              <Route path="/hunt/:id" element={<HuntDetail />} />
              <Route path="/bank" element={<Bank />} />
              <Route path="/exam/:id" element={<Exam />} />
              <Route path="/mission" element={<Mission />} />
              <Route path="/career" element={<Career />} />
              <Route path="/career/case/:id" element={<CasePlayer />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/letter" element={<Letter />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
