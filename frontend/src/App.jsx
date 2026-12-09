import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PreferencesProvider } from './context/PreferencesContext';
import { ToastProvider } from './context/ToastContext';
import { FilterProvider } from './context/FilterContext';
import { AlertProvider } from './context/AlertContext';
import { JalnetraMotionConfig } from './motion/MotionPrimitives';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <PreferencesProvider>
          <JalnetraMotionConfig>
            <ToastProvider>
              <FilterProvider>
                <AlertProvider>
                  <AppRoutes />
                </AlertProvider>
              </FilterProvider>
            </ToastProvider>
          </JalnetraMotionConfig>
        </PreferencesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
